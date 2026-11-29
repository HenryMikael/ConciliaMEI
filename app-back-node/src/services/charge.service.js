

import { randomUUID } from "node:crypto";
import pool from "../config/database.js";

export async function createCharge(userId, data) {
    const id = randomUUID();

    const query = `
        INSERT INTO charges (
            id,
            user_id,
            payer_name,
            payer_tax_id,
            description,
            amount,
            due_date
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
            id,
            payer_name AS "payerName",
            payer_tax_id AS "payerTaxId",
            description,
            amount,
            due_date AS "dueDate",
            status,
            paid_at AS "paidAt",
            created_at AS "createdAt"
    `;

    const values = [
        id,
        userId,
        data.payerName,
        data.payerTaxId || null,
        data.description,
        data.amount,
        data.dueDate,
    ];

    const { rows } = await pool.query(query, values);

    return rows[0];
}

export async function listCharges(userId, filters) {
    const conditions = ["user_id = $1"];
    const values = [userId];

    if (filters.status) {
        values.push(filters.status);
        conditions.push(`status = $${values.length}`);
    }

    if (filters.startDate) {
        values.push(filters.startDate);
        conditions.push(`due_date >= $${values.length}`);
    }

    if (filters.endDate) {
        values.push(filters.endDate);
        conditions.push(`due_date <= $${values.length}`);
    }

    const whereClause = conditions.join(" AND ");

    const countQuery = `
        SELECT COUNT(*)::int AS total
        FROM charges
        WHERE ${whereClause}
    `;

    const { rows: countRows } = await pool.query(countQuery, values);
    const total = countRows[0].total;

    const page = filters.page;
    const limit = filters.limit;
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            id,
            payer_name AS "payerName",
            payer_tax_id AS "payerTaxId",
            description,
            amount,
            due_date AS "dueDate",
            status,
            paid_at AS "paidAt",
            created_at AS "createdAt"
        FROM charges
        WHERE ${whereClause}
        ORDER BY due_date ASC, created_at DESC
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
    `;

    const { rows } = await pool.query(query, [
        ...values,
        limit,
        offset,
    ]);

    return {
        charges: rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}

export async function findCharge(userId, chargeId) {
    const query = `
        SELECT
            id,
            payer_name AS "payerName",
            payer_tax_id AS "payerTaxId",
            description,
            amount,
            due_date AS "dueDate",
            status,
            paid_at AS "paidAt",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
        FROM charges
        WHERE id = $1 AND user_id = $2
    `;

    const { rows } = await pool.query(query, [chargeId, userId]);

    return rows[0] || null;
}


export async function updateCharge(userId, chargeId, data) {
    const fields = {
        payerName: "payer_name",
        payerTaxId: "payer_tax_id",
        description: "description",
        amount: "amount",
        dueDate: "due_date",
    };

    const values = [];
    const updates = [];

    for (const [key, column] of Object.entries(fields)) {
        if (data[key] !== undefined) {
            values.push(data[key]);
            updates.push(`${column} = $${values.length}`);
        }
    }

    if (updates.length === 0) {
        return null;
    }

    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        // Busca e bloqueia a cobrança durante a edição.
        const chargeQuery = `
            SELECT amount, status
            FROM charges
            WHERE id = $1
              AND user_id = $2
            FOR UPDATE
        `;

        const { rows: chargeRows } = await client.query(
            chargeQuery,
            [chargeId, userId]
        );

        if (chargeRows.length === 0 || chargeRows[0].status !== "pending") {
            await client.query("ROLLBACK");
            transactionStarted = false;
            return null;
        }

        // Verifica quanto já foi vinculado à cobrança.
        if (data.amount !== undefined) {
            const linkedQuery = `
                SELECT COALESCE(SUM(amount), 0) AS "linkedAmount"
                FROM charge_transactions
                WHERE charge_id = $1
                  AND user_id = $2
            `;

            const { rows: linkedRows } = await client.query(
                linkedQuery,
                [chargeId, userId]
            );

            const linkedAmount = Number(linkedRows[0].linkedAmount);

            if (Number(data.amount) < linkedAmount) {
                const error = new Error(
                    "Charge amount cannot be lower than its linked amount."
                );

                error.code = "CHARGE_AMOUNT_BELOW_LINKED";
                throw error;
            }
        }

        values.push(chargeId);
        values.push(userId);

        const query = `
            UPDATE charges
            SET
                ${updates.join(", ")},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $${values.length - 1}
              AND user_id = $${values.length}
              AND status = 'pending'
            RETURNING
                id,
                payer_name AS "payerName",
                payer_tax_id AS "payerTaxId",
                description,
                amount,
                due_date AS "dueDate",
                status,
                paid_at AS "paidAt",
                created_at AS "createdAt",
                updated_at AS "updatedAt"
        `;

        const { rows } = await client.query(query, values);

        await client.query("COMMIT");
        transactionStarted = false;

        return rows[0] || null;
    } catch (error) {
        if (transactionStarted) {
            await client.query("ROLLBACK");
        }

        throw error;
    } finally {
        client.release();
    }
}



export async function markChargeAsPaid(userId, chargeId) {
    const query = `
        UPDATE charges
        SET
            status = 'paid',
            paid_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
          AND user_id = $2
          AND status = 'pending'
        RETURNING
            id,
            payer_name AS "payerName",
            payer_tax_id AS "payerTaxId",
            description,
            amount,
            due_date AS "dueDate",
            status,
            paid_at AS "paidAt",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
    `;

    const { rows } = await pool.query(query, [chargeId, userId]);

    return rows[0] || null;
}

export async function cancelCharge(userId, chargeId) {
    const query = `
        UPDATE charges
        SET
            status = 'cancelled',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
          AND user_id = $2
          AND status = 'pending'
        RETURNING
            id,
            payer_name AS "payerName",
            payer_tax_id AS "payerTaxId",
            description,
            amount,
            due_date AS "dueDate",
            status,
            paid_at AS "paidAt",
            created_at AS "createdAt",
            updated_at AS "updatedAt"
    `;

    const { rows } = await pool.query(query, [chargeId, userId]);

    return rows[0] || null;
}

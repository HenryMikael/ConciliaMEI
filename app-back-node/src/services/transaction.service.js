import { randomUUID } from "node:crypto";
import pool from "../config/database.js";
import { findBankAccount } from "./bank-account.service.js";

export async function createTransaction(userId, data) {
    // Verifica se a conta pertence ao usuário
    const account = await findBankAccount(
        userId,
        data.bankAccountId
    );

    if (!account) {
        const error = new Error("Bank account not found.");
        error.statusCode = 404;
        throw error;
    }

    const id = randomUUID();

    await pool.query(
        `INSERT INTO transactions (
            id,
            user_id,
            bank_account_id,
            external_id,
            amount,
            type,
            description,
            counterparty_name,
            counterparty_tax_id,
            reference_code,
            transaction_date
        ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11
        )`,
        [
            id,
            userId,
            data.bankAccountId,
            data.externalId || null,
            data.amount,
            data.type,
            data.description || null,
            data.counterpartyName || null,
            data.counterpartyTaxId || null,
            data.referenceCode || null,
            data.transactionDate,
        ]
    );

    return {
        id,
        userId,
        ...data,
    };
}

export async function listTransactions(userId, filters) {
    const conditions = ["t.user_id = $1"];
    const params = [userId];

    if (filters.search) {
        params.push(`%${filters.search}%`);
        conditions.push(
            `(t.description ILIKE $${params.length}
          OR t.counterparty_name ILIKE $${params.length})`
        );
    }

    if (filters.bankAccountId) {
        params.push(filters.bankAccountId);
        conditions.push(`t.bank_account_id = $${params.length}`);
    }

    if (filters.type) {
        params.push(filters.type);
        conditions.push(`t.type = $${params.length}`);
    }

    if (filters.startDate) {
        params.push(filters.startDate);
        conditions.push(`t.transaction_date >= $${params.length}`);
    }

    if (filters.endDate) {
        params.push(filters.endDate);
        conditions.push(
            `t.transaction_date < ($${params.length}::date + INTERVAL '1 day')`
        );
    }

    const whereClause = conditions.join(" AND ");

    // Total de registros com os filtros aplicados
    const { rows: countRows } = await pool.query(
        `SELECT COUNT(*) AS total
        FROM transactions t
        WHERE ${whereClause}

        AND (
            t.external_id IS NOT NULL

            OR NOT EXISTS (
                SELECT 1
                FROM transaction_reconciliations r
                WHERE r.manual_transaction_id = t.id
            )
        )`,
        params
    );

    const total = Number(countRows[0].total);

    const page = Number.isInteger(filters.page) && filters.page > 0
        ? filters.page
        : 1;

    const limit = Number.isInteger(filters.limit) && filters.limit > 0
        ? filters.limit
        : 20;

    const offset = (page - 1) * limit;

    // Busca os registros da página atual

    // Busca os registros da página atual
    const { rows } = await pool.query(
        `SELECT
            t.id,
            t.external_id AS "externalId",
            t.bank_account_id AS "bankAccountId",
            t.amount,
            t.type,
            t.description,
            t.counterparty_name AS "counterpartyName",
            t.counterparty_tax_id AS "counterpartyTaxId",
            t.reference_code AS "referenceCode",
            t.transaction_date AS "transactionDate",
            t.created_at AS "createdAt",
            t.category_id AS "categoryId",
            c.name AS "categoryName",

            COALESCE(
                (
                    SELECT json_agg(
                        json_build_object(
                            'id', other.id,
                            'description', other.description,
                            'amount', other.amount,
                            'type', other.type,
                            'transactionDate', other.transaction_date,
                            'status', d.status
                        )
                    )
                    FROM transaction_duplicate_candidates d
                    JOIN transactions other
                        ON other.id = CASE
                            WHEN d.transaction_id = t.id
                            THEN d.possible_duplicate_id
                            ELSE d.transaction_id
                        END
                        AND other.user_id = t.user_id
                    WHERE d.user_id = t.user_id
                      AND (
                          d.transaction_id = t.id
                          OR d.possible_duplicate_id = t.id
                      )
                      AND d.status = 'pending'
                ),
                '[]'::json
            ) AS "possibleDuplicates"

        FROM transactions t

        LEFT JOIN categories c
            ON c.id = t.category_id
            AND c.user_id = t.user_id

        WHERE ${whereClause}

        AND (
            t.external_id IS NOT NULL

            OR NOT EXISTS (
                SELECT 1
                FROM transaction_reconciliations r
                WHERE r.manual_transaction_id = t.id
            )
        )
        ORDER BY t.transaction_date DESC
        LIMIT $${params.length + 1}
        OFFSET $${params.length + 2}`,
        [...params, limit, offset],
    );


    return {
        items: rows,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}

export async function updateTransactionCategory(userId, transactionId, categoryId) {
    // Verifica se a transação pertence ao usuário
    const { rows: transactionRows } = await pool.query(
        `SELECT id, type
         FROM transactions
         WHERE id = $1 AND user_id = $2`,
        [transactionId, userId]
    );

    if (transactionRows.length === 0) {
        const error = new Error("Transaction not found.");
        error.statusCode = 404;
        throw error;
    }

    const transaction = transactionRows[0];

    // Verifica se a categoria pertence ao usuário e tem o mesmo tipo
    if (categoryId !== null) {
        const { rows: categoryRows } = await pool.query(
            `SELECT id
             FROM categories
             WHERE id = $1
               AND user_id = $2
               AND type = $3`,
            [categoryId, userId, transaction.type]
        );

        if (categoryRows.length === 0) {
            const error = new Error(
                "Category not found or does not match transaction type."
            );
            error.statusCode = 400;
            throw error;
        }
    }

    const { rows } = await pool.query(
        `UPDATE transactions
         SET category_id = $1
         WHERE id = $2 AND user_id = $3
         RETURNING id, category_id AS "categoryId"`,
        [categoryId, transactionId, userId]
    );

    return rows[0];
}


export async function deleteAllTransactions(userId) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Remove os vínculos de conciliação do usuário.
        await client.query(
            `DELETE FROM transaction_reconciliations
             WHERE user_id = $1`,
            [userId]
        );

        // Remove os vínculos entre movimentações e cobranças.
        await client.query(
            `DELETE FROM charge_transactions
             WHERE user_id = $1`,
            [userId]
        );

        // Remove todas as movimentações do usuário.
        const { rowCount } = await client.query(
            `DELETE FROM transactions
             WHERE user_id = $1`,
            [userId]
        );

        await client.query("COMMIT");

        return {
            deletedCount: rowCount,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

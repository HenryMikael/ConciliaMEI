import { randomUUID } from "node:crypto";
import pool from "../config/database.js";

export async function linkTransactionToCharge(
    userId,
    chargeId,
    transactionId,
    amount
) {
    const query = `
        INSERT INTO charge_transactions (
            id,
            user_id,
            charge_id,
            transaction_id,
            amount
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
            id,
            charge_id AS "chargeId",
            transaction_id AS "transactionId",
            amount,
            created_at AS "createdAt"
    `;

    const values = [
        randomUUID(),
        userId,
        chargeId,
        transactionId,
        amount,
    ];

    const { rows } = await pool.query(query, values);

    return rows[0];
}

export async function listChargeTransactions(userId, chargeId) {
    const summaryQuery = `
        SELECT
            c.amount AS "chargeAmount",
            COALESCE(SUM(ct.amount), 0) AS "linkedAmount",
            c.amount - COALESCE(SUM(ct.amount), 0) AS "remainingAmount",
            c.status
        FROM charges c
        LEFT JOIN charge_transactions ct
            ON ct.charge_id = c.id
           AND ct.user_id = c.user_id
        WHERE c.id = $1
          AND c.user_id = $2
        GROUP BY c.id
    `;

    const { rows: summaryRows } = await pool.query(
        summaryQuery,
        [chargeId, userId]
    );

    if (summaryRows.length === 0) {
        return null;
    }

    const transactionsQuery = `
        SELECT
            ct.id,
            ct.amount AS "linkedAmount",
            ct.created_at AS "createdAt",
            t.id AS "transactionId",
            t.amount AS "transactionAmount",
            t.description,
            t.counterparty_name AS "counterpartyName",
            t.transaction_date AS "transactionDate",
            t.reference_code AS "referenceCode"
        FROM charge_transactions ct
        INNER JOIN transactions t
            ON t.id = ct.transaction_id
           AND t.user_id = ct.user_id
        WHERE ct.charge_id = $1
          AND ct.user_id = $2
        ORDER BY ct.created_at DESC
    `;

    const { rows } = await pool.query(
        transactionsQuery,
        [chargeId, userId]
    );

    return {
        summary: summaryRows[0],
        transactions: rows,
    };
}

export async function unlinkTransactionFromCharge(
    userId,
    chargeId,
    linkId
) {
    const query = `
        DELETE FROM charge_transactions
        WHERE id = $1
          AND charge_id = $2
          AND user_id = $3
        RETURNING
            id,
            charge_id AS "chargeId",
            transaction_id AS "transactionId",
            amount
    `;

    const { rows } = await pool.query(
        query,
        [linkId, chargeId, userId]
    );

    return rows[0] || null;
}

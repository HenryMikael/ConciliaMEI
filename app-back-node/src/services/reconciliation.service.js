import pool from "../config/database.js";

export async function listReconciliationSuggestions(userId) {
    const { rows } = await pool.query(
        `SELECT
            manual.id AS "manualId",
            manual.bank_account_id AS "bankAccountId",
            manual.amount AS "manualAmount",
            manual.type AS "manualType",
            manual.description AS "manualDescription",
            manual.transaction_date AS "manualDate",

            bank.id AS "bankId",
            bank.amount AS "bankAmount",
            bank.type AS "bankType",
            bank.description AS "bankDescription",
            bank.transaction_date AS "bankDate",

            ABS(
                EXTRACT(
                    EPOCH FROM (
                        manual.transaction_date - bank.transaction_date
                    )
                ) / 86400
            ) AS "daysDifference",

            ABS(manual.amount - bank.amount) AS "amountDifference"

        FROM transactions manual

        INNER JOIN transactions bank
            ON bank.user_id = manual.user_id
            AND bank.bank_account_id = manual.bank_account_id
            AND bank.type = manual.type
            AND manual.id <> bank.id

        WHERE manual.user_id = $1
            AND manual.external_id IS NULL
            AND bank.external_id IS NOT NULL

            AND NOT EXISTS (
                SELECT 1
                FROM transaction_reconciliations reconciliation
                WHERE reconciliation.manual_transaction_id = manual.id
            )

            AND NOT EXISTS (
                SELECT 1
                FROM transaction_reconciliations reconciliation
                WHERE reconciliation.bank_transaction_id = bank.id
            )

            AND ABS(
                EXTRACT(
                    EPOCH FROM (
                        manual.transaction_date - bank.transaction_date
                    )
                ) / 86400
            ) <= 3

            AND ABS(manual.amount - bank.amount) <= 0.01

        ORDER BY
            ABS(manual.amount - bank.amount),
            "daysDifference" ASC`,
        [userId]
    );

    return rows.map((row) => {
        const daysDifference = Number(row.daysDifference);

        const confidence = Math.max(
            0,
            100 - daysDifference * 10
        );

        return {
            ...row,
            confidence,
        };
    });
}
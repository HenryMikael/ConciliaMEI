import pool from "../config/database.js";

import { randomUUID } from "node:crypto";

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

            AND NOT EXISTS (
                SELECT 1
                FROM reconciliation_rejections rejection
                WHERE rejection.user_id = manual.user_id
                    AND rejection.manual_transaction_id = manual.id
                    AND rejection.bank_transaction_id = bank.id
            )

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

export async function confirmReconciliation(
    userId,
    manualTransactionId,
    bankTransactionId
) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Busca as duas movimentações e bloqueia os registros
        // durante a confirmação.
        const { rows } = await client.query(
            `SELECT
                manual.id AS "manualId",
                manual.bank_account_id AS "manualAccountId",
                manual.amount AS "manualAmount",
                manual.type AS "manualType",
                manual.transaction_date AS "manualDate",
                manual.external_id AS "manualExternalId",

                bank.id AS "bankId",
                bank.bank_account_id AS "bankAccountId",
                bank.amount AS "bankAmount",
                bank.type AS "bankType",
                bank.transaction_date AS "bankDate",
                bank.external_id AS "bankExternalId"

            FROM transactions manual

            INNER JOIN transactions bank
                ON bank.user_id = manual.user_id

            WHERE manual.id = $1
                AND bank.id = $2
                AND manual.user_id = $3
                AND manual.external_id IS NULL
                AND bank.external_id IS NOT NULL

            FOR UPDATE OF manual, bank`,
            [manualTransactionId, bankTransactionId, userId]
        );

        if (rows.length === 0) {
            const error = new Error("Movimentações inválidas para conciliação.");
            error.statusCode = 400;
            throw error;
        }

        const [row] = rows;

        const daysDifference = Math.abs(
            new Date(row.manualDate).getTime() -
            new Date(row.bankDate).getTime()
        ) / (1000 * 60 * 60 * 24);

        const amountDifference = Math.abs(
            Number(row.manualAmount) - Number(row.bankAmount)
        );

        if (
            row.manualAccountId !== row.bankAccountId ||
            row.manualType !== row.bankType ||
            amountDifference > 0.01 ||
            daysDifference > 3
        ) {
            const error = new Error("As movimentações não atendem aos critérios de conciliação.");
            error.statusCode = 400;
            throw error;
        }

        const { rows: existing } = await client.query(
            `SELECT id
            FROM transaction_reconciliations
            WHERE manual_transaction_id IN ($1, $2)
                OR bank_transaction_id IN ($1, $2)
            LIMIT 1`,
            [manualTransactionId, bankTransactionId]
        );

        if (existing.length > 0) {
            const error = new Error("Uma das movimentações já foi conciliada.");
            error.statusCode = 409;
            throw error;
        }

        const { rows: reconciliation } = await client.query(
            `INSERT INTO transaction_reconciliations (
                id,
                user_id,
                manual_transaction_id,
                bank_transaction_id
            )
            VALUES ($1, $2, $3, $4)
            RETURNING *`,
            [
                randomUUID(),
                userId,
                manualTransactionId,
                bankTransactionId,
            ]
        );

        await client.query("COMMIT");

        return reconciliation[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function listReconciledTransactions(userId) {
    const { rows } = await pool.query(
        `SELECT
            reconciliation.id AS "reconciliationId",

            manual.id AS "manualId",
            manual.amount AS "manualAmount",
            manual.type AS "manualType",
            manual.description AS "manualDescription",
            manual.transaction_date AS "manualDate",

            bank.id AS "bankId",
            bank.amount AS "bankAmount",
            bank.type AS "bankType",
            bank.description AS "bankDescription",
            bank.transaction_date AS "bankDate",

            manual.bank_account_id AS "bankAccountId"

        FROM transaction_reconciliations reconciliation

        INNER JOIN transactions manual
            ON manual.id = reconciliation.manual_transaction_id

        INNER JOIN transactions bank
            ON bank.id = reconciliation.bank_transaction_id

        WHERE reconciliation.user_id = $1

        ORDER BY manual.transaction_date DESC`,
        [userId]
    );

    return rows;
}

export async function listUnreconciledTransactions(userId) {
    const { rows } = await pool.query(
        `SELECT
            transaction.id,
            transaction.bank_account_id AS "bankAccountId",
            transaction.amount,
            transaction.type,
            transaction.description,
            transaction.external_id AS "externalId",
            transaction.transaction_date AS "transactionDate"

        FROM transactions transaction

        WHERE transaction.user_id = $1

            AND NOT EXISTS (
                SELECT 1
                FROM transaction_reconciliations reconciliation
                WHERE reconciliation.manual_transaction_id = transaction.id
                    OR reconciliation.bank_transaction_id = transaction.id
            )

        ORDER BY transaction.transaction_date DESC`,
        [userId]
    );

    return rows;
}

export async function undoReconciliation(userId, reconciliationId) {
    const { rowCount } = await pool.query(
        `DELETE FROM transaction_reconciliations
        WHERE id = $1
            AND user_id = $2`,
        [reconciliationId, userId]
    );

    if (rowCount === 0) {
        const error = new Error("Conciliação não encontrada.");
        error.statusCode = 404;
        throw error;
    }

    return {
        message: "Conciliação desfeita com sucesso.",
    };
}

export async function rejectReconciliation(
    userId,
    manualTransactionId,
    bankTransactionId
) {
    const { rows } = await pool.query(
        `INSERT INTO reconciliation_rejections (
            id,
            user_id,
            manual_transaction_id,
            bank_transaction_id
        )
        SELECT $1, $2, manual.id, bank.id
        FROM transactions manual
        INNER JOIN transactions bank
            ON bank.id = $4
            AND bank.user_id = manual.user_id
        WHERE manual.id = $3
            AND manual.user_id = $2
            AND manual.external_id IS NULL
            AND bank.external_id IS NOT NULL
            AND manual.bank_account_id = bank.bank_account_id
            AND manual.type = bank.type
            AND ABS(manual.amount - bank.amount) <= 0.01
            AND ABS(
                EXTRACT(EPOCH FROM (
                    manual.transaction_date - bank.transaction_date
                )) / 86400
            ) <= 3
            AND NOT EXISTS (
                SELECT 1
                FROM transaction_reconciliations r
                WHERE r.manual_transaction_id = manual.id
                    OR r.bank_transaction_id = manual.id
                    OR r.manual_transaction_id = bank.id
                    OR r.bank_transaction_id = bank.id
            )
        ON CONFLICT (
            user_id,
            manual_transaction_id,
            bank_transaction_id
        ) DO NOTHING
        RETURNING id`,
        [
            randomUUID(),
            userId,
            manualTransactionId,
            bankTransactionId,
        ]
    );

    if (rows.length === 0) {
        const error = new Error(
            "Não foi possível rejeitar essa sugestão. Verifique as movimentações."
        );
        error.statusCode = 400;
        throw error;
    }

    return { message: "Sugestão rejeitada com sucesso." };
}
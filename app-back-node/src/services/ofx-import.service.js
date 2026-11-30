import { randomUUID } from "node:crypto";
import pool from "../config/database.js";
import { findBankAccount } from "./bank-account.service.js";
import { parseOFX } from "./ofx.service.js";

export async function importOFX(userId, bankAccountId, fileContent) {
    const account = await findBankAccount(userId, bankAccountId);

    if (!account) {
        throw new Error("Conta bancária não encontrada.");
    }

    const transactions = parseOFX(fileContent);

    if (transactions.length === 0) {
        throw new Error("O arquivo OFX não contém movimentações.");
    }

    const client = await pool.connect();

    let imported = 0;
    let duplicates = 0;

    try {
        await client.query("BEGIN");

        for (const transaction of transactions) {
            if (
                !Number.isFinite(transaction.amount) ||
                transaction.amount === 0 ||
                !transaction.transactionDate ||
                !transaction.type
            ) {
                throw new Error("O arquivo contém uma movimentação inválida.");
            }

            const result = await client.query(
                `INSERT INTO transactions (
                    id,
                    user_id,
                    bank_account_id,
                    external_id,
                    amount,
                    type,
                    description,
                    counterparty_name,
                    transaction_date
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                ON CONFLICT (bank_account_id, external_id)
                WHERE external_id IS NOT NULL
                DO NOTHING
                RETURNING id`,
                [
                    randomUUID(),
                    userId,
                    bankAccountId,
                    transaction.externalId,
                    Math.abs(transaction.amount),
                    transaction.type,
                    transaction.description,
                    transaction.counterpartyName,
                    transaction.transactionDate,
                ]
            );

            if (result.rowCount > 0) {
                imported++;
            } else {
                duplicates++;
            }
        }

        await client.query("COMMIT");

        return {
            total: transactions.length,
            imported,
            duplicates,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

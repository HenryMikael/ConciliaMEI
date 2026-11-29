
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

    // Valida o valor
    if (!Number.isFinite(Number(data.amount)) || Number(data.amount) <= 0) {
        const error = new Error("Invalid transaction amount.");
        error.statusCode = 400;
        throw error;
    }

    // Valida o tipo
    if (!["income", "expense"].includes(data.type)) {
        const error = new Error("Invalid transaction type.");
        error.statusCode = 400;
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
         WHERE ${whereClause}`,
        params
    );

    const total = Number(countRows[0].total);

    const offset = (filters.page - 1) * filters.limit;

    // Busca os registros da página atual
    const { rows } = await pool.query(
        `SELECT
            t.id,
            t.bank_account_id AS "bankAccountId",
            t.amount,
            t.type,
            t.description,
            t.counterparty_name AS "counterpartyName",
            t.counterparty_tax_id AS "counterpartyTaxId",
            t.reference_code AS "referenceCode",
            t.transaction_date AS "transactionDate",
            t.created_at AS "createdAt"
         FROM transactions t
         WHERE ${whereClause}
         ORDER BY t.transaction_date DESC
         LIMIT $${params.length + 1}
         OFFSET $${params.length + 2}`,
        [...params, filters.limit, offset]
    );

    return {
        items: rows,
        pagination: {
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: Math.ceil(total / filters.limit),
        },
    };
}

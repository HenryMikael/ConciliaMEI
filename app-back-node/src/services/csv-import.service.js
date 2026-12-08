import { createHash, randomUUID } from "node:crypto";
import pool from "../config/database.js";
import { findBankAccount } from "./bank-account.service.js";
import {
    findPossibleDuplicates,
    registerPossibleDuplicates,
} from "./transaction-duplicate.service.js";

function invalidCsv(message) {
    const error = new Error(message);
    error.statusCode = 400;
    return error;
}

function detectDelimiter(line) {
    const candidates = [";", ",", "\t"];
    let selected = ";";
    let highestCount = -1;

    for (const delimiter of candidates) {
        let count = 0;
        let quoted = false;

        for (let index = 0; index < line.length; index++) {
            if (line[index] === '"') {
                if (quoted && line[index + 1] === '"') {
                    index++;
                } else {
                    quoted = !quoted;
                }
            } else if (!quoted && line[index] === delimiter) {
                count++;
            }
        }

        if (count > highestCount) {
            highestCount = count;
            selected = delimiter;
        }
    }

    return selected;
}

export function parseCsvRows(content) {
    const normalized = String(content || "").replace(/^\uFEFF/, "");
    if (!normalized.trim()) {
        throw invalidCsv("O arquivo CSV está vazio.");
    }

    const firstLine = normalized.split(/\r?\n/, 1)[0];
    const delimiter = detectDelimiter(firstLine);
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    for (let index = 0; index < normalized.length; index++) {
        const character = normalized[index];

        if (character === '"') {
            if (quoted && normalized[index + 1] === '"') {
                field += '"';
                index++;
            } else {
                quoted = !quoted;
            }
            continue;
        }

        if (!quoted && character === delimiter) {
            row.push(field);
            field = "";
            continue;
        }

        if (!quoted && (character === "\n" || character === "\r")) {
            if (character === "\r" && normalized[index + 1] === "\n") index++;
            row.push(field);
            if (row.some((value) => value.trim() !== "")) rows.push(row);
            row = [];
            field = "";
            continue;
        }

        field += character;
    }

    if (quoted) {
        throw invalidCsv("O arquivo CSV possui aspas não fechadas.");
    }

    row.push(field);
    if (row.some((value) => value.trim() !== "")) rows.push(row);

    if (rows.length > 5001) {
        throw invalidCsv("O arquivo CSV pode conter no máximo 5.000 movimentações por importação.");
    }

    return rows;
}

function normalizeHeader(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function parseDate(value) {
    const input = String(value || "").trim();
    let year;
    let month;
    let day;

    if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
        [year, month, day] = input.split("-").map(Number);
    } else {
        const match = input.match(/^(\d{2})[/. -](\d{2})[/. -](\d{4})$/);
        if (!match) return null;
        [, day, month, year] = match.map(Number);
    }

    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) return null;

    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}T12:00:00.000Z`;
}

function parseAmount(value) {
    let input = String(value || "").trim().replace(/R\$/gi, "").replace(/\s/g, "");
    const negativeByParentheses = input.startsWith("(") && input.endsWith(")");
    input = input.replace(/[()]/g, "");

    if (input.includes(",") && input.includes(".")) {
        if (input.lastIndexOf(",") > input.lastIndexOf(".")) {
            input = input.replace(/\./g, "").replace(",", ".");
        } else {
            input = input.replace(/,/g, "");
        }
    } else if (input.includes(",")) {
        input = input.replace(",", ".");
    }

    const amount = Number(input);
    if (!Number.isFinite(amount)) return null;
    return negativeByParentheses ? -Math.abs(amount) : amount;
}

function mapType(value, amount) {
    const normalized = normalizeHeader(value);

    if (["receita", "entrada", "credito", "credit", "income"].includes(normalized)) {
        return "income";
    }
    if (["despesa", "saida", "debito", "debit", "expense"].includes(normalized)) {
        return "expense";
    }
    if (!normalized) return amount < 0 ? "expense" : "income";
    return null;
}

const HEADER_ALIASES = {
    date: ["data", "date", "datadamovimentacao", "datamovimentacao", "dt"],
    description: ["descricao", "historico", "memo", "description", "detalhe"],
    amount: ["valor", "amount", "valordamovimentacao", "montante"],
    type: ["tipo", "type", "natureza"],
    externalId: ["identificador", "id", "fitid", "documento", "referencia", "reference"],
    counterparty: ["favorecido", "contraparte", "beneficiario", "nome"],
};

function findColumn(headers, aliases) {
    return headers.findIndex((header) => aliases.includes(header));
}

export function normalizeCsvTransactions(content, bankAccountId) {
    const rows = parseCsvRows(content);
    const headers = rows[0].map(normalizeHeader);
    const columns = Object.fromEntries(
        Object.entries(HEADER_ALIASES).map(([key, aliases]) => [key, findColumn(headers, aliases)])
    );

    for (const required of ["date", "description", "amount"]) {
        if (columns[required] < 0) {
            throw invalidCsv("CSV inválido. Use as colunas obrigatórias: data, descricao e valor.");
        }
    }

    const occurrences = new Map();

    return rows.slice(1).map((row, index) => {
        const lineNumber = index + 2;
        const rawDate = row[columns.date];
        const rawDescription = row[columns.description]?.trim();
        const signedAmount = parseAmount(row[columns.amount]);
        const transactionDate = parseDate(rawDate);
        const type = mapType(columns.type >= 0 ? row[columns.type] : "", signedAmount);

        if (!transactionDate || !rawDescription || !rawDescription.length || rawDescription.length > 255) {
            throw invalidCsv(`Dados inválidos na linha ${lineNumber}: confira a data e a descrição.`);
        }
        if (signedAmount === null || signedAmount === 0) {
            throw invalidCsv(`Valor inválido na linha ${lineNumber}.`);
        }
        if (!type) {
            throw invalidCsv(`Tipo inválido na linha ${lineNumber}. Use receita ou despesa.`);
        }

        const amount = Math.abs(signedAmount);
        const counterparty = columns.counterparty >= 0
            ? String(row[columns.counterparty] || "").trim().slice(0, 255)
            : null;
        const externalReference = columns.externalId >= 0
            ? String(row[columns.externalId] || "").trim()
            : "";

        const fingerprintBase = [
            bankAccountId,
            transactionDate.slice(0, 10),
            type,
            amount.toFixed(2),
            rawDescription,
            counterparty || "",
            externalReference,
        ].join("|");
        const fingerprint = createHash("sha256").update(fingerprintBase).digest("hex");
        const occurrence = (occurrences.get(fingerprint) || 0) + 1;
        occurrences.set(fingerprint, occurrence);

        return {
            externalId: externalReference
                ? externalReference.slice(0, 255)
                : `CSV-${fingerprint}-${occurrence}`,
            amount,
            type,
            description: rawDescription,
            counterpartyName: counterparty || null,
            transactionDate,
        };
    });
}

export async function importCSV(userId, bankAccountId, fileContent) {
    const account = await findBankAccount(userId, bankAccountId);
    if (!account) {
        const error = new Error("Conta bancária não encontrada.");
        error.statusCode = 404;
        throw error;
    }

    const transactions = normalizeCsvTransactions(fileContent, bankAccountId);
    if (transactions.length === 0) {
        throw invalidCsv("O arquivo CSV não contém movimentações.");
    }

    const client = await pool.connect();
    let imported = 0;
    let duplicates = 0;
    let possibleDuplicates = 0;

    try {
        await client.query("BEGIN");


        for (const transaction of transactions) {
            const transactionId = randomUUID();

            const result = await client.query(
                `INSERT INTO transactions (
            id, user_id, bank_account_id, external_id, amount, type,
            description, counterparty_name, transaction_date
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (bank_account_id, external_id)
        WHERE external_id IS NOT NULL
        DO NOTHING
        RETURNING id`,
                [
                    transactionId,
                    userId,
                    bankAccountId,
                    transaction.externalId,
                    transaction.amount,
                    transaction.type,
                    transaction.description,
                    transaction.counterpartyName,
                    transaction.transactionDate,
                ]
            );

            if (result.rowCount > 0) {
                imported++;

                const possibleMatches = await findPossibleDuplicates(
                    client,
                    userId,
                    bankAccountId,
                    {
                        ...transaction,
                        id: transactionId,
                    }
                );

                possibleDuplicates += await registerPossibleDuplicates(
                    client,
                    userId,
                    transactionId,
                    possibleMatches
                );
            } else {
                duplicates++;
            }
        }


        await client.query("COMMIT");
        return {
            total: transactions.length,
            imported,
            duplicates,
            possibleDuplicates,
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

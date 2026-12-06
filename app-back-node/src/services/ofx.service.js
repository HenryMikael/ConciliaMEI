
import { parseStrict } from "ofx-js";

export function parseOFX(fileContent) {
    try {
        const result = parseStrict(fileContent);

        const statement = result?.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS;

        if (!statement) {
            throw new Error("Não foi possível encontrar as movimentações no arquivo OFX.");
        }

        const transactionsData = statement.BANKTRANLIST?.STMTTRN ?? [];

        const transactions = Array.isArray(transactionsData)
            ? transactionsData
            : [transactionsData];

        return transactions.map((transaction) => ({
            externalId: transaction.FITID ?? null,
            amount: Number(transaction.TRNAMT),
            type: Number(transaction.TRNAMT) >= 0 ? "income" : "expense",
            description: transaction.MEMO || transaction.NAME || "Movimentação importada",
            counterpartyName: transaction.NAME ?? null,
            transactionDate: formatOFXDate(transaction.DTPOSTED),
        }));
    } catch (error) {
        throw new Error(`Erro ao interpretar arquivo OFX: ${error.message}`);
    }
}

function formatOFXDate(date) {
    if (!date) {
        throw new Error("Movimentação sem data.");
    }

    const value = String(date).slice(0, 8);

    return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}T12:00:00.000Z`;
}

import test from "node:test";
import assert from "node:assert/strict";
import { normalizeCsvTransactions, parseCsvRows } from "../src/services/csv-import.service.js";

const accountId = "b0d8a3f1-7a2b-4c8a-9a12-123456789abc";

test("interpreta CSV separado por ponto e vírgula e mantém texto entre aspas", () => {
    const rows = parseCsvRows('data;descricao;valor\r\n07/12/2026;"Venda; balcão";150,50');
    assert.deepEqual(rows, [
        ["data", "descricao", "valor"],
        ["07/12/2026", "Venda; balcão", "150,50"],
    ]);
});

test("normaliza receita com data brasileira e valor decimal", () => {
    const [transaction] = normalizeCsvTransactions(
        "data;descricao;valor;tipo;identificador\n07/12/2026;Venda;1.250,75;receita;ref-01",
        accountId
    );

    assert.equal(transaction.type, "income");
    assert.equal(transaction.amount, 1250.75);
    assert.equal(transaction.transactionDate, "2026-12-07T12:00:00.000Z");
    assert.match(transaction.externalId, /^CSV-[a-f0-9]{64}-1$/);
});

test("infere despesa quando o valor vem negativo e tipo não foi informado", () => {
    const [transaction] = normalizeCsvTransactions(
        "data,descricao,valor\n2026-12-07,Pagamento,-89.90",
        accountId
    );

    assert.equal(transaction.type, "expense");
    assert.equal(transaction.amount, 89.9);
});

test("gera identificadores estáveis para evitar duplicatas em reimportações", () => {
    const csv = "data;descricao;valor\n07/12/2026;Tarifa;10,00";
    const first = normalizeCsvTransactions(csv, accountId);
    const second = normalizeCsvTransactions(csv, accountId);

    assert.equal(first[0].externalId, second[0].externalId);
});

test("rejeita arquivo sem as colunas obrigatórias", () => {
    assert.throws(
        () => normalizeCsvTransactions("nome;total\nLoja;10,00", accountId),
        /colunas obrigatórias/
    );
});

test("rejeita data inválida com número da linha", () => {
    assert.throws(
        () => normalizeCsvTransactions("data;descricao;valor\n31/02/2026;Venda;10,00", accountId),
        /linha 2/
    );
});

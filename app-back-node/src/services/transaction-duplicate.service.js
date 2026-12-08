function normalizeText(value) {
    return String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

export async function findPossibleDuplicates(
    client,
    userId,
    bankAccountId,
    transaction
) {
    const transactionDate = transaction.transactionDate.slice(0, 10);

    const result = await client.query(
        `SELECT
            id,
            description,
            counterparty_name
         FROM transactions
         WHERE user_id = $1
           AND bank_account_id = $2
           AND type = $3
           AND amount = $4
           AND transaction_date >= $5::date
           AND transaction_date < ($5::date + INTERVAL '1 day')
           AND id <> $6`,
        [
            userId,
            bankAccountId,
            transaction.type,
            Math.abs(transaction.amount),
            transactionDate,
            transaction.id,
        ]
    );

    const newDescription = normalizeText(transaction.description);
    const newCounterparty = normalizeText(transaction.counterpartyName);

    return result.rows.filter((existing) => {
        const existingDescription = normalizeText(existing.description);
        const existingCounterparty = normalizeText(
            existing.counterparty_name
        );

        return (
            (newDescription && newDescription === existingDescription) ||
            (newCounterparty && newCounterparty === existingCounterparty)
        );
    });
}

export async function registerPossibleDuplicates(
    client,
    userId,
    transactionId,
    possibleDuplicates
) {
    let registered = 0;

    for (const duplicate of possibleDuplicates) {
        const result = await client.query(
            `INSERT INTO transaction_duplicate_candidates (
                user_id,
                transaction_id,
                possible_duplicate_id
            )
            VALUES ($1, $2, $3)
            ON CONFLICT (transaction_id, possible_duplicate_id)
            DO NOTHING`,
            [userId, transactionId, duplicate.id]
        );

        registered += result.rowCount;
    }

    return registered;
}

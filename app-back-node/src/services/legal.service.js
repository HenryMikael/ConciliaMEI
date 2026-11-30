import { randomUUID } from "node:crypto";
import pool from "../config/database.js";

export const CURRENT_LEGAL_DOCUMENTS = [
    {
        type: "privacy_notice",
        version: "2.0",
        title: "Aviso de Privacidade",
    },
    {
        type: "terms_of_use",
        version: "1.0",
        title: "Termos de Uso",
    },
];

export async function getLegalStatus(userId, executor = pool) {
    const [rows] = await executor.execute(
        `SELECT document_type, document_version, accepted_at
         FROM user_legal_acceptances
         WHERE user_id = ?`,
        [userId]
    );

    const accepted = CURRENT_LEGAL_DOCUMENTS.map((document) => {
        const record = rows.find(
            (row) =>
                row.document_type === document.type &&
                row.document_version === document.version
        );

        return {
            ...document,
            accepted: Boolean(record),
            acceptedAt: record?.accepted_at ?? null,
        };
    });

    const pending = accepted.filter((document) => !document.accepted);

    return {
        allAccepted: pending.length === 0,
        required: CURRENT_LEGAL_DOCUMENTS,
        accepted,
        pending,
    };
}

export async function acceptCurrentLegalDocuments(userId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        for (const document of CURRENT_LEGAL_DOCUMENTS) {
            await connection.execute(
                `INSERT INTO user_legal_acceptances
                    (id, user_id, document_type, document_version)
                 VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    accepted_at = accepted_at`,
                [
                    randomUUID(),
                    userId,
                    document.type,
                    document.version,
                ]
            );
        }

        const status = await getLegalStatus(userId, connection);

        await connection.commit();

        return status;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function saveRegistrationAcceptances(userId, executor) {
    for (const document of CURRENT_LEGAL_DOCUMENTS) {
        await executor.execute(
            `INSERT INTO user_legal_acceptances
                (id, user_id, document_type, document_version)
             VALUES (?, ?, ?, ?)`,
            [
                randomUUID(),
                userId,
                document.type,
                document.version,
            ]
        );
    }
}

import { createHash, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import pool from "../config/database.js";
import authConfig from "../config/auth.js";
import { hashRefreshToken } from "./auth.service.js";

function hashToken(token) {
    return createHash("sha256").update(token).digest("hex");
}

function invalidCredentialsError() {
    const error = new Error("Senha atual incorreta.");
    error.statusCode = 401;
    return error;
}

export async function changeUserPassword(userId, currentPassword, newPassword, currentRefreshToken) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { rows } = await client.query(
            "SELECT password_hash FROM users WHERE id = $1 FOR UPDATE",
            [userId]
        );

        if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
            throw invalidCredentialsError();
        }

        const passwordHash = await bcrypt.hash(newPassword, authConfig.bcryptRounds);
        const currentTokenHash = currentRefreshToken
            ? hashRefreshToken(currentRefreshToken)
            : null;

        await client.query(
            "UPDATE users SET password_hash = $1 WHERE id = $2",
            [passwordHash, userId]
        );

        // Encerra sessões em outros dispositivos e preserva a sessão atual.
        await client.query(
            `UPDATE refresh_tokens
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE user_id = $1
               AND revoked_at IS NULL
               AND ($2::text IS NULL OR token_hash <> $2)`,
            [userId, currentTokenHash]
        );

        await client.query("COMMIT");
        return { message: "Senha alterada com sucesso." };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function createPasswordResetToken(email) {
    const { rows } = await pool.query(
        "SELECT id, name, email FROM users WHERE email = $1 LIMIT 1",
        [email.toLowerCase()]
    );

    const user = rows[0];
    if (!user) return null;

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);

    await pool.query(
        `UPDATE password_reset_tokens
         SET used_at = CURRENT_TIMESTAMP
         WHERE user_id = $1 AND used_at IS NULL`,
        [user.id]
    );

    await pool.query(
        `INSERT INTO password_reset_tokens
            (id, user_id, token_hash, expires_at)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP + INTERVAL '30 minutes')`,
        [randomUUID(), user.id, tokenHash]
    );

    return { token: rawToken, user };
}

export async function invalidatePasswordResetToken(token) {
    await pool.query(
        `UPDATE password_reset_tokens
         SET used_at = CURRENT_TIMESTAMP
         WHERE token_hash = $1 AND used_at IS NULL`,
        [hashToken(token)]
    );
}

export async function resetUserPassword(token, newPassword) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { rows } = await client.query(
            `SELECT id, user_id, expires_at, used_at
             FROM password_reset_tokens
             WHERE token_hash = $1
             FOR UPDATE`,
            [hashToken(token)]
        );

        const resetToken = rows[0];
        if (
            !resetToken ||
            resetToken.used_at ||
            new Date(resetToken.expires_at) <= new Date()
        ) {
            const error = new Error("Link inválido ou expirado. Solicite uma nova recuperação.");
            error.statusCode = 400;
            throw error;
        }

        const passwordHash = await bcrypt.hash(newPassword, authConfig.bcryptRounds);

        await client.query(
            "UPDATE users SET password_hash = $1 WHERE id = $2",
            [passwordHash, resetToken.user_id]
        );

        await client.query(
            `UPDATE password_reset_tokens
             SET used_at = CURRENT_TIMESTAMP
             WHERE user_id = $1 AND used_at IS NULL`,
            [resetToken.user_id]
        );

        // Uma redefinição de senha encerra todas as sessões já abertas.
        await client.query(
            `UPDATE refresh_tokens
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE user_id = $1 AND revoked_at IS NULL`,
            [resetToken.user_id]
        );

        await client.query("COMMIT");
        return { message: "Senha redefinida com sucesso." };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function deleteUserAccount(userId, currentPassword) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const { rows } = await client.query(
            "SELECT password_hash FROM users WHERE id = $1 FOR UPDATE",
            [userId]
        );

        if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
            throw invalidCredentialsError();
        }

        // Exclui primeiro tabelas de relacionamento para respeitar as FKs.
        await client.query("DELETE FROM password_reset_tokens WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM reconciliation_rejections WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM transaction_reconciliations WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM charge_transactions WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM transactions WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM charges WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM categories WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM bank_accounts WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM refresh_tokens WHERE user_id = $1", [userId]);
        await client.query("DELETE FROM users WHERE id = $1", [userId]);

        await client.query("COMMIT");
        return { message: "Conta excluída com sucesso." };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

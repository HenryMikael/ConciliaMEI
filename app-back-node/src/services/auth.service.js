import {
    createHash,
    randomBytes,
    randomUUID,
} from "node:crypto";

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import pool from "../config/database.js";
import authConfig from "../config/auth.js";
import { sendPasswordResetEmail } from "./mail.service.js";
import { getLegalStatus, saveRegistrationAcceptances } from "./legal.service.js";

function publicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
    };
}

function createAccessToken(user) {
    return jwt.sign(
        { email: user.email },
        authConfig.jwtSecret,
        {
            subject: user.id,
            expiresIn: authConfig.accessTokenExpiresIn,
            algorithm: "HS256",
            issuer: "conciliamei-api",
            audience: "conciliamei-client",
        }
    );
}

function createRefreshToken() {
    return randomBytes(64).toString("hex");
}

function hashToken(token) {
    return createHash("sha256").update(token).digest("hex");
}

function refreshExpiration() {
    return new Date(
        Date.now() +
        authConfig.refreshTokenExpiresDays * 24 * 60 * 60 * 1000
    );
}

async function saveRefreshToken(userId, token, executor = pool) {
    await executor.execute(
        `INSERT INTO refresh_tokens
         (id, user_id, token_hash, expires_at)
         VALUES (?, ?, ?, ?)`,
        [randomUUID(), userId, hashToken(token), refreshExpiration()]
    );
}

export async function registerUser({ name, email, password }) {
    const id = randomUUID();
    const passwordHash = await bcrypt.hash(password, authConfig.bcryptRounds);
    const user = { id, name, email };
    const token = createAccessToken(user);
    const refreshToken = createRefreshToken();

    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        await connection.execute(
            `INSERT INTO users (id, name, email, password)
             VALUES (?, ?, ?, ?)`,
            [id, name, email, passwordHash]
        );

        await saveRegistrationAcceptances(id, connection);
        await saveRefreshToken(id, refreshToken, connection);

        await connection.commit();

        return {
            user,
            token,
            refreshToken,
            legalStatus: await getLegalStatus(id),
        };
    } catch (error) {
        await connection.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            const duplicate = new Error("Este e-mail já está cadastrado.");
            duplicate.statusCode = 409;
            throw duplicate;
        }

        throw error;
    } finally {
        connection.release();
    }
}

export async function loginUser({ email, password }) {
    const [rows] = await pool.execute(
        `SELECT id, name, email, password
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password))) {
        const error = new Error("E-mail ou senha incorretos.");
        error.statusCode = 401;
        throw error;
    }

    const safeUser = publicUser(user);
    const token = createAccessToken(safeUser);
    const refreshToken = createRefreshToken();

    await saveRefreshToken(user.id, refreshToken);

    return {
        user: safeUser,
        token,
        refreshToken,
        legalStatus: await getLegalStatus(user.id),
    };
}

export async function findUserById(id) {
    const [rows] = await pool.execute(
        "SELECT id, name, email FROM users WHERE id = ? LIMIT 1",
        [id]
    );

    return rows[0] || null;
}

export async function refreshUserSession(token) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT rt.id AS refresh_id, rt.user_id, rt.expires_at,
                    rt.revoked_at, u.name, u.email
             FROM refresh_tokens rt
             JOIN users u ON u.id = rt.user_id
             WHERE rt.token_hash = ?
             LIMIT 1
             FOR UPDATE`,
            [hashToken(token)]
        );

        const session = rows[0];

        if (
            !session ||
            session.revoked_at ||
            new Date(session.expires_at) <= new Date()
        ) {
            await connection.rollback();
            return null;
        }

        await connection.execute(
            `UPDATE refresh_tokens
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [session.refresh_id]
        );

        const user = {
            id: session.user_id,
            name: session.name,
            email: session.email,
        };

        const newRefreshToken = createRefreshToken();
        await saveRefreshToken(user.id, newRefreshToken, connection);

        await connection.commit();

        return {
            user,
            token: createAccessToken(user),
            refreshToken: newRefreshToken,
        };
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function revokeRefreshToken(token) {
    await pool.execute(
        `UPDATE refresh_tokens
         SET revoked_at = CURRENT_TIMESTAMP
         WHERE token_hash = ? AND revoked_at IS NULL`,
        [hashToken(token)]
    );
}

export async function changeUserPassword(userId, { currentPassword, newPassword }) {
    const [rows] = await pool.execute(
        "SELECT password FROM users WHERE id = ? LIMIT 1",
        [userId]
    );

    const user = rows[0];

    if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
        const error = new Error("Senha atual incorreta.");
        error.statusCode = 401;
        throw error;
    }

    const passwordHash = await bcrypt.hash(newPassword, authConfig.bcryptRounds);

    await pool.execute(
        "UPDATE users SET password = ? WHERE id = ?",
        [passwordHash, userId]
    );

    await pool.execute(
        `UPDATE refresh_tokens
         SET revoked_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND revoked_at IS NULL`,
        [userId]
    );
}

export async function requestPasswordReset({ email }) {
    const [rows] = await pool.execute(
        "SELECT id, name, email FROM users WHERE email = ? LIMIT 1",
        [email]
    );

    const user = rows[0];
    if (!user) return;

    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await pool.execute(
        `UPDATE password_reset_tokens
         SET used_at = CURRENT_TIMESTAMP
         WHERE user_id = ? AND used_at IS NULL`,
        [user.id]
    );

    await pool.execute(
        `INSERT INTO password_reset_tokens
         (id, user_id, token_hash, expires_at)
         VALUES (?, ?, ?, ?)`,
        [randomUUID(), user.id, tokenHash, expiresAt]
    );

    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:5173")
        .split(",")[0]
        .trim()
        .replace(/\/+$/, "");

    const resetUrl =
        `${frontendUrl}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

    await sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
        expiresInMinutes: 30,
    });
}

export async function resetPasswordWithToken({ token, password }) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT id, user_id, expires_at, used_at
             FROM password_reset_tokens
             WHERE token_hash = ?
             LIMIT 1
             FOR UPDATE`,
            [hashToken(token)]
        );

        const reset = rows[0];

        if (
            !reset ||
            reset.used_at ||
            new Date(reset.expires_at) <= new Date()
        ) {
            const error = new Error("Link de recuperação inválido ou expirado.");
            error.statusCode = 400;
            throw error;
        }

        const passwordHash = await bcrypt.hash(password, authConfig.bcryptRounds);

        await connection.execute(
            "UPDATE users SET password = ? WHERE id = ?",
            [passwordHash, reset.user_id]
        );

        await connection.execute(
            `UPDATE password_reset_tokens
             SET used_at = CURRENT_TIMESTAMP
             WHERE user_id = ? AND used_at IS NULL`,
            [reset.user_id]
        );

        await connection.execute(
            `UPDATE refresh_tokens
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE user_id = ? AND revoked_at IS NULL`,
            [reset.user_id]
        );

        await connection.commit();
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function deleteUserAccount(userId, { currentPassword }) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            "SELECT password FROM users WHERE id = ? LIMIT 1 FOR UPDATE",
            [userId]
        );

        const user = rows[0];

        if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
            const error = new Error("Senha atual incorreta.");
            error.statusCode = 401;
            throw error;
        }

        await connection.execute(
            "DELETE FROM password_reset_tokens WHERE user_id = ?",
            [userId]
        );

        await connection.execute(
            "DELETE FROM refresh_tokens WHERE user_id = ?",
            [userId]
        );

        await connection.execute(
            "DELETE FROM users WHERE id = ?",
            [userId]
        );

        await connection.commit();
    } catch (error) {
        await connection.rollback();

        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            const conflict = new Error(
                "Não foi possível excluir a conta porque existem registros vinculados. É necessário tratar esses vínculos antes da exclusão."
            );
            conflict.statusCode = 409;
            throw conflict;
        }

        throw error;
    } finally {
        connection.release();
    }
}

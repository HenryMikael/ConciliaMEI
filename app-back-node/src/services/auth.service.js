
import {
    createHash,
    randomBytes,
    randomUUID,
} from "node:crypto";

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import pool from "../config/database.js";
import authConfig from "../config/auth.js";

export async function registerUser({ name, email, password }) {
    const passwordHash = await bcrypt.hash(
        password,
        authConfig.bcryptRounds
    );

    const userId = randomUUID();

    try {
        await pool.query(
            `INSERT INTO users (id, name, email, password_hash)
             VALUES ($1, $2, $3, $4)`,
            [userId, name, email, passwordHash]
        );

        return { id: userId, name, email };
    } catch (error) {
        if (error.code === "23505") {
            const duplicateError = new Error(
                "This email is already registered."
            );

            duplicateError.statusCode = 409;
            throw duplicateError;
        }

        throw error;
    }
}

export function generateAccessToken(user) {
    return jwt.sign(
        {
            email: user.email,
        },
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

export function generateRefreshToken() {
    return randomBytes(64).toString("hex");
}

export function hashRefreshToken(token) {
    return createHash("sha256")
        .update(token)
        .digest("hex");
}

export async function loginUser({ email, password }) {
    const { rows } = await pool.query(
        `SELECT id, name, email, password_hash
         FROM users
         WHERE email = $1
         LIMIT 1`,
        [email]
    );

    const user = rows[0];

    if (!user) {
        throw new Error("Invalid email or password.");
    }

    const passwordMatches = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!passwordMatches) {
        throw new Error("Invalid email or password.");
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken();

    const tokenHash = hashRefreshToken(refreshToken);

    const expiresAt = new Date(
        Date.now() +
        authConfig.refreshTokenExpiresDays * 24 * 60 * 60 * 1000
    );

    await pool.query(
        `INSERT INTO refresh_tokens
         (id, user_id, token_hash, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [
            randomUUID(),
            user.id,
            tokenHash,
            expiresAt,
        ]
    );

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
        },
        accessToken,
        refreshToken,
    };
}

export async function refreshUserSession(token) {
    const tokenHash = hashRefreshToken(token);
    const connection = await pool.connect();

    try {
        await connection.query("BEGIN");

        const { rows } = await connection.query(
            `SELECT rt.id, rt.user_id, rt.expires_at, rt.revoked_at,
                    u.name, u.email
             FROM refresh_tokens rt
             JOIN users u ON u.id = rt.user_id
             WHERE rt.token_hash = $1
             LIMIT 1
             FOR UPDATE OF rt`,
            [tokenHash]
        );

        const session = rows[0];

        if (
            !session ||
            session.revoked_at ||
            new Date(session.expires_at) <= new Date()
        ) {
            await connection.query("ROLLBACK");
            return null;
        }

        await connection.query(
            `UPDATE refresh_tokens
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE id = $1`,
            [session.id]
        );

        const newRefreshToken = generateRefreshToken();
        const newTokenHash = hashRefreshToken(newRefreshToken);

        const expiresAt = new Date(
            Date.now() +
            authConfig.refreshTokenExpiresDays * 24 * 60 * 60 * 1000
        );

        await connection.query(
            `INSERT INTO refresh_tokens
             (id, user_id, token_hash, expires_at)
             VALUES ($1, $2, $3, $4)`,
            [
                randomUUID(),
                session.user_id,
                newTokenHash,
                expiresAt,
            ]
        );

        await connection.query("COMMIT");

        const user = {
            id: session.user_id,
            name: session.name,
            email: session.email,
        };

        return {
            user,
            accessToken: generateAccessToken(user),
            refreshToken: newRefreshToken,
        };
    } catch (error) {
        await connection.query("ROLLBACK");
        throw error;
    } finally {
        connection.release();
    }
}

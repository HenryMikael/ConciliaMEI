import { randomUUID } from "node:crypto";
import pool from "../config/database.js";

export async function createCategory(userId, data) {
    const id = randomUUID();

    const { rows } = await pool.query(
        `INSERT INTO categories (
            id,
            user_id,
            name,
            type
        ) VALUES ($1, $2, $3, $4)
        RETURNING
            id,
            name,
            type,
            created_at AS "createdAt"`,
        [id, userId, data.name, data.type]
    );

    return rows[0];
}

export async function listCategories(userId) {
    const { rows } = await pool.query(
        `SELECT
            id,
            name,
            type,
            created_at AS "createdAt"
         FROM categories
         WHERE user_id = $1
         ORDER BY type ASC, name ASC`,
        [userId]
    );

    return rows;
}

export async function updateCategory(userId, categoryId, data) {
    const { rows } = await pool.query(
        `UPDATE categories
         SET name = $1
         WHERE id = $2 AND user_id = $3
         RETURNING
            id,
            name,
            type,
            created_at AS "createdAt"`,
        [data.name, categoryId, userId]
    );

    return rows[0] || null;
}

export async function deleteCategory(userId, categoryId) {
    const { rowCount } = await pool.query(
        `DELETE FROM categories
         WHERE id = $1 AND user_id = $2`,
        [categoryId, userId]
    );

    return rowCount > 0;
}

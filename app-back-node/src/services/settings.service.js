
import pool from "../config/database.js";

function createError(message, statusCode = 400) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

const DEFAULT_PREFERENCES = {
    currency: "BRL",
    dateFormat: "dmy",
    defaultPeriod: "month",
    hideValues: false,
};

export async function getUserPreferences(userId) {
    await pool.execute(
        `INSERT IGNORE INTO user_preferences (user_id)
         VALUES (?)`,
        [userId]
    );

    const [rows] = await pool.execute(
        `SELECT
            currency,
            date_format AS dateFormat,
            default_period AS defaultPeriod,
            hide_values AS hideValues
         FROM user_preferences
         WHERE user_id = ?
         LIMIT 1`,
        [userId]
    );

    if (!rows[0]) {
        return DEFAULT_PREFERENCES;
    }

    return {
        ...rows[0],
        hideValues: Boolean(rows[0].hideValues),
    };
}

export async function saveUserPreferences(userId, data) {
    const currency = data.currency ?? "BRL";
    const dateFormat = data.dateFormat ?? "dmy";
    const defaultPeriod = data.defaultPeriod ?? "month";
    const hideValues = Boolean(data.hideValues);

    if (currency !== "BRL") {
        throw createError("Moeda não suportada.");
    }

    if (!["dmy"].includes(dateFormat)) {
        throw createError("Formato de data inválido.");
    }

    if (!["month", "30d", "90d"].includes(defaultPeriod)) {
        throw createError("Período padrão inválido.");
    }

    await pool.execute(
        `INSERT INTO user_preferences
            (user_id, currency, date_format, default_period, hide_values)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            currency = VALUES(currency),
            date_format = VALUES(date_format),
            default_period = VALUES(default_period),
            hide_values = VALUES(hide_values)`,
        [userId, currency, dateFormat, defaultPeriod, hideValues]
    );

    return {
        currency,
        dateFormat,
        defaultPeriod,
        hideValues,
    };
}

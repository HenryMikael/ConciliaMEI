import { randomUUID } from "node:crypto";
import pool from "../config/database.js";

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

const chargeSelect = `
  SELECT
    id,
    payer_name AS payerName,
    payer_tax_id AS payerTaxId,
    description,
    expected_amount AS expectedAmount,
    DATE_FORMAT(due_date, '%Y-%m-%d') AS dueDate,
    status,
    paid_at AS paidAt,
    created_at AS createdAt,
    updated_at AS updatedAt,
    (status = 'pending' AND due_date < CURRENT_DATE) AS isOverdue
  FROM charges
`;

export async function createCharge(userId, data) {
  const id = randomUUID();

  await pool.execute(
    `INSERT INTO charges (
      id,
      user_id,
      payer_name,
      payer_tax_id,
      description,
      expected_amount,
      due_date,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      id,
      userId,
      data.payerName,
      data.payerTaxId || null,
      data.description,
      data.expectedAmount,
      data.dueDate,
    ]
  );

  return getChargeById(userId, id);
}

export async function listCharges(userId, filters) {
  const conditions = ["user_id = ?"];
  const params = [userId];

  if (filters.status) {
    conditions.push("status = ?");
    params.push(filters.status);
  }

  if (filters.startDate) {
    conditions.push("due_date >= ?");
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    conditions.push("due_date <= ?");
    params.push(filters.endDate);
  }

  const where = `WHERE ${conditions.join(" AND ")}`;
  const [[countResult]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM charges ${where}`,
    params
  );

  const total = Number(countResult.total);
  const offset = (filters.page - 1) * filters.limit;

  const [items] = await pool.execute(
    `${chargeSelect}
     WHERE user_id = ?
     ${filters.status ? "AND status = ?" : ""}
     ${filters.startDate ? "AND due_date >= ?" : ""}
     ${filters.endDate ? "AND due_date <= ?" : ""}
     ORDER BY due_date ASC, created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, filters.limit, offset]
  );

  return {
    items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
    },
  };
}

export async function getChargeById(userId, chargeId) {
  const [rows] = await pool.execute(
    `${chargeSelect} WHERE id = ? AND user_id = ? LIMIT 1`,
    [chargeId, userId]
  );

  if (!rows.length) {
    throw createError("Cobrança não encontrada.", 404);
  }

  return rows[0];
}

export async function updateCharge(userId, chargeId, data) {
  const [existing] = await pool.execute(
    "SELECT status FROM charges WHERE id = ? AND user_id = ? LIMIT 1",
    [chargeId, userId]
  );

  if (!existing.length) {
    throw createError("Cobrança não encontrada.", 404);
  }

  if (existing[0].status !== "pending") {
    throw createError("Somente cobranças pendentes podem ser editadas.", 409);
  }

  await pool.execute(
    `UPDATE charges
     SET payer_name = ?,
         payer_tax_id = ?,
         description = ?,
         expected_amount = ?,
         due_date = ?
     WHERE id = ? AND user_id = ? AND status = 'pending'`,
    [
      data.payerName,
      data.payerTaxId || null,
      data.description,
      data.expectedAmount,
      data.dueDate,
      chargeId,
      userId,
    ]
  );

  return getChargeById(userId, chargeId);
}

export async function cancelCharge(userId, chargeId) {
  const [result] = await pool.execute(
    `UPDATE charges
     SET status = 'cancelled'
     WHERE id = ? AND user_id = ? AND status = 'pending'`,
    [chargeId, userId]
  );

  if (result.affectedRows === 0) {
    const [rows] = await pool.execute(
      "SELECT status FROM charges WHERE id = ? AND user_id = ? LIMIT 1",
      [chargeId, userId]
    );

    if (!rows.length) {
      throw createError("Cobrança não encontrada.", 404);
    }

    throw createError("Somente cobranças pendentes podem ser canceladas.", 409);
  }

  return getChargeById(userId, chargeId);
}

export async function markChargeAsPaid(userId, chargeId) {
  const [result] = await pool.execute(
    `UPDATE charges
     SET status = 'paid',
         paid_at = CURRENT_TIMESTAMP
     WHERE id = ? AND user_id = ? AND status = 'pending'`,
    [chargeId, userId]
  );

  if (result.affectedRows === 0) {
    const [rows] = await pool.execute(
      "SELECT status FROM charges WHERE id = ? AND user_id = ? LIMIT 1",
      [chargeId, userId]
    );

    if (!rows.length) {
      throw createError("Cobrança não encontrada.", 404);
    }

    throw createError("Somente cobranças pendentes podem ser marcadas como pagas.", 409);
  }

  return getChargeById(userId, chargeId);
}

import {
  createCharge,
  listCharges,
  getChargeById,
  updateCharge,
  cancelCharge,
  markChargeAsPaid,
} from "../services/charge.service.js";

import {
  createChargeSchema,
  updateChargeSchema,
  listChargesSchema,
  chargeIdSchema,
} from "../validators/charge.validator.js";

export async function create(req, res, next) {
  try {
    const validation = createChargeSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        message: "Dados da cobrança inválidos.",
        errors: validation.error.issues,
      });
    }

    const charge = await createCharge(req.user.id, validation.data);

    return res.status(201).json({
      message: "Cobrança criada com sucesso.",
      charge,
    });
  } catch (error) {
    return next(error);
  }
}

export async function list(req, res, next) {
  try {
    const validation = listChargesSchema.safeParse(req.query);

    if (!validation.success) {
      return res.status(400).json({
        message: "Filtros inválidos.",
        errors: validation.error.issues,
      });
    }

    const result = await listCharges(req.user.id, validation.data);

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const validation = chargeIdSchema.safeParse(req.params);

    if (!validation.success) {
      return res.status(400).json({
        message: "Identificador de cobrança inválido.",
        errors: validation.error.issues,
      });
    }

    const charge = await getChargeById(req.user.id, validation.data.id);

    return res.status(200).json({ charge });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const idValidation = chargeIdSchema.safeParse(req.params);
    const bodyValidation = updateChargeSchema.safeParse(req.body);

    if (!idValidation.success || !bodyValidation.success) {
      return res.status(400).json({
        message: "Dados da cobrança inválidos.",
        errors: [
          ...(idValidation.success ? [] : idValidation.error.issues),
          ...(bodyValidation.success ? [] : bodyValidation.error.issues),
        ],
      });
    }

    const charge = await updateCharge(
      req.user.id,
      idValidation.data.id,
      bodyValidation.data
    );

    return res.status(200).json({
      message: "Cobrança atualizada com sucesso.",
      charge,
    });
  } catch (error) {
    return next(error);
  }
}

export async function cancel(req, res, next) {
  try {
    const validation = chargeIdSchema.safeParse(req.params);

    if (!validation.success) {
      return res.status(400).json({
        message: "Identificador de cobrança inválido.",
        errors: validation.error.issues,
      });
    }

    const charge = await cancelCharge(req.user.id, validation.data.id);

    return res.status(200).json({
      message: "Cobrança cancelada com sucesso.",
      charge,
    });
  } catch (error) {
    return next(error);
  }
}

export async function pay(req, res, next) {
  try {
    const validation = chargeIdSchema.safeParse(req.params);

    if (!validation.success) {
      return res.status(400).json({
        message: "Identificador de cobrança inválido.",
        errors: validation.error.issues,
      });
    }

    const charge = await markChargeAsPaid(req.user.id, validation.data.id);

    return res.status(200).json({
      message: "Pagamento confirmado com sucesso.",
      charge,
    });
  } catch (error) {
    return next(error);
  }
}

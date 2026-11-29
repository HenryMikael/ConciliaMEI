import {
    createCharge,
    listCharges,
    findCharge,
    updateCharge,
    markChargeAsPaid,
    cancelCharge,
} from "../services/charge.service.js";

export async function create(req, res, next) {
    try {
        const charge = await createCharge(req.user.id, req.body);

        return res.status(201).json({
            status: "success",
            message: "Charge created successfully.",
            data: charge,
        });
    } catch (error) {
        next(error);
    }
}

export async function list(req, res, next) {
    try {
        const result = await listCharges(req.user.id, req.query);

        return res.status(200).json({
            status: "success",
            data: result.charges,
            pagination: result.pagination,
        });
    } catch (error) {
        next(error);
    }
}

export async function getById(req, res, next) {
    try {
        const charge = await findCharge(req.user.id, req.params.id);

        if (!charge) {
            return res.status(404).json({
                status: "error",
                message: "Charge not found.",
            });
        }

        return res.status(200).json({
            status: "success",
            data: charge,
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req, res, next) {
    try {
        const charge = await updateCharge(
            req.user.id,
            req.params.id,
            req.body
        );

        if (!charge) {
            return res.status(404).json({
                status: "error",
                message: "Charge not found or cannot be updated.",
            });
        }

        return res.status(200).json({
            status: "success",
            message: "Charge updated successfully.",
            data: charge,
        });
    } catch (error) {
        next(error);
    }
}

export async function confirmPayment(req, res, next) {
    try {
        const charge = await markChargeAsPaid(
            req.user.id,
            req.params.id
        );

        if (!charge) {
            return res.status(404).json({
                status: "error",
                message: "Charge not found or cannot be paid.",
            });
        }

        return res.status(200).json({
            status: "success",
            message: "Charge payment confirmed successfully.",
            data: charge,
        });
    } catch (error) {
        next(error);
    }
}

export async function cancel(req, res, next) {
    try {
        const charge = await cancelCharge(
            req.user.id,
            req.params.id
        );

        if (!charge) {
            return res.status(404).json({
                status: "error",
                message: "Charge not found or cannot be cancelled.",
            });
        }

        return res.status(200).json({
            status: "success",
            message: "Charge cancelled successfully.",
            data: charge,
        });
    } catch (error) {
        next(error);
    }
}


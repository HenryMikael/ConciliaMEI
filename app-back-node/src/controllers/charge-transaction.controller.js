
import {
    linkTransactionToCharge,
    listChargeTransactions,
    unlinkTransactionFromCharge,
} from "../services/charge-transaction.service.js";

export async function link(req, res, next) {
    try {
        const { transactionId, amount } = req.body;

        const result = await linkTransactionToCharge(
            req.user.id,
            req.params.id,
            transactionId,
            amount
        );

        return res.status(201).json({
            status: "success",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function list(req, res, next) {
    try {
        const result = await listChargeTransactions(
            req.user.id,
            req.params.id
        );

        if (!result) {
            return res.status(404).json({
                status: "error",
                message: "Charge not found.",
            });
        }

        return res.status(200).json({
            status: "success",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function unlink(req, res, next) {
    try {
        const result = await unlinkTransactionFromCharge(
            req.user.id,
            req.params.id,
            req.params.linkId
        );

        if (!result) {
            return res.status(404).json({
                status: "error",
                message: "Charge transaction link not found.",
            });
        }

        return res.status(200).json({
            status: "success",
            message: "Transaction unlinked successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

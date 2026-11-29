import { z } from "zod";

export const linkTransactionSchema = z.object({
    transactionId: z.uuid(),
    amount: z.coerce.number().positive(),
});

export const chargeIdSchema = z.object({
    id: z.uuid(),
});

export const chargeTransactionParamsSchema = z.object({
    id: z.uuid(),
    linkId: z.uuid(),
});

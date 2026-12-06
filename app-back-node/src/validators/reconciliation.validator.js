import { z } from "zod";

export const confirmReconciliationSchema = z.object({
    manualTransactionId: z.string().uuid(),
    bankTransactionId: z.string().uuid(),
});
import { z } from "zod";

export const createChargeSchema = z.object({
    payerName: z.string().trim().min(1).max(255),
    payerTaxId: z.string().trim().max(20).optional(),
    description: z.string().trim().min(1).max(255),
    amount: z.coerce.number().positive(),
    dueDate: z.iso.date(),
});

export const listChargesSchema = z.object({
    status: z.enum(["pending", "paid", "cancelled"]).optional(),
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
}).refine((data) => {
    if (data.startDate && data.endDate) {
        return data.startDate <= data.endDate;
    }

    return true;
}, {
    message: "End date must be equal to or after start date.",
    path: ["endDate"],
});

export const updateChargeSchema = z.object({
    payerName: z.string().trim().min(1).max(255).optional(),
    payerTaxId: z.string().trim().max(20).nullable().optional(),
    description: z.string().trim().min(1).max(255).optional(),
    amount: z.coerce.number().positive().optional(),
    dueDate: z.iso.date().optional(),
}).refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
});

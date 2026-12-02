import { z } from "zod";

export const createCategorySchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Category name is required.")
        .max(100),

    type: z.enum(["income", "expense"]),
});

export const updateCategorySchema = z.object({
    name: z.string()
        .trim()
        .min(1, "Category name is required.")
        .max(100),
});

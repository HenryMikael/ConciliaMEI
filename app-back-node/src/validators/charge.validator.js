import { z } from "zod";

const chargeFields = {
  payerName: z.string().trim().min(1, "Informe o nome do pagador.").max(255),
  payerTaxId: z.string().trim().max(20).optional().nullable(),
  description: z.string().trim().min(1, "Informe a descrição.").max(500),
  expectedAmount: z.coerce
    .number()
    .finite()
    .positive("O valor deve ser maior que zero.")
    .max(9999999999999.99, "O valor informado é muito alto.")
    .refine(
      (value) => Math.round(value * 100) === Math.round(value * 10000) / 100,
      "Informe um valor com no máximo duas casas decimais."
    ),
  dueDate: z.iso.date("Informe uma data válida no formato AAAA-MM-DD."),
};

export const createChargeSchema = z.object(chargeFields);

export const updateChargeSchema = z.object(chargeFields);

export const listChargesSchema = z.object({
  status: z.enum(["pending", "paid", "cancelled"]).optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
}).refine(
  (data) => !data.startDate || !data.endDate || data.startDate <= data.endDate,
  {
    message: "A data inicial não pode ser posterior à data final.",
    path: ["endDate"],
  }
);

export const chargeIdSchema = z.object({
  id: z.uuid("Identificador de cobrança inválido."),
});

import { z } from "zod";

const passwordSchema = z.string()
    .min(8, "A senha deve ter pelo menos 8 caracteres.")
    .refine(
        value => Buffer.byteLength(value, "utf8") <= 72,
        "A senha não pode ultrapassar 72 bytes."
    );

const emailSchema = z.string()
    .trim()
    .email("E-mail inválido.")
    .max(255)
    .transform(value => value.toLowerCase());

export const registerSchema = z.object({
    name: z.string().trim().min(2, "Nome muito curto.").max(255),
    email: emailSchema,
    password: passwordSchema,
    acceptPrivacy: z.boolean().refine(
        value => value === true,
        "É necessário confirmar a leitura do Aviso de Privacidade."
    ),
    acceptTerms: z.boolean().refine(
        value => value === true,
        "É necessário aceitar os Termos de Uso."
    ),
});

export const loginSchema = z.object({
    email: emailSchema,
    password: z.string().min(1, "Informe sua senha.")
        .refine(
            value => Buffer.byteLength(value, "utf8") <= 72,
            "Senha inválida."
        ),
});

export const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, "Informe sua senha atual."),
    newPassword: passwordSchema,
});

export const forgotPasswordSchema = z.object({
    email: emailSchema,
});

export const resetPasswordSchema = z.object({
    token: z.string().min(1, "Token de recuperação obrigatório."),
    password: passwordSchema,
});

export const deleteAccountSchema = z.object({
    currentPassword: z.string().min(1, "Informe sua senha atual."),
});

export const refreshTokenSchema = z.object({
    refreshToken: z.string().min(1, "Refresh token obrigatório."),
});

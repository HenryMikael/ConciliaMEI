import test from "node:test";
import assert from "node:assert/strict";
import {
    changePasswordSchema,
    deleteAccountSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} from "../src/validators/auth.validator.js";

test("aceita e normaliza e-mail para recuperação", () => {
    const result = forgotPasswordSchema.parse({ email: "  TESTE@EXEMPLO.COM " });
    assert.equal(result.email, "teste@exemplo.com");
});

test("rejeita senha nova menor que oito caracteres", () => {
    assert.equal(
        changePasswordSchema.safeParse({
            currentPassword: "senha-atual",
            newPassword: "1234567",
        }).success,
        false
    );
});

test("aceita token e senha válidos para redefinição", () => {
    const result = resetPasswordSchema.safeParse({
        token: "a".repeat(64),
        password: "senha-segura-123",
    });
    assert.equal(result.success, true);
});

test("exige senha atual para excluir conta", () => {
    assert.equal(deleteAccountSchema.safeParse({}).success, false);
    assert.equal(deleteAccountSchema.safeParse({ currentPassword: "senha-atual" }).success, true);
});

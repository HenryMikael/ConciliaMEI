const RESEND_API_URL = "https://api.resend.com/emails";

export async function sendPasswordResetEmail({ to, name, token }) {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    const frontendUrl = (process.env.FRONTEND_URL || "").split(",")[0].trim();

    if (!apiKey || !from || !frontendUrl) {
        const error = new Error(
            "Serviço de e-mail não configurado. Defina RESEND_API_KEY, EMAIL_FROM e FRONTEND_URL."
        );
        error.statusCode = 503;
        throw error;
    }

    const resetUrl = new URL("/auth/reset-password", frontendUrl);
    resetUrl.searchParams.set("token", token);

    const response = await fetch(RESEND_API_URL, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            from,
            to: [to],
            subject: "Redefinição de senha do ConciliaMEI",
            html: `
                <div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#202124">
                    <h2>Olá, ${escapeHtml(name || "usuário")}!</h2>
                    <p>Recebemos uma solicitação para redefinir a senha da sua conta ConciliaMEI.</p>
                    <p><a href="${resetUrl.toString()}" style="display:inline-block;padding:12px 18px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px">Criar nova senha</a></p>
                    <p>O link expira em 30 minutos e só pode ser utilizado uma vez.</p>
                    <p>Se você não solicitou a alteração, ignore este e-mail.</p>
                </div>
            `,
        }),
    });

    if (!response.ok) {
        const details = await response.json().catch(() => null);
        console.error("Falha no envio do e-mail de recuperação:", details?.message || response.status);
        const error = new Error("Não foi possível enviar o e-mail de recuperação.");
        error.statusCode = 502;
        throw error;
    }
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);
}

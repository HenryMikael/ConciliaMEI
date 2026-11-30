const jwtSecret = process.env.JWT_SECRET?.trim();

if (!jwtSecret || jwtSecret === "gere_uma_chave_secreta_forte") {
    throw new Error(
        "JWT_SECRET não configurado. Defina uma chave secreta forte no arquivo .env."
    );
}

const bcryptRounds = Number(process.env.BCRYPT_ROUNDS ?? 12);
const refreshTokenExpiresDays = Number(
    process.env.REFRESH_TOKEN_EXPIRES_DAYS ?? 7
);

if (!Number.isInteger(bcryptRounds) || bcryptRounds < 10 || bcryptRounds > 14) {
    throw new Error("BCRYPT_ROUNDS deve ser um número inteiro entre 10 e 14.");
}

if (
    !Number.isInteger(refreshTokenExpiresDays) ||
    refreshTokenExpiresDays < 1
) {
    throw new Error("REFRESH_TOKEN_EXPIRES_DAYS deve ser um inteiro positivo.");
}

const authConfig = Object.freeze({
    jwtSecret,
    accessTokenExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
    refreshTokenExpiresDays,
    bcryptRounds,
});

export default authConfig;

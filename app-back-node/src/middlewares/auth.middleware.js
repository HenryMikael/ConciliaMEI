import jwt from "jsonwebtoken";
import authConfig from "../config/auth.js";

export function authenticateToken(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        return res.status(401).json({
            status: "error",
            message: "Token de autenticação obrigatório.",
        });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            status: "error",
            message: "Token de autenticação obrigatório.",
        });
    }

    try {
        const payload = jwt.verify(token, authConfig.jwtSecret, {
            algorithms: ["HS256"],
            issuer: "conciliamei-api",
            audience: "conciliamei-client",
        });

        req.user = {
            id: payload.sub,
            email: payload.email,
        };

        next();
    } catch {
        return res.status(401).json({
            status: "error",
            message: "Token inválido ou expirado.",
        });
    }
}

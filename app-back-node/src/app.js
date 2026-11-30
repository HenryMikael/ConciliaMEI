import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

// Rotas
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import legalRoutes from "./routes/legal.routes.js";
import bankAccountRoutes from "./routes/bank-account.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import settingsRoutes from "./routes/settings.routes.js";
import chargeRoutes from "./routes/charge.routes.js";

const app = express();

// Origens permitidas para o frontend
const allowedOrigins = (
    process.env.FRONTEND_URL || "http://localhost:5173"
).split(",").map((origin) => origin.trim());

// Middlewares de segurança e configuração
app.use(cookieParser());

app.use(helmet());

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}));

app.use(express.json({
    limit: "1mb",
}));

app.use(morgan("dev"));

// Rotas da API
app.use("/api/health", healthRoutes);

app.use("/api/auth", authRoutes);

app.use("/api/legal", legalRoutes);

app.use("/api/bank-accounts", bankAccountRoutes);

app.use("/api/transactions", transactionRoutes);

app.use("/api/settings", settingsRoutes);
app.use("/api/charges", chargeRoutes);

// Exportação da aplicação
export default app;
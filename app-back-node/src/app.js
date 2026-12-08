import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from "cookie-parser";

import healthRoutes from './routes/health.routes.js';
import authRoutes from "./routes/auth.routes.js";
import bankAccountRoutes from "./routes/bank-account.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import chargeRoutes from "./routes/charge.routes.js";
import chargeTransactionRoutes from "./routes/charge-transaction.routes.js";
import ofxRoutes from "./routes/ofx.routes.js";
import csvImportRoutes from "./routes/csv-import.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import reconciliationRoutes from "./routes/reconciliation.routes.js";

import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();

const allowedOrigins = (
    process.env.FRONTEND_URL || "https://conciliamei.netlify.app"
).split(',');

// Security and middleware configuration
app.use(cookieParser());
app.use(helmet());
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json({ limit: '1mb'}));

app.use(morgan('dev'));

// API routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/bank-accounts", bankAccountRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/charges", chargeRoutes);
app.use("/api/charges", chargeTransactionRoutes);
app.use("/api/ofx", ofxRoutes);
app.use("/api/csv", csvImportRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/reconciliation", reconciliationRoutes);

// Global error handler
app.use(errorHandler);

export default app;


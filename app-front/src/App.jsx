import { useEffect, useState } from "react";
import {
    BrowserRouter,
    Navigate,
    Outlet,
    Route,
    Routes,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import HeroSection from "./components/HeroSection";

import DashboardPage from "./pages/dashboard/DashboardPage";
import Conciliacao from "./pages/fiscal/Conciliacao";
import Pagamentos from "./pages/fiscal/Pagamentos";
import Cobrancas from "./pages/fiscal/Cobrancas";
import Extratos from "./pages/fiscal/Extratos";

import LoginPage from "./pages/auth/login/LoginPage";
import RegisterPage from "./pages/auth/register/RegisterPage";
import ForgotPasswordPage from "./pages/auth/Password-Recovery/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/Password-Recovery/ResetPasswordPage";
import SettingsPage from "./pages/settings/SettingsPage";
import LegalAcceptancePage from "./pages/legal/LegalAcceptancePage";
import PublicLegalDocumentPage from "./pages/legal/PublicLegalDocumentPage";

import { getLegalStatus } from "./api/authApi";

function RequireAuth() {
    const token = localStorage.getItem("token");
    return token ? <Outlet /> : <Navigate to="/auth/login" replace />;
}

function RequireLegalAcceptance() {
    const [status, setStatus] = useState("loading");

    useEffect(() => {
        let active = true;

        getLegalStatus()
            .then((result) => {
                if (active) {
                    setStatus(result?.legalStatus?.allAccepted ? "accepted" : "pending");
                }
            })
            .catch(() => {
                if (active) setStatus("error");
            });

        return () => {
            active = false;
        };
    }, []);

    if (status === "loading") {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
                Verificando documentos da conta...
            </main>
        );
    }

    if (status === "pending") {
        return <Navigate to="/legal/accept" replace />;
    }

    if (status === "error") {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
                <p className="text-sm text-muted-foreground">
                    Não foi possível verificar os documentos da sua conta.
                </p>
                <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="rounded-lg bg-foreground px-4 py-2 text-sm font-semibold text-background"
                >
                    Tentar novamente
                </button>
            </main>
        );
    }

    return <Outlet />;
}

function RedirectIfLegalAccepted() {
    const [status, setStatus] = useState("loading");

    useEffect(() => {
        let active = true;

        getLegalStatus()
            .then((result) => {
                if (active) {
                    setStatus(result?.legalStatus?.allAccepted ? "accepted" : "pending");
                }
            })
            .catch(() => {
                if (active) setStatus("error");
            });

        return () => {
            active = false;
        };
    }, []);

    if (status === "loading") {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
                Carregando...
            </main>
        );
    }

    if (status === "accepted") {
        return <Navigate to="/dashboard" replace />;
    }

    if (status === "error") {
        return <Navigate to="/auth/login" replace />;
    }

    return <LegalAcceptancePage />;
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<HeroSection />} />

                <Route path="/auth/login" element={<LoginPage />} />
                <Route path="/auth/signin" element={<LoginPage />} />
                <Route path="/auth/sign-up" element={<RegisterPage />} />
                <Route path="/auth/register" element={<RegisterPage />} />
                <Route
                    path="/legal/aviso-de-privacidade"
                    element={<PublicLegalDocumentPage documentType="privacy" />}
                />
                <Route
                    path="/legal/termos-de-uso"
                    element={<PublicLegalDocumentPage documentType="terms" />}
                />

                <Route
                    path="/auth/forgot-password"
                    element={<ForgotPasswordPage />}
                />
                <Route
                    path="/auth/reset-password"
                    element={<ResetPasswordPage />}
                />

                <Route element={<RequireAuth />}>
                    <Route
                        path="/legal/accept"
                        element={<RedirectIfLegalAccepted />}
                    />

                    <Route element={<RequireLegalAcceptance />}>
                        <Route element={<Navbar />}>
                            <Route path="/dashboard" element={<DashboardPage />} />
                            <Route path="/conciliacao" element={<Conciliacao />} />
                            <Route path="/pagamentos" element={<Pagamentos />} />
                            <Route path="/cobrancas" element={<Cobrancas />} />
                            <Route path="/extratos" element={<Extratos />} />
                            <Route path="/settings" element={<SettingsPage />} />
                        </Route>
                    </Route>
                </Route>

                <Route
                    path="/notas"
                    element={<Navigate to="/dashboard" replace />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;

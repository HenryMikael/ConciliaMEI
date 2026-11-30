import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, FileText, LoaderCircle } from "lucide-react";

import { acceptLegalDocuments } from "@/api/authApi";
import {
    LGPDNoticeBody,
    LGPDNoticeHeader,
} from "@/components/LGPDNotice";
import { TermsOfUseBody, TERMS_VERSION } from "@/components/TermsOfUse";

export default function LegalAcceptancePage() {
    const [acceptPrivacy, setAcceptPrivacy] = useState(false);
    const [acceptTerms, setAcceptTerms] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (!acceptPrivacy || !acceptTerms) {
            setError("É necessário confirmar os dois documentos para continuar.");
            return;
        }

        setLoading(true);

        try {
            await acceptLegalDocuments(true, true);
            navigate("/dashboard", { replace: true });
        } catch (err) {
            setError(err.message || "Não foi possível registrar os aceites.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
            <div className="mx-auto max-w-3xl space-y-6">
                <header className="space-y-3 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground text-background">
                        <ShieldCheck className="h-7 w-7" />
                    </div>
                    <h1 className="text-2xl font-extrabold">
                        Atualização dos documentos
                    </h1>
                    <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        Para continuar utilizando o ConciliaMEI, leia os
                        documentos abaixo e confirme cada um separadamente.
                        Essa confirmação será registrada na sua conta.
                    </p>
                </header>

                <section className="overflow-hidden rounded-2xl border bg-card">
                    <LGPDNoticeHeader />
                    <div className="max-h-[55vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-6">
                        <LGPDNoticeBody />
                    </div>
                    <div className="border-t bg-muted/40 p-5">
                        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                            <input
                                type="checkbox"
                                checked={acceptPrivacy}
                                onChange={(event) => setAcceptPrivacy(event.target.checked)}
                                disabled={loading}
                                className="mt-1 h-4 w-4 shrink-0 accent-foreground"
                            />
                            <span>
                                Li e estou ciente do Aviso de Privacidade
                                versão 2.0.
                            </span>
                        </label>
                    </div>
                </section>

                <section className="overflow-hidden rounded-2xl border bg-card">
                    <header className="flex items-center gap-3.5 border-b px-6 py-5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                            <FileText className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-extrabold">
                                Termos de Uso
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                ConciliaMEI • Versão {TERMS_VERSION}
                            </p>
                        </div>
                    </header>
                    <div className="max-h-[55vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-6">
                        <TermsOfUseBody />
                    </div>
                    <div className="border-t bg-muted/40 p-5">
                        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                            <input
                                type="checkbox"
                                checked={acceptTerms}
                                onChange={(event) => setAcceptTerms(event.target.checked)}
                                disabled={loading}
                                className="mt-1 h-4 w-4 shrink-0 accent-foreground"
                            />
                            <span>
                                Li e aceito os Termos de Uso versão 1.0.
                            </span>
                        </label>
                    </div>
                </section>

                {error && (
                    <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                    <button
                        type="submit"
                        disabled={!acceptPrivacy || !acceptTerms || loading}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-foreground px-5 py-3.5 text-sm font-bold text-background transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        {loading ? (
                            <>
                                <LoaderCircle className="h-4 w-4 animate-spin" />
                                Registrando confirmações...
                            </>
                        ) : (
                            "Confirmar documentos e continuar"
                        )}
                    </button>
                    <p className="text-center text-xs text-muted-foreground">
                        Os aceites serão vinculados à sua conta, às versões
                        dos documentos e à data e hora registradas pelo servidor.
                    </p>
                </form>
            </div>
        </main>
    );
}

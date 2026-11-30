import { Link, useLocation } from "react-router-dom";
import { LGPDNoticeBody, LGPDNoticeHeader } from "@/components/LGPDNotice";
import { TermsOfUseBody } from "@/components/TermsOfUse";

export default function PublicLegalDocumentPage({ documentType }) {
    const isPrivacy = documentType === "privacy";
    const title = isPrivacy ? "Aviso de Privacidade" : "Termos de Uso";

    return (
        <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6">
            <article className="mx-auto max-w-3xl overflow-hidden rounded-2xl border bg-card">
                {isPrivacy ? (
                    <LGPDNoticeHeader />
                ) : (
                    <header className="border-b px-6 py-5">
                        <h1 className="text-lg font-extrabold">{title}</h1>
                        <p className="text-xs text-muted-foreground">ConciliaMEI</p>
                    </header>
                )}

                <div className="max-h-[75vh] space-y-5 overflow-y-auto px-5 py-6 sm:px-6">
                    {isPrivacy ? <LGPDNoticeBody /> : <TermsOfUseBody />}
                </div>

                <footer className="border-t p-5">
                    <Link
                        to="/auth/register"
                        className="text-sm font-semibold underline underline-offset-4"
                    >
                        Voltar ao cadastro
                    </Link>
                </footer>
            </article>
        </main>
    );
}

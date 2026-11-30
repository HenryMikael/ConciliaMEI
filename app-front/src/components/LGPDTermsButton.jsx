import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { getLegalStatus } from "@/api/authApi";
import { Button } from "@/components/ui/button";
import { LGPDNoticeBody, LGPDNoticeHeader } from "@/components/LGPDNotice";
import { TermsOfUseBody } from "@/components/TermsOfUse";
import { LGPD_DIALOG_CLASS } from "@/lib/lgpd";

export default function LGPDTermsButton() {
    const ref = useRef(null);
    const [open, setOpen] = useState(false);
    const [status, setStatus] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open) return;

        let active = true;

        getLegalStatus()
            .then((result) => {
                if (active) setStatus(result.legalStatus);
            })
            .catch((err) => {
                if (active) setError(err.message);
            });

        return () => {
            active = false;
        };
    }, [open]);

    useEffect(() => {
        const dialog = ref.current;
        if (open && dialog && !dialog.open) dialog.showModal();
    }, [open]);

    function acceptedAt(type) {
        const document = status?.accepted?.find((item) => item.type === type);
        if (!document?.acceptedAt) return "Pendente";
        return new Date(document.acceptedAt).toLocaleString("pt-BR");
    }

    return (
        <>
            <div className="flex justify-center pb-2 pt-2">
                <button
                    type="button"
                    onClick={() => {
                        setStatus(null);
                        setError("");
                        setOpen(true);
                    }}
                    className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                    Consultar documentos e confirmações
                </button>
            </div>

            {open && (
                <dialog
                    ref={ref}
                    onClose={() => setOpen(false)}
                    onClick={(event) => {
                        if (event.target === ref.current) ref.current.close();
                    }}
                    className={LGPD_DIALOG_CLASS}
                >
                    <header className="flex items-center justify-between border-b px-6 py-4">
                        <div>
                            <h2 className="font-bold">Documentos legais</h2>
                            <p className="text-xs text-muted-foreground">
                                Versões e confirmações vinculadas à sua conta
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => ref.current?.close()}
                            aria-label="Fechar"
                            className="flex h-8 w-8 items-center justify-center rounded-full border hover:bg-muted"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </header>

                    <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                        {error && (
                            <p role="alert" className="text-sm text-destructive">{error}</p>
                        )}

                        {!status && !error && (
                            <p className="text-sm text-muted-foreground">
                                Consultando confirmações...
                            </p>
                        )}

                        {status && (
                            <div className="space-y-2 rounded-lg border p-3 text-xs">
                                <p>
                                    Aviso de Privacidade 2.0:{" "}
                                    <strong>{acceptedAt("privacy_notice")}</strong>
                                </p>
                                <p>
                                    Termos de Uso 1.0:{" "}
                                    <strong>{acceptedAt("terms_of_use")}</strong>
                                </p>
                            </div>
                        )}

                        <section className="space-y-4">
                            <LGPDNoticeHeader />
                            <LGPDNoticeBody />
                        </section>

                        <section className="space-y-4 border-t pt-5">
                            <h3 className="font-bold">Termos de Uso — versão 1.0</h3>
                            <TermsOfUseBody />
                        </section>
                    </div>

                    <footer className="border-t px-6 py-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => ref.current?.close()}
                            className="w-full"
                        >
                            Fechar
                        </Button>
                    </footer>
                </dialog>
            )}
        </>
    );
}

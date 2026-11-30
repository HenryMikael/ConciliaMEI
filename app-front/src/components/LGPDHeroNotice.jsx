import { ShieldCheck, ChevronDown } from "lucide-react";
import { LGPDNoticeBody } from "./LGPDNotice";

export default function LGPDHeroNotice() {
    return (
        <div className="cm-lgpd-card">
            <div className="cm-lgpd-card-heading">
                <div className="cm-lgpd-card-icon">
                    <ShieldCheck size={19} />
                </div>
                <div>
                    <strong>Sua privacidade importa</strong>
                    <p>Conheça como o ConciliaMEI trata seus dados.</p>
                </div>
            </div>

            <details className="cm-lgpd-details">
                <summary>
                    Ler Aviso de Privacidade
                    <ChevronDown size={15} />
                </summary>
                <div className="cm-lgpd-full-notice">
                    <LGPDNoticeBody />
                </div>
            </details>
        </div>
    );
}

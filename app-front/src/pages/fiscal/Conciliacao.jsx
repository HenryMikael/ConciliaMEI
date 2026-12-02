import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

const suggestions = [
  {
    id: "manual-1",
    confidence: 96,
    reason: ["Mesmo valor", "1 dia de diferença", "Mesma conta"],
    manual: {
      label: "Registro manual",
      description: "Almoço com cliente",
      date: "18/11/2026",
      account: "Nubank PJ",
      category: "Alimentação",
      amount: "R$ 150,00",
      type: "expense",
    },
    bank: {
      label: "Extrato bancário",
      description: "Restaurante Sabor Caia",
      date: "19/11/2026",
      account: "Nubank PJ",
      amount: "R$ 150,00",
      type: "expense",
    },
  },
  {
    id: "manual-2",
    confidence: 91,
    reason: ["Mesmo valor", "2 dias de diferença", "Descrição semelhante"],
    manual: {
      label: "Registro manual",
      description: "Serviço de design — Studio Lume",
      date: "10/11/2026",
      account: "Nubank PJ",
      category: "Prestação de serviços",
      amount: "R$ 1.200,00",
      type: "income",
    },
    bank: {
      label: "Extrato bancário",
      description: "PIX recebido Studio Lume Ltda",
      date: "12/11/2026",
      account: "Nubank PJ",
      amount: "R$ 1.200,00",
      type: "income",
    },
  },
  {
    id: "manual-3",
    confidence: 58,
    reason: ["Valor diferente", "2 dias de diferença", "Mesma conta"],
    warning: "Os valores são diferentes (R$ 10,00 a mais no extrato). Confirme só se for o mesmo evento financeiro.",
    manual: {
      label: "Registro manual",
      description: "Internet escritório",
      date: "05/11/2026",
      account: "Itaú Corrente",
      category: "Serviços",
      amount: "R$ 119,90",
      type: "expense",
    },
    bank: {
      label: "Extrato bancário",
      description: "DEB AUTOM VIVO FIBRA",
      date: "07/11/2026",
      account: "Itaú Corrente",
      amount: "R$ 129,90",
      type: "expense",
    },
  },
];

const tabs = [
  { id: "suggestions", label: "Sugestões", count: 3 },
  { id: "unmatched", label: "Não conciliadas", count: 3 },
  { id: "matched", label: "Conciliadas", count: 12 },
];

const surface = "rounded-xl border border-border bg-card shadow-xs";

function SummaryCard({ label, value, detail }) {
  return (
    <article className={cn(surface, "min-w-0 p-4")}>
      <h2 className="m-0 text-xs font-medium text-muted-foreground">{label}</h2>
      <p className="mt-[0.35rem] mb-[0.15rem] text-2xl font-bold tracking-[-0.03em]">
        {value}
      </p>
      <p className="m-0 text-xs font-medium text-muted-foreground">{detail}</p>
    </article>
  );
}

function Transaction({ transaction }) {
  return (
    <div className="min-w-0 rounded-[0.625rem] border border-border bg-[color-mix(in_oklch,var(--muted)_55%,var(--card))] p-3">
      <p className="m-0 overflow-hidden text-ellipsis whitespace-nowrap text-[0.625rem] tracking-[0.04em] text-muted-foreground uppercase">
        {transaction.label}
      </p>
      <p className="mt-[0.3rem] mb-0 overflow-hidden text-ellipsis whitespace-nowrap text-[0.8125rem] font-medium">
        {transaction.description}
      </p>
      <p className="mt-[0.2rem] mb-0 overflow-hidden text-ellipsis whitespace-nowrap text-[0.6875rem] text-muted-foreground">
        {transaction.date} · {transaction.account}
        {transaction.category ? ` · ${transaction.category}` : ""}
      </p>
      <p
        className={cn(
          "mt-[0.45rem] mb-0 overflow-hidden text-ellipsis whitespace-nowrap text-sm font-bold",
          transaction.type === "income" && "text-status-paid",
        )}
      >
        {transaction.type === "income" ? "+ " : "− "}
        {transaction.amount}
      </p>
    </div>
  );
}

function Chip({ children, primary = false }) {
  return (
    <span
      className={cn(
        "inline-flex min-h-[1.35rem] items-center rounded-full bg-muted px-[0.45rem] py-[0.15rem] text-[0.625rem] whitespace-nowrap text-muted-foreground",
        primary &&
          "bg-[color-mix(in_oklch,var(--status-analysis)_13%,var(--card))] text-status-analysis",
      )}
    >
      {children}
    </span>
  );
}

function ConfidenceIndicator({ confidence }) {
  const colorClass =
    confidence < 70 ? "text-status-discrepant" : "text-status-paid";

  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-2 text-[0.6875rem] font-semibold",
        colorClass,
      )}
      aria-label={`${confidence}% de confiança`}
    >
      <span className="h-1 w-16 overflow-hidden rounded-full bg-muted">
        <span
          className="block h-full rounded-full bg-current"
          style={{ width: `${confidence}%` }}
        />
      </span>
      <span>{confidence}% de confiança</span>
    </div>
  );
}

function ActionButton({ children, primary = false }) {
  return (
    <button
      className={cn(
        "inline-flex min-h-9 items-center justify-center gap-[0.35rem] rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground disabled:cursor-not-allowed max-[520px]:flex-1 max-[520px]:px-2 max-[520px]:text-[0.6875rem]",
        primary && "border-primary bg-primary text-primary-foreground",
      )}
      type="button"
      title="Ação disponível após integração com os dados da aplicação"
      disabled
    >
      {children}
    </button>
  );
}

function SuggestionCard({ suggestion }) {
  return (
    <article className={cn(surface, "p-4")}>
      <div className="mb-3 flex items-start justify-between gap-4 max-[520px]:flex-col">
        <div
          className="flex flex-wrap gap-[0.35rem]"
          aria-label="Motivos da sugestão"
        >
          <Chip primary>Sugerida</Chip>
          {suggestion.reason.map((reason) => (
            <Chip key={reason}>{reason}</Chip>
          ))}
        </div>
        <ConfidenceIndicator confidence={suggestion.confidence} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_1.5rem_minmax(0,1fr)] items-center gap-3 max-[520px]:grid-cols-1 max-[520px]:gap-2">
        <Transaction transaction={suggestion.manual} />
        <ArrowLeftRight
          className="justify-self-center text-muted-foreground max-[520px]:rotate-90"
          aria-hidden="true"
        />
        <Transaction transaction={suggestion.bank} />
      </div>

      {suggestion.warning && (
        <p
          className="mt-3 mb-0 flex items-center gap-[0.4rem] rounded-lg bg-[color-mix(in_oklch,var(--status-discrepant)_12%,var(--card))] px-[0.7rem] py-[0.55rem] text-[0.6875rem] text-status-discrepant"
          role="note"
        >
          <AlertTriangle className="shrink-0" size={15} aria-hidden="true" />
          {suggestion.warning}
        </p>
      )}

      <div className="mt-3 flex items-center justify-end gap-2 max-[520px]:items-stretch">
        <ActionButton>
          <X size={14} aria-hidden="true" />
          Rejeitar
        </ActionButton>
        <ActionButton primary>
          <Check size={14} aria-hidden="true" />
          Confirmar conciliação
        </ActionButton>
      </div>
    </article>
  );
}

function Conciliacao() {
  const [activeTab, setActiveTab] = useState("suggestions");
  const [account, setAccount] = useState("all");
  const visibleSuggestions = suggestions.filter(
    (suggestion) => account === "all" || suggestion.manual.account === account,
  );

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background px-6 py-8 text-foreground max-md:px-4 max-md:py-6 max-[520px]:px-3 max-[520px]:py-5">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-6 flex items-center justify-between gap-6 max-[520px]:items-start max-[520px]:flex-col max-[520px]:gap-3">
          <div>
            <h1 className="m-0 text-[1.75rem] font-[650] tracking-[-0.035em]">
              Conciliação
            </h1>
            <p className="mt-[0.35rem] mb-0 max-w-156 text-sm text-muted-foreground">
              Relacione seus registros manuais com as movimentações do extrato
              para não contar o mesmo valor duas vezes.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2 max-[520px]:w-full">
            <label className="sr-only" htmlFor="reconciliation-account">
              Filtrar por conta
            </label>
            <select
              id="reconciliation-account"
              className="min-h-10 rounded-lg border border-border bg-card px-3 text-[0.8125rem] text-foreground max-[520px]:flex-1"
              value={account}
              onChange={(event) => setAccount(event.target.value)}
            >
              <option value="all">Todas as contas</option>
              <option value="Nubank PJ">Nubank PJ</option>
              <option value="Itaú Corrente">Itaú Corrente</option>
            </select>
            <button
              className="inline-grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground disabled:cursor-not-allowed"
              type="button"
              aria-label="Atualizar sugestões"
              title="Atualizar sugestões"
              disabled
            >
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
        </header>

        <section
          className="grid grid-cols-4 gap-4 max-md:grid-cols-2 max-md:gap-3"
          aria-label="Resumo da conciliação"
        >
          <SummaryCard label="Sugestões" value="3" detail="aguardando sua decisão" />
          <SummaryCard label="Não conciliadas" value="3" detail="sem correspondência" />
          <SummaryCard label="Valor pendente" value="R$ 477,40" detail="em registros sem par" />
          <SummaryCard label="Conciliadas no mês" value="12" detail="conciliadas uma única vez" />
        </section>

        <div className="my-5 flex items-center justify-between gap-4 max-md:items-start max-md:flex-col">
          <div
            className="inline-flex flex-wrap gap-[0.2rem] rounded-[0.625rem] bg-muted p-[0.2rem]"
            role="tablist"
            aria-label="Movimentações"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                id={`reconciliation-tab-${tab.id}`}
                className={cn(
                  "min-h-8 rounded-[0.45rem] border-0 bg-transparent px-[0.7rem] py-[0.4rem] text-xs whitespace-nowrap text-muted-foreground",
                  activeTab === tab.id &&
                    "bg-card text-foreground shadow-sm",
                )}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                aria-controls="reconciliation-tab-panel"
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
          <p className="m-0 text-right text-xs text-muted-foreground max-md:text-left">
            Uma sugestão não altera seu saldo. Só vale depois da sua confirmação.
          </p>
        </div>

        <div
          className={cn(
            surface,
            "mb-3 flex items-center justify-between gap-4 border-dashed px-4 py-[0.8rem] shadow-none max-[520px]:items-start max-[520px]:flex-col",
          )}
        >
          <p className="m-0 text-xs text-muted-foreground">
            <strong className="text-foreground">Dica:</strong> registros sem correspondência continuam válidos
            e entram normalmente nos seus saldos e no dashboard.
          </p>
          <Link
            className="inline-flex shrink-0 items-center gap-[0.35rem] text-xs text-status-analysis no-underline"
            to="/extratos"
          >
            <Upload size={14} aria-hidden="true" />
            Importar novo extrato
          </Link>
        </div>

        <section
          id="reconciliation-tab-panel"
          role="tabpanel"
          aria-labelledby={`reconciliation-tab-${activeTab}`}
        >
          <div className="grid gap-3">
            {activeTab === "suggestions" ? (
              visibleSuggestions.map((suggestion) => (
                <SuggestionCard key={suggestion.id} suggestion={suggestion} />
              ))
            ) : (
              <div
                className={cn(
                  surface,
                  "px-4 py-8 text-center text-sm text-muted-foreground",
                )}
              >
                <p className="m-0">
                  {activeTab === "unmatched"
                    ? "A lista de registros não conciliados ainda não está conectada aos dados da aplicação."
                    : "A lista de conciliações confirmadas ainda não está conectada aos dados da aplicação."}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

export default Conciliacao;
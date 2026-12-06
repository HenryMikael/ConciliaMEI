import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeftRight,
  Check,
  RefreshCw,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

import {
  getReconciliationSuggestions,
  confirmReconciliation,
  getReconciledTransactions,
  getUnreconciledTransactions,
  undoReconciliation,
} from "@/api/reconciliationApi";
import { getBankAccounts } from "@/api/bankAccountApi";
import { createTransaction } from "@/api/transactionApi";

const surface = "rounded-xl border border-border bg-card shadow-xs";

function dentroDoPeriodo(data, periodo) {
  if (periodo === "all") return true;

  const dataMovimentacao = new Date(data);
  if (Number.isNaN(dataMovimentacao.getTime())) return false;

  const hoje = new Date();
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const fim = new Date(inicio);

  if (periodo === "today") {
    fim.setDate(fim.getDate() + 1);
  } else if (periodo === "7days") {
    inicio.setDate(inicio.getDate() - 6);
    fim.setDate(fim.getDate() + 1);
  } else if (periodo === "month") {
    inicio.setDate(1);
    fim.setMonth(fim.getMonth() + 1, 1);
  } else if (periodo === "previousMonth") {
    inicio.setDate(1);
    inicio.setMonth(inicio.getMonth() - 1);
    fim.setDate(1);
  }

  return dataMovimentacao >= inicio && dataMovimentacao < fim;
}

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

function SuggestionCard({ suggestion, onConfirm, confirmando }) {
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
        <button
          className="inline-flex min-h-9 items-center justify-center gap-[0.35rem] rounded-lg border border-primary bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-60 max-[520px]:flex-1 max-[520px]:px-2 max-[520px]:text-[0.6875rem]"
          type="button"
          onClick={() => onConfirm(suggestion)}
          disabled={confirmando}
        >
          <Check size={14} aria-hidden="true" />
          {confirmando ? "Confirmando..." : "Confirmar conciliação"}
        </button>
      </div>
    </article>
  );
}

function ConciliacaoSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-4 max-md:flex-col max-md:items-start">
        <div className="w-full space-y-2">
          <div className="h-7 w-48 rounded-md bg-muted" />
          <div className="h-4 w-80 max-w-full rounded-md bg-muted" />
        </div>

        <div className="h-10 w-48 rounded-lg bg-muted" />
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-4 gap-4 max-md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className={cn(surface, "space-y-3 p-4")}>
            <div className="h-3 w-24 rounded bg-muted" />
            <div className="h-7 w-20 rounded bg-muted" />
            <div className="h-3 w-32 max-w-full rounded bg-muted" />
          </div>
        ))}
      </div>

      {/* Abas */}
      <div className="flex gap-2">
        <div className="h-9 w-28 rounded-lg bg-muted" />
        <div className="h-9 w-36 rounded-lg bg-muted" />
        <div className="h-9 w-28 rounded-lg bg-muted" />
      </div>

      {/* Lista de movimentações */}
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className={cn(surface, "space-y-3 p-4")}>
          <div className="h-4 w-40 rounded bg-muted" />
          <div className="h-4 w-64 max-w-full rounded bg-muted" />
          <div className="h-3 w-32 rounded bg-muted" />
          <div className="h-5 w-28 rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

function Conciliacao() {
  const [activeTab, setActiveTab] = useState("suggestions");
  const [account, setAccount] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [periodFilter, setPeriodFilter] = useState("all");
  const [dadosSugestoes, setDadosSugestoes] = useState([]);
  const [dadosConciliados, setDadosConciliados] = useState([]);
  const [contas, setContas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [confirmandoId, setConfirmandoId] = useState(null);
  const [desfazendoId, setDesfazendoId] = useState(null);
  const [dadosNaoConciliados, setDadosNaoConciliados] = useState([]);
  const [movimentacaoSelecionada, setMovimentacaoSelecionada] = useState(null);
  const [dadosNovoLancamento, setDadosNovoLancamento] = useState({
    bankAccountId: "",
    amount: "",
    type: "expense",
    description: "",
    transactionDate: "",
  });
  const [salvandoLancamento, setSalvandoLancamento] = useState(false);
  const [vinculandoMovimentacao, setVinculandoMovimentacao] = useState(null);
  const [lancamentoSelecionadoId, setLancamentoSelecionadoId] = useState("");
  const [confirmandoVinculo, setConfirmandoVinculo] = useState(false);

  async function carregarDados() {
    try {
      const [
        sugestoesResponse,
        contasResponse,
        conciliadosResponse,
        naoConciliadosResponse,
      ] = await Promise.all([
        getReconciliationSuggestions(),
        getBankAccounts(),
        getReconciledTransactions(),
        getUnreconciledTransactions(),
      ]);

      setDadosSugestoes(sugestoesResponse?.data || []);
      setDadosConciliados(conciliadosResponse?.data || []);
      setDadosNaoConciliados(naoConciliadosResponse?.data || []);
      setContas(contasResponse?.data?.items || contasResponse?.data || []);
      setErro("");
    } catch (error) {
      console.error("Erro ao carregar dados da conciliação:", error);
      setErro("Não foi possível carregar os dados da conciliação.");
    } finally {
      setCarregando(false);
    }
  }

  async function handleConfirmReconciliation(suggestion) {
    if (confirmandoId) return;

    try {
      setConfirmandoId(suggestion.id);
      setErro("");

      await confirmReconciliation(
        suggestion.id,
        suggestion.bankId
      );

      await carregarDados();
    } catch (error) {
      console.error("Erro ao confirmar conciliação:", error);
      setErro(
        error.message || "Não foi possível confirmar a conciliação."
      );
    } finally {
      setConfirmandoId(null);
    }
  }

  async function handleDesfazerConciliacao(item) {
    if (desfazendoId) return;

    const confirmar = window.confirm(
      "Deseja desfazer esta conciliação? Os dois lançamentos continuarão salvos e voltarão para Não conciliadas."
    );

    if (!confirmar) return;

    try {
      setDesfazendoId(item.id);
      setErro("");

      await undoReconciliation(item.id);
      await carregarDados();
      setActiveTab("unmatched");
    } catch (error) {
      console.error("Erro ao desfazer conciliação:", error);
      setErro(error.message || "Não foi possível desfazer a conciliação.");
    } finally {
      setDesfazendoId(null);
    }
  }

  async function handleVincularLancamento() {
    if (!vinculandoMovimentacao || !lancamentoSelecionadoId || confirmandoVinculo) return;

    try {
      setConfirmandoVinculo(true);
      setErro("");

      await confirmReconciliation(
        lancamentoSelecionadoId,
        vinculandoMovimentacao.id
      );

      setVinculandoMovimentacao(null);
      setLancamentoSelecionadoId("");
      await carregarDados();
    } catch (error) {
      console.error("Erro ao vincular lançamento:", error);
      setErro(error.message || "Não foi possível vincular os lançamentos.");
    } finally {
      setConfirmandoVinculo(false);
    }
  }

  async function handleCriarLancamento() {
    if (!movimentacaoSelecionada || salvandoLancamento) return;

    try {
      setSalvandoLancamento(true);
      setErro("");

      const resposta = await createTransaction({
        bankAccountId: dadosNovoLancamento.bankAccountId,
        amount: Number(dadosNovoLancamento.amount),
        type: dadosNovoLancamento.type,
        description: dadosNovoLancamento.description,
        transactionDate: dadosNovoLancamento.transactionDate,
      });

      await confirmReconciliation(
        resposta.data.id,
        movimentacaoSelecionada.id
      );

      setMovimentacaoSelecionada(null);

      await carregarDados();
    } catch (error) {
      console.error("Erro ao criar e conciliar lançamento:", error);
      setErro(
        error.message || "Não foi possível criar e conciliar o lançamento."
      );
    } finally {
      setSalvandoLancamento(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  function obterNomeConta(bankAccountId) {
    const conta = contas.find((item) => item.id === bankAccountId);

    if (!conta) return "Conta não identificada";

    return `${conta.bankName} - ${conta.accountName}`;
  }

  const visibleSuggestions = dadosSugestoes.filter((suggestion) => (
    (account === "all" || suggestion.bankAccountId === account) &&
    (typeFilter === "all" || suggestion.manualType === typeFilter) &&
    dentroDoPeriodo(suggestion.bankDate, periodFilter)
  ));

  const sugestoesFormatadas = visibleSuggestions.map((suggestion) => ({
    id: suggestion.manualId,
    bankId: suggestion.bankId,
    confidence: suggestion.confidence,
    reason: [
      "Mesmo valor",
      `${Number(suggestion.daysDifference)} dia(s) de diferença`,
      "Mesma conta",
    ],
    manual: {
      label: "Registro manual",
      description: suggestion.manualDescription || "Sem descrição",
      date: new Date(suggestion.manualDate).toLocaleDateString("pt-BR"),
      account: obterNomeConta(suggestion.bankAccountId),
      amount: Number(suggestion.manualAmount).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
      type: suggestion.manualType,
    },
    bank: {
      label: "Extrato bancário",
      description: suggestion.bankDescription || "Sem descrição",
      date: new Date(suggestion.bankDate).toLocaleDateString("pt-BR"),
      account: obterNomeConta(suggestion.bankAccountId),
      amount: Number(suggestion.bankAmount).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
      type: suggestion.bankType,
    },
  }));

  const conciliadosFormatados = dadosConciliados
    .filter((item) => (
      (account === "all" || item.bankAccountId === account) &&
      (typeFilter === "all" || item.manualType === typeFilter) &&
      dentroDoPeriodo(item.bankDate, periodFilter)
    ))
    .map((item) => ({
    id: item.reconciliationId,
    manual: {
      description: item.manualDescription || "Sem descrição",
      date: new Date(item.manualDate).toLocaleDateString("pt-BR"),
      amount: Number(item.manualAmount).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
    },
    bank: {
      description: item.bankDescription || "Sem descrição",
      date: new Date(item.bankDate).toLocaleDateString("pt-BR"),
      amount: Number(item.bankAmount).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
    },
  }));

  const conciliadosNoMes = dadosConciliados.filter((item) => {
    const dataConciliacao = new Date(item.manualDate);
    const hoje = new Date();

    return (
      dataConciliacao.getMonth() === hoje.getMonth() &&
      dataConciliacao.getFullYear() === hoje.getFullYear()
    );
  });



  const naoConciliadosFormatados = dadosNaoConciliados
    .filter((item) => (
      (account === "all" || item.bankAccountId === account) &&
      (typeFilter === "all" || item.type === typeFilter) &&
      dentroDoPeriodo(item.transactionDate, periodFilter)
    ))
    .map((item) => ({
      id: item.id,
      amountOriginal: Number(item.amount),
      bankAccountId: item.bankAccountId,
      transactionDate: item.transactionDate,
      description: item.description || "Sem descrição",
      date: new Date(item.transactionDate).toLocaleDateString("pt-BR"),
      amount: Number(item.amount).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      }),
      type: item.type,
      externalId: item.externalId,
      origem: item.externalId ? "Extrato bancário" : "Registro manual",
      account: obterNomeConta(item.bankAccountId),
    }));

  const tabs = [
    {
      id: "suggestions",
      label: "Sugestões",
      count: sugestoesFormatadas.length,
    },
    {
      id: "unmatched",
      label: "Não conciliadas",
      count: naoConciliadosFormatados.length,
    },
    {
      id: "matched",
      label: "Conciliadas",
      count: conciliadosFormatados.length,
    },
  ];

  const lancamentosDisponiveis = vinculandoMovimentacao
    ? dadosNaoConciliados.filter((item) => {
      if (
        item.externalId ||
        item.bankAccountId !== vinculandoMovimentacao.bankAccountId ||
        item.type !== vinculandoMovimentacao.type
      ) {
        return false;
      }

      const diferencaValor = Math.abs(
        Number(item.amount) - Number(vinculandoMovimentacao.amountOriginal)
      );
      const dataManual = new Date(item.transactionDate).getTime();
      const dataBanco = new Date(vinculandoMovimentacao.transactionDate).getTime();
      const diferencaDias = Math.abs(dataManual - dataBanco) / (1000 * 60 * 60 * 24);

      return diferencaValor <= 0.01 && diferencaDias <= 3;
    })
    : [];

  if (carregando) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-background px-6 py-8 text-foreground max-md:px-4 max-md:py-6 max-[520px]:px-3 max-[520px]:py-5">
        <div className="mx-auto w-full max-w-6xl">
          <ConciliacaoSkeleton />
        </div>
      </main>
    );
  }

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
          <div className="flex shrink-0 items-center gap-2 max-[520px]:w-full max-[520px]:flex-wrap">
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
              {contas.map((conta) => (
                <option key={conta.id} value={conta.id}>
                  {conta.bankName} - {conta.accountName}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="reconciliation-type">
              Filtrar por tipo
            </label>
            <select
              id="reconciliation-type"
              className="min-h-10 rounded-lg border border-border bg-card px-3 text-[0.8125rem] text-foreground max-[520px]:flex-1"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="all">Receitas e despesas</option>
              <option value="income">Receitas</option>
              <option value="expense">Despesas</option>
            </select>
            <label className="sr-only" htmlFor="reconciliation-period">
              Filtrar por período
            </label>
            <select
              id="reconciliation-period"
              className="min-h-10 rounded-lg border border-border bg-card px-3 text-[0.8125rem] text-foreground max-[520px]:flex-1"
              value={periodFilter}
              onChange={(event) => setPeriodFilter(event.target.value)}
            >
              <option value="all">Todo o período</option>
              <option value="today">Hoje</option>
              <option value="7days">Últimos 7 dias</option>
              <option value="month">Este mês</option>
              <option value="previousMonth">Mês anterior</option>
            </select>
            <button
              className="inline-grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground disabled:cursor-not-allowed"
              type="button"
              aria-label="Atualizar sugestões"
              title="Atualizar sugestões"
              onClick={carregarDados}
              disabled={carregando}
            >
              <RefreshCw
                size={16}
                className={cn(carregando && "animate-spin")}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>

        <section
          className="grid grid-cols-4 gap-4 max-md:grid-cols-2 max-md:gap-3"
          aria-label="Resumo da conciliação"
        >
          <SummaryCard
            label="Sugestões"
            value={dadosSugestoes.length}
            detail="aguardando sua decisão"
          />

          <SummaryCard
            label="Não conciliadas"
            value={dadosNaoConciliados.length}
            detail="sem correspondência"
          />

          <SummaryCard
            label="Valor pendente"
            value={dadosNaoConciliados
              .reduce((total, item) => total + Number(item.amount), 0)
              .toLocaleString("pt-BR", {
                style: "currency",
                currency: "BRL",
              })}
            detail="em registros sem par"
          />

          <SummaryCard
            label="Conciliadas no mês"
            value={conciliadosNoMes.length}
            detail="conciliações confirmadas"
          />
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
            {erro && (
              <div
                className={cn(
                  surface,
                  "border-status-discrepant px-4 py-3 text-sm text-status-discrepant"
                )}
                role="alert"
              >
                {erro}
              </div>
            )}
            {activeTab === "suggestions" ? (
              carregando ? (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-muted-foreground")}>
                  Carregando sugestões...
                </div>
              ) : erro ? (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-status-discrepant")}>
                  {erro}
                </div>
              ) : sugestoesFormatadas.length > 0 ? (
                sugestoesFormatadas.map((suggestion) => (
                  <SuggestionCard
                    key={suggestion.id}
                    suggestion={suggestion}
                    onConfirm={handleConfirmReconciliation}
                    confirmando={confirmandoId === suggestion.id}
                  />
                ))
              ) : (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-muted-foreground")}>
                  Nenhuma sugestão de conciliação encontrada.
                </div>
              )
            ) : activeTab === "matched" ? (
              carregando ? (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-muted-foreground")}>
                  Carregando conciliações...
                </div>
              ) : conciliadosFormatados.length > 0 ? (
                conciliadosFormatados.map((item) => (
                  <div key={item.id} className={cn(surface, "p-4")}>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        Conciliação confirmada
                      </span>
                      <span className="text-xs text-status-success">
                        Conciliada
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Registro manual</p>
                        <p className="text-sm font-medium">{item.manual.description}</p>
                        <p className="text-xs text-muted-foreground">{item.manual.date}</p>
                        <p className="text-sm font-semibold">{item.manual.amount}</p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">Extrato bancário</p>
                        <p className="text-sm font-medium">{item.bank.description}</p>
                        <p className="text-xs text-muted-foreground">{item.bank.date}</p>
                        <p className="text-sm font-semibold">{item.bank.amount}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex justify-end border-t border-border pt-3">
                      <button
                        type="button"
                        onClick={() => handleDesfazerConciliacao(item)}
                        disabled={Boolean(desfazendoId)}
                        className="inline-flex items-center gap-2 rounded-lg border border-input px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Undo2 size={14} aria-hidden="true" />
                        {desfazendoId === item.id ? "Desfazendo..." : "Desfazer conciliação"}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-muted-foreground")}>
                  Nenhuma conciliação confirmada encontrada.
                </div>
              )
            ) : (
              carregando ? (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-muted-foreground")}>
                  Carregando movimentações...
                </div>
              ) : naoConciliadosFormatados.length > 0 ? (
                naoConciliadosFormatados.map((item) => (
                  <div key={item.id} className={cn(surface, "p-4")}>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {item.origem}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.type === "income" ? "Receita" : "Despesa"}
                      </span>
                    </div>

                    <p className="text-sm font-medium">{item.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.date} · {item.account}
                    </p>
                    <p className="mt-2 text-sm font-semibold">{item.amount}</p>
                    {item.externalId && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setVinculandoMovimentacao(item)}
                          className="rounded-lg border border-input px-4 py-2 text-sm font-medium transition hover:bg-muted"
                        >
                          Vincular existente
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMovimentacaoSelecionada(item);

                            setDadosNovoLancamento({
                              bankAccountId: item.bankAccountId,
                              amount: String(item.amountOriginal),
                              type: item.type,
                              description: item.description,
                              transactionDate: new Date(item.transactionDate).toISOString(),
                            });
                          }}
                          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-90"
                        >
                          Criar lançamento
                        </button>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className={cn(surface, "px-4 py-8 text-center text-sm text-muted-foreground")}>
                  Nenhuma movimentação não conciliada encontrada.
                </div>
              )
            )}
          </div>
        </section>
      </div>
      {movimentacaoSelecionada && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className={cn(surface, "w-full max-w-lg rounded-xl p-6 shadow-xl")}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                Criar lançamento
              </h2>

              <button
                type="button"
                onClick={() => setMovimentacaoSelecionada(null)}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Fechar modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Conta bancária
                </label>
                <input
                  type="text"
                  value={movimentacaoSelecionada.account}
                  disabled
                  className="w-full rounded-lg border border-input bg-muted px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Descrição
                </label>
                <input
                  type="text"
                  value={dadosNovoLancamento.description}
                  onChange={(e) =>
                    setDadosNovoLancamento((anterior) => ({
                      ...anterior,
                      description: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Valor (do extrato)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={dadosNovoLancamento.amount}
                    readOnly
                    onChange={(e) =>
                      setDadosNovoLancamento((anterior) => ({
                        ...anterior,
                        amount: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Tipo (do extrato)
                  </label>
                  <select
                    value={dadosNovoLancamento.type}
                    disabled
                    onChange={(e) =>
                      setDadosNovoLancamento((anterior) => ({
                        ...anterior,
                        type: e.target.value,
                      }))
                    }
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="income">Receita</option>
                    <option value="expense">Despesa</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Data (do extrato)
                </label>
                <input
                  type="date"
                  value={dadosNovoLancamento.transactionDate.slice(0, 10)}
                  disabled
                  onChange={(e) =>
                    setDadosNovoLancamento((anterior) => ({
                      ...anterior,
                      transactionDate: new Date(
                        `${e.target.value}T12:00:00`
                      ).toISOString(),
                    }))
                  }
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setMovimentacaoSelecionada(null)}
                  disabled={salvandoLancamento}
                  className="rounded-lg border border-input px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={handleCriarLancamento}
                  disabled={
                    salvandoLancamento ||
                    !dadosNovoLancamento.description.trim() ||
                    Number(dadosNovoLancamento.amount) <= 0
                  }
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {salvandoLancamento ? "Salvando..." : "Salvar e conciliar"}
                </button>
              </div>
          </div>
        </div>
      )}
      {vinculandoMovimentacao && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !confirmandoVinculo) {
              setVinculandoMovimentacao(null);
              setLancamentoSelecionadoId("");
            }
          }}
        >
          <div className={cn(surface, "w-full max-w-lg rounded-xl p-6 shadow-xl")}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">
                Vincular lançamento existente
              </h2>
              <button
                type="button"
                onClick={() => {
                  setVinculandoMovimentacao(null);
                  setLancamentoSelecionadoId("");
                }}
                disabled={confirmandoVinculo}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                aria-label="Fechar modal"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mb-4 text-sm text-muted-foreground">
              Escolha o registro manual que corresponde a esta movimentação.
              Só são exibidos lançamentos da mesma conta e tipo, com valor e data
              dentro dos critérios aceitos pela conciliação.
            </p>

            <div className="rounded-lg bg-muted p-3">
              <p className="text-sm font-medium">{vinculandoMovimentacao.description}</p>
              <p className="text-xs text-muted-foreground">
                {vinculandoMovimentacao.date} · {vinculandoMovimentacao.amount}
              </p>
            </div>

            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              <h3 className="text-sm font-semibold">Lançamentos compatíveis</h3>

              {lancamentosDisponiveis.length > 0 ? (
                lancamentosDisponiveis.map((item) => {
                  const selecionado = lancamentoSelecionadoId === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLancamentoSelecionadoId(item.id)}
                      aria-pressed={selecionado}
                      className={cn(
                        "w-full rounded-lg border p-3 text-left transition",
                        selecionado
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted"
                      )}
                    >
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">
                            {item.description || "Sem descrição"}
                          </span>
                          <span className="mt-1 block text-xs text-muted-foreground">
                            {new Date(item.transactionDate).toLocaleDateString("pt-BR")}
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-semibold">
                          {Number(item.amount).toLocaleString("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                          })}
                        </span>
                      </span>
                      {selecionado && (
                        <span className="mt-2 flex items-center gap-1 text-xs font-medium text-primary">
                          <Check size={14} /> Selecionado
                        </span>
                      )}
                    </button>
                  );
                })
              ) : (
                <p className="rounded-lg bg-muted p-4 text-center text-sm text-muted-foreground">
                  Nenhum lançamento manual compatível foi encontrado. Você pode
                  criar um lançamento a partir do extrato.
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setVinculandoMovimentacao(null);
                  setLancamentoSelecionadoId("");
                }}
                disabled={confirmandoVinculo}
                className="rounded-lg border border-input px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleVincularLancamento}
                disabled={!lancamentoSelecionadoId || confirmandoVinculo}
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                {confirmandoVinculo ? "Vinculando..." : "Confirmar vínculo"}
              </button>
            </div>
          </div>
        </div>
      )}

    </main>
  );
}

export default Conciliacao;
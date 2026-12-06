import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

import {
  getReconciliationSuggestions,
  confirmReconciliation,
  getReconciledTransactions,
  getUnreconciledTransactions,
} from "@/api/reconciliationApi";
import { getBankAccounts } from "@/api/bankAccountApi";
import { createTransaction } from "@/api/transactionApi";

const surface = "rounded-xl border border-border bg-card shadow-xs";

function formatarValor(value) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarData(value) {
  if (!value) return "Data não informada";
  return new Date(value).toLocaleDateString("pt-BR");
}

function CartaoMovimentacao({ titulo, descricao, data, conta, valor, tipo }) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-4">
      <p className="mb-2 text-xs font-medium text-muted-foreground">{titulo}</p>
      <p className="truncate text-sm font-semibold">{descricao || "Sem descrição"}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {formatarData(data)}{conta ? ` · ${conta}` : ""}
      </p>
      <p className={cn("mt-3 text-base font-bold", tipo === "income" && "text-status-paid")}>
        {tipo === "income" ? "+ " : "− "}{valor}
      </p>
    </div>
  );
}

function Modal({ titulo, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <section className={cn(surface, "w-full max-w-lg p-5 shadow-xl")} role="dialog" aria-modal="true" aria-label={titulo}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function Conciliacao() {
  const [sugestoes, setSugestoes] = useState([]);
  const [naoConciliados, setNaoConciliados] = useState([]);
  const [conciliados, setConciliados] = useState([]);
  const [contas, setContas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [confirmandoId, setConfirmandoId] = useState(null);
  const [movimentacaoCriacao, setMovimentacaoCriacao] = useState(null);
  const [descricaoNova, setDescricaoNova] = useState("");
  const [salvandoNova, setSalvandoNova] = useState(false);
  const [movimentacaoVinculo, setMovimentacaoVinculo] = useState(null);
  const [lancamentoSelecionadoId, setLancamentoSelecionadoId] = useState("");
  const [confirmandoVinculo, setConfirmandoVinculo] = useState(false);

  async function carregarDados() {
    setCarregando(true);
    try {
      const [sugestoesResponse, naoConciliadosResponse, conciliadosResponse, contasResponse] = await Promise.all([
        getReconciliationSuggestions(),
        getUnreconciledTransactions(),
        getReconciledTransactions(),
        getBankAccounts(),
      ]);

      setSugestoes(sugestoesResponse?.data || []);
      setNaoConciliados(naoConciliadosResponse?.data || []);
      setConciliados(conciliadosResponse?.data || []);
      setContas(contasResponse?.data?.items || contasResponse?.data || []);
      setErro("");
    } catch (error) {
      console.error("Erro ao carregar conciliação:", error);
      setErro(error.message || "Não foi possível carregar a conciliação.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  const obterNomeConta = (id) => {
    const conta = contas.find((item) => item.id === id);
    return conta ? `${conta.bankName} - ${conta.accountName}` : "Conta bancária";
  };

  const idsComSugestao = useMemo(
    () => new Set(sugestoes.map((item) => item.bankId)),
    [sugestoes],
  );

  const movimentacoesSemSugestao = naoConciliados.filter(
    (item) => item.externalId && !idsComSugestao.has(item.id),
  );

  const lancamentosCompativeis = useMemo(() => {
    if (!movimentacaoVinculo) return [];

    return naoConciliados.filter((item) => {
      if (
        item.externalId ||
        item.bankAccountId !== movimentacaoVinculo.bankAccountId ||
        item.type !== movimentacaoVinculo.type
      ) return false;

      const diferencaValor = Math.abs(Number(item.amount) - Number(movimentacaoVinculo.amount));
      const diferencaDias = Math.abs(
        new Date(item.transactionDate).getTime() -
        new Date(movimentacaoVinculo.transactionDate).getTime()
      ) / (1000 * 60 * 60 * 24);

      return diferencaValor <= 0.01 && diferencaDias <= 3;
    });
  }, [naoConciliados, movimentacaoVinculo]);

  async function handleConfirmar(sugestao) {
    if (confirmandoId) return;
    try {
      setConfirmandoId(sugestao.manualId);
      await confirmReconciliation(sugestao.manualId, sugestao.bankId);
      await carregarDados();
    } catch (error) {
      setErro(error.message || "Não foi possível confirmar essa conciliação.");
    } finally {
      setConfirmandoId(null);
    }
  }

  async function handleCriarELigar() {
    if (!movimentacaoCriacao || !descricaoNova.trim() || salvandoNova) return;

    try {
      setSalvandoNova(true);
      const resposta = await createTransaction({
        bankAccountId: movimentacaoCriacao.bankAccountId,
        amount: Number(movimentacaoCriacao.amount),
        type: movimentacaoCriacao.type,
        description: descricaoNova.trim(),
        transactionDate: movimentacaoCriacao.transactionDate,
      });

      await confirmReconciliation(resposta.data.id, movimentacaoCriacao.id);
      setMovimentacaoCriacao(null);
      await carregarDados();
    } catch (error) {
      setErro(error.message || "Não foi possível criar e conciliar o lançamento.");
    } finally {
      setSalvandoNova(false);
    }
  }

  async function handleVincularExistente() {
    if (!movimentacaoVinculo || !lancamentoSelecionadoId || confirmandoVinculo) return;

    try {
      setConfirmandoVinculo(true);
      await confirmReconciliation(lancamentoSelecionadoId, movimentacaoVinculo.id);
      setMovimentacaoVinculo(null);
      setLancamentoSelecionadoId("");
      await carregarDados();
    } catch (error) {
      setErro(error.message || "Não foi possível vincular os lançamentos.");
    } finally {
      setConfirmandoVinculo(false);
    }
  }

  if (carregando) {
    return (
      <main className="min-h-[calc(100vh-4rem)] bg-background px-6 py-8 text-foreground">
        <div className="mx-auto max-w-5xl space-y-4">
          <div className="h-8 w-56 animate-pulse rounded bg-muted" />
          <div className="h-20 animate-pulse rounded-xl bg-muted" />
          <div className="h-40 animate-pulse rounded-xl bg-muted" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background px-6 py-8 text-foreground max-md:px-4">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Conciliação</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Confira se os lançamentos que você cadastrou correspondem às movimentações do seu extrato bancário.
            </p>
          </div>
          <button
            type="button"
            onClick={carregarDados}
            disabled={carregando}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-muted disabled:opacity-60"
          >
            <RefreshCw size={16} /> Atualizar
          </button>
        </header>

        <section className={cn(surface, "p-4")}>
          <h2 className="text-sm font-semibold">Como funciona?</h2>
          <ol className="mt-3 grid gap-3 text-sm text-muted-foreground sm:grid-cols-3">
            <li><span className="mb-1 block font-semibold text-foreground">1. Importe o extrato</span>Envie seu arquivo OFX pela página de Extratos.</li>
            <li><span className="mb-1 block font-semibold text-foreground">2. Confira as sugestões</span>O sistema procura lançamentos com valor e data compatíveis.</li>
            <li><span className="mb-1 block font-semibold text-foreground">3. Confirme</span>Você decide se os dois registros representam a mesma movimentação.</li>
          </ol>
          <Link to="/extratos" className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary no-underline hover:underline">
            <Upload size={15} /> Ir para Extratos e importar arquivo
          </Link>
        </section>

        <section className="grid gap-3 sm:grid-cols-2" aria-label="Resumo da conciliação">
          <div className={cn(surface, "p-4")}>
            <p className="text-sm text-muted-foreground">Precisam da sua análise</p>
            <p className="mt-1 text-2xl font-bold">{sugestoes.length}</p>
            <p className="text-xs text-muted-foreground">sugestões aguardando confirmação</p>
          </div>
          <div className={cn(surface, "p-4")}>
            <p className="text-sm text-muted-foreground">Já conferidas</p>
            <p className="mt-1 text-2xl font-bold">{conciliados.length}</p>
            <p className="text-xs text-muted-foreground">conciliações confirmadas por você</p>
          </div>
        </section>

        {erro && (
          <div className="rounded-lg border border-status-discrepant/40 bg-status-discrepant/5 px-4 py-3 text-sm text-status-discrepant" role="alert">
            {erro}
          </div>
        )}

        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-semibold">Sugestões para conferir</h2>
            <p className="text-sm text-muted-foreground">
              Compare os dois registros. Se forem a mesma movimentação, confirme.
            </p>
          </div>

          {sugestoes.length ? sugestoes.map((item) => (
            <article key={item.manualId + item.bankId} className={cn(surface, "space-y-3 p-4")}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold">Possível correspondência</span>
                <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
                  {Number(item.daysDifference) === 0 ? "Mesma data" : `${Number(item.daysDifference)} dia(s) de diferença`}
                </span>
              </div>
              <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <CartaoMovimentacao
                  titulo="Seu lançamento"
                  descricao={item.manualDescription}
                  data={item.manualDate}
                  conta={obterNomeConta(item.bankAccountId)}
                  valor={formatarValor(item.manualAmount)}
                  tipo={item.manualType}
                />
                <ArrowLeftRight className="mx-auto text-muted-foreground max-sm:rotate-90" size={20} />
                <CartaoMovimentacao
                  titulo="Movimentação do extrato"
                  descricao={item.bankDescription}
                  data={item.bankDate}
                  conta={obterNomeConta(item.bankAccountId)}
                  valor={formatarValor(item.bankAmount)}
                  tipo={item.bankType}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">O sistema encontrou valor e conta compatíveis. A confirmação é sua.</p>
                <button
                  type="button"
                  onClick={() => handleConfirmar(item)}
                  disabled={confirmandoId !== null}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                >
                  <Check size={16} />
                  {confirmandoId === item.manualId ? "Confirmando..." : "Confirmar correspondência"}
                </button>
              </div>
            </article>
          )) : (
            <div className={cn(surface, "p-6 text-center")}>
              <Check className="mx-auto mb-2 text-status-paid" size={24} />
              <p className="font-semibold">Nenhuma sugestão pendente</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Quando houver lançamentos compatíveis com o extrato, eles aparecerão aqui.
              </p>
            </div>
          )}
        </section>

        <details className={cn(surface, "group p-4")}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
            <span>Movimentações do extrato sem correspondência ({movimentacoesSemSugestao.length})</span>
            <ChevronDown className="transition group-open:rotate-180" size={18} />
          </summary>
          <p className="mt-2 text-sm text-muted-foreground">
            Se você ainda não cadastrou esse lançamento, pode criá-lo aqui. Se já cadastrou, procure um registro compatível para vincular.
          </p>
          <div className="mt-4 space-y-3">
            {movimentacoesSemSugestao.length ? movimentacoesSemSugestao.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{item.description || "Movimentação do banco"}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatarData(item.transactionDate)} · {obterNomeConta(item.bankAccountId)} · {item.type === "income" ? "Receita" : "Despesa"}
                  </p>
                  <p className="mt-1 text-sm font-bold">{formatarValor(item.amount)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMovimentacaoVinculo(item);
                      setLancamentoSelecionadoId("");
                    }}
                    className="min-h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-muted"
                  >
                    Vincular lançamento
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMovimentacaoCriacao(item);
                      setDescricaoNova(item.description || "");
                    }}
                    className="min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90"
                  >
                    Criar lançamento
                  </button>
                </div>
              </div>
            )) : (
              <p className="rounded-lg bg-muted/50 p-4 text-center text-sm text-muted-foreground">
                Não há outras movimentações do extrato aguardando análise.
              </p>
            )}
          </div>
        </details>

        <details className={cn(surface, "group p-4")}>
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">
            <span>Conciliações realizadas ({conciliados.length})</span>
            <ChevronDown className="transition group-open:rotate-180" size={18} />
          </summary>
          <div className="mt-4 space-y-3">
            {conciliados.length ? conciliados.map((item) => (
              <div key={item.reconciliationId} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
                <div>
                  <p className="text-xs text-muted-foreground">Seu lançamento</p>
                  <p className="text-sm font-medium">{item.manualDescription || "Sem descrição"}</p>
                  <p className="text-xs text-muted-foreground">{formatarData(item.manualDate)}</p>
                  <p className="mt-1 text-sm font-bold">{formatarValor(item.manualAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Movimentação do extrato</p>
                  <p className="text-sm font-medium">{item.bankDescription || "Sem descrição"}</p>
                  <p className="text-xs text-muted-foreground">{formatarData(item.bankDate)}</p>
                  <p className="mt-1 text-sm font-bold">{formatarValor(item.bankAmount)}</p>
                </div>
              </div>
            )) : (
              <p className="text-sm text-muted-foreground">Você ainda não confirmou nenhuma conciliação.</p>
            )}
          </div>
        </details>
      </div>

      {movimentacaoCriacao && (
        <Modal titulo="Criar lançamento a partir do extrato" onClose={() => !salvandoNova && setMovimentacaoCriacao(null)}>
          <p className="mb-4 text-sm text-muted-foreground">
            Os dados de conta, valor, tipo e data serão aproveitados do extrato. Informe ou ajuste a descrição.
          </p>
          <div className="space-y-3">
            <div className="rounded-lg bg-muted/50 p-3 text-sm">
              <p className="font-semibold">{formatarValor(movimentacaoCriacao.amount)} · {movimentacaoCriacao.type === "income" ? "Receita" : "Despesa"}</p>
              <p className="mt-1 text-xs text-muted-foreground">{formatarData(movimentacaoCriacao.transactionDate)} · {obterNomeConta(movimentacaoCriacao.bankAccountId)}</p>
            </div>
            <label className="block text-sm font-medium">
              Descrição do lançamento
              <input
                value={descricaoNova}
                onChange={(event) => setDescricaoNova(event.target.value)}
                className="mt-1 min-h-10 w-full rounded-lg border border-input bg-background px-3"
                maxLength={150}
                autoFocus
              />
            </label>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setMovimentacaoCriacao(null)} disabled={salvandoNova} className="min-h-10 rounded-lg border border-border px-4 text-sm">Cancelar</button>
            <button type="button" onClick={handleCriarELigar} disabled={!descricaoNova.trim() || salvandoNova} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {salvandoNova ? "Salvando..." : "Criar e conciliar"}
            </button>
          </div>
        </Modal>
      )}

      {movimentacaoVinculo && (
        <Modal titulo="Vincular lançamento existente" onClose={() => !confirmandoVinculo && setMovimentacaoVinculo(null)}>
          <p className="mb-3 text-sm text-muted-foreground">
            Selecione o lançamento manual que corresponde a esta movimentação do extrato.
          </p>
          <div className="mb-3 rounded-lg bg-muted/50 p-3">
            <p className="text-sm font-semibold">{movimentacaoVinculo.description || "Movimentação do banco"}</p>
            <p className="mt-1 text-xs text-muted-foreground">{formatarData(movimentacaoVinculo.transactionDate)} · {formatarValor(movimentacaoVinculo.amount)}</p>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {lancamentosCompativeis.length ? lancamentosCompativeis.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLancamentoSelecionadoId(item.id)}
                aria-pressed={lancamentoSelecionadoId === item.id}
                className={cn(
                  "w-full rounded-lg border p-3 text-left",
                  lancamentoSelecionadoId === item.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted",
                )}
              >
                <span className="block text-sm font-semibold">{item.description || "Sem descrição"}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{formatarData(item.transactionDate)} · {formatarValor(item.amount)}</span>
              </button>
            )) : (
              <p className="rounded-lg bg-muted/50 p-4 text-center text-sm text-muted-foreground">
                Não encontramos lançamentos manuais compatíveis. Você pode criar um lançamento a partir do extrato.
              </p>
            )}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setMovimentacaoVinculo(null)} disabled={confirmandoVinculo} className="min-h-10 rounded-lg border border-border px-4 text-sm">Cancelar</button>
            <button type="button" onClick={handleVincularExistente} disabled={!lancamentoSelecionadoId || confirmandoVinculo} className="min-h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {confirmandoVinculo ? "Vinculando..." : "Confirmar vínculo"}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default Conciliacao;

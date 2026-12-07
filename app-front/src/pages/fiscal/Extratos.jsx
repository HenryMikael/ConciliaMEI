import { useEffect, useMemo, useRef, useState } from "react";
import {
  getTransactions,
  updateTransactionCategory,
} from "../../api/transactionApi";
import { getBankAccounts } from "../../api/bankAccountApi";
import { importOFX, importCSV } from "../../api/ofxApi";
import { getCategories } from "../../api/categoryApi";
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  FileText,
  Search,
  Wallet,
  X,
} from "lucide-react";

const formatarMoeda = (valor) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor || 0);

const formatarData = (data) => {
  if (!data) return "—";
  return new Date(`${data}T12:00:00`).toLocaleDateString("pt-BR");
};

function mapearTransacoes(listaTransacoes, contas) {
  const nomesContas = new Map(
    contas.map((conta) => [
      conta.id,
      conta.accountName || conta.bankName || "Conta bancária",
    ])
  );

  return listaTransacoes.map((item) => ({
    id: item.id,
    descricao: item.description,
    tipo: item.type === "income" ? "receita" : "despesa",
    categoria: item.categoryName || "",
    categoryId: item.categoryId || "",
    conta: nomesContas.get(item.bankAccountId) || "Sem conta",
    data: item.transactionDate?.slice(0, 10),
    valor: Number(item.amount),
    status: item.status || "Registrada",
  }));
}

function obterDatasPeriodo(periodo) {
  const hoje = new Date();
  const inicio = new Date(hoje);
  const fim = new Date(hoje);

  switch (periodo) {
    case "hoje":
      break;

    case "7dias":
      inicio.setDate(hoje.getDate() - 6);
      break;

    case "mes":
      inicio.setDate(1);
      break;

    case "anterior":
      inicio.setDate(1);
      inicio.setMonth(hoje.getMonth() - 1);

      fim.setDate(0);
      break;

    default:
      return {};
  }

  const formatar = (data) => {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
  };

  return {
    startDate: formatar(inicio),
    endDate: formatar(fim),
  };
}

function ExtratosSkeleton() {
  return (
    <main className="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-8 animate-pulse">

        {/* Cabeçalho */}
        <section className="flex items-center justify-between">
          <div className="space-y-3">
            <div className="h-4 w-32 rounded bg-muted" />
            <div className="h-8 w-64 rounded bg-muted" />
            <div className="h-4 w-80 max-w-full rounded bg-muted" />
          </div>

          <div className="h-11 w-40 rounded-lg bg-muted" />
        </section>

        {/* Importação OFX */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="h-6 w-40 rounded bg-muted" />
          <div className="h-4 w-72 max-w-full rounded bg-muted" />
          <div className="h-10 w-full rounded-lg bg-muted" />
          <div className="h-10 w-full rounded-lg bg-muted" />
          <div className="h-10 w-36 rounded-lg bg-muted" />
        </section>



        {/* Indicadores */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-border bg-card p-5 space-y-4"
            >
              <div className="h-4 w-32 rounded bg-muted" />
              <div className="h-8 w-40 rounded bg-muted" />
              <div className="h-3 w-48 max-w-full rounded bg-muted" />
            </div>
          ))}
        </section>

        {/* Filtros */}
        <section className="rounded-xl border border-border bg-card p-5 space-y-5">
          <div className="h-5 w-40 rounded bg-muted" />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-11 rounded-lg bg-muted" />
            ))}
          </div>
        </section>

        {/* Histórico */}
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border p-5 space-y-3">
            <div className="h-5 w-44 rounded bg-muted" />
            <div className="h-4 w-56 rounded bg-muted" />
          </div>

          <div className="space-y-5 p-5">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/3 rounded bg-muted" />
                  <div className="h-3 w-1/5 rounded bg-muted" />
                </div>
                <div className="h-5 w-24 rounded bg-muted" />
              </div>
            ))}
          </div>
        </section>

      </div>
    </main>
  );
}

export default function Extratos() {
  const [busca, setBusca] = useState("");
  const [buscaDebounced, setBuscaDebounced] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [periodo, setPeriodo] = useState("todos");

  const [movimentacoes, setMovimentacoes] = useState([]);
  const [contas, setContas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [arquivoOFX, setArquivoOFX] = useState(null);
  const [arquivoCSV, setArquivoCSV] = useState(null);
  const [importandoCSV, setImportandoCSV] = useState(false);
  const [mensagemCSV, setMensagemCSV] = useState("");
  const [erroCSV, setErroCSV] = useState(false);
  const arquivoCSVInputRef = useRef(null);
  const [contaSelecionada, setContaSelecionada] = useState("");
  const [importando, setImportando] = useState(false);
  const [mensagemImportacao, setMensagemImportacao] = useState("");
  const [erroImportacao, setErroImportacao] = useState(false);

  const arquivoInputRef = useRef(null);

  // Estados da paginação
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalMovimentacoes, setTotalMovimentacoes] = useState(0);
  const [categorias, setCategorias] = useState([]);

  const [atualizarLista, setAtualizarLista] = useState(0);
  const [categoriasAtualizando, setCategoriasAtualizando] = useState([]);
  const [exportando, setExportando] = useState(false);
  const [erroCategoria, setErroCategoria] = useState("");
  const [erroExportacao, setErroExportacao] = useState("");

  const LIMITE_POR_PAGINA = 20;

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [transacoesResponse, contasResponse, categoriasResponse] =
          await Promise.all([
            getTransactions({
              page: pagina,
              limit: LIMITE_POR_PAGINA,
              type: tipo === "todos" ? "" : tipo,
              search: buscaDebounced || undefined,
              ...obterDatasPeriodo(periodo),
            }),
            getBankAccounts(),
            getCategories(),
          ]);

        const listaContas = contasResponse?.data || [];
        setContas(listaContas);
        setCategorias(categoriasResponse?.data || []);

        const listaTransacoes = transacoesResponse?.data?.items || [];

        setMovimentacoes(
          mapearTransacoes(listaTransacoes, listaContas)
        );

        // Atualização da paginação recebida do backend
        const paginacao = transacoesResponse.data.pagination;
        if (paginacao) {
          setTotalPaginas(paginacao.totalPages);
          setTotalMovimentacoes(paginacao.total);
        }
      } catch (error) {
        setErro(error.message || "Erro ao carregar movimentações.");
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
    // O useEffect agora roda sempre que a página ou os filtros mudarem
  }, [pagina, buscaDebounced, tipo, periodo, atualizarLista]);

  // Debounce da busca: atualiza buscaDebounced 400ms após o usuário parar de digitar
  useEffect(() => {
    const timeout = setTimeout(() => {
      setBuscaDebounced(busca);
    }, 400);

    return () => clearTimeout(timeout);
  }, [busca]);

  // Função para resetar a página para 1 quando um filtro mudar
  const handleFiltroChange = (setter) => (e) => {
    setter(e.target.value);
    setPagina(1); // Volta para a primeira página ao filtrar
  };

  async function handleImportarOFX(e) {
    e.preventDefault();

    if (!arquivoOFX || !contaSelecionada) {
      setErroImportacao(true);
      setMensagemImportacao("Selecione um arquivo OFX e uma conta bancária.");
      return;
    }

    try {
      setImportando(true);
      setErroImportacao(false);
      setMensagemImportacao("");

      const response = await importOFX(arquivoOFX, contaSelecionada);
      const resultado = response.data;

      setMensagemImportacao(
        `Importação concluída! ${resultado.imported ?? 0} movimentações importadas e ${resultado.duplicates ?? 0} duplicadas ignoradas.`
      );

      setArquivoOFX(null);

      if (arquivoInputRef.current) {
        arquivoInputRef.current.value = "";
      }

      // Recarrega a primeira página para mostrar os novos dados
      // Atualiza a lista mantendo os filtros ativos
      setPagina(1);
      setAtualizarLista((anterior) => anterior + 1);

    } catch (error) {
      setErroImportacao(true);
      setMensagemImportacao(error.message || "Erro ao importar arquivo OFX.");
    } finally {
      setImportando(false);
    }
  }

  async function handleImportarCSV(event) {
    event.preventDefault();

    if (!arquivoCSV || !contaSelecionada) {
      setErroCSV(true);
      setMensagemCSV("Selecione uma conta bancária e um arquivo CSV.");
      return;
    }

    try {
      setImportandoCSV(true);
      setErroCSV(false);
      setMensagemCSV("");

      const response = await importCSV(arquivoCSV, contaSelecionada);
      const resultado = response.data;

      setMensagemCSV(
        `Importação concluída! ${resultado.imported ?? 0} movimentações importadas e ${resultado.duplicates ?? 0} duplicadas ignoradas.`
      );
      setArquivoCSV(null);
      if (arquivoCSVInputRef.current) arquivoCSVInputRef.current.value = "";
      setPagina(1);
      setAtualizarLista((previous) => previous + 1);
    } catch (error) {
      setErroCSV(true);
      setMensagemCSV(error.message || "Erro ao importar arquivo CSV.");
    } finally {
      setImportandoCSV(false);
    }
  }

  async function handleCategoriaChange(transactionId, categoryId) {

    if (categoriasAtualizando.includes(transactionId)) return;

    setCategoriasAtualizando((anterior) => [
      ...anterior,
      transactionId,
    ]);

    setErroCategoria("");

    try {
      await updateTransactionCategory(
        transactionId,
        categoryId || null
      );

      setMovimentacoes((anteriores) =>
        anteriores.map((item) =>
          item.id === transactionId
            ? {
              ...item,
              categoryId: categoryId || "",
              categoria:
                categorias.find((cat) => cat.id === categoryId)?.name || "",
            }
            : item
        )
      );
    } catch (error) {
      console.error("Erro ao atualizar categoria:", error);
      setErroCategoria("Não foi possível atualizar a categoria.");
    } finally {
      setCategoriasAtualizando((anterior) =>
        anterior.filter((id) => id !== transactionId)
      );
    }
  }
  // Extratos filtrados agora é apenas a lista que veio da API.
  // Os filtros devem ser feitos no backend (ou removidos daqui se a API não suportar).
  const extratosFiltrados = movimentacoes;

  const totais = useMemo(() => {
    const entradas = extratosFiltrados
      .filter((item) => item.tipo === "receita")
      .reduce((total, item) => total + Number(item.valor || 0), 0);

    const saidas = extratosFiltrados
      .filter((item) => item.tipo === "despesa")
      .reduce((total, item) => total + Number(item.valor || 0), 0);

    return {
      entradas,
      saidas,
      saldo: entradas - saidas,
    };
  }, [extratosFiltrados]);

  async function exportarCSV() {
    let paginaComErro = 1;
    if (extratosFiltrados.length === 0) return;

    setErroExportacao("");

    try {
      setExportando(true);
      setErroExportacao("");

      const primeiraResposta = await getTransactions({
        page: 1,
        limit: 100,
        type: tipo === "todos" ? "" : tipo,
        search: buscaDebounced || undefined,
        ...obterDatasPeriodo(periodo),
      });

      const todasTransacoes = [
        ...(primeiraResposta?.data?.items || []),
      ];

      const totalPaginasExportacao =
        primeiraResposta?.data?.pagination?.totalPages || 1;

      for (let paginaAtual = 2; paginaAtual <= totalPaginasExportacao; paginaAtual++) {
        paginaComErro = paginaAtual;
        const resposta = await getTransactions({
          page: paginaAtual,
          limit: 100,
          type: tipo === "todos" ? "" : tipo,
          search: buscaDebounced || undefined,
          ...obterDatasPeriodo(periodo),
        });

        todasTransacoes.push(...(resposta?.data?.items || []));
      }

      const transacoesParaExportar = mapearTransacoes(todasTransacoes, contas);

      const cabecalho = [
        "Descricao",
        "Tipo",
        "Categoria",
        "Conta",
        "Data",
        "Valor",
        "Status",
      ];

      const linhas = transacoesParaExportar.map((item) => [
        item.descricao,
        item.tipo,
        item.categoria,
        item.conta,
        item.data,
        item.valor,
        item.status,
      ]);

      const conteudo = [cabecalho, ...linhas]
        .map((linha) =>
          linha.map((valor) => `"${String(valor ?? "").replaceAll('"', '""')}"`).join(";")
        )
        .join("\n");

      const arquivo = new Blob(["\uFEFF" + conteudo], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(arquivo);
      const link = document.createElement("a");

      link.href = url;
      link.download = "extratos-conciliamei.csv";
      link.click();

      URL.revokeObjectURL(url);

    } catch (error) {
      console.error("Erro ao exportar CSV:", error);
      setErroExportacao(
        `Não foi possível exportar o extrato. Falha ao carregar a página ${paginaComErro}.`
      );
    } finally {
      setExportando(false);
    }
  }

  const limparFiltros = () => {
    setBusca("");
    setBuscaDebounced("");
    setTipo("todos");
    setPeriodo("todos");
    setPagina(1);
  };

  if (carregando && movimentacoes.length === 0) {
    return <ExtratosSkeleton />;
  }

  return (
    <main className="min-h-screen bg-background text-foreground px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Cabeçalho */}
        <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">
              Financeiro / Extratos
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">
              Extratos financeiros
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Consulte e acompanhe as movimentações financeiras do seu negócio.
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <button
              onClick={exportarCSV}
              disabled={exportando || carregando || extratosFiltrados.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={18} />
              {exportando ? "Exportando..." : "Exportar extrato"}
            </button>

            {erroExportacao && (
              <p className="text-sm text-destructive" role="alert">
                {erroExportacao}
              </p>
            )}
          </div>
        </section>

        {/* Erro Global */}
        {erro && (
          <div className="rounded-lg bg-red-500/10 p-4 text-sm text-red-600">
            {erro}
          </div>
        )}

        {/* Formulário de Importação OFX */}
        {/* Formulário de Importação OFX */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Importar extrato OFX
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Envie o arquivo do seu banco para lançar as movimentações.
              </p>
            </div>

            {mensagemImportacao && (
              <span
                role="status"
                className={`text-xs font-medium ${erroImportacao ? "text-red-500" : "text-green-600"
                  }`}
              >
                {mensagemImportacao}
              </span>
            )}
          </div>

          <form
            onSubmit={handleImportarOFX}
            className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-center"
          >
            <select
              value={contaSelecionada}
              onChange={(e) => setContaSelecionada(e.target.value)}
              disabled={importando}
              required
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
            >
              <option value="">Selecione a conta</option>
              {contas.map((conta) => (
                <option key={conta.id} value={conta.id}>
                  {conta.accountName || conta.bankName || "Conta bancária"}
                </option>
              ))}
            </select>

            <label className="flex h-10 cursor-pointer items-center gap-2 overflow-hidden rounded-lg border border-dashed border-border bg-background px-3 text-sm text-muted-foreground transition hover:border-primary/60 hover:bg-muted/30">
              <FileText size={16} className="shrink-0" />
              <span className="truncate">
                {arquivoOFX ? arquivoOFX.name : "Selecionar arquivo .ofx"}
              </span>
              <input
                ref={arquivoInputRef}
                type="file"
                accept=".ofx,.OFX"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && file.size > 5 * 1024 * 1024) {
                    setErroImportacao(true);
                    setMensagemImportacao("O arquivo OFX deve ter no máximo 5 MB.");
                    setArquivoOFX(null);
                    e.target.value = "";
                    return;
                  }
                  setErroImportacao(false);
                  setMensagemImportacao("");
                  setArquivoOFX(file || null);
                }}
                disabled={importando}
                required
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={importando || !arquivoOFX || !contaSelecionada}
              className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {importando ? "Importando..." : "Importar"}
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Importar extrato CSV</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Importe movimentações de um arquivo CSV usando o modelo do ConciliaMEI.
              </p>
            </div>
            <a
              href="/modelo-importacao.csv"
              download
              className="text-xs font-medium text-primary underline underline-offset-4"
            >
              Baixar modelo CSV
            </a>
          </div>

          {mensagemCSV && (
            <p role="status" className={`mt-3 text-xs font-medium ${erroCSV ? "text-red-500" : "text-green-600"}`}>
              {mensagemCSV}
            </p>
          )}

          <form
            onSubmit={handleImportarCSV}
            className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-center"
          >
            <select
              value={contaSelecionada}
              onChange={(event) => setContaSelecionada(event.target.value)}
              disabled={importandoCSV}
              required
              className="h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none transition focus:border-primary"
            >
              <option value="">Selecione a conta</option>
              {contas.map((conta) => (
                <option key={conta.id} value={conta.id}>
                  {conta.accountName || conta.bankName || "Conta bancária"}
                </option>
              ))}
            </select>

            <label className="flex h-10 cursor-pointer items-center gap-2 overflow-hidden rounded-lg border border-dashed border-border bg-background px-3 text-sm text-muted-foreground transition hover:border-primary/60 hover:bg-muted/30">
              <FileText size={16} className="shrink-0" />
              <span className="truncate">
                {arquivoCSV ? arquivoCSV.name : "Selecionar arquivo .csv"}
              </span>
              <input
                ref={arquivoCSVInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file && file.size > 5 * 1024 * 1024) {
                    setErroCSV(true);
                    setMensagemCSV("O arquivo CSV deve ter no máximo 5 MB.");
                    setArquivoCSV(null);
                    event.target.value = "";
                    return;
                  }
                  setErroCSV(false);
                  setMensagemCSV("");
                  setArquivoCSV(file || null);
                }}
                disabled={importandoCSV}
                required
                className="hidden"
              />
            </label>

            <button
              type="submit"
              disabled={importandoCSV || !arquivoCSV || !contaSelecionada}
              className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {importandoCSV ? "Importando..." : "Importar CSV"}
            </button>
          </form>
          <p className="mt-3 text-xs text-muted-foreground">
            Colunas obrigatórias: data, descrição e valor. O tipo pode ser informado como receita/despesa ou inferido pelo sinal do valor.
          </p>
        </section>

        {/* Indicadores */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">
                Total de entradas
              </p>
              <div className="rounded-lg bg-green-500/10 p-2 text-green-600">
                <ArrowUpRight size={20} />
              </div>
            </div>
            <h2 className="mt-4 text-2xl font-bold">
              {formatarMoeda(totais.entradas)}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Receitas no período selecionado
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">
                Total de saídas
              </p>
              <div className="rounded-lg bg-red-500/10 p-2 text-red-600">
                <ArrowDownRight size={20} />
              </div>
            </div>
            <h2 className="mt-4 text-2xl font-bold">
              {formatarMoeda(totais.saidas)}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Despesas no período selecionado
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">
                Saldo do período
              </p>
              <div className="rounded-lg bg-primary/10 p-2 text-primary">
                <Wallet size={20} />
              </div>
            </div>
            <h2 className="mt-4 text-2xl font-bold">
              {formatarMoeda(totais.saldo)}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Entradas menos saídas
            </p>
          </div>
        </section>

        {/* Filtros */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Movimentações</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pesquise e filtre seus lançamentos.
              </p>
            </div>

            {(busca || tipo !== "todos" || periodo !== "todos") && (
              <button
                onClick={limparFiltros}
                disabled={carregando || exportando}
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-40"
              >
                <X size={15} />
                Limpar filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="text"
                value={busca}
                onChange={handleFiltroChange(setBusca)}
                placeholder="Buscar movimentação..."
                disabled={carregando || exportando}
                className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 text-sm outline-none transition focus:border-primary"
              />
            </div>

            <select
              value={tipo}
              onChange={handleFiltroChange(setTipo)}
              disabled={carregando || exportando}
              className="rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="todos">Todos os tipos</option>
              <option value="receita">Receitas</option>
              <option value="despesa">Despesas</option>
            </select>

            <select
              value={periodo}
              onChange={handleFiltroChange(setPeriodo)}
              disabled={carregando || exportando}
              className="rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="todos">Todo o período</option>
              <option value="hoje">Hoje</option>
              <option value="7dias">Últimos 7 dias</option>
              <option value="mes">Este mês</option>
              <option value="anterior">Mês anterior</option>
            </select>
          </div>
        </section>

        {/* Tabela */}
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold">Histórico financeiro</h2>

              {erroCategoria && (
                <p className="text-sm text-destructive" role="alert">
                  {erroCategoria}
                </p>
              )}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {totalMovimentacoes} movimentação(ões) encontrada(s)
            </p>
          </div>

          {extratosFiltrados.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
              <div className="rounded-full bg-muted p-4">
                <FileText size={30} className="text-muted-foreground" />
              </div>
              <h3 className="mt-4 font-semibold">
                Nenhuma movimentação encontrada
              </h3>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Quando houver movimentações financeiras cadastradas,
                elas aparecerão aqui para consulta e exportação.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="px-5 py-4 font-medium">Descrição</th>
                      <th className="px-5 py-4 font-medium">Categoria</th>
                      <th className="px-5 py-4 font-medium">Conta</th>
                      <th className="px-5 py-4 font-medium">Data</th>
                      <th className="px-5 py-4 font-medium">Status</th>
                      <th className="px-5 py-4 text-right font-medium">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {extratosFiltrados.map((item) => (
                      <tr key={item.id} className="transition hover:bg-muted/30">
                        <td className="px-5 py-4 font-medium">{item.descricao}</td>
                        <td className="px-5 py-4">
                          <select
                            value={item.categoryId || ""}
                            onChange={(e) =>
                              handleCategoriaChange(item.id, e.target.value)
                            }
                            disabled={categoriasAtualizando.includes(item.id)}
                            className="bg-transparent text-sm text-muted-foreground outline-none cursor-pointer"
                          >
                            <option value="">Sem categoria</option>

                            {categorias
                              .filter((categoria) =>
                                categoria.type ===
                                (item.tipo === "receita" ? "income" : "expense")
                              )
                              .map((categoria) => (
                                <option key={categoria.id} value={categoria.id}>
                                  {categoria.name}
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="px-5 py-4 text-muted-foreground">{item.conta || "—"}</td>
                        <td className="px-5 py-4 text-muted-foreground">{formatarData(item.data)}</td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                            {item.status}
                          </span>
                        </td>
                        <td
                          className={`px-5 py-4 text-right font-semibold ${item.tipo === "receita"
                            ? "text-green-600"
                            : item.tipo === "despesa"
                              ? "text-red-600"
                              : "text-foreground"
                            }`}
                        >
                          {item.tipo === "despesa" ? "− " : "+ "}
                          {formatarMoeda(item.valor)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile */}
              <div className="divide-y divide-border md:hidden">
                {extratosFiltrados.map((item) => (
                  <div key={item.id} className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{item.descricao}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          <select
                            value={item.categoryId || ""}
                            onChange={(e) =>
                              handleCategoriaChange(item.id, e.target.value)
                            }
                            disabled={categoriasAtualizando.includes(item.id)}
                            className="bg-transparent text-sm text-muted-foreground outline-none cursor-pointer"
                          >
                            <option value="">Sem categoria</option>

                            {categorias
                              .filter((categoria) =>
                                categoria.type ===
                                (item.tipo === "receita" ? "income" : "expense")
                              )
                              .map((categoria) => (
                                <option key={categoria.id} value={categoria.id}>
                                  {categoria.name}
                                </option>
                              ))}
                          </select> ·  {formatarData(item.data)}
                        </p>
                      </div>
                      <span
                        className={`whitespace-nowrap text-sm font-semibold ${item.tipo === "receita"
                          ? "text-green-600"
                          : item.tipo === "despesa"
                            ? "text-red-600"
                            : "text-foreground"
                          }`}
                      >
                        {item.tipo === "despesa" ? "− " : "+ "}
                        {formatarMoeda(item.valor)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{item.conta || "Sem conta"}</span>
                      <span>{item.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* PAGINAÇÃO */}
          {totalPaginas > 1 && (
            <div className="flex items-center justify-between border-t border-border px-5 py-4">
              <button
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                disabled={carregando || exportando || pagina === 1}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="text-sm text-muted-foreground">
                Página {pagina} de {totalPaginas}
              </span>
              <button
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                disabled={carregando || exportando || pagina === totalPaginas}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Próxima
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
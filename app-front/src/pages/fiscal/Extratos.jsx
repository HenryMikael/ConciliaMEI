import { useEffect, useMemo, useRef, useState } from "react";
import { getTransactions } from "../../api/transactionApi";
import { getBankAccounts } from "../../api/bankAccountApi";
import { importOFX } from "../../api/ofxApi";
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

export default function Extratos() {
  const [busca, setBusca] = useState("");
  const [tipo, setTipo] = useState("todos");
  const [periodo, setPeriodo] = useState("todos");

  const [movimentacoes, setMovimentacoes] = useState([]);
  const [contas, setContas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [arquivoOFX, setArquivoOFX] = useState(null);
  const [contaSelecionada, setContaSelecionada] = useState("");
  const [importando, setImportando] = useState(false);
  const [mensagemImportacao, setMensagemImportacao] = useState("");
  const [erroImportacao, setErroImportacao] = useState(false);

  const arquivoInputRef = useRef(null);

  // Estados da paginação
  const [pagina, setPagina] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [totalMovimentacoes, setTotalMovimentacoes] = useState(0);

  const LIMITE_POR_PAGINA = 20;

  useEffect(() => {
    async function carregarDados() {
      try {
        setCarregando(true);
        setErro("");

        const [transacoesResponse, contasResponse] = await Promise.all([
          // Passando os parâmetros de paginação e filtros para a API
          getTransactions({
            page: pagina,
            limit: LIMITE_POR_PAGINA,
            // Se sua API suportar esses filtros, descomente abaixo:
            // search: busca,
            // type: tipo !== "todos" ? tipo : undefined,
            // period: periodo !== "todos" ? periodo : undefined,
          }),
          getBankAccounts(),
        ]);

        const listaContas = contasResponse?.data || [];
        setContas(listaContas);

        const nomesContas = new Map(
          listaContas.map((conta) => [
            conta.id,
            conta.accountName || conta.bankName || "Conta bancária",
          ])
        );

        const listaTransacoes = transacoesResponse?.data?.items || [];

        setMovimentacoes(
          listaTransacoes.map((item) => ({
            id: item.id,
            descricao: item.description,
            tipo: item.type === "income" ? "receita" : "despesa",
            categoria: item.category || "",
            conta: nomesContas.get(item.bankAccountId) || "Sem conta",
            data: item.transactionDate?.slice(0, 10),
            valor: Number(item.amount),
            status: item.status || "Registrada",
          }))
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
  }, [pagina, busca, tipo, periodo]);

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
        `Importação concluída! ${resultado.imported} movimentações importadas e ${resultado.duplicates} duplicadas ignoradas.`
      );

      setArquivoOFX(null);

      if (arquivoInputRef.current) {
        arquivoInputRef.current.value = "";
      }

      // Recarrega a primeira página para mostrar os novos dados
      setPagina(1);

      // Se já estiver na página 1, força o recarregamento manual
      if (pagina === 1) {
        const transacoesResponse = await getTransactions({ page: 1, limit: LIMITE_POR_PAGINA });
        const listaTransacoes = transacoesResponse?.data?.items || [];
        const nomesContas = new Map(
          contas.map((conta) => [conta.id, conta.accountName || conta.bankName || "Conta bancária"])
        );

        setMovimentacoes(
          listaTransacoes.map((item) => ({
            id: item.id,
            descricao: item.description,
            tipo: item.type === "income" ? "receita" : "despesa",
            categoria: item.category || "",
            conta: nomesContas.get(item.bankAccountId) || "Sem conta",
            data: item.transactionDate?.slice(0, 10),
            valor: Number(item.amount),
            status: item.status || "Registrada",
          }))
        );

        const paginacao = transacoesResponse.data.pagination;
        if (paginacao) {
          setTotalPaginas(paginacao.totalPages);
          setTotalMovimentacoes(paginacao.total);
        }
      }
    } catch (error) {
      setErroImportacao(true);
      setMensagemImportacao(error.message || "Erro ao importar arquivo OFX.");
    } finally {
      setImportando(false);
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

  function exportarCSV() {
    if (extratosFiltrados.length === 0) return;

    const cabecalho = [
      "Descricao",
      "Tipo",
      "Categoria",
      "Conta",
      "Data",
      "Valor",
      "Status",
    ];

    const linhas = extratosFiltrados.map((item) => [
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
  }

  const limparFiltros = () => {
    setBusca("");
    setTipo("todos");
    setPeriodo("todos");
    setPagina(1);
  };

  if (carregando && movimentacoes.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p>Carregando movimentações...</p>
      </main>
    );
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

          <button
            onClick={exportarCSV}
            disabled={extratosFiltrados.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={18} />
            Exportar extrato
          </button>
        </section>

        {/* Erro Global */}
        {erro && (
          <div className="rounded-lg bg-red-500/10 p-4 text-sm text-red-600">
            {erro}
          </div>
        )}

        {/* Formulário de Importação OFX */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-lg font-semibold text-foreground">
              Importar extrato OFX
            </h2>
            <p className="text-sm text-muted-foreground">
              Importe as movimentações diretamente do extrato bancário.
            </p>
          </div>

          <form onSubmit={handleImportarOFX} className="flex flex-col gap-4">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Conta bancária
              </label>
              <select
                value={contaSelecionada}
                onChange={(e) => setContaSelecionada(e.target.value)}
                disabled={importando}
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                <option value="">Selecione uma conta</option>
                {contas.map((conta) => (
                  <option key={conta.id} value={conta.id}>
                    {conta.accountName || conta.bankName || "Conta bancária"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Arquivo OFX
              </label>
              <input
                ref={arquivoInputRef}
                type="file"
                accept=".ofx"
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
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground file:mr-4 file:rounded-md file:border-0 file:bg-primary/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-primary hover:file:bg-primary/20"
              />
            </div>

            <button
              type="submit"
              disabled={importando || !arquivoOFX || !contaSelecionada}
              className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 w-full sm:w-fit"
            >
              {importando ? "Importando..." : "Importar extrato"}
            </button>

            {mensagemImportacao && (
              <p className={`text-sm ${erroImportacao ? "text-red-500" : "text-green-600"}`}>
                {mensagemImportacao}
              </p>
            )}
          </form>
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
                className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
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
                className="w-full rounded-lg border border-border bg-background py-3 pl-10 pr-4 text-sm outline-none transition focus:border-primary"
              />
            </div>

            <select
              value={tipo}
              onChange={handleFiltroChange(setTipo)}
              className="rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="todos">Todos os tipos</option>
              <option value="receita">Receitas</option>
              <option value="despesa">Despesas</option>
            </select>

            <select
              value={periodo}
              onChange={handleFiltroChange(setPeriodo)}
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
            <h2 className="font-semibold">Histórico financeiro</h2>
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
                        <td className="px-5 py-4 text-muted-foreground">{item.categoria || "—"}</td>
                        <td className="px-5 py-4 text-muted-foreground">{item.conta || "—"}</td>
                        <td className="px-5 py-4 text-muted-foreground">{formatarData(item.data)}</td>
                        <td className="px-5 py-4">
                          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                            {item.status || "Sem status"}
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
                          {item.categoria || "Sem categoria"} · {formatarData(item.data)}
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
                      <span>{item.status || "Sem status"}</span>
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
                disabled={pagina === 1}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>
              <span className="text-sm text-muted-foreground">
                Página {pagina} de {totalPaginas}
              </span>
              <button
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                disabled={pagina === totalPaginas}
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
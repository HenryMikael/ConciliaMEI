import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  X,
  XCircle,
} from "lucide-react";

import {
  listCharges,
  getCharge,
  createCharge,
  updateCharge,
  cancelCharge,
  markChargeAsPaid,
} from "@/api/chargeApi";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dateFormat = (value) => {
  if (!value) return "—";
  const [year, month, day] = String(value).slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
};

const emptyForm = {
  payerName: "",
  payerTaxId: "",
  description: "",
  expectedAmount: "",
  dueDate: "",
};

const statusInfo = {
  pending: {
    label: "Pendente",
    className:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300",
  },
  paid: {
    label: "Paga",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300",
  },
  cancelled: {
    label: "Cancelada",
    className:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300",
  },
};

function StatusBadge({ charge }) {
  const status = charge.isOverdue && charge.status === "pending"
    ? { label: "Vencida", className: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300" }
    : statusInfo[charge.status] || statusInfo.pending;

  return (
    <span className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-semibold ${status.className}`}>
      {status.label}
    </span>
  );
}

function Kpi({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{title}</span>
        <span className="flex size-9 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-card-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

function Modal({ title, description, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className={`my-auto w-full ${wide ? "max-w-2xl" : "max-w-lg"} rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6`}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-card-foreground">{title}</h2>
            {description && (
              <p className="mt-1 text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-sm font-medium text-card-foreground">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20";

function ChargeForm({ initialData, onSubmit, onClose, saving, error }) {
  const [form, setForm] = useState(() => ({
    ...emptyForm,
    ...(initialData || {}),
    payerTaxId: initialData?.payerTaxId || "",
    expectedAmount: initialData?.expectedAmount || "",
  }));

  const editing = Boolean(initialData);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    onSubmit({
      payerName: form.payerName.trim(),
      payerTaxId: form.payerTaxId.trim() || null,
      description: form.description.trim(),
      expectedAmount: Number(form.expectedAmount),
      dueDate: form.dueDate,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Field label="Nome do pagador">
        <input
          className={inputClass}
          value={form.payerName}
          onChange={(event) => change("payerName", event.target.value)}
          placeholder="Ex.: João da Silva"
          maxLength={255}
          required
        />
      </Field>

      <Field label="CPF ou CNPJ (opcional)">
        <input
          className={inputClass}
          value={form.payerTaxId}
          onChange={(event) => change("payerTaxId", event.target.value)}
          placeholder="Documento do pagador"
          maxLength={20}
        />
      </Field>

      <Field label="Descrição">
        <textarea
          className={`${inputClass} min-h-24 resize-y py-3`}
          value={form.description}
          onChange={(event) => change("description", event.target.value)}
          placeholder="Descreva o motivo da cobrança"
          maxLength={500}
          required
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Valor esperado (R$)">
          <input
            className={inputClass}
            type="number"
            min="0.01"
            max="9999999999999.99"
            step="0.01"
            value={form.expectedAmount}
            onChange={(event) => change("expectedAmount", event.target.value)}
            placeholder="0,00"
            required
          />
        </Field>

        <Field label="Data de vencimento">
          <input
            className={inputClass}
            type="date"
            value={form.dueDate}
            onChange={(event) => change("dueDate", event.target.value)}
            required
          />
        </Field>
      </div>

      {error && (
        <div className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          <AlertCircle size={17} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-accent disabled:opacity-50"
        >
          Voltar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving && <LoaderCircle size={16} className="animate-spin" />}
          {editing ? "Salvar alterações" : "Criar cobrança"}
        </button>
      </div>
    </form>
  );
}

function ChargeDetails({ charge, onClose, onEdit, onPay, onCancel, busy }) {
  if (!charge) return null;

  const details = [
    ["Pagador", charge.payerName],
    ["CPF/CNPJ", charge.payerTaxId || "Não informado"],
    ["Descrição", charge.description],
    ["Valor esperado", currency.format(Number(charge.expectedAmount))],
    ["Vencimento", dateFormat(charge.dueDate)],
    ["Criada em", new Date(charge.createdAt).toLocaleString("pt-BR")],
    ["Atualizada em", new Date(charge.updatedAt).toLocaleString("pt-BR")],
    ["Pagamento confirmado em", charge.paidAt ? new Date(charge.paidAt).toLocaleString("pt-BR") : "Ainda não confirmado"],
  ];

  return (
    <Modal
      title="Detalhes da cobrança"
      description="Informações completas do registro."
      onClose={onClose}
      wide
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/60 p-4">
        <div>
          <p className="text-xs text-muted-foreground">Valor da cobrança</p>
          <p className="mt-1 text-2xl font-bold text-card-foreground">
            {currency.format(Number(charge.expectedAmount))}
          </p>
        </div>
        <StatusBadge charge={charge} />
      </div>

      <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="min-w-0 border-b border-border pb-3">
            <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium text-card-foreground">{value}</dd>
          </div>
        ))}
      </dl>

      {charge.status === "pending" && (
        <div className="mt-5 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => onCancel(charge)}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            <XCircle size={16} /> Cancelar cobrança
          </button>
          <button
            type="button"
            onClick={() => onEdit(charge)}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-accent disabled:opacity-50"
          >
            <Pencil size={16} /> Editar
          </button>
          <button
            type="button"
            onClick={() => onPay(charge)}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Check size={16} /> Confirmar pagamento
          </button>
        </div>
      )}
    </Modal>
  );
}

export default function Cobrancas() {
  const [charges, setCharges] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingCharge, setEditingCharge] = useState(null);
  const [formError, setFormError] = useState("");

  const [selectedCharge, setSelectedCharge] = useState(null);

  const loadCharges = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await listCharges({
        status: statusFilter,
        page,
        limit: 20,
      });

      setCharges(result.items || []);
      setPagination(result.pagination || {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      });
    } catch (err) {
      setError(err.message || "Não foi possível carregar as cobranças.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadCharges();
  }, [loadCharges]);

  const filteredCharges = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return charges;

    return charges.filter((charge) =>
      [charge.payerName, charge.description]
        .some((value) => String(value || "").toLowerCase().includes(term))
    );
  }, [charges, search]);

  const totals = useMemo(() => {
    const pending = charges.filter((item) => item.status === "pending").length;
    const paid = charges.filter((item) => item.status === "paid").length;
    const overdue = charges.filter((item) => item.status === "pending" && item.isOverdue).length;

    return { pending, paid, overdue };
  }, [charges]);

  function openCreate() {
    setEditingCharge(null);
    setFormError("");
    setFormOpen(true);
  }

  function openEdit(charge) {
    setSelectedCharge(null);
    setEditingCharge(charge);
    setFormError("");
    setFormOpen(true);
  }

  async function openDetails(charge) {
    setBusy(true);
    setError("");

    try {
      const result = await getCharge(charge.id);
      setSelectedCharge(result.charge);
    } catch (err) {
      setError(err.message || "Não foi possível carregar os detalhes.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSave(data) {
    setBusy(true);
    setFormError("");

    try {
      if (editingCharge) {
        await updateCharge(editingCharge.id, data);
        setNotice("Cobrança atualizada com sucesso.");
      } else {
        await createCharge(data);
        setNotice("Cobrança criada com sucesso.");
        setPage(1);
      }

      setFormOpen(false);
      setEditingCharge(null);
      await loadCharges();
    } catch (err) {
      setFormError(err.message || "Não foi possível salvar a cobrança.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePay(charge) {
    const confirmed = window.confirm(
      `Confirma que o pagamento de ${currency.format(Number(charge.expectedAmount))} foi recebido?`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {
      await markChargeAsPaid(charge.id);
      setSelectedCharge(null);
      setNotice("Pagamento confirmado com sucesso.");
      await loadCharges();
    } catch (err) {
      setError(err.message || "Não foi possível confirmar o pagamento.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(charge) {
    const confirmed = window.confirm(
      `Deseja realmente cancelar a cobrança de ${charge.payerName}?`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");

    try {
      await cancelCharge(charge.id);
      setSelectedCharge(null);
      setNotice("Cobrança cancelada com sucesso.");
      await loadCharges();
    } catch (err) {
      setError(err.message || "Não foi possível cancelar a cobrança.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-background px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <FileText size={16} />
              Gestão financeira
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Cobranças
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Gerencie cobranças manuais, acompanhe vencimentos e confirme pagamentos recebidos.
            </p>
          </div>

          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
          >
            <Plus size={18} />
            Nova cobrança
          </button>
        </header>

        {notice && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            <CheckCircle2 size={18} />
            {notice}
            <button type="button" onClick={() => setNotice("")} className="ml-auto rounded p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900">
              <X size={16} />
            </button>
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" onClick={loadCharges} className="ml-auto font-semibold underline">
              Tentar novamente
            </button>
          </div>
        )}

        <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Kpi
            title="Cobranças pendentes"
            value={totals.pending}
            icon={Clock3}
            description="Aguardando confirmação"
          />
          <Kpi
            title="Pagamentos confirmados"
            value={totals.paid}
            icon={CheckCircle2}
            description="Cobranças recebidas"
          />
          <Kpi
            title="Cobranças vencidas"
            value={totals.overdue}
            icon={AlertCircle}
            description="Pendentes após o vencimento"
          />
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="font-semibold text-card-foreground">Todas as cobranças</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {pagination.total} registro(s) encontrado(s)
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  className={`${inputClass} pl-9 sm:w-64`}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Buscar pagador ou descrição"
                />
              </div>

              <select
                className={`${inputClass} sm:w-44`}
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">Todos os status</option>
                <option value="pending">Pendentes</option>
                <option value="paid">Pagas</option>
                <option value="cancelled">Canceladas</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted-foreground">
              <LoaderCircle size={20} className="animate-spin" />
              Carregando cobranças...
            </div>
          ) : filteredCharges.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
                <FileText size={23} />
              </div>
              <h3 className="mt-4 font-semibold text-card-foreground">
                {charges.length === 0 ? "Nenhuma cobrança encontrada" : "Nenhum resultado para sua busca"}
              </h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                {charges.length === 0
                  ? "Cadastre uma cobrança manual para começar a acompanhar seus recebimentos."
                  : "Tente outro nome de pagador ou descrição."}
              </p>
              {charges.length === 0 && (
                <button
                  type="button"
                  onClick={openCreate}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  <Plus size={16} /> Criar cobrança
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Pagador</th>
                      <th className="px-5 py-4 font-semibold">Descrição</th>
                      <th className="px-5 py-4 font-semibold">Vencimento</th>
                      <th className="px-5 py-4 font-semibold">Valor</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 text-right font-semibold">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredCharges.map((charge) => (
                      <tr key={charge.id} className="transition hover:bg-accent/40">
                        <td className="px-5 py-4">
                          <p className="max-w-48 truncate text-sm font-semibold text-card-foreground">
                            {charge.payerName}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {charge.payerTaxId || "Sem documento"}
                          </p>
                        </td>
                        <td className="max-w-56 px-5 py-4 text-sm text-muted-foreground">
                          <span className="line-clamp-2">{charge.description}</span>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm text-card-foreground">
                          {dateFormat(charge.dueDate)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-card-foreground">
                          {currency.format(Number(charge.expectedAmount))}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge charge={charge} />
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              title="Ver detalhes"
                              onClick={() => openDetails(charge)}
                              className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                            >
                              <Eye size={17} />
                            </button>
                            {charge.status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  title="Editar cobrança"
                                  onClick={() => openEdit(charge)}
                                  className="rounded-lg p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
                                >
                                  <Pencil size={17} />
                                </button>
                                <button
                                  type="button"
                                  title="Confirmar pagamento"
                                  onClick={() => handlePay(charge)}
                                  className="rounded-lg p-2 text-emerald-600 transition hover:bg-emerald-50 dark:hover:bg-emerald-950/50"
                                >
                                  <CheckCircle2 size={17} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 p-3 md:hidden">
                {filteredCharges.map((charge) => (
                  <article key={charge.id} className="rounded-xl border border-border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-card-foreground">
                          {charge.payerName}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                          {charge.description}
                        </p>
                      </div>
                      <StatusBadge charge={charge} />
                    </div>

                    <div className="mt-4 flex items-end justify-between border-t border-border pt-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Vencimento</p>
                        <p className="mt-1 text-sm text-card-foreground">{dateFormat(charge.dueDate)}</p>
                      </div>
                      <p className="text-base font-bold text-card-foreground">
                        {currency.format(Number(charge.expectedAmount))}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openDetails(charge)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground"
                      >
                        <Eye size={15} /> Detalhes
                      </button>
                      {charge.status === "pending" && (
                        <button
                          type="button"
                          onClick={() => handlePay(charge)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"
                        >
                          <Check size={15} /> Recebido
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>

              <div className="flex flex-col gap-3 border-t border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Página {pagination.page} de {Math.max(pagination.totalPages, 1)}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                    className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Anterior
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages || loading}
                    onClick={() => setPage((value) => value + 1)}
                    className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Próxima
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <p className="mt-4 text-xs text-muted-foreground">
          A confirmação de pagamento é manual. Criar uma cobrança não gera automaticamente uma movimentação bancária.
        </p>
      </div>

      {formOpen && (
        <Modal
          title={editingCharge ? "Editar cobrança" : "Nova cobrança"}
          description={
            editingCharge
              ? "Altere os dados da cobrança pendente."
              : "Preencha os dados para registrar uma nova cobrança."
          }
          onClose={() => {
            if (!busy) {
              setFormOpen(false);
              setEditingCharge(null);
            }
          }}
          wide
        >
          <ChargeForm
            initialData={editingCharge}
            onSubmit={handleSave}
            onClose={() => {
              setFormOpen(false);
              setEditingCharge(null);
            }}
            saving={busy}
            error={formError}
          />
        </Modal>
      )}

      {selectedCharge && (
        <ChargeDetails
          charge={selectedCharge}
          onClose={() => setSelectedCharge(null)}
          onEdit={openEdit}
          onPay={handlePay}
          onCancel={handleCancel}
          busy={busy}
        />
      )}
    </main>
  );
}

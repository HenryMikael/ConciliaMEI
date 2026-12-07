import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Info,
  Landmark,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Tags,
  Trash2,
  User,
  X,
} from "lucide-react";

import { getCurrentUser, changePassword as changePasswordApi, deleteAccount as deleteAccountApi } from "@/api/authApi";
import { getBankAccounts, createBankAccount } from "@/api/bankAccountApi";
import { getCategories, createCategory, updateCategory, deleteCategory } from "@/api/categoryApi";
import { useAuth } from "@/context/useAuth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import LGPDTermsButton from "@/components/ui/lgpd/LGPDTermsButton";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "conta", label: "Conta", icon: User },
  { id: "contas", label: "Contas financeiras", icon: Landmark },
  { id: "categorias", label: "Categorias", icon: Tags },
  { id: "preferencias", label: "Preferências", icon: SlidersHorizontal },
  { id: "privacidade", label: "Privacidade e segurança", icon: ShieldCheck },
  { id: "sobre", label: "Sobre", icon: Info },
];

const ACCOUNT_TYPES = {
  checking: "Conta corrente",
  savings: "Poupança",
  payment: "Conta de pagamento",
  other: "Outra",
};

const PERIODS = [
  { value: "month", label: "Mês atual" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "90d", label: "Últimos 90 dias" },
];

const PREFERENCES_KEY = "conciliamei.preferences";
const brl = (value) => new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
}).format(Number(value) || 0);

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || "{}");
    return {
      defaultPeriod: saved.defaultPeriod || "month",
      hideValues: Boolean(saved.hideValues),
    };
  } catch {
    return { defaultPeriod: "month", hideValues: false };
  }
}

function Field({ id, label, hint, children }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SectionCard({ title, description, action, children }) {
  return (
    <Card>
      <CardHeader className={action ? "flex-row items-start justify-between gap-4 space-y-0" : undefined}>
        <div className="space-y-1.5">
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        {action}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Empty({ children }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>;
}

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-xl"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 id="settings-modal-title" className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="rounded-md p-1 text-muted-foreground hover:bg-muted">
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export default function SettingsPage() {
  const navigate = useNavigate();
  const { user: contextUser, logout } = useAuth();

  const [user, setUser] = useState(contextUser);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [preferences, setPreferences] = useState(readPreferences);
  const [active, setActive] = useState("conta");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ ok: "", error: "" });

  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState({
    accountName: "",
    bankName: "",
    accountType: "checking",
  });
  const [categoryModal, setCategoryModal] = useState(null);
  const [categoryName, setCategoryName] = useState("");
  const [confirmingDeletion, setConfirmingDeletion] = useState(false);
  const [deletionPassword, setDeletionPassword] = useState("");

  useEffect(() => {
    let activeRequest = true;

    async function loadSettings() {
      setLoading(true);
      setFeedback({ ok: "", error: "" });

      const results = await Promise.allSettled([
        getCurrentUser(),
        getBankAccounts(),
        getCategories(),
      ]);

      if (!activeRequest) return;

      const [userResult, accountResult, categoryResult] = results;
      const errors = [];

      if (userResult.status === "fulfilled") {
        const currentUser = userResult.value?.data?.user || contextUser;
        setUser(currentUser || null);
      } else {
        setUser(contextUser || null);
        errors.push("Não foi possível atualizar os dados do perfil.");
      }

      if (accountResult.status === "fulfilled") {
        setAccounts(accountResult.value?.data || []);
      } else {
        errors.push("Não foi possível carregar as contas financeiras.");
      }

      if (categoryResult.status === "fulfilled") {
        setCategories(categoryResult.value?.data || []);
      } else {
        errors.push("Não foi possível carregar as categorias.");
      }

      if (errors.length) {
        setFeedback({ ok: "", error: errors.join(" ") });
      }

      setLoading(false);
    }

    loadSettings();

    return () => {
      activeRequest = false;
    };
  }, [contextUser]);

  async function run(action, successMessage) {
    setSaving(true);
    setFeedback({ ok: "", error: "" });

    try {
      await action();
      if (successMessage) setFeedback({ ok: successMessage, error: "" });
      return true;
    } catch (error) {
      setFeedback({
        ok: "",
        error: error?.message || "Não foi possível concluir a operação.",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handlePassword(event) {
    event.preventDefault();

    if (pwd.next.length < 8) {
      setFeedback({ ok: "", error: "A nova senha precisa ter pelo menos 8 caracteres." });
      return;
    }

    if (pwd.next !== pwd.confirm) {
      setFeedback({ ok: "", error: "As senhas não coincidem." });
      return;
    }

    if (!pwd.current) {
      setFeedback({ ok: "", error: "Informe sua senha atual." });
      return;
    }

    const success = await run(
      () => changePasswordApi(pwd.current, pwd.next),
      "Senha alterada com sucesso."
    );

    if (success) setPwd({ current: "", next: "", confirm: "" });
  }

  async function handleLogout() {
    setSaving(true);
    try {
      await logout();
      navigate("/auth/sign-up", { replace: true });
    } catch (error) {
      setFeedback({ ok: "", error: error?.message || "Não foi possível encerrar a sessão." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount(event) {
    event.preventDefault();

    if (!deletionPassword) {
      setFeedback({ ok: "", error: "Informe sua senha atual para confirmar a exclusão." });
      return;
    }

    const success = await run(async () => {
      await deleteAccountApi(deletionPassword);
      try {
        await logout();
      } finally {
        navigate("/auth/sign-up", { replace: true });
      }
    });

    if (!success) return;
  }

  async function handleCreateAccount(event) {
    event.preventDefault();

    const success = await run(async () => {
      await createBankAccount({
        accountName: accountForm.accountName.trim(),
        bankName: accountForm.bankName.trim() || undefined,
        accountType: accountForm.accountType,
      });

      const response = await getBankAccounts();
      setAccounts(response?.data || []);
      setAccountForm({ accountName: "", bankName: "", accountType: "checking" });
      setAccountModalOpen(false);
    }, "Conta financeira adicionada com sucesso.");

    return success;
  }

  function openCategoryModal(type, category = null) {
    setCategoryModal({ type, category });
    setCategoryName(category?.name || "");
    setFeedback({ ok: "", error: "" });
  }

  async function handleSaveCategory(event) {
    event.preventDefault();

    if (!categoryName.trim()) {
      setFeedback({ ok: "", error: "Informe o nome da categoria." });
      return;
    }

    const success = await run(async () => {
      if (categoryModal.category) {
        await updateCategory(categoryModal.category.id, { name: categoryName.trim() });
      } else {
        await createCategory({
          name: categoryName.trim(),
          type: categoryModal.type,
        });
      }

      const response = await getCategories();
      setCategories(response?.data || []);
      setCategoryModal(null);
      setCategoryName("");
    }, categoryModal.category ? "Categoria atualizada com sucesso." : "Categoria criada com sucesso.");

    return success;
  }

  async function handleDeleteCategory(category) {
    if (!window.confirm("Deseja excluir a categoria " + category.name + "?")) return;

    await run(async () => {
      await deleteCategory(category.id);
      const response = await getCategories();
      setCategories(response?.data || []);
    }, "Categoria excluída com sucesso.");
  }

  function handleSavePreferences(event) {
    event.preventDefault();

    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
      setFeedback({ ok: "Preferências salvas neste navegador.", error: "" });
    } catch {
      setFeedback({ ok: "", error: "Não foi possível salvar as preferências neste navegador." });
    }
  }

  async function handleDeleteAccountSubmit(event) {
    await handleDeleteAccount(event);
  }

  const renderFeedback = () => (
    <>
      {feedback.error && <p role="alert" className="text-sm font-medium text-destructive">{feedback.error}</p>}
      {feedback.ok && <p role="status" className="text-sm text-muted-foreground">{feedback.ok}</p>}
    </>
  );

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">Gerencie sua conta, contas financeiras, categorias e preferências.</p>
      </header>

      {renderFeedback()}

      <div className="mt-5 grid gap-6 md:grid-cols-[220px_1fr]">
        <nav aria-label="Seções de configuração" className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const selected = active === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActive(id);
                  setFeedback({ ok: "", error: "" });
                  setConfirmingDeletion(false);
                }}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                  selected
                    ? "bg-secondary text-secondary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 space-y-4">
          {loading ? (
            <Card><CardContent className="p-6 text-sm text-muted-foreground">Carregando configurações...</CardContent></Card>
          ) : (
            <>
              {active === "conta" && (
                <>
                  <SectionCard title="Dados da conta" description="Informações do seu acesso ao ConciliaMEI.">
                    <div className="grid max-w-md gap-4">
                      <div className="grid gap-0.5">
                        <span className="text-xs text-muted-foreground">Nome</span>
                        <span className="text-sm font-medium">{user?.name || "Nome não disponível"}</span>
                      </div>
                      <div className="grid gap-0.5">
                        <span className="text-xs text-muted-foreground">E-mail</span>
                        <span className="text-sm font-medium">{user?.email || "E-mail não disponível"}</span>
                      </div>
                    </div>
                  </SectionCard>

                  <SectionCard title="Alterar senha" description="Use sua senha atual para cadastrar uma nova senha.">
                    <form onSubmit={handlePassword} className="grid max-w-md gap-4">
                      <Field id="senhaAtual" label="Senha atual">
                        <Input id="senhaAtual" type="password" autoComplete="current-password" value={pwd.current} onChange={(event) => setPwd((value) => ({ ...value, current: event.target.value }))} />
                      </Field>
                      <Field id="senhaNova" label="Nova senha" hint="Mínimo de 8 caracteres.">
                        <Input id="senhaNova" type="password" autoComplete="new-password" value={pwd.next} onChange={(event) => setPwd((value) => ({ ...value, next: event.target.value }))} />
                      </Field>
                      <Field id="senhaConfirmar" label="Confirmar nova senha">
                        <Input id="senhaConfirmar" type="password" autoComplete="new-password" value={pwd.confirm} onChange={(event) => setPwd((value) => ({ ...value, confirm: event.target.value }))} />
                      </Field>
                      <div className="flex justify-end">
                        <Button type="submit" disabled={saving}>Salvar nova senha</Button>
                      </div>
                    </form>
                  </SectionCard>

                  <Card>
                    <CardContent className="flex flex-col gap-3 p-6 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-medium">Sair da conta</p>
                        <p className="text-sm text-muted-foreground">Encerra sua sessão neste navegador.</p>
                      </div>
                      <Button type="button" variant="outline" onClick={handleLogout} disabled={saving}>
                        <LogOut /> Sair
                      </Button>
                    </CardContent>
                  </Card>
                </>
              )}

              {active === "contas" && (
                <SectionCard
                  title="Contas financeiras"
                  description="Contas bancárias utilizadas para importar e organizar seus extratos."
                  action={<Button type="button" size="sm" onClick={() => setAccountModalOpen(true)}><Plus /> Adicionar conta</Button>}
                >
                  {accounts.length ? (
                    <ul className="divide-y border-y">
                      {accounts.map((account) => (
                        <li key={account.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{account.accountName || "Conta sem nome"}</p>
                            <p className="text-xs text-muted-foreground">
                              {account.bankName || "Instituição não informada"} · {ACCOUNT_TYPES[account.accountType] || "Outra conta"}
                            </p>
                          </div>
                          <Badge variant="outline" className="rounded-md text-[10px]">Cadastrada</Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>Nenhuma conta cadastrada. Adicione uma conta para importar extratos.</Empty>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    A edição e a desativação de contas ainda não estão disponíveis na API.
                  </p>
                </SectionCard>
              )}

              {active === "categorias" && (
                <SectionCard title="Categorias" description="Crie, edite ou exclua categorias de receitas e despesas.">
                  <div className="grid gap-8">
                    {[
                      ["income", "Receitas"],
                      ["expense", "Despesas"],
                    ].map(([type, title]) => {
                      const list = categories.filter((category) => category.type === type);
                      return (
                        <div key={type}>
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <h3 className="text-sm font-semibold">{title}</h3>
                            <Button type="button" size="sm" variant="outline" onClick={() => openCategoryModal(type)}>
                              <Plus /> Nova categoria
                            </Button>
                          </div>
                          {list.length ? (
                            <ul className="divide-y border-y">
                              {list.map((category) => (
                                <li key={category.id} className="flex items-center justify-between gap-3 py-3">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className={cn("h-2 w-2 shrink-0 rounded-full", type === "income" ? "bg-status-paid" : "bg-status-discrepant")} />
                                    <span className="truncate text-sm font-medium">{category.name}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8" title="Editar categoria" onClick={() => openCategoryModal(type, category)}>
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8" title="Excluir categoria" onClick={() => handleDeleteCategory(category)} disabled={saving}>
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <Empty>Nenhuma categoria de {title.toLowerCase()}.</Empty>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </SectionCard>
              )}

              {active === "preferencias" && (
                <SectionCard title="Preferências" description="Personalize algumas opções desta instalação do ConciliaMEI.">
                  <form onSubmit={handleSavePreferences} className="grid max-w-md gap-5">
                    <Field id="periodo" label="Período padrão do dashboard">
                      <select
                        id="periodo"
                        value={preferences.defaultPeriod}
                        onChange={(event) => setPreferences((value) => ({ ...value, defaultPeriod: event.target.value }))}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {PERIODS.map((period) => <option key={period.value} value={period.value}>{period.label}</option>)}
                      </select>
                    </Field>
                    <div className="flex items-start justify-between gap-6 border-y py-4">
                      <div>
                        <p className="text-sm font-medium">Ocultar valores financeiros</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">Preferência salva neste navegador.</p>
                      </div>
                      <Switch checked={preferences.hideValues} onCheckedChange={(checked) => setPreferences((value) => ({ ...value, hideValues: checked }))} aria-label="Ocultar valores financeiros" />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit">Salvar preferências</Button>
                    </div>
                  </form>
                </SectionCard>
              )}

              {active === "privacidade" && (
                <SectionCard title="Privacidade e segurança" description="Saiba como o ConciliaMEI trata seus dados.">
                  <div className="grid max-w-2xl gap-5 text-sm">
                    <div className="grid gap-2">
                      <h3 className="font-semibold">Dados financeiros</h3>
                      <p>O ConciliaMEI não solicita nem armazena senhas bancárias. Os extratos são importados manualmente pelo usuário.</p>
                      <p className="text-muted-foreground">As informações financeiras são utilizadas para disponibilizar as funcionalidades da plataforma.</p>
                    </div>
                    <div className="border-t pt-5">
                      <LGPDTermsButton />
                    </div>
                    <div className="grid gap-3 border-t pt-5">
                      <div>
                        <h3 className="font-semibold">Excluir conta e dados</h3>
                        <p className="text-muted-foreground">Esta ação é permanente. Informe sua senha atual para confirmar a exclusão.</p>
                      </div>
                      {confirmingDeletion ? (
                        <form onSubmit={handleDeleteAccountSubmit} className="grid max-w-md gap-3">
                          <Field id="senhaExcluirConta" label="Senha atual">
                            <Input id="senhaExcluirConta" type="password" autoComplete="current-password" value={deletionPassword} onChange={(event) => setDeletionPassword(event.target.value)} />
                          </Field>
                          <div className="flex flex-wrap items-center gap-2">
                            <Button type="submit" variant="destructive" disabled={saving || !deletionPassword}>
                              <Trash2 /> Confirmar exclusão
                            </Button>
                            <Button type="button" variant="outline" onClick={() => { setConfirmingDeletion(false); setDeletionPassword(""); }} disabled={saving}>Cancelar</Button>
                          </div>
                        </form>
                      ) : (
                        <div>
                          <Button type="button" variant="outline" onClick={() => setConfirmingDeletion(true)}>
                            <Trash2 /> Excluir minha conta
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </SectionCard>
              )}

              {active === "sobre" && (
                <SectionCard title="Sobre o ConciliaMEI" description="Controle financeiro e conciliação bancária.">
                  <dl className="grid max-w-xl gap-4">
                    <div className="grid gap-0.5 border-b pb-3">
                      <dt className="text-xs text-muted-foreground">Sistema</dt>
                      <dd className="text-sm font-medium">ConciliaMEI</dd>
                    </div>
                    <div className="grid gap-0.5">
                      <dt className="text-xs text-muted-foreground">Descrição</dt>
                      <dd className="text-sm font-medium">Sistema de controle financeiro e conciliação bancária para MEIs, autônomos e pessoas físicas.</dd>
                    </div>
                  </dl>
                </SectionCard>
              )}
            </>
          )}
        </div>
      </div>

      {accountModalOpen && (
        <Modal title="Adicionar conta financeira" onClose={() => setAccountModalOpen(false)}>
          <form onSubmit={handleCreateAccount} className="grid gap-4">
            <Field id="accountName" label="Nome da conta">
              <Input id="accountName" value={accountForm.accountName} onChange={(event) => setAccountForm((value) => ({ ...value, accountName: event.target.value }))} placeholder="Ex.: Conta principal" required maxLength={120} />
            </Field>
            <Field id="bankName" label="Banco ou instituição" hint="Opcional.">
              <Input id="bankName" value={accountForm.bankName} onChange={(event) => setAccountForm((value) => ({ ...value, bankName: event.target.value }))} placeholder="Ex.: Banco do Brasil" maxLength={120} />
            </Field>
            <Field id="accountType" label="Tipo de conta">
              <select id="accountType" value={accountForm.accountType} onChange={(event) => setAccountForm((value) => ({ ...value, accountType: event.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="checking">Conta corrente</option>
                <option value="savings">Poupança</option>
                <option value="payment">Conta de pagamento</option>
                <option value="other">Outra</option>
              </select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAccountModalOpen(false)} disabled={saving}>Cancelar</Button>
              <Button type="submit" disabled={saving || !accountForm.accountName.trim()}>{saving ? "Salvando..." : "Adicionar conta"}</Button>
            </div>
          </form>
        </Modal>
      )}

      {categoryModal && (
        <Modal title={categoryModal.category ? "Editar categoria" : "Nova categoria"} onClose={() => setCategoryModal(null)}>
          <form onSubmit={handleSaveCategory} className="grid gap-4">
            <Field id="categoryName" label="Nome da categoria">
              <Input id="categoryName" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Ex.: Alimentação" maxLength={100} required autoFocus />
            </Field>
            <p className="text-xs text-muted-foreground">
              Tipo: {categoryModal.type === "income" ? "Receita" : "Despesa"}
            </p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCategoryModal(null)} disabled={saving}>Cancelar</Button>
              <Button type="submit" disabled={saving || !categoryName.trim()}>{saving ? "Salvando..." : "Salvar categoria"}</Button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

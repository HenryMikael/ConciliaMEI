import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, FileText, LockKeyhole, Mail, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout, { AuthDivider, AuthField, AuthNotice, GoogleButton } from "../../../components/layout/AuthLayout";
import { register } from "../../../api/authApi";

export default function RegisterPage() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [carregando, setCarregando] = useState(false);
    const [erro, setErro] = useState(null);
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [notice, setNotice] = useState('');
    const [acceptPrivacy, setAcceptPrivacy] = useState(false);
    const [acceptTerms, setAcceptTerms] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setErro(null);
        setCarregando(true);

        try {
            const { user, token } = await register(
                name,
                email,
                password,
                acceptPrivacy,
                acceptTerms
            );

            localStorage.setItem("token", token);
            localStorage.setItem("name", user.name);
            localStorage.setItem("user", JSON.stringify(user));
            navigate("/dashboard");
        } catch (err) {
            setErro(err.message);
        } finally {
            setCarregando(false);
        }
    }

    return (
        <AuthLayout
            title="Crie sua conta"
            description={<>Preencha os dados abaixo para começar a usar<br className="desktop-break" /> o ConciliaNFe e ter mais controle sobre seu financeiro.</>}
        >
            <form className="auth-form" onSubmit={handleSubmit}>
                {/* Campo de Usuario */}
                <AuthField
                    id="register-name"
                    label="Nome" icon={User}
                    inputMode="text"
                    placeholder="Nome"
                    autoComplete="username"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={carregando}
                    required
                />
                {/* Campo de E-mail */}
                <AuthField
                    id="register-email"
                    label="E-mail"
                    icon={Mail}
                    type="email"
                    placeholder="seu@email.com"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={carregando}
                    required
                />
                {/* Campo de senha */}
                <AuthField
                    id="register-password"
                    label="Senha"
                    icon={LockKeyhole}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Digite sua senha"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={carregando}
                    trailing={
                        <button
                            className="password-toggle"
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={
                                showPassword
                                ? 'Ocultar senha'
                                : 'Mostrar senha'
                            }
                        >
                            {showPassword ? <EyeOff /> : <Eye />}
                        </button>
                    }
                />
                <div className="space-y-3 rounded-xl border p-4">
                    <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed">
                        <input
                            type="checkbox"
                            checked={acceptPrivacy}
                            onChange={(e) => setAcceptPrivacy(e.target.checked)}
                            disabled={carregando}
                            required
                            className="mt-1 h-4 w-4 shrink-0 accent-foreground"
                        />
                        <span>
                            Li e estou ciente do{" "}
                            <a
                                href="/legal/aviso-de-privacidade"
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold underline"
                                onClick={(e) => {
                                    e.preventDefault();
                                    window.open("/legal/aviso-de-privacidade", "_blank", "noopener,noreferrer");
                                }}
                            >
                                Aviso de Privacidade
                            </a>.
                        </span>
                    </label>

                    <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed">
                        <input
                            type="checkbox"
                            checked={acceptTerms}
                            onChange={(e) => setAcceptTerms(e.target.checked)}
                            disabled={carregando}
                            required
                            className="mt-1 h-4 w-4 shrink-0 accent-foreground"
                        />
                        <span>
                            Li e aceito os{" "}
                            <a
                                href="/legal/termos-de-uso"
                                target="_blank"
                                rel="noreferrer"
                                className="font-semibold underline"
                                onClick={(e) => {
                                    e.preventDefault();
                                    window.open("/legal/termos-de-uso", "_blank", "noopener,noreferrer");
                                }}
                            >
                                Termos de Uso
                            </a>.
                        </span>
                    </label>
                </div>

                {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
                {notice && <AuthNotice>{notice}</AuthNotice>}

                <button
                    className="auth-button auth-button-primary"
                    type="submit"
                    disabled={carregando || !acceptPrivacy || !acceptTerms}
                >
                    {carregando ? "Criando conta..." : "Registrar"}
                    {!carregando && <ArrowRight />}
                </button>
            </form>
            <AuthDivider />
            <GoogleButton onClick={() => setNotice('O cadastro com Google ainda não está configurado.')}>Registrar com Google</GoogleButton>
            <Link className="auth-login-link" to="/auth/login">Já tenho login</Link>
        </AuthLayout>
    );
}
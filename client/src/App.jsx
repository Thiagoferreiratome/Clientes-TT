import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BarChart3, CheckCircle2, Lock, LogOut, Mail, Send, Sparkles, User } from "lucide-react";
import { api } from "./api.js";

const views = {
  login: {
    title: "Entrar",
    subtitle: "Acesse sua central e acompanhe os indicadores em tempo real."
  },
  register: {
    title: "Criar conta",
    subtitle: "Comece em poucos segundos com uma conta pronta para escalar."
  },
  recover: {
    title: "Recuperar senha",
    subtitle: "Tela demonstrativa para solicitar instrucoes por e-mail."
  }
};

export function App() {
  const [view, setView] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [pixForm, setPixForm] = useState({ to: "conta-destino", amount: "10.00", description: "Pix simulado" });
  const [pixSummary, setPixSummary] = useState({ count: 0, totalAmountCents: 0, uniqueIdempotencyKeys: 0 });
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [pixStatus, setPixStatus] = useState({ type: "idle", message: "" });
  const [session, setSession] = useState(null);

  const current = views[view];
  const isRecover = view === "recover";
  const isRegister = view === "register";

  const metrics = useMemo(() => [
    ["99.9%", "uptime"],
    ["2h", "token"],
    ["TDD", "base"]
  ], []);

  useEffect(() => {
    if (!session) return;

    api.pixSummary()
      .then(setPixSummary)
      .catch((error) => setPixStatus({ type: "error", message: error.message }));
  }, [session]);

  function updateField(event) {
    setForm((currentForm) => ({ ...currentForm, [event.target.name]: event.target.value }));
  }

  function updatePixField(event) {
    setPixForm((currentForm) => ({ ...currentForm, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setStatus({ type: "loading", message: "Processando..." });

    try {
      if (view === "login") {
        const data = await api.login({ email: form.email, password: form.password });
        setSession(data.user);
        setStatus({ type: "success", message: `Bem-vindo, ${data.user.name}.` });
      }

      if (view === "register") {
        const data = await api.register(form);
        setSession(data.user);
        setStatus({ type: "success", message: "Conta criada com sucesso." });
      }

      if (view === "recover") {
        const data = await api.recover({ email: form.email });
        setStatus({ type: "success", message: data.message });
      }
    } catch (error) {
      setStatus({ type: "error", message: error.message });
    }
  }

  function changeView(nextView) {
    setView(nextView);
    setStatus({ type: "idle", message: "" });
  }

  async function submitPix(event) {
    event.preventDefault();
    setPixStatus({ type: "loading", message: "Registrando Pix..." });

    try {
      const amountCents = Math.round(Number(pixForm.amount.replace(",", ".")) * 100);
      await api.pixTransfer({
        from: session.email,
        to: pixForm.to,
        amountCents,
        idempotencyKey: `ui-${session.id}-${Date.now()}`,
        description: pixForm.description
      });

      const summary = await api.pixSummary();
      setPixSummary(summary);
      setPixStatus({ type: "success", message: "Pix registrado com sucesso." });
    } catch (error) {
      setPixStatus({ type: "error", message: error.message });
    }
  }

  if (session) {
    const totalReais = (pixSummary.totalAmountCents / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL"
    });

    return (
      <main className="dashboard-shell">
        <header className="dashboard-header">
          <div>
            <p className="eyebrow dark">Pulseboard Pix</p>
            <h1>Painel de transacoes</h1>
          </div>
          <button className="logout-button" type="button" onClick={() => setSession(null)}>
            <LogOut size={18} aria-hidden="true" />
            <span>Sair</span>
          </button>
        </header>

        <section className="dashboard-grid">
          <div className="summary-panel">
            <div className="session-strip">
              <strong>{session.name}</strong>
              <span>{session.email}</span>
            </div>
            <div className="pix-metrics">
              <div>
                <span>Transacoes</span>
                <strong>{pixSummary.count}</strong>
              </div>
              <div>
                <span>Total</span>
                <strong>{totalReais}</strong>
              </div>
              <div>
                <span>Chaves unicas</span>
                <strong>{pixSummary.uniqueIdempotencyKeys}</strong>
              </div>
            </div>
          </div>

          <form className="pix-panel" onSubmit={submitPix}>
            <div className="auth-heading">
              <div className="icon-badge">
                <Send size={20} aria-hidden="true" />
              </div>
              <div>
                <h2>Novo Pix</h2>
                <p>Registre uma transferencia simulada e acompanhe o resumo.</p>
              </div>
            </div>

            <label className="field">
              <span>Destino</span>
              <div className="input-wrap">
                <User size={18} aria-hidden="true" />
                <input name="to" value={pixForm.to} onChange={updatePixField} required />
              </div>
            </label>

            <label className="field">
              <span>Valor</span>
              <div className="input-wrap">
                <span className="money-prefix">R$</span>
                <input name="amount" inputMode="decimal" value={pixForm.amount} onChange={updatePixField} required />
              </div>
            </label>

            <label className="field">
              <span>Descricao</span>
              <div className="input-wrap">
                <Mail size={18} aria-hidden="true" />
                <input name="description" value={pixForm.description} onChange={updatePixField} />
              </div>
            </label>

            <button className="primary-button" type="submit" disabled={pixStatus.type === "loading"}>
              <span>Enviar Pix</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>

            {pixStatus.message && (
              <p className={`status ${pixStatus.type}`} role="status">
                {pixStatus.message}
              </p>
            )}
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="brand-panel" aria-label="Resumo do produto">
        <div className="brand-mark">
          <Sparkles size={18} aria-hidden="true" />
          <span>Pulseboard</span>
        </div>
        <div>
          <p className="eyebrow">Minimal SaaS</p>
          <h1>Operacao limpa para times que estao crescendo.</h1>
          <p className="hero-copy">
            Autenticacao simples, API testavel e uma interface objetiva para validar fluxo antes de escalar.
          </p>
        </div>
        <div className="metrics-grid">
          {metrics.map(([value, label]) => (
            <div className="metric" key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="feature-line">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>Pronto para testes automatizados e carga concorrente.</span>
        </div>
      </section>

      <section className="auth-panel" aria-label={current.title}>
        <div className="auth-card">
          <div className="tabs" role="tablist" aria-label="Alternar tela">
            <button className={view === "login" ? "active" : ""} onClick={() => changeView("login")} type="button">
              Login
            </button>
            <button className={view === "register" ? "active" : ""} onClick={() => changeView("register")} type="button">
              Registro
            </button>
          </div>

          <div className="auth-heading">
            <div className="icon-badge">
              <BarChart3 size={20} aria-hidden="true" />
            </div>
            <div>
              <h2>{current.title}</h2>
              <p>{current.subtitle}</p>
            </div>
          </div>

          {session && (
            <div className="session-strip">
              <strong>{session.name}</strong>
              <span>{session.email}</span>
            </div>
          )}

          <form onSubmit={submit}>
            {isRegister && (
              <label className="field">
                <span>Nome</span>
                <div className="input-wrap">
                  <User size={18} aria-hidden="true" />
                  <input name="name" value={form.name} onChange={updateField} placeholder="Seu nome" required />
                </div>
              </label>
            )}

            <label className="field">
              <span>E-mail</span>
              <div className="input-wrap">
                <Mail size={18} aria-hidden="true" />
                <input name="email" type="email" value={form.email} onChange={updateField} placeholder="voce@empresa.com" required />
              </div>
            </label>

            {!isRecover && (
              <label className="field">
                <span>Senha</span>
                <div className="input-wrap">
                  <Lock size={18} aria-hidden="true" />
                  <input name="password" type="password" value={form.password} onChange={updateField} placeholder="Minimo 8 caracteres" required minLength={8} />
                </div>
              </label>
            )}

            {view === "login" && (
              <button className="text-button" type="button" onClick={() => changeView("recover")}>
                Esqueci minha senha
              </button>
            )}

            <button className="primary-button" type="submit" disabled={status.type === "loading"}>
              <span>{isRecover ? "Enviar instrucao" : isRegister ? "Criar conta" : "Entrar"}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          {isRecover && (
            <button className="back-button" type="button" onClick={() => changeView("login")}>
              Voltar para login
            </button>
          )}

          {status.message && (
            <p className={`status ${status.type}`} role="status">
              {status.message}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}

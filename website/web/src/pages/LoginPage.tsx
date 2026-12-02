import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconMail, IconLock } from '../components/Icons';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    const result = await login({ email, password });

    if (result.success) {
      navigate('/');
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  return (
    <main className="auth-page auth-page-login">
      <div className="auth-shell auth-shell-login">
        <aside className="auth-story">
          <Link to="/" className="auth-brand" aria-label="TruAcess - início">
            <span>Tru</span><strong>Acess</strong>
          </Link>
          <div className="auth-story-copy">
            <span className="auth-eyebrow">EXPLORE COM CONFIANÇA</span>
            <h1>Viajar com mais autonomia começa com informação.</h1>
            <p>Encontre lugares, conheça recursos de acessibilidade e planeje sua próxima experiência com mais confiança.</p>
          </div>
          <p className="auth-story-footer">Um lugar melhor para cada jeito de viajar.</p>
        </aside>

        <section className="auth-card auth-card-login" aria-labelledby="login-title">
          <header className="auth-form-heading">
            <div>
              <p className="auth-eyebrow">ACESSE SUA CONTA</p>
              <h2 id="login-title">Boas-vindas de volta</h2>
              <p>Entre para continuar sua jornada.</p>
            </div>
          </header>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <form className="auth-form" onSubmit={handleLogin}>
            <label className="auth-field" htmlFor="login-email">
              <span className="auth-label">E-mail</span>
              <span className="auth-input-wrap">
                <IconMail className="auth-input-icon" width={18} height={18} aria-hidden="true" />
                <input
                  id="login-email"
                  className="auth-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  placeholder="seu@email.com"
                />
              </span>
            </label>

            <label className="auth-field" htmlFor="login-password">
              <span className="auth-label">Senha</span>
              <span className="auth-input-wrap">
                <IconLock className="auth-input-icon" width={18} height={18} aria-hidden="true" />
                <input
                  id="login-password"
                  className="auth-input"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  placeholder="Sua senha"
                />
              </span>
            </label>

            <div className="auth-form-options">
              <Link to="/recover-password">Esqueci minha senha</Link>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              <span>{loading ? 'Entrando...' : 'Entrar'}</span>
              <span aria-hidden="true">{loading ? '…' : '→'}</span>
            </button>
          </form>

          <p className="auth-switch">
            Ainda não tem conta? <Link to="/register">Criar conta</Link>
          </p>
        </section>
      </div>
    </main>
  );
}

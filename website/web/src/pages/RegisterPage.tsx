import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { DisabilityType, UserType } from '../types';
import { IconUser, IconBuilding, IconMail, IconLock, IconUserCircle } from '../components/Icons';
import { commonCityOptions } from '../utils/locationOptions';

export function RegisterPage() {
  const [form, setForm] = useState({
    full_name: '', email: '', password: '', confirmPassword: '', user_type: 'TRAVELER' as UserType,
    disabilityDeclared: false,
    disabilities: [] as DisabilityType[],
    businessCategory: '', businessCity: '', businessPhone: '',
    accessibilityMode: false
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    if (form.password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);

    const result = await register({
      full_name: form.full_name,
      email: form.email,
      password: form.password,
      user_type: form.user_type,
      profile: form.user_type === 'TRAVELER'
        ? { disabilityDeclared: form.disabilityDeclared, disabilities: form.disabilities, accessibilityMode: form.accessibilityMode }
        : { businessCategory: form.businessCategory, businessCity: form.businessCity, businessPhone: form.businessPhone, accessibilityMode: form.accessibilityMode }
    });

    if (result.success) {
      navigate(form.user_type === 'BUSINESS' ? '/register-place?welcome=1' : '/onboarding');
    } else {
      setError(result.message);
    }

    setLoading(false);
  };

  return (
    <main className="auth-page auth-page-register">
      <div className="auth-shell auth-shell-register">
        <aside className="auth-story">
          <Link to="/" className="auth-brand" aria-label="TruAcess - início">
            <span>Tru</span><strong>Acess</strong>
          </Link>
          <div className="auth-story-copy">
            <span className="auth-eyebrow">SUA PRÓXIMA DESCOBERTA</span>
            <h1>Um perfil pensado para o seu jeito de viajar.</h1>
            <p>Compartilhe o que importa para encontrar experiências mais acessíveis e planejar com tranquilidade.</p>
          </div>
          <p className="auth-story-footer">Sua próxima descoberta está mais perto.</p>
        </aside>

        <section className="auth-card auth-card-register" aria-labelledby="register-title">
          <header className="auth-form-heading">
            <div>
              <p className="auth-eyebrow">CRIE SUA CONTA</p>
              <h2 id="register-title">Vamos começar?</h2>
              <p>Leva só alguns instantes.</p>
            </div>
          </header>

          {error && <div className="auth-error" role="alert">{error}</div>}

          <form className="auth-form auth-register-form" onSubmit={handleRegister}>
            <fieldset className="auth-account-type">
              <legend>Como você vai usar a TruAcess?</legend>
              <div className="auth-role-grid">
                <button
                  type="button"
                  className={`auth-role-choice${form.user_type === 'TRAVELER' ? ' is-selected' : ''}`}
                  onClick={() => setForm((current) => ({ ...current, user_type: 'TRAVELER' }))}
                  aria-pressed={form.user_type === 'TRAVELER'}
                >
                  <IconUser width={20} height={20} aria-hidden="true" />
                  <span><strong>Viajante</strong><small>Explore e compartilhe experiências</small></span>
                </button>
                <button
                  type="button"
                  className={`auth-role-choice${form.user_type === 'BUSINESS' ? ' is-selected' : ''}`}
                  onClick={() => setForm((current) => ({ ...current, user_type: 'BUSINESS' }))}
                  aria-pressed={form.user_type === 'BUSINESS'}
                >
                  <IconBuilding width={20} height={20} aria-hidden="true" />
                  <span><strong>Empresa</strong><small>Apresente seu estabelecimento</small></span>
                </button>
              </div>
            </fieldset>

            {form.user_type === 'TRAVELER' ? (
              <fieldset className="auth-options-fieldset">
                <legend>Necessidades de acessibilidade <span>(opcional)</span></legend>
                <div className="auth-disability-grid">
                  {([
                    ['PHYSICAL', 'Física / mobilidade'], ['VISUAL', 'Visual'], ['HEARING', 'Auditiva'],
                    ['COGNITIVE', 'Cognitiva'], ['NEURODIVERGENT', 'Neurodivergente'], ['NONE', 'Não possuo']
                  ] as [DisabilityType, string][]).map(([value, label]) => (
                    <label className={`auth-check-option${form.disabilities.includes(value) ? ' is-selected' : ''}`} key={value}>
                      <input
                        type="checkbox"
                        checked={form.disabilities.includes(value)}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          disabilityDeclared: true,
                          disabilities: event.target.checked
                            ? [...current.disabilities.filter((item) => item !== 'NONE'), value === 'NONE' ? 'NONE' : value]
                            : current.disabilities.filter((item) => item !== value)
                        }))}
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
                <label className={`auth-accessibility-toggle${form.accessibilityMode ? ' is-selected' : ''}`}>
                  <span><strong>Modo de acessibilidade</strong><small>Ajustes visuais e de interação no site</small></span>
                  <input
                    type="checkbox"
                    checked={form.accessibilityMode}
                    onChange={(event) => setForm((current) => ({ ...current, accessibilityMode: event.target.checked }))}
                  />
                </label>
              </fieldset>
            ) : (
              <fieldset className="auth-options-fieldset auth-business-fields">
                <legend>Informações da empresa</legend>
                <label className="auth-field" htmlFor="register-business-category">
                  <span className="auth-label">Categoria</span>
                  <select
                    id="register-business-category"
                    className="auth-input"
                    required
                    value={form.businessCategory}
                    onChange={(event) => setForm((current) => ({ ...current, businessCategory: event.target.value }))}
                  >
                    <option value="">Selecione</option>
                    <option>Hospedagem</option><option>Gastronomia</option><option>Atração turística</option><option>Compras</option>
                    <option>Saúde e bem-estar</option><option>Transporte</option><option>Educação</option><option>Entretenimento</option>
                    <option>Esportes e lazer</option><option>Espaço religioso</option><option>Serviço público</option><option>Outro</option>
                  </select>
                </label>
                <label className="auth-field" htmlFor="register-business-city">
                  <span className="auth-label">Cidade</span>
                  <input
                    id="register-business-city"
                    className="auth-input"
                    required
                    list="business-city-options"
                    value={form.businessCity}
                    onChange={(event) => setForm((current) => ({ ...current, businessCity: event.target.value }))}
                    placeholder="Cidade do estabelecimento"
                  />
                  <datalist id="business-city-options">{commonCityOptions.map((city) => <option key={city} value={city} />)}</datalist>
                </label>
                <label className="auth-field" htmlFor="register-business-phone">
                  <span className="auth-label">Telefone <span>(opcional)</span></span>
                  <input
                    id="register-business-phone"
                    className="auth-input"
                    type="tel"
                    value={form.businessPhone}
                    onChange={(event) => setForm((current) => ({ ...current, businessPhone: event.target.value }))}
                    placeholder="(00) 00000-0000"
                  />
                </label>
                <div className="auth-accessibility-choice">
                  <span><strong>Ativar modo de acessibilidade no site?</strong><small>Você poderá alterar isso depois.</small></span>
                  <div className="auth-mode-options">
                    <button
                      type="button"
                      className={form.accessibilityMode ? 'is-selected' : ''}
                      onClick={() => setForm((current) => ({ ...current, accessibilityMode: true }))}
                      aria-pressed={form.accessibilityMode}
                    >Sim</button>
                    <button
                      type="button"
                      className={!form.accessibilityMode ? 'is-selected' : ''}
                      onClick={() => setForm((current) => ({ ...current, accessibilityMode: false }))}
                      aria-pressed={!form.accessibilityMode}
                    >Não</button>
                  </div>
                </div>
              </fieldset>
            )}

            <div className="auth-register-divider"><span>Seus dados de acesso</span></div>

            <label className="auth-field" htmlFor="register-name">
              <span className="auth-label">Nome completo</span>
              <span className="auth-input-wrap">
                <IconUserCircle className="auth-input-icon" width={18} height={18} aria-hidden="true" />
                <input
                  id="register-name"
                  className="auth-input"
                  type="text"
                  autoComplete="name"
                  value={form.full_name}
                  onChange={(event) => setForm((current) => ({ ...current, full_name: event.target.value }))}
                  required
                  placeholder="Seu nome completo"
                />
              </span>
            </label>

            <label className="auth-field" htmlFor="register-email">
              <span className="auth-label">E-mail</span>
              <span className="auth-input-wrap">
                <IconMail className="auth-input-icon" width={18} height={18} aria-hidden="true" />
                <input
                  id="register-email"
                  className="auth-input"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  required
                  placeholder="seu@email.com"
                />
              </span>
            </label>

            <div className="auth-credentials-grid">
              <label className="auth-field" htmlFor="register-password">
                <span className="auth-label">Senha</span>
                <span className="auth-input-wrap">
                  <IconLock className="auth-input-icon" width={18} height={18} aria-hidden="true" />
                  <input
                    id="register-password"
                    className="auth-input"
                    type="password"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                    required
                    placeholder="Mínimo 6 caracteres"
                  />
                </span>
              </label>
              <label className="auth-field" htmlFor="register-confirm-password">
                <span className="auth-label">Confirmar senha</span>
                <span className="auth-input-wrap">
                  <IconLock className="auth-input-icon" width={18} height={18} aria-hidden="true" />
                  <input
                    id="register-confirm-password"
                    className="auth-input"
                    type="password"
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={(event) => setForm((current) => ({ ...current, confirmPassword: event.target.value }))}
                    required
                    placeholder="Repita a senha"
                  />
                </span>
              </label>
            </div>

            <button type="submit" className="auth-submit" disabled={loading}>
              <span>{loading ? 'Criando conta...' : 'Criar conta e continuar'}</span>
              <span aria-hidden="true">{loading ? '…' : '→'}</span>
            </button>
          </form>

          <p className="auth-switch">
            Já tem conta? <Link to="/login">Fazer login</Link>
          </p>
        </section>
      </div>
    </main>
  );
}

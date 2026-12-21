import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export const LoginPage: React.FC = () => {
  const { loginWithCredentials } = useAuth();
  const { isDark, toggleTheme, palette, palettes, setPalette } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Будь ласка, введіть ваш робочий email та пароль.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await loginWithCredentials(email.trim(), password);
    } catch (err: any) {
      setError(err?.message || err?.response?.data?.error || 'Невірний логін або пароль. Перевірте введені дані.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-screen crm-flagship-canvas flex flex-col items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Subtle Ambient Architectural Light */}
      <div
        className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[620px] h-[300px] rounded-full blur-3xl opacity-80"
        style={{ background: 'radial-gradient(circle, var(--canvas-glow-1) 0%, transparent 70%)' }}
      />

      {/* Top-Right 4-Theme Luxury Switcher + Quick Dark Toggle */}
      <div className="absolute top-5 right-5 flex items-center gap-2 z-20">
        <div className="hidden sm:flex items-center gap-1 p-1 rounded-full bg-surface/90 backdrop-blur-xl border border-line shadow-xs">
          {palettes.map(p => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPalette(p.id)}
              title={`${p.name} — ${p.subtitle}`}
              className={`w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 ${
                palette === p.id ? 'ring-2 ring-brand scale-105' : 'opacity-70 hover:opacity-100'
              }`}
            >
              <span
                className="w-4 h-4 rounded-full border border-black/15"
                style={{ background: `linear-gradient(135deg, ${p.swatches[0]} 50%, ${p.swatches[1]} 50%)` }}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="crm-btn-secondary h-9 w-9 !p-0"
          title={isDark ? 'Денна преміум-тема' : 'Темна тема (Midnight Obsidian)'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-300" strokeWidth={1.75} /> : <Moon className="w-4 h-4 text-brand" strokeWidth={1.75} />}
        </button>
      </div>

      {/* Sculpted Luxury Auth Card */}
      <div className="w-full max-w-[420px] space-y-6 relative z-10 crm-page-enter">
        <div className="flex flex-col items-center text-center space-y-3">
          <div
            className="w-14 h-14 rounded-[20px] flex items-center justify-center shadow-popover"
            style={{ background: 'var(--sidebar-brand-bg)', color: 'var(--sidebar-brand-fg)' }}
          >
            <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none">
              <path d="M5 17L10 7L14 13L19 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="19" cy="5" r="2.2" fill="currentColor" opacity="0.7" />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
              Recruiter I Club
            </h1>
            <p className="text-xs text-ink-2 mt-1">
              Робочий простір міжнародного рекрутингу та B2B-продажів
            </p>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-[28px] p-6 sm:p-7 shadow-popover space-y-5">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-700 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-2 block pl-1">
                Робочий Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="crm-input h-11 pl-10 pr-4 text-base sm:text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-2 block pl-1">
                Пароль
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Введіть пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="crm-input h-11 pl-10 pr-10 font-mono text-base sm:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition p-0.5"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.6} /> : <Eye className="w-4 h-4" strokeWidth={1.6} />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-2 hover:text-ink transition pl-1">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-line-strong focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                style={{ accentColor: 'var(--accent)' }}
              />
              <span>Запам'ятати на цьому пристрої</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 crm-btn-primary text-xs font-semibold"
            >
              <span>{loading ? 'Авторизація...' : 'Увійти в систему'}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between px-2 text-[11px] text-ink-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" strokeWidth={1.75} />
            <span>TLS 1.3 · RBAC Захист</span>
          </div>
          <span className="font-mono">v2026</span>
        </div>
      </div>
    </div>
  );
};

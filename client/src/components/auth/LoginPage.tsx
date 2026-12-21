import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff, Sun, Moon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export const LoginPage: React.FC = () => {
  const { loginWithCredentials } = useAuth();
  const { isDark, toggleTheme } = useTheme();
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
    <div className="min-h-dvh w-screen bg-canvas flex flex-col items-center justify-center p-4 font-sans relative">
      {/* Minimal Theme Switcher */}
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute top-5 right-5 crm-btn-secondary h-9 w-9 p-0"
        title={isDark ? 'Світла тема (Daylight)' : 'Темна тема (Graphite)'}
      >
        {isDark ? <Sun className="w-4 h-4 text-ink-2" strokeWidth={1.65} /> : <Moon className="w-4 h-4 text-ink-2" strokeWidth={1.65} />}
      </button>

      {/* Clean Attio / Linear Auth Surface */}
      <div className="w-full max-w-[396px] space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-brand text-brand-fg flex items-center justify-center shadow-sm-soft">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path d="M5 17L10 7L14 13L19 5" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="19" cy="5" r="2" fill="#3B82F6" />
            </svg>
          </div>
          <div>
            <h1 className="font-display text-xl font-semibold text-ink tracking-tight">
              Recruiter I Club
            </h1>
            <p className="text-xs text-ink-muted mt-1">
              Увійдіть у робочий простір рекрутингу та B2B-продажів
            </p>
          </div>
        </div>

        <div className="bg-surface border border-line rounded-2xl p-6 sm:p-7 shadow-card space-y-5">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-2 block">
                Робочий Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="crm-input h-10 pl-9 pr-3 text-base sm:text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-ink-2 block">
                Пароль
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.6} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Введіть пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="crm-input h-10 pl-9 pr-9 font-mono text-base sm:text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition p-0.5"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.6} /> : <Eye className="w-4 h-4" strokeWidth={1.6} />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs text-ink-2 hover:text-ink transition">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-line-strong text-blue-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
              />
              <span>Запам'ятати на цьому пристрої</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 crm-btn-primary text-xs font-medium rounded-lg"
            >
              <span>{loading ? 'Авторизація...' : 'Увійти в систему'}</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          </form>
        </div>

        <div className="flex items-center justify-between px-1 text-[11px] text-ink-muted">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} />
            <span>TLS 1.3 · RBAC Захист</span>
          </div>
          <span className="font-mono">v2026</span>
        </div>
      </div>
    </div>
  );
};

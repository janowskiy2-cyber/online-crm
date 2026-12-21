import React, { useState } from 'react';
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Eye, EyeOff, Sun, Moon, Sparkles, Zap, Kanban, MessageSquare } from 'lucide-react';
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
    <div className="min-h-dvh w-screen bitrix-wallpaper flex items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Animated Architectural Aurora Orbs */}
      <div className="animate-aurora absolute w-[680px] h-[680px] bg-blue-600/[0.14] rounded-full blur-[150px] pointer-events-none -top-48 -left-40" />
      <div className="animate-aurora absolute w-[540px] h-[540px] bg-indigo-500/[0.12] rounded-full blur-[140px] pointer-events-none -bottom-40 -right-32" style={{ animationDelay: '-5s' }} />
      <div className="absolute w-[380px] h-[380px] bg-emerald-500/[0.08] rounded-full blur-[120px] pointer-events-none top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

      {/* Top-Right Theme Toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/80 dark:bg-white/[0.05] border border-slate-200 dark:border-white/[0.09] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white shadow-sm backdrop-blur-xl transition active:scale-95 z-20"
        title={isDark ? 'Перемкнути на світлу тему' : 'Перемкнути на темну тему'}
      >
        {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-500" />}
      </button>

      {/* Main Auth Shell */}
      <div className="w-full max-w-[420px] relative z-10">
        <div className="relative bg-white/95 dark:bg-[#0b101d]/90 border border-slate-200/90 dark:border-white/[0.10] rounded-3xl p-7 sm:p-8 shadow-2xl dark:shadow-[0_32px_90px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl space-y-6 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent pointer-events-none" />

          {/* Brand Identity */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-500 to-emerald-400 p-[1.5px] shadow-[0_0_32px_-6px_rgba(59,130,246,0.6)]">
              <div className="w-full h-full bg-white dark:bg-[#0a0f1c] rounded-[14.5px] flex items-center justify-center">
                <svg className="w-7 h-7" viewBox="0 0 24 24" fill="none">
                  <path d="M5 17L10 7L14 13L19 5" stroke="url(#login-grad)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="19" cy="5" r="2.2" fill="#34d399" />
                  <defs>
                    <linearGradient id="login-grad" x1="5" y1="17" x2="19" y2="5" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#60a5fa" />
                      <stop offset="1" stopColor="#34d399" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-2">
                <span>Recruiter I Club</span>
                <span className="text-[10px] font-mono bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/25 tracking-wider">
                  PRO
                </span>
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                AI-Native CRM для міжнародного рекрутингу та B2B продажів
              </p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-600 dark:text-rose-300 text-xs flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="text-slate-700 dark:text-slate-300 font-semibold block mb-1.5">
                Робочий Email / Логін
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.09] focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 rounded-xl pl-10 pr-3.5 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition text-base sm:text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-700 dark:text-slate-300 font-semibold block mb-1.5">
                Пароль
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.75} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Введіть пароль"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.09] focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 rounded-xl pl-10 pr-10 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none transition text-base sm:text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 dark:border-white/20 bg-slate-100 dark:bg-white/5 text-blue-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                />
                <span>Запам'ятати на цьому пристрої</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 crm-btn-primary text-xs font-semibold rounded-xl"
            >
              <span>{loading ? 'Авторизація...' : 'Увійти в систему'}</span>
              <ArrowRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </form>

          {/* Compact Capability Pills */}
          <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center justify-center gap-1.5 text-[10px]">
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.06]">
              <Kanban className="w-3 h-3 text-blue-400" /> Воронки
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.06]">
              <MessageSquare className="w-3 h-3 text-emerald-400" /> WA / TG
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.06]">
              <Sparkles className="w-3 h-3 text-purple-400" /> Gemini AI
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-white/[0.06]">
              <Zap className="w-3 h-3 text-amber-400" /> ⌘K
            </span>
          </div>

          {/* Security Footer */}
          <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" strokeWidth={1.75} />
              <span>256-bit TLS • RBAC</span>
            </div>
            <span className="font-mono">v2027 Enterprise</span>
          </div>
        </div>
      </div>
    </div>
  );
};

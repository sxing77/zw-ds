'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { clearAccountCache, commercePost } from '@/lib/commerce/client';
import styles from './ZiweiSite.module.css';

interface AuthFormProps {
  enabled: boolean;
  googleEnabled: boolean;
  localTest: boolean;
  returnTo: string;
  loginFailed?: boolean;
  currentEmail?: string;
  currentUsername?: string;
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1C3.3 21.4 7.3 24 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.3C.5 8.2 0 10.1 0 12s.5 3.8 1.3 5.4l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C18 1.2 15.2 0 12 0 7.3 0 3.3 2.6 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

export default function AuthForm({
  enabled,
  googleEnabled,
  localTest,
  returnTo,
  loginFailed = false,
  currentEmail,
  currentUsername,
}: AuthFormProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(loginFailed ? '登录未完成，请重试。' : '');

  if (!enabled) {
    return (
      <div className={`${styles.bentoCard} p-7 md:p-8 space-y-4 max-w-xl`}>
        <span className="inline-block px-3 py-1 rounded-full bg-[var(--zw-soft)] text-[var(--zw-muted)] text-xs font-semibold">
          账号服务未启用
        </span>
        <h2 className="font-serif text-xl font-extrabold text-[var(--zw-ink)]">
          云端账号与订单同步尚未开启
        </h2>
        <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
          当前运行环境尚未配置数据库（<code className="text-[var(--zw-ink)]">DATABASE_URL</code>），云端登录、注册与跨设备订单同步暂不可用。你仍可正常使用免费排盘与本地生辰档案功能。
        </p>
        <div className="pt-1">
          <Link
            href="/chart"
            className="inline-flex items-center justify-center rounded-full bg-[var(--zw-button)] text-[var(--zw-button-ink)] px-6 py-2.5 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            前往紫微排盘 →
          </Link>
        </div>
      </div>
    );
  }

  if (currentEmail) {
    const label = currentUsername || currentEmail.split('@')[0];
    const initial = label.slice(0, 1).toUpperCase();
    return (
      <div className={`${styles.bentoCard} p-7 md:p-8 max-w-xl space-y-6`}>
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-[var(--zw-button)] text-[var(--zw-button-ink)] font-bold text-base flex items-center justify-center shrink-0">
            {initial}
          </span>
          <div className="min-w-0">
            <div className="text-xs text-[var(--zw-muted)]">当前已登录账号</div>
            <div className="mt-0.5 font-serif text-xl font-extrabold text-[var(--zw-ink)] truncate">
              {label}
            </div>
            <div className="text-xs text-[var(--zw-muted)] truncate">{currentEmail}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 pt-2 border-t border-[var(--zw-line)]">
          <Link
            href="/account/reports"
            className="inline-flex items-center justify-center rounded-full bg-[var(--zw-button)] text-[var(--zw-button-ink)] px-6 py-2.5 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            查看我的报告 →
          </Link>
          <Link
            href="/chart"
            className="inline-flex items-center justify-center rounded-full border border-[var(--zw-line)] bg-[var(--zw-soft)] px-5 py-2.5 text-xs font-semibold text-[var(--zw-ink)] hover:border-[var(--zw-accent)] transition-colors"
          >
            前往排盘
          </Link>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await commercePost('logout');
                window.location.reload();
              } catch (e) {
                setError(e instanceof Error ? e.message : '退出失败。');
                setBusy(false);
              }
            }}
            className="inline-flex items-center justify-center rounded-full border border-[var(--zw-line)] px-5 py-2.5 text-xs font-semibold text-[var(--zw-muted)] hover:text-[var(--zw-ink)] hover:border-[var(--zw-ink)] transition-colors cursor-pointer"
          >
            退出登录
          </button>
        </div>
        {error && <p role="alert" className="text-xs text-[#C4362B]">{error}</p>}
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (mode === 'register' && password !== confirmPassword) {
      setError('两次输入的密码不一致。');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'register') {
        await commercePost('register', { username, email, password });
      } else {
        await commercePost('login', { identifier, password });
      }
      window.location.assign(returnTo);
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作失败，请重试。');
      setBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
      {/* 左侧 Apple Bento 品牌价值卡 */}
      <div className={`${styles.bentoDark} md:col-span-6 p-7 md:p-9 flex flex-col justify-between min-h-[380px] relative overflow-hidden`}>
        <svg
          className={`${styles.astrolabeSpin} pointer-events-none absolute -right-24 -bottom-24 w-72 h-72 opacity-20`}
          viewBox="0 0 320 320"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="160" cy="160" r="140" stroke="#E5C37E" strokeWidth="0.9" />
          <circle cx="160" cy="160" r="98" stroke="#E5C37E" strokeWidth="0.8" strokeDasharray="4 6" />
        </svg>

        <div className="relative z-10 space-y-3.5">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 text-[#F2D79B] text-xs font-medium">
            云端命书库 · 跨设备同步
          </span>
          <h2 className="font-serif text-2xl md:text-3xl font-extrabold text-white leading-snug">
            一次登录，<br />珍藏每一张命盘与详批。
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-sm">
            支持 Google 一键登录与邮箱密码双通道，同一邮箱自动合并历史订单与生辰档案，手机与电脑无缝查阅。
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-3 pt-8">
          <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
            <div className="text-xs font-bold text-white">严格权限隔离</div>
            <div className="text-[11px] text-zinc-400 mt-1">已购报告仅归属下单本人可见</div>
          </div>
          <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/10">
            <div className="text-xs font-bold text-white">生辰快捷切盘</div>
            <div className="text-[11px] text-zinc-400 mt-1">云端保存家人与伴侣出生档案</div>
          </div>
        </div>
      </div>

      {/* 右侧纯白 Bento 登录与注册表单卡 */}
      <div className={`${styles.bentoCard} md:col-span-6 p-7 md:p-9 flex flex-col justify-center space-y-5`}>
        <div>
          <h2 className="font-serif text-2xl font-extrabold text-[var(--zw-ink)]">
            {mode === 'login' ? '欢迎回来' : '创建你的账号'}
          </h2>
          <p className="text-xs text-[var(--zw-muted)] mt-1">
            {googleEnabled ? '推荐使用 Google 账号 3 秒快捷登录，或使用邮箱密码' : '使用邮箱与密码登录或免费注册'}
          </p>
        </div>

        {/* Google 一键登录主入口 */}
        {googleEnabled && (
          <a
            href={'/api/commerce/google?return=' + encodeURIComponent(returnTo)}
            onClick={() => clearAccountCache()}
            className="w-full min-h-[46px] px-4 rounded-full bg-[var(--zw-button)] text-[var(--zw-button-ink)] text-xs font-bold flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity"
          >
            <GoogleIcon />
            使用 Google 账号一键继续
          </a>
        )}

        {googleEnabled && (
          <div className="flex items-center gap-3 text-[11px] text-[var(--zw-muted)]">
            <span className="flex-1 h-px bg-[var(--zw-line)]" />
            <span>或使用用户名 / 邮箱密码</span>
            <span className="flex-1 h-px bg-[var(--zw-line)]" />
          </div>
        )}

        {/* 胶囊模式切换 */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--zw-soft)] gap-1">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); }}
            className={`py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-[var(--zw-panel)] text-[var(--zw-ink)] shadow-sm'
                : 'text-[var(--zw-muted)] hover:text-[var(--zw-ink)]'
            }`}
          >
            账号登录
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); }}
            className={`py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-[var(--zw-panel)] text-[var(--zw-ink)] shadow-sm'
                : 'text-[var(--zw-muted)] hover:text-[var(--zw-ink)]'
            }`}
          >
            注册新账号
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'login' ? (
            <div className="space-y-1.5">
              <label htmlFor="auth-identifier" className="block text-xs font-semibold text-[var(--zw-ink)]">
                用户名或邮箱
              </label>
              <input
                id="auth-identifier"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="输入用户名或常用邮箱"
                className="w-full rounded-2xl border border-[var(--zw-line)] bg-[var(--zw-input)] px-4 py-3 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] focus:border-[var(--zw-accent)] focus:outline-none transition-colors"
              />
            </div>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="auth-username" className="block text-xs font-semibold text-[var(--zw-ink)]">
                  用户名（3–24 位字母、数字、下划线）
                </label>
                <input
                  id="auth-username"
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  autoComplete="username"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="例如：gabriel_01"
                  className="w-full rounded-2xl border border-[var(--zw-line)] bg-[var(--zw-input)] px-4 py-3 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] focus:border-[var(--zw-accent)] focus:outline-none transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[var(--zw-ink)]">
                  常用邮箱（用于订单凭据与账号找回）
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="name@example.com（暂不支持临时邮箱）"
                  className="w-full rounded-2xl border border-[var(--zw-line)] bg-[var(--zw-input)] px-4 py-3 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] focus:border-[var(--zw-accent)] focus:outline-none transition-colors"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="block text-xs font-semibold text-[var(--zw-ink)]">
              密码{mode === 'register' ? '（至少 8 位，需同时含字母和数字）' : ''}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder={mode === 'register' ? '请设置 8 位以上含字母和数字的密码' : '请输入密码'}
              className="w-full rounded-2xl border border-[var(--zw-line)] bg-[var(--zw-input)] px-4 py-3 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] focus:border-[var(--zw-accent)] focus:outline-none transition-colors"
            />
          </div>

          {mode === 'register' && (
            <div className="space-y-1.5">
              <label htmlFor="auth-password-confirm" className="block text-xs font-semibold text-[var(--zw-ink)]">
                确认密码
              </label>
              <input
                id="auth-password-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="再次输入密码"
                className="w-full rounded-2xl border border-[var(--zw-line)] bg-[var(--zw-input)] px-4 py-3 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] focus:border-[var(--zw-accent)] focus:outline-none transition-colors"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-[#C4362B] px-1">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className={`w-full min-h-[44px] rounded-full text-xs font-bold tracking-[0.08em] transition-all cursor-pointer disabled:opacity-50 ${
              googleEnabled
                ? 'border border-[var(--zw-line)] bg-[var(--zw-soft)] text-[var(--zw-ink)] hover:border-[var(--zw-ink)]'
                : 'bg-[var(--zw-button)] text-[var(--zw-button-ink)] hover:opacity-90'
            }`}
          >
            {busy ? '处理中…' : mode === 'register' ? '注册并登录' : '登录'}
          </button>
        </form>

        {localTest && (
          <div className="pt-3 border-t border-[var(--zw-line)] flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--zw-muted)]">本地开发快捷入口</span>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  await commercePost('local-login', { account: 'buyer' });
                  window.location.assign(returnTo);
                } catch (e) {
                  setError(e instanceof Error ? e.message : '登录失败。');
                  setBusy(false);
                }
              }}
              className="px-4 py-1.5 rounded-full border border-[var(--zw-line)] bg-[var(--zw-soft)] text-xs font-semibold text-[var(--zw-ink)] hover:border-[var(--zw-accent)] transition-colors cursor-pointer"
            >
              使用本地测试账号
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

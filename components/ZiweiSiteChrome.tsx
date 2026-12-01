'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { fetchAccount, readCachedAccount, watchAccountChanges, type AccountSummary } from '@/lib/commerce/client';
import SiteThemeToggle from './SiteThemeToggle';
import { useChineseScript } from './ScriptProvider';
import styles from './ZiweiSite.module.css';

const NAV_ITEMS: readonly { href: string; match: readonly string[]; label: string; mode?: 'chart' | 'compatibility' }[] = [
  { href: '/#paipan', match: ['/', '/chart'], label: '紫微排盘', mode: 'chart' },
  { href: '/chart?mode=compatibility', match: ['/heming'], label: '双人合盘', mode: 'compatibility' },
  { href: '/library', match: ['/library'], label: '古籍原典' },
  { href: '/knowledge', match: ['/knowledge'], label: '星曜录' },
];

function NavLinks({ chartPage }: { chartPage: boolean }) {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  const isCompatibilityMode = searchParams.get('mode') === 'compatibility';

  return (
    <nav className={styles.nav} aria-label="主导航">
      {NAV_ITEMS.map(({ href, match, label, mode }) => {
        const targetHref = href === '/#paipan' && chartPage ? '/chart#paipan' : href;
        let isActive = match.some(prefix =>
          prefix === '/' ? pathname === '/' : pathname.startsWith(prefix),
        );
        if (mode === 'compatibility') {
          isActive = isActive || ((pathname === '/' || pathname.startsWith('/chart')) && isCompatibilityMode);
        } else if (mode === 'chart') {
          isActive = isActive && !isCompatibilityMode;
        }
        return (
          <Link
            key={href}
            href={targetHref}
            className={isActive ? styles.navActive : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function FallbackNavLinks({ chartPage }: { chartPage: boolean }) {
  const pathname = usePathname() || '/';
  return (
    <nav className={styles.nav} aria-label="主导航">
      {NAV_ITEMS.map(({ href, match, label }) => {
        const targetHref = href === '/#paipan' && chartPage ? '/chart#paipan' : href;
        const isActive = match.some(prefix =>
          prefix === '/' ? pathname === '/' : pathname.startsWith(prefix),
        );
        return (
          <Link
            key={href}
            href={targetHref}
            className={isActive ? styles.navActive : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SiteHeader({ chartPage = false, baziPage: _baziPage = false }: { chartPage?: boolean; baziPage?: boolean }) {
  const { script, toggleScript } = useChineseScript();
  const [account, setAccount] = useState<AccountSummary>(null);

  useEffect(() => {
    let active = true;
    const cached = readCachedAccount();
    if (cached) setAccount(cached);

    const loadMe = (force = false) => {
      void fetchAccount(force).then(next => {
        if (active) setAccount(next);
      });
    };
    loadMe(false);
    const stopWatching = watchAccountChanges(() => loadMe(true));
    return () => {
      active = false;
      stopWatching();
    };
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandSeal} aria-hidden="true">紫微</span>
          紫微命盘
        </Link>
        <Suspense fallback={<FallbackNavLinks chartPage={chartPage} />}>
          <NavLinks chartPage={chartPage} />
        </Suspense>
        <div className="flex items-center gap-2">
          <Link
            href="/account/reports"
            className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium text-[var(--zw-muted)] hover:text-[var(--zw-ink)] hover:bg-[var(--zw-soft)] transition-colors whitespace-nowrap"
          >
            我的报告
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--zw-button)] text-[var(--zw-button-ink)] px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
            title={account ? `已登录：${account.displayName} (${account.email})` : '登录或注册账号'}
          >
            {account && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
            )}
            {account ? account.displayName : '登录'}
          </Link>
          <button
            type="button"
            data-no-convert="true"
            onClick={toggleScript}
            className={styles.scriptToggle}
            aria-label={script === 'zh-Hant' ? '切换为简体中文' : '切換為繁體中文'}
            title={script === 'zh-Hant' ? '切换为简体中文' : '切換為繁體中文'}
          >
            {script === 'zh-Hant' ? '简' : '繁'}
          </button>
          <SiteThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div>
          <strong>紫微命盘</strong>
          <p>以传统典籍为本的紫微斗数在线排盘与原典研习工具 · 仅面向 18 周岁以上用户作文化娱乐参考，不构成医疗、投资或法律建议。</p>
        </div>
        <nav aria-label="站点信息">
          <Link href="/account/reports">我的报告</Link>
          <Link href="/library">古籍原典</Link>
          <Link href="/knowledge">星曜录</Link>
          <Link href="/terms">服务条款</Link>
          <Link href="/privacy">隐私政策</Link>
        </nav>
      </div>
    </footer>
  );
}

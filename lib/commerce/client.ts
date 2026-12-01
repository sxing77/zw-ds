import type { BirthInfo } from '@/lib/ziwei/types';

export const draftKey = 'ziwei:checkout:compatibility';
export const ziweiDraftKey = 'ziwei:checkout:ziwei';
type CheckoutBirth = Pick<BirthInfo, 'year' | 'month' | 'day' | 'hour' | 'gender'>;
export type CheckoutDraft = { requestId: string; birthA: CheckoutBirth; birthB: CheckoutBirth; expiresAt: number };
export type ZiweiCheckoutDraft = { requestId: string; birthA: CheckoutBirth; expiresAt: number };
const accountChannel = 'ziwei:account';
const accountCacheKey = 'ziwei:account:me';
const ACCOUNT_CACHE_TTL_MS = 60_000;

export type AccountSummary = { email: string; displayName: string } | null;
type AccountCacheEntry = { account: AccountSummary; checkedAt: number };
let memoryAccountCache: AccountCacheEntry | null = null;
let accountMeInFlight: Promise<AccountSummary> | null = null;

export function readCachedAccount(): AccountSummary {
  if (memoryAccountCache) return memoryAccountCache.account;
  try {
    const raw = sessionStorage.getItem(accountCacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AccountCacheEntry & { email?: string | null }>;
    if (typeof parsed.checkedAt === 'number') {
      if (parsed.account && typeof parsed.account.email === 'string') {
        const account = {
          email: parsed.account.email,
          displayName: parsed.account.displayName || parsed.account.email.split('@')[0],
        };
        memoryAccountCache = { account, checkedAt: parsed.checkedAt };
        return account;
      }
      if (typeof parsed.email === 'string') {
        const account = { email: parsed.email, displayName: parsed.email.split('@')[0] };
        memoryAccountCache = { account, checkedAt: parsed.checkedAt };
        return account;
      }
    }
  } catch { /* Storage can be disabled. */ }
  return null;
}

export function readCachedAccountEmail(): string | null {
  return readCachedAccount()?.email ?? null;
}

function writeAccountCache(account: AccountSummary) {
  const entry: AccountCacheEntry = { account, checkedAt: Date.now() };
  memoryAccountCache = entry;
  try {
    sessionStorage.setItem(accountCacheKey, JSON.stringify(entry));
  } catch { /* Storage can be disabled. */ }
}

export function clearAccountCache() {
  memoryAccountCache = null;
  try {
    sessionStorage.removeItem(accountCacheKey);
  } catch { /* Storage can be disabled. */ }
}

/** 获取当前登录账号摘要（带 60 秒内存缓存与并发去重，切换页面 0ms 瞬时显示） */
export async function fetchAccount(force = false): Promise<AccountSummary> {
  if (!force && memoryAccountCache && Date.now() - memoryAccountCache.checkedAt < ACCOUNT_CACHE_TTL_MS) {
    return memoryAccountCache.account;
  }
  if (accountMeInFlight && !force) return accountMeInFlight;

  const task = fetch('/api/commerce/me', { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      const email = typeof data?.user?.email === 'string' ? data.user.email : null;
      const displayName =
        typeof data?.user?.displayName === 'string' && data.user.displayName.trim()
          ? data.user.displayName.trim()
          : email
            ? email.split('@')[0]
            : null;
      const account: AccountSummary = email && displayName ? { email, displayName } : null;
      writeAccountCache(account);
      return account;
    })
    .catch(() => readCachedAccount())
    .finally(() => {
      if (accountMeInFlight === task) accountMeInFlight = null;
    });

  accountMeInFlight = task;
  return task;
}

export async function fetchAccountEmail(force = false): Promise<string | null> {
  return (await fetchAccount(force))?.email ?? null;
}

export function clearCheckoutDraft() {
  try { sessionStorage.removeItem(draftKey); } catch { /* Storage can be disabled. */ }
}

export function clearZiweiCheckoutDraft() {
  try { sessionStorage.removeItem(ziweiDraftKey); } catch { /* Storage can be disabled. */ }
}

export function readCheckoutDraft(): CheckoutDraft | null {
  try {
    const draft: CheckoutDraft | null = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null');
    if (draft && draft.expiresAt > Date.now()) return draft;
  } catch { /* Discard unreadable drafts. */ }
  clearCheckoutDraft();
  return null;
}

export function readZiweiCheckoutDraft(): ZiweiCheckoutDraft | null {
  try {
    const draft: ZiweiCheckoutDraft | null = JSON.parse(sessionStorage.getItem(ziweiDraftKey) ?? 'null');
    if (draft && draft.expiresAt > Date.now()) return draft;
  } catch { /* Discard unreadable drafts. */ }
  clearZiweiCheckoutDraft();
  return null;
}

export function watchAccountChanges(onChange: (action: string) => void) {
  if (typeof BroadcastChannel === 'undefined') return () => {};
  const channel = new BroadcastChannel(accountChannel);
  channel.onmessage = ({ data }) => {
    if (typeof data === 'string') onChange(data);
  };
  return () => channel.close();
}

export async function commercePost<T>(action: string, body: object = {}): Promise<T> {
  const response = await fetch('/api/commerce/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? '请求失败，请稍后重试。');
  if (action === 'logout') {
    clearCheckoutDraft();
    clearZiweiCheckoutDraft();
    writeAccountCache(null);
  } else if (action === 'login' || action === 'register') {
    if (typeof data?.email === 'string') {
      const displayName =
        typeof data?.displayName === 'string' && data.displayName.trim()
          ? data.displayName.trim()
          : data.email.split('@')[0];
      writeAccountCache({ email: data.email, displayName });
    } else {
      clearAccountCache();
    }
  } else if (action === 'local-login') {
    clearAccountCache();
  }
  if (['logout', 'local-login', 'login', 'register'].includes(action) && typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(accountChannel);
    channel.postMessage(action);
    channel.close();
  }
  return data;
}

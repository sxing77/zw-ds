import type { BirthInfo } from '@/lib/ziwei/types';

export const draftKey = 'ziwei:checkout:compatibility';
export const ziweiDraftKey = 'ziwei:checkout:ziwei';
type CheckoutBirth = Pick<BirthInfo, 'year' | 'month' | 'day' | 'hour' | 'gender'>;
export type CheckoutDraft = { requestId: string; birthA: CheckoutBirth; birthB: CheckoutBirth; expiresAt: number };
export type ZiweiCheckoutDraft = { requestId: string; birthA: CheckoutBirth; expiresAt: number };
const accountChannel = 'ziwei:account';
const accountCacheKey = 'ziwei:account:me';
const ACCOUNT_CACHE_TTL_MS = 60_000;

type AccountCacheEntry = { email: string | null; checkedAt: number };
let memoryAccountCache: AccountCacheEntry | null = null;
let accountMeInFlight: Promise<string | null> | null = null;

export function readCachedAccountEmail(): string | null {
  if (memoryAccountCache) return memoryAccountCache.email;
  try {
    const raw = sessionStorage.getItem(accountCacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AccountCacheEntry>;
    if (typeof parsed.checkedAt === 'number' && (typeof parsed.email === 'string' || parsed.email === null)) {
      memoryAccountCache = { email: parsed.email, checkedAt: parsed.checkedAt };
      return parsed.email;
    }
  } catch { /* Storage can be disabled. */ }
  return null;
}

function writeAccountCache(email: string | null) {
  const entry: AccountCacheEntry = { email, checkedAt: Date.now() };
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

/** 获取当前登录邮箱（带 60 秒本地缓存与并发去重，切换页面 0ms 瞬时显示，不反复等远端数据库） */
export async function fetchAccountEmail(force = false): Promise<string | null> {
  // 仅当本次页面会话的内存缓存处于有效期内才跳过网络请求；
  // 整页跳转（例如 Google OAuth 回调返回）时 memoryAccountCache 为空，会立即校验一次最新会话。
  if (!force && memoryAccountCache && Date.now() - memoryAccountCache.checkedAt < ACCOUNT_CACHE_TTL_MS) {
    return memoryAccountCache.email;
  }
  if (accountMeInFlight && !force) return accountMeInFlight;

  const task = fetch('/api/commerce/me', { cache: 'no-store' })
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      const email = typeof data?.user?.email === 'string' ? data.user.email : null;
      writeAccountCache(email);
      return email;
    })
    .catch(() => readCachedAccountEmail())
    .finally(() => {
      if (accountMeInFlight === task) accountMeInFlight = null;
    });

  accountMeInFlight = task;
  return task;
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
    if (typeof data?.email === 'string') writeAccountCache(data.email);
    else clearAccountCache();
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

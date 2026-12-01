import 'server-only';
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { CommerceError, localTest, siteOrigin } from './config';
import { commerceDb } from './db';

export type User = {
  id: string;
  email: string;
  username?: string | null;
  subject: string;
  password_hash?: string | null;
};

const sessionName = () => localTest() ? 'ziwei-local-sid' : '__Host-ziwei-sid';
const oauthName = '__Host-ziwei-oauth';
const digest = (value: string) => createHash('sha256').update(value);
const token = () => randomBytes(32).toString('base64url');

/** 常见一次性/临时垃圾邮箱域名黑名单（避免白名单误杀企业/海外邮箱） */
const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', '20minutemail.com', '33mail.com',
  'bccto.me', 'chacuo.net', 'dispostable.com', 'dropmail.me', 'emailondeck.com',
  'fakeinbox.com', 'getairmail.com', 'getnada.com', 'guerrillamail.biz',
  'guerrillamail.com', 'guerrillamail.de', 'guerrillamail.net', 'guerrillamail.org',
  'guerrillamailblock.com', 'harakirimail.com', 'inboxbear.com', 'jetable.org',
  'linshiyouxiang.net', 'mailcatch.com', 'maildrop.cc', 'mailinator.com',
  'mailinator.net', 'mailnesia.com', 'mintemail.com', 'mohmal.com', 'moakt.com',
  'mytemp.email', 'nada.email', 'sharklasers.com', 'spam4.me', 'spambox.us',
  'spamgourmet.com', 'temp-mail.io', 'temp-mail.org', 'tempail.com', 'tempmail.com',
  'tempmail.net', 'tempmailo.com', 'tempr.email', 'throwawaymail.com',
  'tmpmail.net', 'tmpmail.org', 'trashmail.com', 'trashmail.net', 'yopmail.com',
  'yopmail.fr', 'yopmail.net',
]);

/** 生产环境禁止注册的占位测试域名（本地开发测试仍放行） */
const RESERVED_EMAIL_DOMAINS = new Set([
  'example.com', 'example.org', 'example.net', 'example.test', 'localhost', 'invalid', 'test.com',
]);

/** 系统保留用户名，防止冒充官方/客服 */
const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'root', 'system', 'support', 'service', 'staff',
  'official', 'operator', 'moderator', 'security', 'help', 'ziwei', 'master',
  'guest', 'anonymous', 'null', 'undefined', 'login', 'register', 'account',
]);

/** 用于常数时间兜底校验的虚拟哈希，防止登录时序枚举账号 */
const DUMMY_PASSWORD_HASH =
  '00000000000000000000000000000000:' + '0'.repeat(128);

export function userDisplayName(user: Pick<User, 'email' | 'username'>): string {
  if (user.username && user.username.trim()) return user.username.trim();
  return user.email.split('@')[0] || user.email;
}

export function safeReturn(value?: string | null) {
  if (value === '/account/reports' || value === '/ops/orders' ||
      value === '/' || value === '/?mode=compatibility' || value === '/chart' ||
      value === '/chart?mode=compatibility' || value === '/bazi' ||
      value === '/checkout/ziwei' || value === '/checkout/compatibility' ||
      /^\/account\/reports\/[a-f0-9-]{36}$/i.test(value ?? '')) return value!;
  return '/account/reports';
}

export async function currentUser() {
  const value = (await cookies()).get(sessionName())?.value;
  if (!value) return null;
  const { rows } = await commerceDb().query<User>(
    'SELECT u.* FROM commerce_sessions s JOIN commerce_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()',
    [digest(value).digest('hex')],
  );
  return rows[0] ?? null;
}

export async function requireUser(admin = false) {
  const user = await currentUser();
  if (!user) throw new CommerceError(401, '请先登录。');
  if (admin && !isOperator(user)) throw new CommerceError(403, '无查单权限。');
  return user;
}

export function isOperator(user: User) {
  if (localTest() && user.subject === 'local:operator') return true;
  return user.subject.startsWith('google:') &&
    (process.env.COMMERCE_ADMIN_EMAILS ?? '').split(',').some(email => email.trim().toLowerCase() === user.email);
}

async function createSession(userId: string) {
  await logout();
  const value = token();
  const maxAge = 30 * 24 * 60 * 60;
  const db = commerceDb();
  await db.query('DELETE FROM commerce_sessions WHERE user_id = $1 AND expires_at <= now()', [userId]);
  await db.query('INSERT INTO commerce_sessions VALUES ($1,$2,$3)',
    [digest(value).digest('hex'), userId, new Date(Date.now() + maxAge * 1_000)]);
  (await cookies()).set(sessionName(), value, { httpOnly: true, secure: !localTest(), sameSite: 'lax', path: '/', maxAge });
}

async function signIn(subject: string, email: string) {
  const { rows: [user] } = await commerceDb().query<User>(
    'INSERT INTO commerce_users (id, subject, email) VALUES ($1,$2,$3) ON CONFLICT (subject) DO UPDATE SET email = excluded.email RETURNING *',
    [randomUUID(), subject, email.toLowerCase()],
  );
  await createSession(user.id);
}

function normalizeEmail(raw: unknown, { allowTestDomains = false } = {}): string {
  if (typeof raw !== 'string') throw new CommerceError(400, '请输入有效的邮箱地址。');
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 200 || /[\s\u0000-\u001f\u007f]/.test(email) || email.includes('..')) {
    throw new CommerceError(400, '请输入有效的邮箱地址。');
  }
  const parts = email.split('@');
  if (parts.length !== 2) throw new CommerceError(400, '请输入有效的邮箱地址。');
  const [localPart, domain] = parts;
  if (!localPart || localPart.length > 64 || !domain || domain.length > 190 || !domain.includes('.')) {
    throw new CommerceError(400, '请输入有效的邮箱地址。');
  }
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(localPart) || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(domain)) {
    throw new CommerceError(400, '请输入有效的邮箱地址。');
  }
  const tld = domain.slice(domain.lastIndexOf('.') + 1);
  if (tld.length < 2 || /^\d+$/.test(tld)) {
    throw new CommerceError(400, '邮箱域名格式无效，请检查后重试。');
  }
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    throw new CommerceError(400, '暂不支持一次性临时邮箱，请使用常用邮箱以保障报告与订单找回。');
  }
  if (!allowTestDomains && !localTest() && RESERVED_EMAIL_DOMAINS.has(domain)) {
    throw new CommerceError(400, '请使用真实的常用邮箱地址。');
  }
  return email;
}

function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') throw new CommerceError(400, '请设置用户名（3–24 位字母、数字、下划线或短横线）。');
  const username = raw.trim();
  if (username.includes('@')) {
    throw new CommerceError(400, '用户名不能包含 @ 符号。');
  }
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{2,23}$/.test(username)) {
    throw new CommerceError(400, '用户名需为 3–24 位，以字母或数字开头，仅支持字母、数字、下划线和短横线。');
  }
  if (RESERVED_USERNAMES.has(username.toLowerCase())) {
    throw new CommerceError(400, '该用户名为系统保留名称，请换一个。');
  }
  return username;
}

function validatePassword(raw: unknown): string {
  if (typeof raw !== 'string' || raw.length < 8 || raw.length > 128) {
    throw new CommerceError(400, '密码长度需在 8 到 128 位之间。');
  }
  if (!/[a-zA-Z]/.test(raw) || !/\d/.test(raw)) {
    throw new CommerceError(400, '为了保护你的命盘与报告安全，密码需同时包含字母和数字。');
  }
  if (/^(.)\1+$/.test(raw)) {
    throw new CommerceError(400, '密码过于简单，请换一个更强的密码。');
  }
  return raw;
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, 'hex');
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function signInGoogle(subject: string, rawEmail: string) {
  const email = rawEmail.trim().toLowerCase();
  const db = commerceDb();
  const bySubject = await db.query<User>('SELECT * FROM commerce_users WHERE subject = $1', [subject]);
  if (bySubject.rows[0]) {
    const user = bySubject.rows[0];
    if (user.email !== email) {
      await db.query('UPDATE commerce_users SET email = $1 WHERE id = $2', [email, user.id]);
    }
    await createSession(user.id);
    return;
  }
  // Google 官方已验证邮箱若匹配既有邮箱账号：
  // 1) 若该邮箱账号尚未产生任何订单（防未验证邮箱抢注 Pre-hijacking），自动升级为 Google 权威主体并清除未验证密码；
  // 2) 若该邮箱账号已有订单记录，直接关联同一用户保持订单与档案互通。
  const byEmail = await db.query<User>('SELECT * FROM commerce_users WHERE LOWER(email) = $1 LIMIT 1', [email]);
  if (byEmail.rows[0]) {
    const existing = byEmail.rows[0];
    if (existing.subject.startsWith('email:')) {
      const orderCheck = await db.query('SELECT 1 FROM compatibility_orders WHERE user_id = $1 LIMIT 1', [existing.id]);
      if (!orderCheck.rowCount) {
        await db.query(
          'UPDATE commerce_users SET subject = $1, password_hash = NULL WHERE id = $2',
          [subject, existing.id],
        );
      }
    }
    await createSession(existing.id);
    return;
  }
  await signIn(subject, email);
}

export async function registerWithEmail(rawEmail: unknown, rawPassword: unknown, rawUsername?: unknown) {
  const username = normalizeUsername(rawUsername);
  const email = normalizeEmail(rawEmail);
  const password = validatePassword(rawPassword);
  const subject = 'email:' + email;
  const db = commerceDb();

  const existingEmail = await db.query<User>(
    'SELECT id, subject, password_hash FROM commerce_users WHERE subject=$1 OR LOWER(email)=$2 LIMIT 1',
    [subject, email],
  );
  if (existingEmail.rows[0]) {
    if (!existingEmail.rows[0].password_hash && existingEmail.rows[0].subject.startsWith('google:')) {
      throw new CommerceError(409, '该邮箱已通过 Google 登录创建账号，请直接使用 Google 登录。');
    }
    throw new CommerceError(409, '该邮箱已注册，请直接登录。');
  }

  const existingUsername = await db.query<User>(
    'SELECT id FROM commerce_users WHERE LOWER(username)=$1 LIMIT 1',
    [username.toLowerCase()],
  );
  if (existingUsername.rows[0]) {
    throw new CommerceError(409, '该用户名已被占用，请换一个。');
  }

  const passwordHash = hashPassword(password);
  try {
    const { rows: [user] } = await db.query<User>(
      'INSERT INTO commerce_users (id, subject, email, username, password_hash) VALUES ($1,$2,$3,$4,$5) RETURNING id, subject, email, username',
      [randomUUID(), subject, email, username, passwordHash],
    );
    await createSession(user.id);
    return { email: user.email, username: user.username ?? null, displayName: userDisplayName(user) };
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && (err as { code?: string }).code === '23505') {
      const constraint = 'constraint' in err ? String((err as { constraint?: unknown }).constraint ?? '') : '';
      if (constraint.includes('username')) {
        throw new CommerceError(409, '该用户名已被占用，请换一个。');
      }
      throw new CommerceError(409, '该邮箱已注册，请直接登录。');
    }
    throw err;
  }
}

export function normalizeLoginIdentifier(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase().slice(0, 200);
}

/** 支持「用户名」或「邮箱」双兼容登录（常数时间校验，避免账号枚举） */
export async function loginWithEmail(rawIdentifier: unknown, rawPassword: unknown) {
  const identifier = normalizeLoginIdentifier(rawIdentifier);
  if (!identifier) {
    throw new CommerceError(400, '请输入用户名或邮箱地址。');
  }
  if (typeof rawPassword !== 'string' || !rawPassword) {
    throw new CommerceError(400, '请输入密码。');
  }

  const isEmail = identifier.includes('@');
  const { rows: [user] } = isEmail
    ? await commerceDb().query<User>(
        'SELECT id, subject, email, username, password_hash FROM commerce_users WHERE subject=$1 OR LOWER(email)=$2 LIMIT 1',
        ['email:' + identifier, identifier],
      )
    : await commerceDb().query<User>(
        'SELECT id, subject, email, username, password_hash FROM commerce_users WHERE LOWER(username)=$1 LIMIT 1',
        [identifier],
      );

  if (user && !user.password_hash && user.subject.startsWith('google:')) {
    throw new CommerceError(401, '该账号已绑定 Google 登录，请点击「使用 Google 账号一键继续」。');
  }

  const hashToCheck = user?.password_hash ?? DUMMY_PASSWORD_HASH;
  const matched = verifyPassword(rawPassword, hashToCheck);
  if (!user?.password_hash || !matched) {
    throw new CommerceError(401, '用户名、邮箱或密码不正确。');
  }

  await createSession(user.id);
  return { email: user.email, username: user.username ?? null, displayName: userDisplayName(user) };
}

export async function logout() {
  const jar = await cookies();
  const value = jar.get(sessionName())?.value;
  if (value) await commerceDb().query('DELETE FROM commerce_sessions WHERE token_hash = $1', [digest(value).digest('hex')]);
  jar.set(sessionName(), '', { httpOnly: true, secure: !localTest(), sameSite: 'lax', path: '/', maxAge: 0 });
}

export async function signInLocal(account: unknown) {
  if (!localTest() || (account !== 'buyer' && account !== 'operator' && account !== 'other')) throw new CommerceError(404, '页面不存在。');
  await signIn('local:' + account, account + '@example.test');
}

function googleConfig(request: Request) {
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: secret } = process.env;
  if (!clientId || !secret) throw new CommerceError(503, 'Google 登录暂未开放。');
  return { clientId, secret, callback: siteOrigin(request) + '/api/commerce/google-callback' };
}

export async function startGoogle(request: Request) {
  const { clientId, callback } = googleConfig(request);
  const state = token();
  const verifier = token();
  const returnPath = safeReturn(new URL(request.url).searchParams.get('return'));
  (await cookies()).set(oauthName, state + '.' + verifier + '.' + encodeURIComponent(returnPath),
    { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 600 });
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: clientId, redirect_uri: callback, response_type: 'code', scope: 'openid email',
    state, code_challenge: digest(verifier).digest('base64url'), code_challenge_method: 'S256',
  }).toString();
  return Response.redirect(url, 303);
}

export async function finishGoogle(request: Request) {
  const { clientId, secret, callback } = googleConfig(request);
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const [state, verifier, returnValue] = jar.get(oauthName)?.value.split('.') ?? [];
  jar.set(oauthName, '', { httpOnly: true, secure: true, path: '/', maxAge: 0 });
  const code = params.get('code');
  const origin = siteOrigin(request);
  const returnPath = safeReturn(returnValue && decodeURIComponent(returnValue));
  const failed = new URL(returnPath, origin);
  failed.searchParams.set('login', 'failed');
  if (!code || !state || !verifier || params.get('state') !== state) {
    return Response.redirect(failed, 303);
  }
  const tokens = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', body: new URLSearchParams({ code, client_id: clientId, client_secret: secret,
      redirect_uri: callback, grant_type: 'authorization_code', code_verifier: verifier }),
    signal: AbortSignal.timeout(10_000),
  });
  const { access_token } = tokens.ok ? await tokens.json() : {};
  if (typeof access_token !== 'string') return Response.redirect(failed, 303);
  const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + access_token }, cache: 'no-store', signal: AbortSignal.timeout(10_000),
  });
  const profile = profileResponse.ok ? await profileResponse.json() : {};
  if (profile.email_verified !== true || typeof profile.sub !== 'string' || typeof profile.email !== 'string') {
    return Response.redirect(failed, 303);
  }
  await signInGoogle('google:' + profile.sub, profile.email);
  return Response.redirect(origin + returnPath, 303);
}

'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  clearAccountCache,
  clearCheckoutDraft,
  clearZiweiCheckoutDraft,
  commercePost,
  readCheckoutDraft,
  readZiweiCheckoutDraft,
  watchAccountChanges,
  type CheckoutDraft,
  type ZiweiCheckoutDraft,
} from '@/lib/commerce/client';
import { orderLabels, REPORT_PRODUCTS, reportAmountCents, reportFollowupLimit, type ReportChapter, type ReportFollowup } from '@/lib/commerce/report-format';
import { SHICHEN } from '@/lib/ziwei/constants';
import type { BirthInfo } from '@/lib/ziwei/types';
import styles from './ZiweiSite.module.css';

export type ReportOrderView = {
  id: string; productKind?: 'compatibility' | 'ziwei'; status: keyof typeof orderLabels; provider: 'local' | 'stripe' | 'waffo'; amountCents: number;
  birthA?: BirthInfo; birthB?: BirthInfo; report: ReportChapter[] | null; followups: ReportFollowup[];
  delivered: boolean; generationFailed: boolean; processing: boolean;
};

const price = (amount: number) => 'US$' + (amount / 100).toFixed(2);
const dateLabel = (birth: BirthInfo) => birth.year + '年' + birth.month + '月' + birth.day + '日 · ' +
  SHICHEN[birth.hour].name + ' · ' + (birth.gender === 'male' ? '男' : '女');

const CHAPTER_NUMERALS = ['壹', '贰', '叁', '肆', '伍', '陆'];

function chartHrefFromBirth(birth: BirthInfo) {
  const params = new URLSearchParams({
    y: String(birth.year),
    m: String(birth.month),
    d: String(birth.day),
    h: String(birth.hour * 2),
    mi: '0',
    g: birth.gender === 'female' ? 'f' : 'm',
  });
  return '/chart?' + params.toString();
}

/** 安全渲染报告正文与追问回答中的段落与 **加粗**，不引入 dangerouslySetInnerHTML */
function FormattedReportText({ text }: { text: string }) {
  const paragraphs = text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-3.5 text-sm leading-[1.95] text-[var(--zw-ink)]">
      {paragraphs.map((para, pIdx) => {
        const segments = para.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={pIdx} className="whitespace-pre-line">
            {segments.map((seg, sIdx) => {
              if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
                return (
                  <strong key={sIdx} className="font-bold text-[var(--zw-ink)]">
                    {seg.slice(2, -2)}
                  </strong>
                );
              }
              return <span key={sIdx}>{seg}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export function Checkout({ email, loginFailed, local, googleEnabled = false, kind = 'compatibility' }: {
  email?: string; loginFailed: boolean; local: boolean; googleEnabled?: boolean; kind?: 'compatibility' | 'ziwei';
}) {
  const isZiwei = kind === 'ziwei';
  const [draft, setDraft] = useState<CheckoutDraft | ZiweiCheckoutDraft | null>();
  const [error, setError] = useState(loginFailed ? '登录未完成，请重试。' : '');
  const [pending, setPending] = useState(false);
  useEffect(() => {
    const saved = isZiwei ? readZiweiCheckoutDraft() : readCheckoutDraft();
    setDraft(saved);
    function discard() {
      if (isZiwei) clearZiweiCheckoutDraft();
      else clearCheckoutDraft();
      setDraft(null);
    }
    const timeout = saved ? window.setTimeout(discard, saved.expiresAt - Date.now()) : undefined;
    const stopWatching = watchAccountChanges(action => { if (action === 'logout') discard(); });
    return () => { window.clearTimeout(timeout); stopWatching(); };
  }, [isZiwei]);

  async function proceed() {
    if (!draft || pending) return;
    const saved = isZiwei ? readZiweiCheckoutDraft() : readCheckoutDraft();
    if (!saved) { setDraft(null); return; }
    setPending(true);
    setError('');
    try {
      const payload = isZiwei
        ? { productKind: 'ziwei', birthA: saved.birthA, requestId: saved.requestId }
        : { productKind: 'compatibility', birthA: (saved as CheckoutDraft).birthA, birthB: (saved as CheckoutDraft).birthB, requestId: saved.requestId };
      const { url } = await commercePost<{ url: string }>('checkout', payload);
      if (isZiwei) clearZiweiCheckoutDraft();
      else clearCheckoutDraft();
      window.location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : '创建订单失败。');
      setPending(false);
    }
  }

  const product = REPORT_PRODUCTS[kind];
  const compatDraft = !isZiwei && draft && 'birthB' in draft ? draft : null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
      <div className="md:col-span-7 space-y-4">
        <div className={`${styles.bentoCard} p-6 md:p-7 space-y-4`}>
          <div className="flex items-center justify-between gap-3">
            <span className="px-3 py-1 rounded-full bg-[var(--zw-accent-soft)] text-[var(--zw-accent)] text-xs font-bold">
              {isZiwei ? '单盘深度详批' : '双人合盘详批'}
            </span>
            <span className="text-lg font-extrabold text-[var(--zw-ink)]">{price(reportAmountCents)}</span>
          </div>
          <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
            一次购买，包含《{product.title}》完整四章深度推演、近三年流年节点、账号内永久回看，以及 {reportFollowupLimit} 次针对本报告的实盘追问。
          </p>
          {error && <p role="alert" className={styles.hemingError}>{error}</p>}
          {draft === undefined && <p className="text-xs text-[var(--zw-muted)]">正在恢复排盘资料…</p>}
          {draft === null && (
            <div className="p-4 rounded-2xl bg-[var(--zw-soft)] text-xs text-[var(--zw-muted)]">
              请先{' '}
              <Link href={isZiwei ? '/chart' : '/chart?mode=compatibility'} className="font-bold text-[var(--zw-accent)]">
                {isZiwei ? '排出个人命盘' : '排出双人命盘'}
              </Link>
              ，再从报告预览进入购买。
            </div>
          )}
          {draft && (
            <div className="p-5 rounded-2xl bg-[var(--zw-soft)] space-y-2">
              <div className="text-xs font-bold text-[var(--zw-ink)]">{isZiwei ? '核对本次紫微命盘' : '核对本次双人合盘'}</div>
              <div className="text-sm font-semibold text-[var(--zw-ink)]">
                {isZiwei ? '命主' : '甲方'} · {dateLabel(draft.birthA)}
              </div>
              {compatDraft && (
                <div className="text-sm font-semibold text-[var(--zw-ink)]">
                  乙方 · {dateLabel(compatDraft.birthB)}
                </div>
              )}
              <div className="text-[11px] text-[var(--zw-muted)]">日期与时辰为排盘真太阳时校正后的结果。</div>
            </div>
          )}
        </div>
      </div>

      <div className={`${styles.bentoCard} md:col-span-5 p-6 md:p-7 space-y-4`}>
        <h2 className="font-serif text-lg font-extrabold text-[var(--zw-ink)]">
          {email ? '确认下单' : '登录后完成下单'}
        </h2>
        {email ? (
          <div className="space-y-4">
            <div className="p-3.5 rounded-2xl bg-[var(--zw-soft)] text-xs text-[var(--zw-muted)]">
              已登录账号：<strong className="text-[var(--zw-ink)]">{email}</strong>
            </div>
            <button type="button" className={`${styles.hemingPrimary} w-full`} disabled={!draft || pending} onClick={proceed}>
              {pending ? '正在创建订单…' : '购买报告 · ' + price(reportAmountCents)}
            </button>
            <Link href="/account/reports" className={`${styles.secondaryButton} w-full`}>
              查看我的报告
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
              登录后，同一账号可在手机和电脑随时回看已购报告与追问记录。
            </p>
            {googleEnabled && (
              <a
                href={'/api/commerce/google?return=' + encodeURIComponent(isZiwei ? '/checkout/ziwei' : '/checkout/compatibility')}
                onClick={() => clearAccountCache()}
                className={`${styles.hemingPrimary} w-full`}
              >
                使用 Google 账号一键继续
              </a>
            )}
            <Link
              href={'/login?return=' + encodeURIComponent(isZiwei ? '/checkout/ziwei' : '/checkout/compatibility')}
              className={googleEnabled ? `${styles.secondaryButton} w-full` : `${styles.hemingPrimary} w-full`}
            >
              邮箱登录 / 注册
            </Link>
            {local && (
              <button
                type="button"
                className={`${styles.secondaryButton} w-full`}
                disabled={pending}
                onClick={async () => {
                  setPending(true);
                  try {
                    await commercePost('local-login', { account: 'buyer' });
                    window.location.reload();
                  } catch (e) { setError((e as Error).message); setPending(false); }
                }}
              >
                使用本地测试账号
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ReportOrder({ initial, operator = false, returned = false, support }: {
  initial: ReportOrderView; operator?: boolean; returned?: boolean; support?: string;
}) {
  const [order, setOrder] = useState(initial);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [question, setQuestion] = useState('');
  const [activeChapter, setActiveChapter] = useState(0);
  const followupRequest = useRef<{ question: string; id: string } | null>(null);
  const autoTriggered = useRef(false);

  async function act(action: string, data?: object) {
    if (busy) return;
    setBusy(action);
    setError('');
    try {
      if (action === 'resume-checkout') {
        const { url } = await commercePost<{ url: string }>(action, { id: order.id });
        window.location.assign(url);
      } else {
        const updated = await commercePost<ReportOrderView>(action, { id: order.id, ...data });
        setOrder(updated);
        if (action === 'followup') {
          setQuestion('');
          followupRequest.current = null;
        }
        if (
          !operator &&
          (action === 'local-payment' || action === 'refresh') &&
          updated.status === 'paid' &&
          !updated.delivered &&
          !updated.processing &&
          !updated.generationFailed
        ) {
          autoTriggered.current = true;
          setBusy('generate');
          const generated = await commercePost<ReportOrderView>('generate', { id: updated.id });
          setOrder(generated);
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : '操作未完成，请稍后重试。');
    } finally {
      setBusy('');
    }
  }

  useEffect(() => {
    if (returned && initial.status === 'pending') {
      void act('refresh');
      return;
    }
    if (
      !operator &&
      !autoTriggered.current &&
      initial.status === 'paid' &&
      !initial.delivered &&
      !initial.processing &&
      !initial.generationFailed
    ) {
      autoTriggered.current = true;
      void act('generate');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const paid = order.status === 'paid';
  const remaining = reportFollowupLimit - order.followups.length;
  const isZiwei = order.productKind === 'ziwei';
  const quickQuestions = isZiwei
    ? ['最近三年的流年财运具体怎么把握？', '未来两年事业发力点与需要避开的坑是什么？', '结合当前大限，感情或人际合作有什么提醒？']
    : ['两人相处中最容易产生误解的点是什么？', '遇到意见分歧时，双方最有效的沟通方式是什么？'];

  const actionButton = (label: string, action: string, primary = false) => (
    <button
      type="button"
      className={primary ? styles.hemingPrimary : styles.secondaryButton}
      disabled={Boolean(busy)}
      onClick={() => void act(action)}
    >
      {label}
    </button>
  );

  function submitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    if (followupRequest.current?.question !== text) followupRequest.current = { question: text, id: crypto.randomUUID() };
    void act('followup', { question: text, requestId: followupRequest.current.id });
  }

  return (
    <div className="space-y-5">
      {/* 顶部 Apple Bento 订单概要卡 */}
      <div className={`${styles.bentoCard} p-6 md:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5`}>
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                paid
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[var(--zw-accent-soft)] text-[var(--zw-accent)]'
              }`}
            >
              <span>●</span>
              {orderLabels[order.status]} · {price(order.amountCents)}
            </span>
            {order.provider === 'local' && (
              <span className="px-2.5 py-1 rounded-full bg-[var(--zw-soft)] text-[var(--zw-muted)] text-[11px] font-medium">
                本地测试订单
              </span>
            )}
            <span className="text-xs font-mono text-[var(--zw-muted)]">#{order.id.slice(0, 8)}</span>
          </div>

          <div className="space-y-0.5">
            {order.birthA && (
              <p className="text-sm font-bold text-[var(--zw-ink)]">
                {isZiwei ? '命主' : '甲方'} · {dateLabel(order.birthA)}
              </p>
            )}
            {order.birthB && (
              <p className="text-sm font-bold text-[var(--zw-ink)]">
                乙方 · {dateLabel(order.birthB)}
              </p>
            )}
          </div>
        </div>

        {!operator && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isZiwei && order.birthA ? (
              <Link href={chartHrefFromBirth(order.birthA)} className={styles.hemingPrimary}>
                查看对应交互命盘
              </Link>
            ) : (
              <Link href="/chart?mode=compatibility" className={styles.hemingPrimary}>
                前往双人合盘排盘
              </Link>
            )}
            <Link href="/account/reports" className={styles.secondaryButton}>
              返回我的报告
            </Link>
          </div>
        )}
      </div>

      {/* 处理状态与错误提示 */}
      {busy && (
        <div
          role="status"
          className={`${styles.bentoCard} p-5 flex items-center gap-3 text-sm font-medium text-[var(--zw-ink)]`}
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--zw-accent)] animate-pulse shrink-0" />
          <span>
            {busy === 'generate' || busy === 'ops-retry'
              ? '正在并行推演四章完整报告（约 10–15 秒），请稍候…'
              : busy === 'followup'
                ? '正在结合流年与大限盘面推演回答，请稍候…'
                : '正在处理订单…'}
          </span>
        </div>
      )}
      {error && (
        <div role="alert" className="p-4 rounded-2xl border border-red-500/25 bg-red-500/10 text-xs font-medium text-[#C4362B] dark:text-red-300">
          {error}
        </div>
      )}

      {/* 待付款 / 退款 / 过期操作卡 */}
      {!operator && order.status === 'pending' && (
        <div className={`${styles.bentoCard} p-6 flex flex-wrap items-center justify-between gap-4`}>
          <div className="space-y-1">
            <h2 className="font-serif text-base font-extrabold text-[var(--zw-ink)]">订单待付款</h2>
            <p className="text-xs text-[var(--zw-muted)]">完成付款后将自动开始并行推演完整四章报告。</p>
          </div>
          <div className={styles.commerceActions}>
            {order.provider === 'local' && actionButton('模拟付款成功', 'local-payment', true)}
            {order.provider === 'waffo' && actionButton('继续前往安全收银台', 'resume-checkout', true)}
            {order.provider === 'stripe' && <p className="text-xs text-[var(--zw-muted)]">旧渠道订单，请先核对付款状态。</p>}
            {actionButton('刷新付款状态', 'refresh')}
          </div>
        </div>
      )}

      {order.status === 'refunding' && !operator && (
        <div className={`${styles.bentoCard} p-6 flex items-center justify-between gap-4`}>
          <p className="text-xs text-[var(--zw-muted)]">退款正在处理中。</p>
          {actionButton('刷新退款状态', 'refresh')}
        </div>
      )}

      {!operator && order.status === 'expired' && (
        <div className={`${styles.bentoCard} p-6 flex items-center justify-between gap-4`}>
          <p className="text-xs text-[var(--zw-muted)]">该待付款订单已过期，未产生扣款。</p>
          <Link href={isZiwei ? '/chart' : '/chart?mode=compatibility'} className={styles.hemingPrimary}>
            重新排盘购买
          </Link>
        </div>
      )}

      {paid && !order.delivered && (
        <div className={`${styles.bentoCard} p-6 flex flex-wrap items-center justify-between gap-4`}>
          <div className="space-y-1">
            <h2 className="font-serif text-base font-extrabold text-[var(--zw-ink)]">
              {order.processing ? '报告推演中' : order.generationFailed ? '上次生成未完成' : '付款已确认'}
            </h2>
            <p className="text-xs text-[var(--zw-muted)]">
              {order.processing
                ? '报告正在后台处理，可稍后刷新状态。'
                : order.generationFailed
                  ? '可以免费重试生成，不会重复扣费。'
                  : `正在为你准备完整${isZiwei ? '紫微命盘详批全书' : '双人合盘报告'}。`}
            </p>
          </div>
          <div className={styles.commerceActions}>
            {!order.processing && actionButton(order.generationFailed ? '重试生成报告' : '生成完整报告', operator ? 'ops-retry' : 'generate', true)}
            {!operator && actionButton('刷新交付状态', 'refresh')}
          </div>
        </div>
      )}

      {operator && (
        <div className={`${styles.bentoCard} p-5 flex flex-wrap items-center gap-3`}>
          {actionButton('核对支付状态', 'ops-reconcile')}
          {paid && (
            <button
              type="button"
              className={styles.secondaryButton}
              disabled={Boolean(busy)}
              onClick={() => {
                if (window.confirm('确认全额退款？退款生效后将收回报告访问权限。')) void act('ops-refund');
              }}
            >
              申请全额退款
            </button>
          )}
        </div>
      )}

      {/* 完整四章数字出版物阅读布局 */}
      {paid && order.report && !operator && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 左侧目录胶囊导航 */}
          <aside className={`${styles.bentoCard} lg:col-span-3 p-3.5 lg:sticky lg:top-24 space-y-1`}>
            <div className="px-3 py-1.5 text-[11px] font-bold text-[var(--zw-muted)]">全书四章目录</div>
            {order.report.map((chapter, idx) => (
              <a
                key={chapter.title}
                href={`#report-chapter-${idx}`}
                onClick={() => setActiveChapter(idx)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors no-underline ${
                  activeChapter === idx
                    ? 'bg-[var(--zw-button)] text-[var(--zw-button-ink)] font-bold'
                    : 'text-[var(--zw-muted)] hover:bg-[var(--zw-soft)] hover:text-[var(--zw-ink)]'
                }`}
              >
                <span className="font-serif text-[11px] opacity-80">{CHAPTER_NUMERALS[idx] ?? idx + 1}</span>
                <span className="truncate">{chapter.title}</span>
              </a>
            ))}
            <a
              href="#report-followup"
              className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-[var(--zw-accent)] hover:bg-[var(--zw-accent-soft)] transition-colors no-underline mt-1"
            >
              <span>实盘追问</span>
              <span className="text-[11px]">剩 {remaining} 次</span>
            </a>
          </aside>

          {/* 右侧四章正文卡片 + 追问卡片 */}
          <div className="lg:col-span-9 space-y-5">
            {order.report.map((chapter, idx) => (
              <article
                id={`report-chapter-${idx}`}
                key={chapter.title}
                className={`${styles.bentoCard} p-6 md:p-8 space-y-5 scroll-mt-24`}
              >
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--zw-line)]">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-[var(--zw-accent-soft)] text-[var(--zw-accent)] font-serif font-extrabold text-xs flex items-center justify-center shrink-0">
                      {CHAPTER_NUMERALS[idx] ?? idx + 1}
                    </span>
                    <h2 className="font-serif text-lg md:text-xl font-extrabold text-[var(--zw-ink)]">
                      {chapter.title}
                    </h2>
                  </div>
                  <span className="hidden sm:inline-block px-2.5 py-1 rounded-full bg-[var(--zw-soft)] text-[11px] text-[var(--zw-muted)] shrink-0">
                    第 {idx + 1} 章
                  </span>
                </div>
                <FormattedReportText text={chapter.body} />
              </article>
            ))}

            {/* 实盘追问 Bento 卡 */}
            <section id="report-followup" className={`${styles.bentoCard} p-6 md:p-8 space-y-5 scroll-mt-24`}>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-lg font-extrabold text-[var(--zw-ink)]">针对本报告追问</h2>
                  <p className="text-xs text-[var(--zw-muted)] mt-0.5">
                    结合你的本命十二宫、当前大限与近三年流年盘面精准作答
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-[var(--zw-accent-soft)] text-[var(--zw-accent)] text-xs font-bold shrink-0">
                  剩余 {remaining} 次
                </span>
              </div>

              {order.followups.length > 0 && (
                <div className="space-y-4">
                  {order.followups.map((item, index) => (
                    <div key={index} className="p-5 rounded-2xl bg-[var(--zw-soft)] space-y-2.5">
                      <h3 className="text-sm font-bold text-[var(--zw-ink)]">Q{index + 1} · {item.question}</h3>
                      <FormattedReportText text={item.answer} />
                    </div>
                  ))}
                </div>
              )}

              {remaining > 0 && (
                <form className="space-y-3" onSubmit={submitQuestion}>
                  <div className="flex flex-wrap gap-1.5">
                    {quickQuestions.map(q => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuestion(q)}
                        className="px-3 py-1.5 rounded-full bg-[var(--zw-soft)] text-[11px] font-medium text-[var(--zw-muted)] hover:text-[var(--zw-ink)] hover:bg-[var(--zw-accent-soft)] transition-colors cursor-pointer"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  <textarea
                    aria-label="追问内容"
                    placeholder="输入你最想进一步了解的具体问题（例如近三年流年财运、换工作节点或感情相处建议）…"
                    value={question}
                    onChange={event => setQuestion(event.target.value)}
                    maxLength={1000}
                    rows={3}
                    className="w-full rounded-2xl border border-[var(--zw-line)] bg-[var(--zw-input)] p-4 text-sm text-[var(--zw-ink)] placeholder:text-[var(--zw-muted)] focus:border-[var(--zw-accent)] focus:outline-none transition-colors"
                  />
                  <div className="flex justify-end">
                    <button className={styles.hemingPrimary} disabled={Boolean(busy) || !question.trim()}>
                      提交追问 →
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        </div>
      )}

      {support && (
        <p className="text-xs text-[var(--zw-muted)] text-center pt-2">
          订单协助或退款请联系 <a href={'mailto:' + support}>{support}</a>，并附上订单号。
        </p>
      )}
    </div>
  );
}

export function SignOut() {
  const [error, setError] = useState('');
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        className={styles.secondaryButton}
        onClick={async () => {
          try { await commercePost('logout'); window.location.assign('/'); }
          catch (e) { setError((e as Error).message); }
        }}
      >
        退出登录
      </button>
      {error && <p role="alert" className="text-xs text-[#C4362B]">{error}</p>}
    </div>
  );
}

export function LocalLogin({ account = 'buyer' }: { account?: 'buyer' | 'operator' }) {
  const [error, setError] = useState('');
  return (
    <div className="inline-flex items-center gap-2">
      <button
        type="button"
        className={styles.secondaryButton}
        onClick={async () => {
          try { await commercePost('local-login', { account }); window.location.reload(); }
          catch (e) { setError((e as Error).message); }
        }}
      >
        {account === 'operator' ? '使用本地运营账号' : '使用本地测试账号'}
      </button>
      {error && <p role="alert" className="text-xs text-[#C4362B]">{error}</p>}
    </div>
  );
}

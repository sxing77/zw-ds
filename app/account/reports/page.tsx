import Link from 'next/link';
import CommercePage from '@/components/CommercePage';
import { LocalLogin, SignOut } from '@/components/ReportCommerce';
import { currentUser, isOperator } from '@/lib/commerce/auth';
import { commerceEnabled, googleLoginEnabled, localTest } from '@/lib/commerce/config';
import { commerceDb } from '@/lib/commerce/db';
import { orderLabels } from '@/lib/commerce/report-format';
import styles from '@/components/ZiweiSite.module.css';

export const dynamic = 'force-dynamic';
export const metadata = { title: '我的报告 · 紫微命盘', robots: { index: false } };

export default async function ReportsPage() {
  const enabled = commerceEnabled();
  const googleEnabled = googleLoginEnabled();
  const user = enabled ? await currentUser() : null;
  const { rows } = user
    ? await commerceDb().query<{
        id: string;
        product_kind?: 'compatibility' | 'ziwei';
        status: keyof typeof orderLabels;
        created_at: Date;
      }>(
        'SELECT id,product_kind,status,created_at FROM compatibility_orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100',
        [user.id],
      )
    : { rows: [] };

  return (
    <CommercePage title="我的报告">
      {!enabled ? (
        <div className={`${styles.bentoCard} p-7 space-y-3`}>
          <p className="text-sm text-[var(--zw-muted)]">账号与报告服务暂未开放。</p>
          <Link href="/chart" className={styles.hemingPrimary}>前往免费排盘 →</Link>
        </div>
      ) : !user ? (
        <div className={`${styles.bentoCard} p-7 md:p-8 space-y-5 max-w-xl`}>
          <div className="space-y-1.5">
            <h2 className="font-serif text-xl font-extrabold text-[var(--zw-ink)]">登录后查看云端报告与订单</h2>
            <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
              已购买的个人详批全书、双人合盘报告与追问记录都会安全保存在你的账号名下，跨设备随时回看。
            </p>
          </div>
          <div className={styles.commerceActions}>
            <Link href="/login?return=/account/reports" className={styles.hemingPrimary}>
              前往登录 / 注册
            </Link>
            {googleEnabled && (
              <a href="/api/commerce/google?return=/account/reports" className={styles.secondaryButton}>
                使用 Google 登录
              </a>
            )}
            {localTest() && <LocalLogin />}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 顶部 Bento 账号概览卡 */}
          <div className={`${styles.bentoCard} p-6 flex flex-wrap items-center justify-between gap-4`}>
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-11 h-11 rounded-full bg-[var(--zw-button)] text-[var(--zw-button-ink)] font-bold text-sm flex items-center justify-center shrink-0">
                {user.email.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="font-bold text-sm md:text-base text-[var(--zw-ink)] truncate">{user.email}</div>
                <div className="text-xs text-[var(--zw-muted)]">
                  共 {rows.length} 份报告与订单 · 仅本人可见
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/chart" className={styles.hemingPrimary}>
                + 新建排盘
              </Link>
              {isOperator(user) && (
                <Link href="/ops/orders" className={styles.secondaryButton}>
                  查单后台
                </Link>
              )}
              <SignOut />
            </div>
          </div>

          {/* 报告列表 Bento 网格 */}
          {!rows.length ? (
            <div className={`${styles.bentoCard} p-10 text-center space-y-4`}>
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--zw-soft)] text-[var(--zw-ink)] font-serif font-extrabold text-lg flex items-center justify-center">
                书
              </div>
              <div className="space-y-1">
                <h2 className="font-serif text-lg font-extrabold text-[var(--zw-ink)]">还没有已购报告</h2>
                <p className="text-xs text-[var(--zw-muted)]">排出你的个人命盘或双人合盘后，即可按需解锁完整四章详批全书。</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <Link href="/chart" className={styles.hemingPrimary}>前往紫微排盘</Link>
                <Link href="/chart?mode=compatibility" className={styles.secondaryButton}>体验双人合盘</Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rows.map(order => {
                const isZiwei = order.product_kind === 'ziwei';
                const isPaid = order.status === 'paid';
                return (
                  <Link
                    key={order.id}
                    href={'/account/reports/' + order.id}
                    className={`${styles.bentoCard} ${styles.bentoCardHover} p-6 flex flex-col justify-between gap-4 no-underline`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-[var(--zw-soft)] text-[var(--zw-ink)] text-[11px] font-semibold">
                        {isZiwei ? '个人详批全书' : '双人合盘详批'}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          isPaid
                            ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                            : 'bg-[var(--zw-accent-soft)] text-[var(--zw-accent)]'
                        }`}
                      >
                        {orderLabels[order.status]}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h2 className="font-serif text-lg font-extrabold text-[var(--zw-ink)]">
                        {isZiwei ? '紫微命盘详批全书' : '紫微双人合盘报告'}
                      </h2>
                      <p className="text-xs text-[var(--zw-muted)] font-mono">
                        {order.created_at.toISOString().slice(0, 10)} · #{order.id.slice(0, 8)}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--zw-line)] flex items-center justify-between text-xs font-semibold text-[var(--zw-ink)]">
                      <span>{isPaid ? '展卷阅读完整报告' : '查看订单与付款状态'}</span>
                      <span className="text-[var(--zw-accent)]">→</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      )}
    </CommercePage>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import ZiweiWorkspace from '@/components/ZiweiWorkspace';
import { salesEnabled } from '@/lib/commerce/config';
import FaqAccordion from '@/components/FaqAccordion';
import { SiteHeader, SiteFooter } from '@/components/ZiweiSiteChrome';
import styles from '@/components/ZiweiSite.module.css';

export const metadata: Metadata = {
  title: '紫微斗数与四柱八字在线排盘 · 紫微命盘',
  description: '输入公历或农历出生日期与时辰，在线生成紫微斗数十二宫命盘与四柱八字命盘，查阅古籍原典与星曜知识库。',
};

export default function HomePage() {
  return (
    <div className={styles.site}>
      <SiteHeader />
      <main className={`${styles.container} space-y-6 pb-12`}>
        <ZiweiWorkspace purchaseEnabled={salesEnabled()} homeBento />

        {/* 第二屏：天文校时实证 Bento 卡 */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4" aria-labelledby="compare-heading">
          <div className={`${styles.bentoCard} md:col-span-4 p-6 md:p-7 flex flex-col justify-between`}>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[var(--zw-accent-soft)] text-[var(--zw-accent)] text-xs font-bold mb-3">
                天文校时实证
              </span>
              <h2 id="compare-heading" className="font-serif text-2xl font-extrabold text-[var(--zw-ink)] leading-snug">
                同一时刻，<br />为何盘面截然不同
              </h2>
              <p className="mt-3 text-xs text-[var(--zw-muted)] leading-relaxed">
                以 1990 年 6 月 15 日 11:15（夏令时）在成都出生为例：钟表直排与真实地方太阳时相差整整一个时辰，命宫随之换宫。
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-[var(--zw-line)] text-xs text-[var(--zw-muted)]">
              全国 2,724 区县经度 + 1986–1991 历史夏令时自动核校
            </div>
          </div>

          <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className={`${styles.bentoCard} p-6 flex flex-col justify-between`}>
              <div>
                <span className="inline-block px-2.5 py-1 rounded-full bg-[var(--zw-soft)] text-[var(--zw-muted)] text-[11px] font-semibold mb-3">
                  常见网站 · 钟表时间直排
                </span>
                <div className="font-serif text-xl font-bold text-[var(--zw-ink)]">午时（11:15）→ 错盘</div>
                <p className="mt-2.5 text-xs text-[var(--zw-muted)] leading-relaxed">
                  未扣减 1990 年夏令时（-60 分钟），亦未计入成都东经 104.07° 经度差（-64 分钟），直接按午时起盘，命宫落戌。
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--zw-line)] text-[11px] text-[var(--zw-muted)]">
                差一个时辰，十二宫全盘偏移
              </div>
            </div>

            <div className={`${styles.bentoCard} p-6 flex flex-col justify-between bg-[var(--zw-accent-soft)]`}>
              <div>
                <span className="inline-block px-2.5 py-1 rounded-full bg-[var(--zw-panel)] text-[var(--zw-accent)] text-[11px] font-bold mb-3">
                  本站算法 · 真太阳时核校
                </span>
                <div className="font-serif text-xl font-bold text-[var(--zw-accent)]">巳时（09:13）→ 实盘</div>
                <p className="mt-2.5 text-xs text-[var(--zw-ink)] leading-relaxed">
                  先回拨夏令时至标准时 10:15，再按经度差与均时差校正至 09:13，准确落入巳时，命宫、四化与大限随之归正。
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[var(--zw-line)] text-[11px] font-semibold text-[var(--zw-accent)]">
                14 组排盘回归用例逐日校验
              </div>
            </div>
          </div>
        </section>

        {/* 第三屏：古籍原典与常见问题 Bento */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4" aria-labelledby="classics-heading">
          <div className={`${styles.bentoCard} md:col-span-5 p-6 md:p-7 flex flex-col justify-between space-y-5`}>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[var(--zw-soft)] text-[var(--zw-muted)] text-xs font-semibold mb-3">
                典籍有据
              </span>
              <h2 id="classics-heading" className="font-serif text-xl font-extrabold text-[var(--zw-ink)]">
                明刊原典与十四主星互参
              </h2>
              <blockquote className="mt-4 pl-4 border-l-2 border-[var(--zw-accent)] font-serif text-sm leading-[1.9] text-[var(--zw-ink)]">
                「太极生两仪，两仪生四象……斗数之设，以星曜照临十二宫，察其庙旺利陷与四化引动，方知进退之机。」
              </blockquote>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/library" className="px-3.5 py-1.5 rounded-full bg-[var(--zw-soft)] text-xs font-semibold text-[var(--zw-ink)] hover:text-[var(--zw-accent)] transition-colors">
                古籍原典检索 →
              </Link>
              <Link href="/knowledge" className="px-3.5 py-1.5 rounded-full bg-[var(--zw-soft)] text-xs font-semibold text-[var(--zw-ink)] hover:text-[var(--zw-accent)] transition-colors">
                十四主星录 →
              </Link>
            </div>
          </div>

          <div className={`${styles.bentoCard} md:col-span-7 p-6 md:p-7`} aria-labelledby="questions-heading">
            <h2 id="questions-heading" className="font-serif text-xl font-extrabold text-[var(--zw-ink)] mb-4">
              排盘常见问题
            </h2>
            <FaqAccordion />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { BirthFormState } from '@/components/BirthForm';
import { BirthProfilesProvider } from '@/components/BirthProfiles';
import ChartBoard from '@/components/ChartBoard';
import ChartWorkspace from '@/components/ChartWorkspace';
import HemingWorkspace from '@/components/HemingWorkspace';
import { generateChart } from '@/lib/ziwei/algorithm';
import { BRANCHES, SHICHEN, STEMS } from '@/lib/ziwei/constants';
import { getLiuNianSiHua, getYearBranchIndex } from '@/lib/ziwei/sihua';
import { searchParamsToForm } from '@/lib/ziwei/share';
import type { Palace } from '@/lib/ziwei/types';
import styles from './ZiweiSite.module.css';

type WorkspaceMode = 'chart' | 'compatibility';

function ModeSync({ onModeChange }: { onModeChange: (mode: WorkspaceMode) => void }) {
  const mode = useSearchParams().get('mode') === 'compatibility' ? 'compatibility' : 'chart';
  useEffect(() => onModeChange(mode), [mode, onModeChange]);
  return null;
}

interface FeaturedCelebrity {
  id: string;
  name: string;
  category: string;
  description: string;
  birthMeta: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  gender: 'male' | 'female';
  notable: string;
}

const FEATURED_CELEBRITIES: readonly FeaturedCelebrity[] = [
  {
    id: 'jay-chou',
    name: '周杰伦',
    category: '文艺',
    description: '华语流行音乐人',
    birthMeta: '1979年1月18日 · 丑时（腊月二十）',
    year: 1979,
    month: 1,
    day: 18,
    hour: 1,
    gender: 'male',
    notable: '甲子宫贪狼旺度化禄立命，事业宫丙辰七杀庙旺，财帛宫庚申破军得地——杀破狼三方会照，迁移宫戊午紫微帝座入庙相照。',
  },
  {
    id: 'elon-musk',
    name: '马斯克',
    category: '科技',
    description: 'SpaceX 与特斯拉创始人',
    birthMeta: '1971年6月28日 · 辰时（07:30 文献记载）',
    year: 1971,
    month: 6,
    day: 28,
    hour: 4,
    gender: 'male',
    notable: '庚寅宫天机得地、太阴旺度同坐立命，三方会天同、天梁成「机月同梁」兼动星交会，命盘迁移与变动之力极盛。',
  },
  {
    id: 'ren-zhengfei',
    name: '任正非',
    category: '商业',
    description: '华为创始人',
    birthMeta: '1944年10月25日 · 卯时（九月初九）',
    year: 1944,
    month: 10,
    day: 25,
    hour: 3,
    gender: 'male',
    notable: '辛未宫天梁旺度守命，三方太阳、太阴并照；《天纪》论天梁主荫庇与风宪之骨，越历风霜而根基愈坚。',
  },
  {
    id: 'zhang-ailing',
    name: '张爱玲',
    category: '文艺',
    description: '中国现代文学作家',
    birthMeta: '1920年9月30日 · 丑时（八月十九）',
    year: 1920,
    month: 9,
    day: 30,
    hour: 1,
    gender: 'female',
    notable: '甲申宫贪狼独坐立命，对宫武曲相照，命局水二局清冷孤峭，星象与其文学笔触及生平际遇严丝合缝。',
  },
];

const FEATURED_CHARTS = FEATURED_CELEBRITIES.map(person => ({
  person,
  chart: generateChart({
    year: person.year,
    month: person.month,
    day: person.day,
    hour: person.hour,
    gender: person.gender,
    name: person.name,
  }),
}));

type WorkspaceProps = {
  initialMode?: WorkspaceMode;
  sharedForm?: BirthFormState | null;
  purchaseEnabled?: boolean;
  homeBento?: boolean;
};

export default function ZiweiWorkspace(props: WorkspaceProps) {
  return (
    <BirthProfilesProvider>
      <ZiweiMain {...props} />
    </BirthProfilesProvider>
  );
}

function ZiweiMain({ initialMode = 'chart', sharedForm, purchaseEnabled = false, homeBento = false }: WorkspaceProps) {
  const [mode, setMode] = useState<WorkspaceMode>(initialMode);
  const [firstPerson, setFirstPerson] = useState<{ form: BirthFormState; revision: number }>();
  const [fragmentForm, setFragmentForm] = useState<BirthFormState | null>(null);
  const chartForm = fragmentForm ?? sharedForm;
  const [showBirthForm, setShowBirthForm] = useState<boolean>(Boolean(chartForm) || !homeBento);
  const [celebrityIdx, setCelebrityIdx] = useState<number>(0);
  const [selectedPalace, setSelectedPalace] = useState<Palace | null>(null);

  useEffect(() => {
    if (window.location.pathname !== '/chart') return;
    const readFragment = () => {
      const hash = window.location.hash;
      const parsed = hash.startsWith('#birth?') ? searchParamsToForm(new URLSearchParams(hash.slice(7))) : null;
      setFragmentForm(parsed);
      if (parsed) setShowBirthForm(true);
    };
    readFragment();
    window.addEventListener('hashchange', readFragment);
    return () => window.removeEventListener('hashchange', readFragment);
  }, []);

  useEffect(() => {
    if (chartForm) setShowBirthForm(true);
  }, [chartForm]);

  function switchMode(nextMode: WorkspaceMode) {
    if (nextMode === mode) return;
    const url = new URL(window.location.href);
    if (nextMode === 'compatibility') url.searchParams.set('mode', 'compatibility');
    else url.searchParams.delete('mode');
    window.history.pushState(null, '', url);
    setMode(nextMode);
  }

  function useChartForHeming(form: BirthFormState) {
    setFirstPerson(current => ({ form, revision: (current?.revision ?? 0) + 1 }));
    switchMode('compatibility');
    document.getElementById('paipan')?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  if (mode === 'compatibility') {
    return (
      <div id="paipan" className={styles.workspace}>
        <Suspense><ModeSync onModeChange={setMode} /></Suspense>
        <div className={styles.modeBanner}>
          <span>当前为双人合盘模式</span>
          <button
            type="button"
            onClick={() => switchMode('chart')}
            className={styles.modeSwitchLink}
          >
            ← 返回单人排盘
          </button>
        </div>
        <HemingWorkspace firstPerson={firstPerson} purchaseEnabled={purchaseEnabled} />
      </div>
    );
  }

  const currentFeatured = FEATURED_CHARTS[celebrityIdx] ?? FEATURED_CHARTS[0];
  const { person, chart } = currentFeatured;
  const mingPalace = chart.palaces.find(p => p.isMingGong) ?? chart.palaces[0];
  const activePalace = selectedPalace ?? mingPalace;
  const activeMajorStars = activePalace.stars
    .filter(s => s.type === 'major')
    .map(s => `${s.name}${s.brightnessRaw || ''}${s.siHua ? `化${s.siHua}` : ''}`);

  const currentYear = new Date().getFullYear();
  const liuNian = getLiuNianSiHua(currentYear);
  const liuNianBranch = BRANCHES[getYearBranchIndex(currentYear)];

  // 排盘录入与结果主舞台（/chart 直达，或在首页点击「立即排我的盘」切入）
  if (showBirthForm) {
    return (
      <div id="paipan" className={styles.workspace}>
        <Suspense><ModeSync onModeChange={setMode} /></Suspense>
        {homeBento && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[var(--zw-panel)] border border-[var(--zw-line)] shadow-[var(--zw-shadow)] text-xs">
            <span className="text-[var(--zw-muted)]">录入生辰 · 真太阳时实时排盘</span>
            <button
              type="button"
              onClick={() => setShowBirthForm(false)}
              className="px-3 py-1 rounded-full bg-[var(--zw-soft)] text-[var(--zw-ink)] font-semibold hover:text-[var(--zw-accent)] transition-colors"
            >
              ← 返回首页总览
            </button>
          </div>
        )}
        <div className={styles.homeFormStage}>
          <ChartWorkspace
            key={JSON.stringify(chartForm)}
            sharedForm={chartForm}
            purchaseEnabled={purchaseEnabled}
            onUseForHeming={useChartForHeming}
          />
        </div>
      </div>
    );
  }

  // 首页 Apple Bento 非对称卡片墙 + 名人实盘互动舞台
  return (
    <div id="paipan" className={`${styles.workspace} space-y-6`}>
      <Suspense><ModeSync onModeChange={setMode} /></Suspense>

      {/* Apple Bento 首屏卡片墙 */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4" aria-labelledby="home-brand-heading">
        {/* 主 Hero 暗色 Bento 大卡（7 列） */}
        <div className={`${styles.bentoDark} md:col-span-7 p-7 md:p-9 relative overflow-hidden flex flex-col justify-between min-h-[320px]`}>
          <svg
            className={`${styles.astrolabeSpin} pointer-events-none absolute -right-24 -top-24 w-80 h-80 opacity-25`}
            viewBox="0 0 320 320"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="160" cy="160" r="142" stroke="#E5C37E" strokeWidth="0.9" />
            <circle cx="160" cy="160" r="102" stroke="#E5C37E" strokeWidth="0.8" strokeDasharray="4 6" />
            <circle cx="160" cy="160" r="64" stroke="#FFFFFF" strokeWidth="0.6" />
            <line x1="18" y1="160" x2="302" y2="160" stroke="#E5C37E" strokeWidth="0.5" />
            <line x1="160" y1="18" x2="160" y2="302" stroke="#E5C37E" strokeWidth="0.5" />
          </svg>

          <div className="relative z-10 space-y-3.5 max-w-lg">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-white/10 text-[#F2D79B]">
              真太阳时校时 · 天纪安星法度
            </span>
            <h1
              id="home-brand-heading"
              className="font-serif text-3xl md:text-[42px] font-extrabold leading-[1.18] tracking-tight text-white"
            >
              十二宫星曜，<br />一眼看清十年走势。
            </h1>
            <p className="text-sm leading-relaxed text-zinc-400">
              生辰差一刻，十二宫皆移。严循《天纪》与明刊《紫微斗数全书》，先校全国 2724 区县真太阳时与历史夏令时，再定本命、大限与近三年流年四化飞星。
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3 pt-6">
            <button
              type="button"
              onClick={() => setShowBirthForm(true)}
              className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-white text-[#111113] text-xs font-bold tracking-[0.06em] hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              立即排我的盘 →
            </button>
            <Link
              href="/chart?mode=compatibility"
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-white/10 text-white text-xs font-semibold hover:bg-white/15 transition-colors"
            >
              双人合盘对照
            </Link>
            <a
              href="#celebrity-stage"
              className="inline-flex items-center justify-center min-h-[44px] px-4 rounded-full text-zinc-300 hover:text-white text-xs font-medium transition-colors"
            >
              看名人实盘 ↓
            </a>
          </div>
        </div>

        {/* 右上实时当年流年四化 Widget 卡（5 列） */}
        <div className={`${styles.bentoCard} ${styles.bentoCardHover} md:col-span-5 p-6 md:p-7 flex flex-col justify-between min-h-[320px]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--zw-muted)]">岁运流年 · 实时天象</span>
            <span className="px-3 py-1 rounded-full bg-[var(--zw-accent-soft)] text-[var(--zw-accent)] text-xs font-bold">
              {currentYear} 岁次{liuNian.stemName}{liuNianBranch}
            </span>
          </div>

          <div className="my-4 space-y-2">
            <div className="font-serif text-2xl md:text-[26px] font-extrabold text-[var(--zw-ink)] leading-snug">
              {liuNian.transforms.禄}化禄 · {liuNian.transforms.权}化权
            </div>
            <div className="font-serif text-2xl md:text-[26px] font-extrabold text-[var(--zw-muted)] leading-snug">
              {liuNian.transforms.科}化科 · {liuNian.transforms.忌}化忌
            </div>
            <p className="text-xs text-[var(--zw-muted)] leading-relaxed pt-1">
              排盘后系统自动将 {currentYear}–{currentYear + 2} 连续三年流年四化叠入你的本命十二宫，精准定位财官进退节点。
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[var(--zw-line)] text-center">
            {([
              ['化禄', liuNian.transforms.禄, 'text-[#1F7A4C] dark:text-[#6EE7B7]'],
              ['化权', liuNian.transforms.权, 'text-[#1D5DC2] dark:text-[#93C5FD]'],
              ['化科', liuNian.transforms.科, 'text-[#9A6B27] dark:text-[#FCD34D]'],
              ['化忌', liuNian.transforms.忌, 'text-[#C4362B] dark:text-[#FCA5A5]'],
            ] as const).map(([label, star, tone]) => (
              <div key={label} className="py-2 rounded-2xl bg-[var(--zw-soft)]">
                <div className="text-[11px] text-[var(--zw-muted)]">{label}</div>
                <div className={`text-xs font-extrabold mt-0.5 ${tone}`}>{star}</div>
              </div>
            ))}
          </div>
        </div>

        {/* 下排 3 张 Bento 核心能力卡 */}
        <Link
          href="/chart?mode=compatibility"
          className={`${styles.bentoCard} ${styles.bentoCardHover} md:col-span-4 p-6 space-y-2.5 block`}
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--zw-accent-soft)] text-[var(--zw-accent)] flex items-center justify-center font-serif font-extrabold text-base">
            合
          </div>
          <h2 className="font-serif text-base font-extrabold text-[var(--zw-ink)]">双人合盘 · 双向四化飞星</h2>
          <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
            不打虚高匹配分。精准列出甲干飞乙盘、乙干飞甲盘的每一处吸引、互补与摩擦宫位。
          </p>
        </Link>

        <button
          type="button"
          onClick={() => setShowBirthForm(true)}
          className={`${styles.bentoCard} ${styles.bentoCardHover} md:col-span-4 p-6 space-y-2.5 text-left cursor-pointer`}
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--zw-soft)] text-[var(--zw-ink)] flex items-center justify-center font-serif font-extrabold text-base">
            书
          </div>
          <h2 className="font-serif text-base font-extrabold text-[var(--zw-ink)]">详批全书 · 并行深度推演</h2>
          <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
            四章体系化详批 + 近三年流年财运与事业落宫 + 2 次针对性追问，云端账号永久保存。
          </p>
        </button>

        <Link
          href="/library"
          className={`${styles.bentoCard} ${styles.bentoCardHover} md:col-span-4 p-6 space-y-2.5 block`}
        >
          <div className="w-10 h-10 rounded-2xl bg-[var(--zw-soft)] text-[var(--zw-ink)] flex items-center justify-center font-serif font-extrabold text-base">
            典
          </div>
          <h2 className="font-serif text-base font-extrabold text-[var(--zw-ink)]">明刊原典 · 全文瞬时检索</h2>
          <p className="text-xs text-[var(--zw-muted)] leading-relaxed">
            收录《紫微斗数全书》《全集》《骨髓赋》与十四主星录，每条推演皆有典籍脉络可查。
          </p>
        </Link>
      </section>

      {/* 名人实盘 Bento 互动展台 */}
      <section id="celebrity-stage" className={`${styles.bentoCard} p-5 md:p-7 scroll-mt-24`}>
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-4 border-b border-[var(--zw-line)]">
          <div>
            <div className="text-xs font-semibold text-[var(--zw-accent)]">交互命盘实景 · 公开文献生辰教学示例（与本人无商业关联）</div>
            <h2 className="font-serif text-xl md:text-2xl font-extrabold text-[var(--zw-ink)] mt-1 flex flex-wrap items-baseline gap-2.5">
              {person.name}
              <span className="font-sans text-xs font-normal text-[var(--zw-muted)]">
                {person.description} · {person.birthMeta} · {chart.wuxingJuName} · 命宫{STEMS[mingPalace.stem]}{BRANCHES[mingPalace.branch]}
              </span>
            </h2>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-full bg-[var(--zw-soft)] gap-1" role="tablist" aria-label="切换名人命盘">
            {FEATURED_CHARTS.map((item, idx) => (
              <button
                key={item.person.id}
                type="button"
                role="tab"
                aria-selected={idx === celebrityIdx}
                onClick={() => {
                  setCelebrityIdx(idx);
                  setSelectedPalace(null);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  idx === celebrityIdx
                    ? 'bg-[var(--zw-panel)] text-[var(--zw-ink)] shadow-sm'
                    : 'text-[var(--zw-muted)] hover:text-[var(--zw-ink)]'
                }`}
              >
                {item.person.name}
              </button>
            ))}
          </div>
        </div>

        <div className={`${styles.result} !py-0`}>
          <ChartBoard
            chart={chart}
            onPalaceSelect={p => setSelectedPalace(p)}
          />
        </div>

        <div className="mt-4 pt-4 border-t border-[var(--zw-line)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-xs font-semibold text-[var(--zw-ink)]">
              <span className="text-[var(--zw-accent)]">{activePalace.name}（{STEMS[activePalace.stem]}{BRANCHES[activePalace.branch]}）</span>：
              {activeMajorStars.length > 0 ? activeMajorStars.join('、') : `空宫借对宫${activePalace.borrowedStars?.join('、') || '星曜'}`}
            </div>
            <p className="text-xs text-[var(--zw-muted)] leading-relaxed">{person.notable}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowBirthForm(true)}
            className={`${styles.primaryCta} shrink-0`}
          >
            排自己的命盘 →
          </button>
        </div>
      </section>
    </div>
  );
}

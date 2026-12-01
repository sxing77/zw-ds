import 'server-only';
import { randomUUID } from 'node:crypto';
import { streamChat } from '@/lib/ai/provider';
import { chartKey, lookupChart, type DatasetDimension } from '@/lib/ai/dataset';
import { buildHemingDatasetContext } from '@/lib/ai/heming-dataset';
import { generateChart } from '@/lib/ziwei/algorithm';
import { BRANCHES, STEMS } from '@/lib/ziwei/constants';
import { compareHeming } from '@/lib/ziwei/heming';
import { getDaXianSiHua, getLiuNianSiHua, getYearBranchIndex, getYearStemIndex } from '@/lib/ziwei/sihua';
import { CHILDHOOD_DAXIAN_INDEX, getDaXianIndexForYear, isChildhoodYear } from '@/lib/ziwei/yunxian-context';
import type { SiHua, ZiweiChart } from '@/lib/ziwei/types';
import { CommerceError } from './config';
import { commerceDb } from './db';
import { type Order } from './orders';
import { REPORT_PRODUCTS, reportChapters, reportFollowupLimit, type ReportChapter } from './report-format';

function chartFacts(a: ReturnType<typeof generateChart>, b: ReturnType<typeof generateChart>) {
  const placements = [a, b].map(chart => chart.palaces.map(palace => ({
    palace: palace.name, branch: BRANCHES[palace.branch],
    mainStars: palace.stars.filter(star => star.type === 'major').map(star => star.name),
    borrowedStars: palace.borrowedStars,
    borrowedFrom: palace.borrowedFromName,
  })));
  return { ...compareHeming(a, b), placements };
}

function hasDatasetConfigured() {
  return Boolean(process.env.ZIWEI_DATASET_R2_URL || process.env.ZIWEI_DATASET_PACK_DIR || process.env.ZIWEI_DATASET_DIR);
}

const ziweiReportThemes = [
  ['overview', '命格总览'],
  ['career', '事业官禄'],
  ['wealth', '财帛田宅'],
  ['love', '感情婚姻'],
  ['personality', '性格特质'],
] as const satisfies ReadonlyArray<readonly [DatasetDimension, string]>;

async function buildZiweiDatasetContext(chart: ReturnType<typeof generateChart>) {
  if (!hasDatasetConfigured()) return '';
  try {
    const key = chartKey(chart);
    const row = key ? await lookupChart(key) : null;
    if (!row) return '';
    const life = chart.palaces.find(p => p.branch === chart.mingGongBranch);
    const firstMajor = life?.stars.find(s => s.type === 'major')?.name ?? null;
    if (!life || row.ms !== firstMajor) return '';
    const excerpts = ziweiReportThemes.flatMap(([dim, title]) => {
      const text = row.c?.[dim];
      if (typeof text !== 'string' || !text.trim()) return [];
      return [`### ${title}\n${text.trim().slice(0, 1_100)}`];
    });
    if (!excerpts.length) return '';
    return [
      '## 可参考的本命语料底座（来自 R2 / 本地已核对语料库）',
      '以下为该命盘对应的多维参考断语，请结合本次引擎事实整合重述；若与引擎事实冲突，以引擎事实为准。',
      ...excerpts,
    ].join('\n\n');
  } catch {
    return '';
  }
}

function mapSiHuaToPalaces(chart: ZiweiChart, transforms: Record<SiHua, string>) {
  return (['禄', '权', '科', '忌'] as const).map(kind => {
    const star = transforms[kind];
    const palace = chart.palaces.find(p => p.stars.some(s => s.name === star));
    return {
      siHua: `化${kind}`,
      star,
      palace: palace ? `${palace.name}(${BRANCHES[palace.branch]})` : '本盘未见',
    };
  });
}

function palaceBriefAtBranch(chart: ZiweiChart, branch: number) {
  const palace = chart.palaces.find(p => p.branch === branch);
  if (!palace) return null;
  const majors = palace.stars.filter(s => s.type === 'major').map(s => `${s.name}${s.siHua ? '化' + s.siHua : ''}`);
  return {
    natalPalace: palace.name,
    branch: BRANCHES[palace.branch],
    mainStars: majors.length ? majors : undefined,
    borrowedStars: !majors.length && palace.borrowedStars?.length ? palace.borrowedStars : undefined,
    borrowedFrom: !majors.length ? palace.borrowedFromName : undefined,
  };
}

function buildLiuNianYearFact(chart: ZiweiChart, year: number) {
  const stemIndex = getYearStemIndex(year);
  const branchIndex = getYearBranchIndex(year);
  const nominalAge = year - chart.lunarInfo.lunarYear + 1;
  const dxIndex = getDaXianIndexForYear(chart, year);
  const dx = dxIndex >= 0 ? chart.daXians[dxIndex] : null;
  const lnSiHua = getLiuNianSiHua(year);
  const offset = (step: number) => ((branchIndex - step) % 12 + 12) % 12;

  return {
    year,
    ganZhi: `${STEMS[stemIndex]}${BRANCHES[branchIndex]}年`,
    nominalAge,
    daXian: dx ? `${dx.startAge}-${dx.endAge}岁·${dx.palaceName}(${dx.stemName}干)` : isChildhoodYear(chart, year) ? '童限' : '大限范围外',
    liuMing: palaceBriefAtBranch(chart, branchIndex),
    liuFuQi: palaceBriefAtBranch(chart, offset(2)),
    liuCaiBo: palaceBriefAtBranch(chart, offset(4)),
    liuGuanLu: palaceBriefAtBranch(chart, offset(8)),
    siHua: mapSiHuaToPalaces(chart, lnSiHua.transforms),
  };
}

function ziweiFacts(chart: ReturnType<typeof generateChart>) {
  const currentYear = new Date().getFullYear();
  const currentNominalAge = currentYear - chart.lunarInfo.lunarYear + 1;
  const currentDxIndex = getDaXianIndexForYear(chart, currentYear);
  const currentDx = currentDxIndex >= 0 ? chart.daXians[currentDxIndex] : null;
  const currentDxSiHua = currentDxIndex >= 0
    ? getDaXianSiHua(chart, currentDxIndex, currentYear)
    : isChildhoodYear(chart, currentYear)
      ? getDaXianSiHua(chart, CHILDHOOD_DAXIAN_INDEX, currentYear)
      : null;

  return {
    birthSolar: `${chart.birthInfo.year}-${chart.birthInfo.month}-${chart.birthInfo.day}`,
    birthLunarYear: chart.lunarInfo.lunarYear,
    gender: chart.birthInfo.gender === 'female' ? '女' : '男',
    currentYear,
    currentNominalAge,
    wuxingJu: chart.wuxingJuName,
    mingGong: BRANCHES[chart.mingGongBranch],
    shenGong: BRANCHES[chart.shenGongBranch],
    currentDaXian: currentDx
      ? {
          range: `${currentDx.startAge}-${currentDx.endAge}岁`,
          palace: currentDx.palaceName,
          stem: currentDx.stemName,
          siHua: currentDxSiHua ? mapSiHuaToPalaces(chart, currentDxSiHua.transforms) : [],
        }
      : {
          range: isChildhoodYear(chart, currentYear) ? '童限' : '未落入标准大限',
          palace: '命宫',
          stem: currentDxSiHua?.stemName ?? '',
          siHua: currentDxSiHua ? mapSiHuaToPalaces(chart, currentDxSiHua.transforms) : [],
        },
    daYun: chart.daXians.slice(0, 8).map(d => ({
      range: `${d.startAge}-${d.endAge}岁`,
      palace: d.palaceName,
      stem: d.stemName,
    })),
    liuNianNext3Years: [currentYear, currentYear + 1, currentYear + 2].map(y => buildLiuNianYearFact(chart, y)),
    palaces: chart.palaces.map(palace => ({
      palace: palace.name,
      branch: BRANCHES[palace.branch],
      isMing: palace.isMingGong,
      isShen: palace.isShenGong,
      mainStars: palace.stars.filter(star => star.type === 'major').map(star => ({
        name: star.name,
        brightness: star.brightness,
        siHua: star.siHua,
      })),
      borrowedStars: palace.borrowedStars,
      borrowedFrom: palace.borrowedFromName,
    })),
  };
}

async function callSingleText(system: string, userPrompt: string, timeoutMs = 45_000, maxTokens = 900): Promise<string> {
  let text = '';
  for await (const chunk of streamChat(
    [{ role: 'system', content: system }, { role: 'user', content: userPrompt }],
    { signal: AbortSignal.timeout(timeoutMs), requireCompletion: true, temperature: 0.4, maxTokens },
  )) {
    text += chunk;
    if (text.length > 6_000) throw new Error('Report section too long');
  }
  return text.trim();
}

async function generateZiweiReport(order: Order, question?: string) {
  const chart = generateChart(order.birth_a);
  const facts = ziweiFacts(chart);
  const chapters = REPORT_PRODUCTS.ziwei.chapters.map(c => c.title);

  if (order.provider === 'local' && process.env.COMMERCE_LOCAL_USE_MODEL !== '1') {
    if (question) {
      return `本地测试答复（${chart.wuxingJuName}，命宫在${BRANCHES[chart.mingGongBranch]}，${facts.currentYear}年虚岁${facts.currentNominalAge}岁）：可结合当前大限与近三年流年四化落宫，优先聚焦官禄与财帛宫引动之年推进核心决策。`;
    }
    const mingPalace = chart.palaces.find(p => p.isMingGong);
    const caiPalace = chart.palaces.find(p => p.name.includes('财帛'));
    const guanPalace = chart.palaces.find(p => p.name.includes('官禄'));
    const fuqiPalace = chart.palaces.find(p => p.name.includes('夫妻'));
    const starList = (p?: typeof mingPalace) =>
      p?.stars.filter(s => s.type === 'major').map(s => `${s.name}${s.siHua ? '化' + s.siHua : ''}`).join('、') ||
      (p?.borrowedStars?.length ? `空宫借${p.borrowedFromName}（${p.borrowedStars.join('、')}）` : '空宫');
    const bodies = [
      `本命${chart.wuxingJuName}，命宫落${BRANCHES[chart.mingGongBranch]}位（${starList(mingPalace)}），身宫在${BRANCHES[chart.shenGongBranch]}位。先天格局以命身联动为轴，宜顺应主星本性发挥所长。`,
      `官禄宫见${starList(guanPalace)}，财帛宫见${starList(caiPalace)}。事业与求财宜先看主星落陷旺度与四化流向，稳步积累胜过盲目跨界。`,
      `夫妻宫见${starList(fuqiPalace)}。亲密关系与日常相处需兼顾对宫与三方照会，沟通宜先明确彼此底线与节奏。`,
      `当前为${facts.currentYear}年（虚岁${facts.currentNominalAge}岁，行${facts.currentDaXian.range}${facts.currentDaXian.palace}大限）。近三年依次逢${facts.liuNianNext3Years.map(y => `${y.year}${y.ganZhi}`).join('、')}，建议在流年四化交叠财官之年顺势推进。`,
    ];
    return chapters.map((title, index) => ({ title, body: bodies[index] }) satisfies ReportChapter);
  }

  const datasetContext = await buildZiweiDatasetContext(chart);
  const system = [
    '你撰写简体中文紫微斗数个人命盘详批报告。严格依据引擎提供的本命盘面、当前虚岁、当前大限（含大限四化落宫）与近三年流年事实（含流年命宫、流年财帛/官禄/夫妻叠宫及流年四化落宫）解释传统象义，不自行重排命盘或编造未提供的星曜。',
    '结合倪海厦《天纪》与《紫微斗数全集》传统论断口径，区分本宫主星与空宫借星，把盘面事实与推演建议分开。',
    '注意：引擎已精确给出命主当前虚岁、当前所处大限及近三年流年盘面，论及大限与近三年流年（如流年财运、事业、感情）时请直接依据提供的数据逐年展开，切勿猜测年龄段或声称缺少流年盘面。',
    '不打评分、不制造焦虑、不预测寿命或绝对吉凶。分段书写，可使用 **加粗** 突出小节重点，不要输出 # 标题、代码块或表格。',
    '用户追问时，已生成的报告只提供上下文；报告与盘面冲突时，以本次引擎事实为准。',
    '本命盘面、当前大限与近三年流年事实：',
    JSON.stringify(facts),
    datasetContext,
  ].filter(Boolean).join('\n\n');

  if (question) {
    const answer = await callSingleText(
      system,
      '基于已生成的报告、当前大限与近三年流年盘面，220 至 450 字直接回答本次追问。报告摘要：\n' + JSON.stringify(order.report) + '\n用户追问：\n' + question,
      45_000,
    );
    if (!answer) throw new Error('Empty followup answer');
    return answer;
  }

  // 四章并行生成（共享同一 system 前缀命中模型前缀缓存），总耗时从 ~40s 压减至 ~10s
  const chapterPrompts = [
    `请撰写报告第一章《${chapters[0]}》（240 至 380 字）：定调本命五星局、命身主星特质与先天格局气象，直接输出正文，不要重复章节标题。`,
    `请撰写报告第二章《${chapters[1]}》（240 至 380 字）：结合官禄、财帛、迁移三宫主星与生年四化，剖析事业发力点、求财路径与职场节奏，直接输出正文，不要重复章节标题。`,
    `请撰写报告第三章《${chapters[2]}》（240 至 380 字）：结合夫妻宫、福德宫及对宫三方照会，剖析感情模式、相处课题与六亲缘分，直接输出正文，不要重复章节标题。`,
    `请撰写报告第四章《${chapters[3]}》（280 至 420 字）：结合命主当前虚岁（${facts.currentNominalAge}岁）、当前大限（${facts.currentDaXian.range}${facts.currentDaXian.palace}）与引擎给出的近三年流年（${facts.liuNianNext3Years.map(y => `${y.year}${y.ganZhi}`).join('、')}）叠宫与流年四化，逐年给出关键进退与理财/事业节点提示，直接输出正文，不要重复章节标题。`,
  ];

  const bodies = await Promise.all(chapterPrompts.map(p => callSingleText(system, p, 45_000)));
  if (bodies.some(body => body.length < 60)) throw new Error('Incomplete report');
  return chapters.map((title, index) => ({ title, body: bodies[index] }) satisfies ReportChapter);
}

async function generateReport(order: Order, question?: string) {
  if ((order.product_kind ?? 'compatibility') === 'ziwei') {
    return generateZiweiReport(order, question);
  }
  if (!order.birth_b) throw new CommerceError(400, '缺少合盘乙方出生资料。');
  const chartA = generateChart(order.birth_a);
  const chartB = generateChart(order.birth_b);
  const facts = chartFacts(chartA, chartB);
  if (order.provider === 'local' && process.env.COMMERCE_LOCAL_USE_MODEL !== '1') {
    if (question) return '本地测试答复。可以先各举一个具体例子，确认双方期待，再约定下次怎么处理。';
    const bodies = [
      '甲方命宫在' + BRANCHES[facts.lifeBranches.a] + '，乙方命宫在' + BRANCHES[facts.lifeBranches.b] +
        '，双方地支关系：' + (facts.lifeBranches.relation || '未见同支、六合或六冲') + '。',
      [facts.aToB, facts.bToA].map(({ spouseToLife: s }, i) =>
        (i ? '乙方看甲方：' : '甲方看乙方：') + '夫妻宫与命宫直接对应 ' + (s.directMatches.join('、') || '无') +
        '，借星对应 ' + (s.borrowedMatches.join('、') || '无') + '。').join('\n'),
      [facts.aToB, facts.bToA].map(({ transformations }, i) =>
        (i ? '乙方看甲方：' : '甲方看乙方：') + transformations.map(t =>
          t.star + '化' + t.kind + '落' + (t.targetPalaces.map(p => p.name).join('、') || '未找到')).join('，')).join('\n'),
      '两人各自举出一次意见不同的经历，先复述对方的需求，再约定下次如何沟通。',
    ];
    return reportChapters.map((title, index) => ({ title, body: bodies[index] }));
  }

  const datasetContext = hasDatasetConfigured() && process.env.COMMERCE_HEMING_DATASET !== '0'
    ? await buildHemingDatasetContext(chartA, chartB)
    : '';
  const system = [
    '你撰写简体中文紫微斗数双人合盘报告。根据引擎提供的本命事实解释传统象义，不重排命盘或推断未提供的流年。',
    '区分甲看乙和乙看甲，区分本宫主星与借星。每个主要结论指出方向、对应的宫位或星曜，以及它能支持什么解读。',
    '把盘面事实和相处推断分开。依据不足时直接说明，不编造引文、不打匹配分、不预测分手、婚期或健康与财务结果。',
    '分段书写，可使用 **加粗** 突出小节重点，不要输出 # 标题、代码块或表格。',
    '用户追问时，已生成的报告只提供上下文。报告与盘面冲突时，以本次引擎事实为准。',
    '引擎事实。aToB 是甲看乙，bToA 是乙看甲，宫位列表依次为甲、乙。',
    JSON.stringify(facts),
    datasetContext,
  ].filter(Boolean).join('\n\n');

  if (question) {
    const answer = await callSingleText(
      system,
      '基于已生成的报告和盘面，220 至 480 字直接回答本次追问。报告：\n' + JSON.stringify(order.report) + '\n追问：\n' + question,
      45_000,
    );
    if (!answer) throw new Error('Empty followup answer');
    return answer;
  }

  const compatPrompts = [
    `请撰写报告第一章《${reportChapters[0]}》（240 至 400 字）：对照双方命宫与福德宫，剖析彼此基本性格底色与内在诉求异同，直接输出正文，不要重复章节标题。`,
    `请撰写报告第二章《${reportChapters[1]}》（240 至 400 字）：分别讲甲看乙、乙看甲的夫妻宫与命宫对应关系（注明本宫主星与借星），直接输出正文，不要重复章节标题。`,
    `请撰写报告第三章《${reportChapters[2]}》（240 至 400 字）：区分两向四化（甲干飞入乙盘、乙干飞入甲盘）并写明落宫与互动感受，直接输出正文，不要重复章节标题。`,
    `请撰写报告第四章《${reportChapters[3]}》（240 至 400 字）：给出一项核心互补、一项潜在摩擦及一条可落地的日常沟通建议，直接输出正文，不要重复章节标题。`,
  ];

  const bodies = await Promise.all(compatPrompts.map(p => callSingleText(system, p, 45_000)));
  if (bodies.some(body => body.length < 60)) throw new Error('Incomplete report');
  return reportChapters.map((title, index) => ({ title, body: bodies[index] }) satisfies ReportChapter);
}

export async function deliverReport(order: Order, question?: string, requestId?: string) {
  if (order.status !== 'paid') throw new CommerceError(409, '付款确认后才能阅读完整报告。');
  if (!question && order.report) return;
  if (question && !order.report) throw new CommerceError(409, '请先生成完整报告。');
  const taskToken = randomUUID();
  const db = commerceDb();
  if (requestId) {
    const duplicate = await db.query(
      'SELECT 1 FROM compatibility_orders WHERE id=$1 AND followups @> $2::jsonb',
      [order.id, JSON.stringify([{ requestId }])],
    );
    if (duplicate.rowCount) return;
  }
  const claimed = await db.query<Order>(`
    UPDATE compatibility_orders SET task_token=$2, task_until=now()+interval '2 minutes', generation_failed=false
    WHERE id=$1 AND status='paid' AND (task_until IS NULL OR task_until<=now())
      AND (($3::boolean AND report IS NOT NULL AND jsonb_array_length(followups)<$4 AND NOT followups @> $5::jsonb)
        OR (NOT $3::boolean AND report IS NULL))
    RETURNING *`, [order.id, taskToken, Boolean(question), reportFollowupLimit, JSON.stringify([{ requestId }])]);
  if (!claimed.rows[0]) throw new CommerceError(409, '已有任务在处理，或本报告的追问次数已用完。请刷新状态。');
  try {
    const output = await generateReport(claimed.rows[0], question);
    const saved = await db.query(question
      ? "UPDATE compatibility_orders SET followups=followups || $3::jsonb, task_token=NULL, task_until=NULL WHERE id=$1 AND task_token=$2 AND status='paid'"
      : "UPDATE compatibility_orders SET report=$3::jsonb, task_token=NULL, task_until=NULL WHERE id=$1 AND task_token=$2 AND status='paid'",
    [order.id, taskToken, JSON.stringify(question ? [{ question, answer: output, requestId }] : output)]);
    if (!saved.rowCount) throw new Error('Report task is no longer active');
  } catch (error) {
    await db.query("UPDATE compatibility_orders SET generation_failed=true, task_token=NULL, task_until=NULL WHERE id=$1 AND task_token=$2",
      [order.id, taskToken]);
    console.warn('[commerce:report]', order.id, error instanceof Error ? error.name : 'UnknownError');
    throw new CommerceError(502, '这次生成未完成。你可以重试，订单和可用追问次数保持有效。');
  }
}

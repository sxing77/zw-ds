export const metadata = { title: '服务条款 · 紫微命盘', description: '紫微命盘服务条款与用户协议' };

export default function TermsPage() {
  return (
    <>
      <header style={{ position: 'sticky', top: 0, zIndex: 50, background: 'var(--bg-0)', borderBottom: '1px solid var(--bdr)', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <a href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--tx-3)', textDecoration: 'none' }}>
          <span style={{ fontSize: '16px' }}>‹</span>
          <span>返回首页</span>
        </a>
        <div style={{ width: '1px', height: '20px', background: 'var(--bdr-med)' }} />
        <span style={{ fontSize: '12px', color: 'var(--ac)', letterSpacing: '0.2em' }}>紫微命盘</span>
      </header>
      <main style={{ maxWidth: 800, margin: '0 auto', padding: '60px 24px 80px', color: 'var(--tx-1)', lineHeight: 1.8 }}>
        <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8 }}>服务条款</h1>
        <p style={{ fontSize: 12, color: 'var(--tx-3)', marginBottom: 32 }}>最后更新：2026年12月</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>1. 服务概述与合规声明</h2>
      <p>紫微命盘（以下简称"本平台"）提供基于中国传统紫微斗数典籍（含明刊《紫微斗数全书》与《天纪》口径）的线上排盘与传统文化研习参考服务。本平台面向 <strong>18 周岁以上成年用户</strong>，所有排盘与文字解读仅作传统文化探索、自我觉察与个人娱乐参考，<strong>不构成任何医疗诊断、投资理财、法律咨询、心理治疗或重大人生决策建议</strong>。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>2. 用户行为规范</h2>
      <p>使用本平台即表示您同意：</p>
      <ul style={{ paddingLeft: 24 }}>
        <li>仅出于合法、个人参考目的使用本平台</li>
        <li>不传播本平台内容用于商业销售、转载或公开发布</li>
        <li>不进行扰乱平台正常运行的行为</li>
        <li>提交的出生信息真实有效；本平台对错误信息导致的解读偏差不承担责任</li>
      </ul>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>3. 知识产权</h2>
      <p>开源代码和参考资料适用各自的许可条款。提交另一方的出生资料前，请确认你已取得对方同意。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>4. 免责声明</h2>
      <p>本平台命理内容基于传统紫微斗数与倪海厦体系的知识整理，<strong>不保证 100% 准确</strong>。命运受天、地、人三才共同影响，本平台输出仅作为认识自我的参考，使用者应理性看待，不应过度依赖任何单一命理判断。</p>
      <p>因使用本平台内容产生的任何后果（包括但不限于决策失误、心理影响、关系变化等），本平台不承担法律责任。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>5. 服务变更与终止</h2>
      <p>本平台保留随时调整、暂停或终止部分或全部服务的权利。重大变更将以站内公告或邮件方式通知用户。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>6. 法律适用与争议解决</h2>
      <p>本条款适用中华人民共和国法律。若发生争议，双方应友好协商；协商不成的，提交本平台运营主体所在地有管辖权的人民法院诉讼解决。</p>

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>7. 报告购买、交付与退款口径</h2>
      <p>个人命盘详批全书与双人合盘报告均为按份计费的即时生成数字内容，具体价格与章节范围以结账页为准。付款确认后，您可在「我的报告」生成正文并永久回看，同时享有规定次数的实盘追问额度。</p>
      <p><strong>售后与退款规则：</strong>若因系统或网络原因导致报告生成失败，可使用同一笔订单免费重试；若出现重复扣款或未成功交付报告的情况，核实后将为您全额原路退款。由于数字报告属定制即时生成内容，一经成功交付生成正文后，原则上不支持无理由退换，请下单前核对出生资料。</p>
      {process.env.COMMERCE_SUPPORT_EMAIL && <p>售后与退款协助邮箱：<a href={'mailto:' + process.env.COMMERCE_SUPPORT_EMAIL}>{process.env.COMMERCE_SUPPORT_EMAIL}</a>（请附上订单号）。</p>}

      <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>8. 开源与数据来源声明</h2>
      <p style={{ fontSize: 13, color: 'var(--tx-2)' }}>
        本平台部分紫微斗数排盘算法与参考数据基于开源项目{' '}
        <a
          href="https://github.com/Renhuai123/ziwei-doushu"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: 'var(--ac)', textDecoration: 'underline' }}
        >
          ziwei-doushu
        </a>
        （MIT / CC BY 4.0），所收录明刊古籍原文属公有领域。
      </p>

        <p style={{ marginTop: 48, fontSize: 12, color: 'var(--tx-3)' }}>
          <a href="/privacy" style={{ color: 'var(--ac)' }}>隐私政策</a> · <a href="/" style={{ color: 'var(--ac)' }}>返回首页</a>
        </p>
      </main>
    </>
  );
}

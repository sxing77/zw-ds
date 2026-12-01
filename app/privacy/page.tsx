export const metadata = { title: '隐私政策 · 紫微命盘', description: '紫微命盘隐私政策' };

export default function PrivacyPage() {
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
        <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8 }}>隐私政策</h1>
        <p style={{ fontSize: 12, color: 'var(--tx-3)', marginBottom: 32 }}>最后更新：2026年12月</p>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>1. 排盘与分享</h2>
        <p>免费排盘完全在浏览器本地计算，不会在未登录或未主动保存时上传您的个人身份信息。您主动创建的分享链接包含排盘所需的出生日期、时辰与性别，取得链接的人可以打开对应命盘，请仅分享给您信任的对象。</p>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>2. 账号注册、登录与数据安全</h2>
        <p>本站支持「用户名 + 常用邮箱 + 密码」注册登录以及 Google OAuth 2.0 一键登录。密码仅以加盐单向加密哈希（scrypt）存储，本站无法也绝不保存您的明文密码。登录会话采用 HttpOnly、SameSite 与加密传输的 Cookie 维护。</p>
        <p>您主动保存的出生资料（姓名或称呼、历法、日期、时间、性别、选填地点）与已购报告、追问记录均按账号严格隔离存储，仅下单本人登录后可查看。</p>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>3. 订单与第三方服务商</h2>
        <p>为提供稳定服务，本站使用以下受信任基础设施与第三方服务商（仅在必要范围内传输数据）：</p>
        <ul style={{ paddingLeft: 24 }}>
          <li><strong>身份认证</strong>：您选择 Google 一键登录时，由 Google 验证您的身份并返回已验证邮箱。</li>
          <li><strong>收款与退款</strong>：在线收款由合规第三方支付收银台处理，本站不收集、不存储您的银行卡号或支付密码，仅保存订单状态与交易流水标识。</li>
          <li><strong>云端存储与计算</strong>：账号、订单与已购报告托管于加密云数据库（Neon PostgreSQL）；传统文化断语参考资料托管于私有对象存储（Cloudflare R2）。</li>
          <li><strong>文本生成</strong>：在您主动触发命盘解读、报告生成或提交追问时，模型推理服务商（DeepSeek）会处理本次所需的命盘结构摘要与提问文本。</li>
        </ul>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>4. 您的权利（查询、更正与删除）</h2>
        <p>登录后可在排盘表单随时更新或删除已保存的出生资料，并在「我的报告」查看历史订单与报告。{process.env.COMMERCE_SUPPORT_EMAIL ? <>如需导出、更正或永久注销删除账号及关联数据，请联系 <a href={'mailto:' + process.env.COMMERCE_SUPPORT_EMAIL}>{process.env.COMMERCE_SUPPORT_EMAIL}</a>，我们将在核验身份后及时处理。</> : '如需导出、更正或永久删除账号及关联数据，可通过站点公示的售后联系邮箱申请处理。'}</p>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>5. Cookie 与本地存储</h2>
        <p>本站使用必要会话 Cookie 维持登录状态，使用浏览器本地存储（localStorage / sessionStorage）记住深浅主题、简繁偏好、未登录时的本机生辰草稿及 15 分钟结账暂存草稿（完成下单或退出登录时自动清除）。本站不植入第三方广告追踪 Cookie。</p>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>6. 未成年人保护</h2>
        <p>本平台传统文化命理研习内容仅面向 18 周岁以上成年用户。未成年人请勿自行注册购买或将解读内容用于任何个人决策。</p>

        <h2 style={{ fontSize: 18, marginTop: 32, marginBottom: 12 }}>7. 政策变更</h2>
        <p>本政策可能随产品功能迭代更新，重大变更将在站内显著位置更新日期与说明。继续使用服务即表示您知悉并同意更新后的政策。</p>

        <p style={{ marginTop: 48, fontSize: 12, color: 'var(--tx-3)' }}>
          <a href="/terms" style={{ color: 'var(--ac)' }}>服务条款</a> · <a href="/" style={{ color: 'var(--ac)' }}>返回首页</a>
        </p>
      </main>
    </>
  );
}

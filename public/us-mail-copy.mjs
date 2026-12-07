const join=(...blocks)=>blocks.join('\n\n');
const greeting='Hi {{联盟客名称}} Team,';
const greetingZh='{{联盟客名称}} 团队，你们好！';
const intro='I’m {{发件人}}, Affiliate Executive at {{品牌名}}.';
const introZh='我是 {{品牌名}} 的联盟营销专员 {{发件人}}。';
const catalog='over {{商品数量}} SKUs across Home & Garden, Furniture, Outdoor Living, Tools, Automotive, and Commercial Equipment';
const catalogZh='覆盖家居园艺、家具、户外生活、工具、汽车用品和商业设备六大品类，拥有超过 {{商品数量}} 款商品';
const closing='Looking forward to a high-converting partnership!';
const closingZh='期待携手打造高转化的合作！';
const resources='- Website: {{品牌主页}}\n- Top sellers: {{畅销品页}}';
const resourcesZh='- 官网：{{品牌主页}}\n- 畅销品清单：{{畅销品页}}';

export function usMailCopy(kind,unknown=false) {
  const activation=kind==='activation';
  const title=activation?'{{品牌名}} x {{联盟客名称}}: Exclusive Offers, CPA Support & Campaign Activation':'US Affiliate Invitation: {{品牌名}} x {{联盟客名称}} (${{客单价}}+ AOV & Tiered CPA)';
  const subjectZh=activation?'{{品牌名}} x {{联盟客名称}}｜专属优惠、CPA 支持与活动激活':'美国站联盟合作邀请｜{{品牌名}} x {{联盟客名称}}（平均客单价 ${{客单价}}+）';
  const close=['{{跨站附言}}',closing,'{{签名}}'];
  const closeZh=['{{中文跨站附言}}',closingZh,'{{中文签名}}'];
  if(activation)return {
    title,subjectZh,
    body:join(greeting,intro+' Thank you for joining {{品牌名}}’s US affiliate program on Awin (Program ID: {{项目编号}})! {{激活开头}} With {{品牌名}}’s broad selection of '+catalog+' and an average order value exceeding ${{客单价}}, we believe there are strong opportunities to build a high-performing partnership and deliver relevant, verified offers to your shoppers during upcoming seasonal campaigns.',
      'As we prepare for our upcoming campaign pushes and seasonal promotions, we’d be happy to support your promotional efforts through:\n- Exclusive Coupon Codes: Custom discount codes tailored for your shoppers and suitable for {{合作版位}}.\n- Increased CPA / Commission Rates: Temporary or performance-based commission bumps (scaling up to {{最高佣金}}% CPA) in exchange for agreed priority placements.\n- Paid Placements / Sponsorships: Open to investing in agreed featured slots and approved seasonal commerce features.',
      '📌 Live Campaign Resources for Quick Setup:\n'+resources,
      'Next Steps: Could you please share your latest media kit or rate card? Let’s set up a quick line of communication or jump on a call to see what fits best for both of us to get our content and deal campaigns fully activated.',...close),
    zh:join(greetingZh,introZh+'感谢加入 {{品牌名}} 美国站 Awin 联盟计划（项目 ID：{{项目编号}}）！{{中文激活开头}} {{品牌名}} '+catalogZh+'，平均客单价超过 ${{客单价}}。我们期待携手推进合作，在接下来的季节性活动中为贵方用户提供相关且已核实的优惠。',
      '筹备接下来的活动推广时，我们愿意提供以下支持。\n- 专属折扣码：可为贵方用户定制折扣码，适用于{{中文合作版位}}。\n- CPA／佣金提升：双方确认优先版位后，可以讨论临时或按表现提高佣金，CPA 最高 {{最高佣金}}%。\n- 付费版位／赞助：可讨论投资双方确认的推荐版位与已批准的季节性推广。',
      '📌 活动资源，便于快速上线\n'+resourcesZh,
      '下一步：方便分享最新的 Media Kit 或广告刊例吗？我们可以建立沟通渠道或安排简短通话，商定合适的合作方式，启动内容和优惠推广。',...closeZh)
  };
  const invite='we would be delighted to invite {{联盟客名称}} to join {{品牌名}}’s US Affiliate Program on Awin (Program ID: {{项目编号}})!';
  const inviteZh='我们诚邀 {{联盟客名称}} 加入 {{品牌名}} 美国站 Awin 联盟计划（项目 ID：{{项目编号}}）！';
  const opening=unknown?intro+' {{未知账号开头}} Connecting your audience with {{品牌名}}’s {{推荐品类}} feels like a natural fit—we would be delighted to invite {{联盟客名称}} to join {{品牌名}}’s US Affiliate Program on Awin (Program ID: {{项目编号}})! If your team already uses Awin, you can find our program under ID {{项目编号}}; if not, we would be happy to help you with the next step.':
    intro+' {{标准邀请开头}} '+invite[0].toUpperCase()+invite.slice(1);
  const openingZh=introZh+(unknown?'{{中文未知账号开头}}':'{{中文标准邀请开头}}')+inviteZh+(unknown?'如果贵方已使用 Awin，可通过项目 ID {{项目编号}} 找到我们的项目。如果还未使用，我们很乐意协助下一步。':'');
  const brand='{{品牌名}} is a fast-growing US marketplace offering '+catalog;
  const brandZh='{{品牌名}} 是一个快速发展的美国电商平台，'+catalogZh+'，平均客单价超过 ${{客单价}}。';
  return {title,subjectZh,
    body:join(greeting,opening,
      brand+(unknown?', featuring an Average Order Value (AOV) exceeding ${{客单价}}. With such high basket values, featuring {{品牌名}}’s verified exclusive deals, seasonal promotions, and curated product recommendations across {{合作版位}} could create strong earning opportunities for your platform.':', with an average order value (AOV) exceeding ${{客单价}}. Curated products and seasonal offers across {{合作版位}} could create new earnings opportunities for your platform.'),
      'To support a high-performing partnership, we provide:\n- Tiered CPA Incentives: Baseline starts at {{基础佣金}}%, scaling up to {{最高佣金}}% CPA based on performance.\n- Exclusive Code & Deal Support: Exclusive discount codes, raw product feeds, curated best-seller lists, and high-resolution imagery.\n- Placement Budgets & Sponsorships: Open to co-investing in {{合作版位}}.',
      '📌 Quick Access Resources:\n'+resources,
      unknown?'Next Steps: Would your team be open to working together? Could you kindly share your latest media kit or advertising rate card with us? If helpful, we would be happy to arrange a brief online meeting.':'Next Steps: Could you kindly share your latest media kit or rate card and let us know if you’d be open to working together? We’d also be happy to arrange a brief online meeting to discuss the partnership.',...close),
    zh:join(greetingZh,openingZh,
      brandZh+(unknown?'凭借这一客单价，在{{中文合作版位}}展示 {{品牌名}} 已核实的独家优惠、季节性促销和精选商品，有望为贵方平台带来更多收益。':'在{{中文合作版位}}展示精选商品和季节性优惠，有望为贵方平台带来新的收益机会。'),
      '为支持双方合作，我们可提供以下资源。\n- 阶梯 CPA：基础 {{基础佣金}}%，按表现最高可达 {{最高佣金}}%。\n- 专属折扣码及推广支持：专属折扣码、原始商品 Feed、精选畅销品清单和高清图片。\n- 版位预算与赞助：可讨论共同投入{{中文合作版位}}。',
      '📌 快速获取资源\n'+resourcesZh,
      unknown?'下一步：贵方有兴趣探讨合作吗？方便分享最新的 Media Kit 或广告刊例吗？如有帮助，我们很乐意安排一次简短的线上会议。':'下一步：方便分享最新的 Media Kit 或刊例，并告知贵方是否有兴趣合作吗？我们也乐意安排一次简短的线上会议讨论。',...closeZh)};
}

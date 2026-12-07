const paragraphs=(...blocks)=>blocks.filter(Boolean).join('\n\n');

export function outreachCopy(kind,channel) {
  const invitation=kind==='invitation';
  const mail=channel==='mail', form=channel==='form';
  const purpose=invitation
    ?'We’d be delighted to invite you to join the {{品牌名}} US Affiliate Program on Awin (Program ID: {{项目编号}}).'
    :'Thank you for joining the {{品牌名}} US Affiliate Program on Awin (Program ID: {{项目编号}}).';
  const purposeZh=invitation?'诚邀贵方加入 {{品牌名}} 美国站 Awin 联盟计划（项目 ID {{项目编号}}）。':'感谢加入 {{品牌名}} 美国站 Awin 联盟计划（项目 ID {{项目编号}}）。';
  const intro=(mail?'I’m {{发件人}}, Affiliate Executive at {{品牌名}}. ':'I’m {{发件人}} from {{品牌名}}. ')+
    (invitation?'{{个性化契合点}} '+purpose:purpose+' {{个性化契合点}}');
  const introZh='我是 {{品牌名}} 联盟团队的 {{发件人}}。'+(invitation?'{{中文个性化契合点}}'+purposeZh:purposeZh+'{{中文个性化契合点}}');
  return {
    title:invitation?'US Affiliate Invitation: {{品牌名}} x {{联盟客名称}} (${{客单价}}+ AOV & Tiered CPA)':'{{品牌名}} x {{联盟客名称}}: Exclusive Offers, CPA Support & Campaign Activation',
    subjectZh:invitation?'美国站联盟合作邀请｜{{品牌名}} x {{联盟客名称}}（平均客单价 ${{客单价}}+）':'{{品牌名}} x {{联盟客名称}}｜专属优惠、CPA 支持与活动激活',
    body:paragraphs('Hi {{联盟客名称}} Team,',intro,
      form?'Could you route this message to your affiliate or partnerships team?':'',
      mail?'{{品牌名}} US focuses on {{品牌品类}}, with an average order value above ${{客单价}}. We can prepare a focused product selection for the placements we discuss.':'',
      mail?'Partnership support:\n• Tiered CPA: {{基础佣金}}% base, up to {{最高佣金}}% based on performance.\n• Approved exclusive codes, product feeds, best sellers and banner assets.\n• We’re open to discussing budgets for suitable placements.':
        'Why partner with {{品牌名}} US? ${{客单价}}+ AOV, {{基础佣金}}% base CPA and up to {{最高佣金}}% based on performance. Approved codes and creatives are available.',
      'Website: {{品牌主页}}\nTop Sellers: {{畅销品页}}',
      '{{下一步}}',mail?'{{跨站附言}}':'','Best regards,\n{{发件人}} | {{品牌名}} Affiliate Team'+(mail?'':'\n{{回邮邮箱}}')),
    zh:paragraphs('{{联盟客名称}} 团队，你们好！',introZh,
      form?'烦请转交联盟营销或商务合作团队。':'',
      mail?'{{品牌名}} 美国站主营 {{品牌品类}}，平均客单价超过 ${{客单价}}。我们可以按讨论中的版位准备一份精选商品清单。':'',
      mail?'合作支持\n• 阶梯 CPA：基础 {{基础佣金}}%，按表现最高 {{最高佣金}}%。\n• 可提供已批准的专属折扣码、商品 Feed、畅销品和 Banner。\n• 可就适合的版位讨论推广预算。':
        '合作支持：平均客单价超过 ${{客单价}}，基础 CPA {{基础佣金}}%，按表现最高 {{最高佣金}}%。可提供已批准的折扣码和素材。',
      '官网：{{品牌主页}}\n畅销品：{{畅销品页}}',
      '{{中文下一步}}',mail?'{{中文跨站附言}}':'','此致\n{{发件人}}｜{{品牌名}} 联盟团队'+(mail?'':'\n{{回邮邮箱}}'))
  };
}

export const otherCopy={
  welcome:{
    title:'Welcome to {{品牌名}} US: Affiliate resources and next steps',subjectZh:'欢迎加入 {{品牌名}} 美国站｜推广资源与上线准备',
    body:paragraphs('Hi {{联盟客名称}} Team,','Welcome to the {{品牌名}} US Affiliate Program on Awin! Here are the resources to help you get started.',
      'Website: {{品牌主页}}\nTop Sellers: {{畅销品页}}\nBanners and assets: {{素材页}}',
      'Could you share your planned launch timing and the domains or placements you’d like to use? Let us know if you need a specific banner size or would like to discuss a dedicated code.','Best regards,\n{{发件人}} | {{品牌名}} Affiliate Team'),
    zh:paragraphs('{{联盟客名称}} 团队，你们好！','欢迎加入 {{品牌名}} 美国站 Awin 联盟计划！以下是准备上线时可以用到的推广资源。',
      '官网：{{品牌主页}}\n畅销品：{{畅销品页}}\nBanner 和素材：{{素材页}}',
      '方便分享预计上线时间、推广域名和版位吗？如果需要特定尺寸的 Banner，或希望讨论专属码，也欢迎告诉我们。','此致\n{{发件人}}｜{{品牌名}} 联盟团队')
  },
  discount:{
    title:'{{发送标题}}',subjectZh:'{{品牌名}} 美国站折扣码更新',
    body:paragraphs('Hi {{联盟客名称}} Team,','Here’s an update for your upcoming {{品牌名}} US placements.',
      'Code: {{折扣码}}\nOffer: {{优惠}}\nEffective: {{开始日期}} to {{结束日期}} (US Eastern Time)\nLanding page: {{落地页}}',
      'Please update applicable US placements during the effective dates. Once the change is live, could you share the placement link or a screenshot?','Best regards,\n{{发件人}}'),
    zh:paragraphs('{{联盟客名称}} 团队，你们好！','以下是 {{品牌名}} 美国站版位的折扣码更新。',
      '折扣码：{{折扣码}}\n优惠说明（原文）：{{优惠}}\n生效时间：{{开始日期}} 至 {{中文结束日期}}（美国东部时间）\n落地页：{{落地页}}',
      '请在有效期内更新相关版位。上线后方便分享链接或截图吗？','此致\n{{发件人}}')
  },
  campaign:{
    title:'{{品牌名}} US Affiliate Update: {{活动名}}',subjectZh:'{{品牌名}} 美国站活动更新｜{{活动名}}',
    body:paragraphs('Hi {{联盟客名称}} Team,','Thank you for supporting {{品牌名}} US. Here’s what to update for {{活动名}}.',
      'Offer: {{优惠}}\n{{折扣码行}}\nLive dates: {{开始日期}} to {{结束日期}} (US Eastern Time)',
      'Landing page: {{活动页}}\nPromo codes: {{折扣码页}}\nBanners: {{横幅页}}\nTop Sellers: {{畅销品页}}',
      'Please update your code and creative for the new dates. If you have room for additional coverage, let us know which placements or banner sizes would work best.','Best regards,\n{{发件人}}'),
    zh:paragraphs('{{联盟客名称}} 团队，你们好！','感谢支持 {{品牌名}} 美国站。以下为「{{活动名}}」的活动更新。',
      '优惠说明（原文）：{{优惠}}\n{{中文折扣码行}}\n活动日期：{{开始日期}} 至 {{结束日期}}（美国东部时间）',
      '落地页：{{活动页}}\n折扣码清单：{{折扣码页}}\nBanner：{{横幅页}}\n畅销品：{{畅销品页}}',
      '请按新档期更新折扣码和素材。如可增加曝光，请告诉我们适合的版位或 Banner 尺寸。','此致\n{{发件人}}')
  }
};

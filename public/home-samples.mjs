// Fictional partners and correspondence for the daily workbench.
export const workbenchPartners = [
  ['8110', 'AlderNote Editorial', 0, '已加入', 'US garden product reviews'],
  ['8111', 'LanternLoop Rewards', 2, '已加入', 'US home and garden cashback'],
  ['8112', 'Bloomline Deals', 1, '已加入', 'US gardening deals calendar'],
  ['8113', 'Wrenfield Guides', 0, '已加入', 'US outdoor product guides'],
  ['8114', 'MapleNest Offers', 1, '未加入', 'US home and garden voucher pages'],
  ['8115', 'Rillway Media', 0, '已加入', 'US home and garden reviews'],
  ['8116', 'Fernwell Network', 3, '已加入', 'US garden product guides'],
  ['8117', 'Foxridge Coupons', 1, '未加入', 'US gardening deals'],
  ['8118', 'CoveSprout Rewards', 2, '已加入', 'US outdoor cashback offers']
];

export const workbenchMail = [
  ['m-brand', '8110', '12/06 09:25', '品牌信息', 'US programme details',
    'Could you confirm the attribution window and tell us which garden products you would suggest for our January buying guide?',
    '能否确认归因窗口，并推荐适合一月选购指南的园艺产品？',
    '询问归因窗口和一月选购指南适合推荐的园艺产品。',
    '核对项目归因设置，并从畅销品清单挑选适合的商品。',
    'Thanks for reaching out. We will verify the attribution window and send a shortlist of garden products for your January guide.',
    '感谢来信。我们会核对归因窗口，并提供适合一月指南的园艺商品清单。'],
  ['m-meeting', '8111', '12/06 09:10', '约会', 'Call about winter cashback',
    'Could we book a short call to discuss a winter cashback feature? Please send two options and include your time zone.',
    '可以安排一次简短通话讨论冬季返利专题吗？请提供两个可选时间并注明时区。',
    '想约线上会议讨论冬季返利专题，索要两个带时区的时间选项。',
    '准备两个可选时段，并请对方提前分享会议议题。',
    'Happy to discuss the winter feature. We will check our calendar and share two options in Beijing time. Could you send a short agenda?',
    '很乐意讨论冬季专题。我们会查看日历并提供两个北京时间的选项。方便提前分享简短议程吗？']
];

export const scanScenarios = {
  reply: [
    ['独家码', 'Exclusive code for our deals page', 'Could you provide a code exclusive to our US home and garden deals page? Please share the minimum spend, eligible items and end date.',
      '对方想在美国站家居园艺优惠页使用独家码，并询问门槛、适用商品和截止日。', '核实可用独家码及使用条件，再回复可提供的方案。', '可以为我们的美国站家居园艺优惠页提供独家码吗？请告知最低消费门槛、适用商品和截止日期。'],
    ['付费版位', 'Newsletter placement proposal', 'We can feature your garden collection in our newsletter for $450. Would you consider a one-week test?',
      '对方提议以 $450 在 Newsletter 展示园艺商品，试投一周。', '对照预算，询问交付范围和预期覆盖。', '我们可以在 Newsletter 中展示你们的园艺商品，费用为 450 美元。你们愿意试投一周吗？'],
    ['佣金调整', 'Commission for a featured offer', 'Could you offer a temporary commission increase if we give your outdoor offers a featured slot during our spring event?',
      '对方希望用春季活动的户外优惠推荐位交换临时佣金上调。', '确认版位、曝光周期、追踪方式和可审批的佣金上限。', '如果我们在春季活动中为你们的户外优惠提供推荐位，你们能否暂时提高佣金？'],
    ['素材更新', 'Updated banners and product feed', 'Could you send your latest 300 × 250 banners, product feed and promotion end date? We are preparing a home and garden roundup.',
      '对方准备家居园艺专题，索要最新 Banner、商品 Feed 和活动截止日。', '核对素材尺寸和活动日期，准备可分享的品牌资源。', '能否发送最新的 300 × 250 横幅、商品 Feed 和促销截止日期？我们正在筹备家居园艺专题。'],
    ['追踪核对', 'Awin tracking check', 'Our test click registered, but the test order has not shown up in reporting. Could we check the tracking link together before launch?',
      '测试点击有记录，测试订单尚未出现在报表中，对方想在上线前一起排查。', '请对方提供测试时间和链接，核对 Awin 追踪记录。', '测试点击有记录，但测试订单还没有出现在报告中。能否在上线前一起检查追踪链接？'],
    ['合作平台', 'Applying to your US programme', 'Our team works through a different network today. Do you require Awin for the US programme, and could you share the application steps?',
      '对方目前通过其他联盟平台合作，询问美国站是否要求 Awin 以及申请步骤。', '核实适用的合作平台和申请入口，再回复办理步骤。', '我们目前使用其他联盟平台。美国站项目是否必须通过 Awin 合作？可以分享申请步骤吗？'],
    ['合作通话', 'A short call about US placements', 'Could we set up a 15-minute call to discuss seasonal US placements? Please share two available times and your timezone.',
      '对方希望约 15 分钟通话，讨论美国站季节性版位。', '提供两个注明时区的备选时间，并请对方先分享拟讨论的版位。', '可以约 15 分钟讨论美国站的季节性版位吗？请给两个空闲时段并注明时区。']
  ],
  progress: [
    ['准备上线', '确认 Newsletter 上线排期', '已收到 Newsletter 版位规格，合作方正等待最终素材与上线日期。', '待确认档期与素材截止时间'],
    ['待我确认', '评估按成效试投方案', '对方提供固定费套餐，也愿讨论按成效计费的试投。', '待确认计费方式、交付范围与周期'],
    ['测试中', '核对测试订单归因', '对方已换用新追踪链接，测试订单等待双方核对。', '待核对点击和订单归因'],
    ['待复盘', '收集已上线版位的截图和数据', '专题已上线一周，对方可以提供版位截图和初步点击。', '待收集截图和点击数据'],
    ['准备上线', '核对活动落地页和优惠码', '对方已经安排活动版位，询问落地链接和优惠码生效窗口。', '待核对测试链接和优惠有效期']
  ],
  prospect: [
    ['Content & Influencer','US editorial buying guides for patio and garden tools','美国园艺工具选购指南，可以讨论季节性专题。'],
    ['Coupon & Deal','US home improvement deal roundups','美国受众的家居好价合集，可以讨论家居园艺优惠位。'],
    ['Cashback','US seasonal cashback offers for outdoor living products','美国站户外用品返现专题，可以讨论活动档期。'],
    ['Sub Networks','US home and furniture shopping features across editorial partners','合作媒体覆盖美国家具品类，可以询问可用的编辑推荐版位。'],
    ['Comparison Shopping','US price comparisons for DIY tools','美国 DIY 工具比价内容，可以讨论适用的商品 Feed。']
  ],
  overdue: [
    ['US partnership invitation', 'Would you be interested in featuring seasonal home and garden offers in your US shopping guides?'],
    ['Summer campaign placement', 'Could you share dates and submission requirements for your next outdoor living feature?'],
    ['Home and garden cashback offer', 'Would your team consider a seasonal cashback feature for our US home and garden selection?'],
    ['Product feed and US launch', 'Would you be open to testing our product feed for your next US home improvement feature?']
  ]
};

import {brandIdentity} from './brand-identity.mjs';
import {partnershipFit} from './evidence.mjs?v=awin-outreach-v3';
import {availableCampaigns,demoCampaigns} from './brand-assets.mjs';
import {assessCandidate, writingStage} from './screening.mjs?v=awin-outreach-v3';
export {types} from './screening.mjs?v=awin-outreach-v3';
import {workbenchPartners, workbenchMail, scanScenarios} from './home-samples.mjs?v=sample-scan-v2';

export const PROJECT = 'BP-US-01';
export const DEMO_DATE = '2026-12-06';
const legacyTypes = ['Content & Influencer', 'Coupon & Deal', 'Cashback', 'Sub Networks'];
export const channels = { mail: '邮件', awin: 'Awin 站内信', form: '官网商务表单' };
export const purposes = { activation: '激活', invitation: '邀请', campaign: '活动同步', reply:'邮件回复',welcome:'欢迎邮件',discount:'折扣码更新',product:'新品推荐',reminder:'排期提醒',custom:'其他邮件' };
export const manualStages = ['暂缓合作', '洽谈中', '等待对方确认', '待我确认', '准备上线', '测试中', '待复盘', '暂不合作'];

export function outreachDue(date, days = 3) {
  const day = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(day.valueOf())) return '';
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}
export function todayProspectKeys(state) {
  return state.todayProspects || [`${PROJECT}:8103`,`${PROJECT}:8117`,`${PROJECT}:8118`];
}
export const homeCategories = {
  all:'全部', reply:'待处理回信', progress:'待推进合作', prospect:'待邀请触达', overdue:'到期未回复'
};

const accounts = [
  { id:'8101', name:'MeadowBridge Network', group:'MeadowBridge', type:legacyTypes[3], count:5120, status:'已加入', profile:'United States publisher network for editorial content and home shopping.', website:'US Garden Workshop buying guides feature pruning tools and raised garden beds.', placement:'US Garden Workshop buying guides', category:'garden tools and raised beds', email:'partnerships@meadowbridge.example', zone:'America/New_York' },
  { id:'8102', name:'MeadowBridge Editorial', group:'MeadowBridge', type:legacyTypes[3], count:1830, status:'已加入', profile:'United States network for home and garden editorial publishers.', website:'US home and garden product roundups.', placement:'US home and garden roundups', category:'garden tools', email:'editorial@meadowbridge.example', zone:'America/New_York' },
  { id:'8103', name:'OrbitLeaf Partners', type:legacyTypes[3], count:7160, status:'未加入', profile:'Global publisher network with shopping and gardening partners.', website:'', placement:'', category:'garden tools' },
  { id:'8104', name:'Porch & Plot Review', type:legacyTypes[0], count:880, status:'未加入', profile:'US editorial home and garden product reviews.', website:'US readers use our garden tools buying guides throughout spring.', placement:'spring garden tools buying guides', category:'garden tools', email:'editor@porchplot.example', zone:'America/Los_Angeles', form:true, formSubject:true },
  { id:'8105', name:'MossCart Offers', type:legacyTypes[1], count:1100, status:'Awin 邀请待处理', profile:'US coupons and deals platform.', website:'US home and garden merchant offers and seasonal deals.', placement:'home and garden deals', category:'outdoor living', form:true },
  { id:'8106', name:'PinePerks', type:legacyTypes[2], count:3010, status:'已加入', profile:'US cashback offers for retail shoppers.', website:'US home and garden cashback offers.', placement:'home and garden deals', category:'outdoor living', email:'hello@pineperks.example' },
  { id:'8107', name:'FableTix', type:legacyTypes[1], count:600, status:'未知', profile:'UK only. Concert ticket deals exclusively.', website:'', placement:'', category:'' },
  { id:'8108', name:'Fieldnote Living', type:legacyTypes[0], count:405, status:'已加入', profile:'US home and garden editorial and guides.', website:'US garden tools reviews', placement:'garden tools reviews', category:'garden tools' },
  { id:'8109', name:'Cedarline Media', type:legacyTypes[0], count:310, status:'已加入', profile:'US garden product reviews.', website:'US seasonal garden tools reviews.', placement:'seasonal garden tools reviews', category:'garden tools', email:'partners@cedarline.example' }
  ,...workbenchPartners.map(([id,name,type,status,placement])=>({
    id,name,type:legacyTypes[type],status,placement,website:placement,profile:placement,category:'garden tools',
    count:0,email:`partners@${name.toLowerCase().split(' ')[0]}.example`,form:id==='8115',
    score:['8117','8118'].includes(id)?'建议触达':'待筛选'
  }))
].map(a=>({score:'待筛选',...a, key:`${PROJECT}:${a.id}`}));

export const messages = [
  { id:'m-quote', thread:'meadowbridge-us', at:'12/06 10:18', name:'MeadowBridge Network', contactName:'Avery', kind:'人工回复', date:DEMO_DATE, tags:['商务提案'], keys:[accounts[0].key,accounts[1].key], subject:'Re: NORDHAUS US seasonal activation', body:'Thanks for the activation note. Campaign IDs 8101 and 8102 can jointly feature NORDHAUS US (project BP-US-01) in our US Garden Workshop buying guide. The price is $500 for one shared paid placement. Could you confirm your budget and send a relevant product list? Placement dates and expected reach are still open.', bodyZh:'感谢你们的激活邮件。Campaign ID 8101 和 8102 可在美国 Garden Workshop 选购指南中共同推广 NORDHAUS US。一个共享付费版位的报价为 500 美元。能否确认预算并提供相关产品清单？上线日期及预计覆盖仍待确认。', summary:'两个账号共同提供一个美国园艺版位，报价 $500，并索要产品清单。', next:'核实版位报价' },
  { id:'m-cedarline', thread:accounts[8].key, at:'12/05 16:10', date:'2026-12-05', name:'Cedarline Media', kind:'人工回复', tags:['商务提案'], keys:[accounts[8].key], subject:'Re: Garden tools review placement', body:'We can feature one NORDHAUS garden tool in a seasonal product review for $180. Could you confirm your interest and share a product link? We can share the publication date and estimated reach once we have the product details.', bodyZh:'我们可以在季节性商品测评中展示一款 NORDHAUS 园艺工具，报价为 180 美元。能否确认合作意向并提供商品链接？收到商品详情后，我们可以提供发布日期和预计覆盖。', summary:'对方报价 $180，并索要商品链接，发布日期和覆盖量待确认。', next:'核实测评版位交付条件', taskId:'sample-cedarline-review' },
  { id:'m-code', thread:'mosscart-us', at:'12/06 10:45', date:DEMO_DATE, name:'MossCart Offers', contactName:'Morgan', kind:'人工回复', tags:['独家码'], keys:[accounts[4].key], subject:'Re: Awin invitation and exclusive code', body:'We believe we have joined the NORDHAUS US programme on Awin. Could you check our application and let us know whether an exclusive discount code is available for our US deals page?', bodyZh:'我们认为已经加入 NORDHAUS 美国站的 Awin 项目。能否核查我们的申请，并告知是否可以为美国站优惠页面提供独家折扣码？', summary:'对方称已加入美国站项目，并索要独家折扣码。', next:'核实 Awin 加入状态与独家码条件' },
  { id:'m-bounce', thread:'fieldnote-us', at:'12/06 10:40', name:'Fieldnote Living', kind:'退信', date:DEMO_DATE, tags:['退信'], keys:[accounts[7].key], subject:'Delivery status notification', body:'Delivery failed: the recipient address could not be reached.', bodyZh:'投递失败，无法联系此收件地址。', summary:'邮件投递失败，需核实商务邮箱。', next:'核实商务邮箱' },
  { id:'m-auto', thread:'mosscart-us', at:'12/06 10:05', name:'MossCart Offers', contactName:'Morgan', kind:'自动回执', keys:[accounts[4].key], subject:'We received your message', body:'This is an automated acknowledgement. A member of our team will respond.', bodyZh:'这是自动回执。我们的团队成员会回复。', summary:'自动确认收件。', next:'' },
  { id:'m-notice', thread:'report-us', at:'12/06 09:56', name:'Partner reporting', kind:'系统通知', keys:[], subject:'Weekly summary available', body:'The weekly partner report is available in the reporting portal.', bodyZh:'每周合作伙伴报告已在报告门户发布。', summary:'周报已生成。', next:'' },
  ...workbenchMail.map(([id, accountId, at, tag, subject, body, bodyZh, summary, next, en, zh])=>({
    id,thread:`${PROJECT}:${accountId}`,at,date:DEMO_DATE,name:accounts.find(a=>a.id===accountId).name,
    kind:'人工回复',tags:[tag],keys:[`${PROJECT}:${accountId}`],subject,body,bodyZh,summary,next,replyDraft:{en,zh}
  }))
];
export function seed() {
  return addWorkbenchSamples(addHomeSamples({
    accounts:structuredClone(accounts), logs:[{id:'historical-invite', key:accounts[0].key, channel:'mail', purpose:'invitation', status:'模拟已触达', date:'2026-11-28', subject:'US Affiliate Invitation: NORDHAUS x MeadowBridge Network', body:'We would be delighted to invite MeadowBridge Network to join NORDHAUS US.', thread:'meadowbridge-us'}],
    drafts:{}, scanned:true, reviews:{}, tasks:[], progress:{}, workDate:DEMO_DATE,
    brand:{ budget:200, commission:5, cap:10, aov:240, category:'Home & Garden', methods:'内容评测、优惠券、返现、下游内容版位', samples:false },
    assets:structuredClone(demoCampaigns)
  }));
}
export function addHomeSamples(state) {
  if (state.homeSamples) {
    const sampleTask=state.tasks.find(task=>task.id==='sample-cedarline-review');
    if (sampleTask && !state.reviews['m-cedarline']) state.reviews['m-cedarline']={keys:sampleTask.keys};
    return state;
  }
  const sampleAccount = accounts.find(account => account.id === '8109');
  const existing = state.accounts.find(account => account.key === sampleAccount.key);
  if (!existing) state.accounts.push(structuredClone(sampleAccount));
  const hasSampleAccount = !existing || existing.name === sampleAccount.name;
  const samples = [
    ['8104', 'invitation', '2026-12-01', '2026-12-04', 'Invitation to join NORDHAUS US', 'Would your team be interested in joining NORDHAUS US on Awin?'],
    ['8106', 'activation', '2026-12-04', '2026-12-07', 'Winter campaign activation', 'Could you feature our winter garden offers in your upcoming cashback promotion?'],
    ['8109', 'activation', '2026-12-02', '2026-12-08', 'Garden tools review placement', 'Could you share the rate and available dates for a garden tools review?']
  ];
  for (const [id, purpose, date, followUpDate, subject, body] of samples) {
    if (id === sampleAccount.id && !hasSampleAccount) continue;
    const key = `${PROJECT}:${id}`;
    if (!state.logs.some(log => log.key === key)) state.logs.push({id:`sample-outreach-${id}`, key, status:'模拟已触达', channel:'mail', purpose, date, followUpDate, subject, body, thread:key});
  }
  if (hasSampleAccount) {
    state.progress ??= {};
    state.progress[sampleAccount.key] ??= {stage:'待我确认', summary:'对方报 $180，版位日期和预计覆盖待确认。', conditions:'$180 · 对方报价'};
    state.tasks.push({id:'sample-cedarline-review', keys:[sampleAccount.key], title:'核实测评版位交付条件', date:DEMO_DATE, done:false});
    state.reviews['m-cedarline']={keys:[sampleAccount.key]};
  }
  state.homeSamples = true;
  return state;
}
export function addWorkbenchSamples(state) {
  if (state.workbenchSamples) return state;
  for (const account of accounts.filter(a=>Number(a.id)>=8110)) {
    if (!state.accounts.some(a=>a.key===account.key)) state.accounts.push(structuredClone(account));
  }
  for (const [id,date,due] of [
    ['8104','2026-12-01','2026-12-04'], ['8114','2026-12-03','2026-12-06'],
    ['8115','2026-11-30','2026-12-03'], ['8116','2026-11-28','2026-12-06']
  ]) {
    const key=`${PROJECT}:${id}`;
    if (state.logs.some(log=>log.key===key)) continue;
    const account=state.accounts.find(a=>a.key===key);
    state.logs.push({id:`daily-${id}`,key,thread:key,date,followUpDate:due,channel:'mail',status:'模拟已触达',
      purpose:account.status==='已加入'?'activation':'invitation',subject:`NORDHAUS US × ${account.name}`,
      body:`Hi ${account.name} Team, would you be interested in featuring the NORDHAUS seasonal garden collection?`});
  }
  for (const [id,stage,title,summary] of [
    ['8112','准备上线','确认首页活动排期','已确认冬季园艺活动，首页优惠位的上线时间待核实。'],
    ['8113','待复盘','核实上线截图与复盘数据','园艺指南已上线一周，待收集版位截图和点击数据。']
  ]) {
    const key=`${PROJECT}:${id}`;
    state.progress[key]??={stage,summary};
    state.tasks.push({id:`daily-progress-${id}`,keys:[key],date:DEMO_DATE,title,done:false});
  }
  state.scanned=true;
  state.workbenchSamples=true;
  return state;
}

export const assess = assessCandidate;
export function messagesFor(state) {
  return [...(state.scanMessages || []), ...messages];
}

export function appendSampleScan(state) {
  const today = state.workDate || DEMO_DATE;
  const categories = Object.keys(scanScenarios);
  const pick = items => items[Math.floor(Math.random() * items.length)];
  const allocation = [...categories];
  const slots = categories.flatMap(category => Array(scanScenarios[category].length - 1).fill(category));
  while (allocation.length < 10) allocation.push(slots.splice(Math.floor(Math.random() * slots.length), 1)[0]);
  const available = structuredClone(scanScenarios);
  const batch = state.sampleScanBatch = (state.sampleScanBatch || 0) + 1;
  const ids = new Set(state.accounts.map(account => account.id));
  const firstNames = ['Alder','Brook','Clover','Ember','Fern','Juniper','Linden','Maple','Rowan','Willow'];
  const secondNames = ['Arc','Bay','Crest','Field','Grove','Lane','Peak','Ridge','Vale','Way'];
  const now = new Date().toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const messages = state.scanMessages ??= [];
  const prospects = state.todayProspects ??= [...todayProspectKeys(state)];
  for (const [index, category] of allocation.entries()) {
    let number = 9000000 + batch * 10 + index;
    while (ids.has(String(number))) number++;
    const id = String(number);
    ids.add(id);
    const key = `${PROJECT}:${id}`;
    const variants = available[category];
    const [scenario] = variants.splice(Math.floor(Math.random() * variants.length),1);
    const [placementType,placement,reason] = category==='prospect'?scenario:pick(scanScenarios.prospect);
    const slug = `${pick(firstNames)}${pick(secondNames)}`;
    const suffix = {'Content & Influencer':'Editorial','Coupon & Deal':'Deals',Cashback:'Rewards','Sub Networks':'Partners','Comparison Shopping':'Compare'}[placementType];
    const name = `${slug} ${suffix} ${id.slice(-4)}`;
    const joined = !['prospect','overdue'].includes(category) || Math.random() < 0.5;
    state.accounts.push({key,id,name,type:placementType,status:joined?'已加入':'未加入',score:'建议触达',
      profile:placement,placement,reason,category:'home and garden',email:`partners@${slug.toLowerCase()}-${id}.example`,
      sampleScanBatch:batch,count:0});

    if (category === 'reply') {
      const [tag,subject,body,summary,next,bodyZh] = scenario;
      messages.unshift({id:`scan-mail-${id}`,thread:key,date:today,at:`${today.slice(5).replace('-','/')} ${now}`,name,
        kind:'人工回复',tags:[tag],keys:[key],subject,body:`Hi NORDHAUS team,\n\n${body}\n\nBest,\n${name}`,bodyZh:`NORDHAUS 团队，你们好！\n\n${bodyZh}\n\n祝好，\n${name}`,next,summary});
    } else if (category === 'progress') {
      const [stage,title,summary,conditions] = scenario;
      (state.progress ??= {})[key] = {stage,summary,conditions};
      state.tasks.push({id:`scan-task-${id}`,keys:[key],title,date:today,done:false});
    } else if (category === 'prospect') {
      prospects.push(key);
    } else {
      const [subject,body] = scenario;
      const waitDays = pick([3,4,5,6,7]);
      state.logs.unshift({id:`scan-outreach-${id}`,key,thread:key,purpose:joined?'activation':'invitation',channel:'mail',
        date:outreachDue(today,-waitDays),followUpDate:outreachDue(today,3-waitDays),subject,body,status:'模拟已触达'});
    }
  }
  state.scanned = true;
  state.lastScanAt = new Date().toISOString();
  return allocation.length;
}

export function newest(state,key,purpose,channel) {
  return state.logs.find(log=>log.key===key && (!purpose||log.purpose===purpose) && (!channel||log.channel===channel));
}
export function accountProgress(state, account) {
  const note = state.progress?.[account.key];
  const sampleReply = account.sampleScanBatch ? state.scanMessages?.find(message=>message.keys.includes(account.key)) : undefined;
  const reply = messagesFor(state).find(message => message.kind === '人工回复' && state.reviews[message.id]?.keys.includes(account.key));
  const bounce = messagesFor(state).find(message => message.kind === '退信' && state.reviews[message.id]?.keys.includes(account.key));
  const lastContact = state.logs.filter(log => log.key === account.key && log.status !== '模拟已预约').sort((a,b)=>b.date.localeCompare(a.date))[0];
  const followUpLog = state.logs.find(log => log.key === account.key && log.status !== '模拟已预约' &&
    log.date <= (state.workDate || DEMO_DATE) && (log.purpose === 'reply' || log.purpose === (account.status === '已加入' ? 'activation' : 'invitation')));
  const task = state.tasks.find(item => !item.done && item.keys.includes(account.key));
  const followUpDate = followUpLog ? note?.date || followUpLog.followUpDate || outreachDue(followUpLog.date) : '';
  const stage = note?.stage || (sampleReply && !state.reviews[sampleReply.id] ? '待处理回信' : reply ? '洽谈中' : bounce ? '待我确认' :
    followUpLog ? '等待回复' : newest(state, account.key)?.status === '模拟已预约' ? '模拟已预约' : '待触达');
  const today=state.workDate||DEMO_DATE;
  const partnerPause=state.pausedPartners?.[account.key];
  const itemPause=Object.entries(state.pausedItems||{}).reverse().find(([,pause])=>pause.keys?.includes(account.key)&&currentlyPaused(pause,today))?.[1];
  const pause=currentlyPaused(partnerPause,today)?partnerPause:itemPause;
  const waiting = stage === '等待回复' || stage === '等待对方确认';
  const completedRound=waiting&&!reply&&!sampleReply&&Object.values(state.outreachRounds||{}).some(round=>
    round.key===account.key&&round.completedAt&&round.followUpDate&&round.kind===followUpLog?.purpose);
  return {
    stage:pause?.label||(account.screenDecision==='continue'&&stage==='待触达'?writingStage(account):stage), pause, lastContact, followUpLog, reply, bounce, task, sampleReply, completedRound,
    summary: pause?`${pause.label} · ${pause.title}`:note?.summary || ((reply||sampleReply)?.summary || bounce?.summary || ''),
    conditions: note?.conditions || (reply?.id === 'm-quote' ? '$500 共享版位 · 对方报价' : ''),
    date: pause?pause.resumeDate:task?.date || (waiting ? note?.date || followUpDate : note?.date) || '',
    next: pause?(pause.resumeDate?'到期重新跟进':'等待重新启动'):task?.title || note?.next || (waiting ? '跟进邮件回复' : stage==='待处理回信'?sampleReply.next:'查看合作进展'),
  };
}
function pendingMessages(state) {
  return state.scanned ? messagesFor(state).filter(message => ['人工回复','退信'].includes(message.kind) && !state.reviews[message.id]) : [];
}
export function pauseFollowUp(state, item, reason, resumeDate='', note='', threadOnly=false) {
  const labels={budget:'本次提案暂缓', later:'暂缓合作', declined:'暂不合作'};
  if (!item || !Object.hasOwn(labels,reason)) return false;
  const today=state.workDate||DEMO_DATE;
  if(resumeDate&&(!/^\d{4}-\d{2}-\d{2}$/.test(resumeDate)||resumeDate<=today))return false;
  const pause={label:labels[reason],title:note||item.title,keys:item.keys,date:today,resumeDate:reason==='declined'?'':resumeDate};
  (state.pausedItems??={})[item.id]=pause;
  if (!threadOnly&&reason!=='budget') for (const key of item.keys) (state.pausedPartners??={})[key]=pause;
  return true;
}
function currentlyPaused(pause,today) {
  return pause && (!pause.resumeDate || pause.resumeDate>today);
}

export function followUpQueue(state) {
  const today = state.workDate || DEMO_DATE;
  const pending = pendingMessages(state);
  const pendingKeys = new Set(pending.flatMap(message => message.keys));
  const shadowedTasks = new Set(pending.map(message => message.taskId).filter(Boolean));
  const items = state.tasks.filter(task => !task.done && !shadowedTasks.has(task.id)).map(task => {
    const message = messagesFor(state).find(mail => (mail.taskId || mail.id) === task.id && task.keys.some(key => mail.keys.includes(key)));
    return {...task, category:'progress', message, action:message?'work-mail':'work-record',
      value:message?.id || task.keys[0], kind:task.date<today?'已逾期':'待推进'};
  });
  for (const account of state.accounts) {
    const progress = accountProgress(state, account);
    if (progress.task || pendingKeys.has(account.key) || currentlyPaused(state.pausedPartners?.[account.key],today)) continue;
    const waiting = ['等待回复','等待对方确认'].includes(progress.stage);
    if (progress.date && progress.date <= today && !progress.pause && progress.stage !== '暂不合作') {
      const contact = progress.followUpLog || progress.lastContact;
      const id = `reminder:${account.key}:${progress.date}:${contact?.id || 'manual'}`;
      if (state.handledReminders?.includes(id)) continue;
      items.push({id, keys:[account.key], date:progress.date, title:progress.next, action:waiting?'home-follow':'work-record',
        category:waiting?'overdue':'progress', reminder:true, value:account.key,
        waitDays:waiting&&contact?Math.floor((Date.parse(today)-Date.parse(contact.date))/86400000):null,
        switchChannel:waiting && contact && today >= outreachDue(contact.date,5), kind:waiting?'到期未回复':'待推进'});
      continue;
    }
    if (account.screenDecision==='stop') continue;
    const activationDue=account.status==='已加入'&&account.joinedDate&&outreachDue(account.joinedDate,2)<=today&&
      !newest(state,account.key,'activation')&&!progress.reply&&!['洽谈中','等待对方确认','暂不合作','暂缓合作','准备上线','测试中','待复盘'].includes(progress.stage);
    if ((!activationDue&&!todayProspectKeys(state).includes(account.key)) || ['暂不合作','等待对方确认'].includes(progress.stage)) continue;
    const [title, step] = activationDue?['写激活信','activation']:nextStep(state, account);
    if (!['invitation','activation','detail'].includes(step) || (!activationDue&&['暂不触达','建议停止触达'].includes(account.score))) continue;
    items.push({id:`prospect:${account.key}`, keys:[account.key], date:'', title, category:'prospect',
      action:'home-outreach', value:account.key, kind:account.score});
  }
  for (const message of pending) {
    if (!message.keys.some(key => state.accounts.some(account => account.key === key))) continue;
    items.push({id:message.id, keys:message.keys, title:message.next, date:'', category:'reply', message, action:'work-mail', value:message.id, kind:message.kind});
  }
  const order=Object.keys(homeCategories);
  const sampleBatches=new Map(state.accounts.map(account=>[account.key,account.sampleScanBatch||0]));
  return items.filter(item=>!currentlyPaused(state.pausedItems?.[item.id]||state.pausedItems?.[item.message?.id],today)&&
    item.keys.some(key=>!currentlyPaused(state.pausedPartners?.[key],today))).sort((a,b) =>
    order.indexOf(a.category)-order.indexOf(b.category) ||
    (sampleBatches.get(b.keys[0])||0)-(sampleBatches.get(a.keys[0])||0) ||
    Number(!(a.date && a.date <= today)) - Number(!(b.date && b.date <= today)) ||
    (a.date || a.message?.date || today).localeCompare(b.date || b.message?.date || today) ||
    (b.message?.at || '').localeCompare(a.message?.at || ''));
}
export function nextStep(state,a) {
  if (Object.values(state.reviews).some(r=>r.keys.includes(a.key))) return ['查看回信','inbox'];
  if (a.score==='待筛选') return ['查看并筛选','detail'];
  if (a.score==='待核实') return ['补充资料','detail'];
  if (['暂不触达','建议停止触达'].includes(a.score)) return ['查看原因','detail'];
  if (!a.id || !['未加入','已加入','Awin 邀请待处理'].includes(a.status)) return ['先核实状态','detail'];
  if (a.status==='Awin 邀请待处理') return ['查看邀请状态','detail'];
  const purpose = a.status==='已加入'?'activation':'invitation';
  if (newest(state,a.key,purpose)) return ['查看触达记录','ledger'];
  return [purpose==='activation'?'写激活信':'写邀请信',purpose];
}
export function usableAssets(state,date) {
  return availableCampaigns(state,date);
}
export function buildDraft(state,a,purpose,channel,date,version,origin,assetName) {
  const b=state.brand;
  const invitation=purpose==='invitation';
  const brand=brandIdentity(b,origin);
  const {name,sender,programId,email,website:resources,topSellers:top}=brand;
  const offer=usableAssets(state,date).find(x=>x.name===assetName);
  const greeting=`Hi ${a.name} Team,`;
  const greetingZh=`${a.name} 团队，你们好！`;
  const sign=`Best regards,\n${sender} | ${name} Affiliate Team`;
  const signZh=`此致\n${sender}｜${name} 联盟团队`;
  if(purpose==='campaign'){
    if(!offer)throw new Error('请先选择预计发送时有效的活动。');
    const route=value=>value?new URL(value,origin+'/').href:resources+'#campaign';
    const validity=offer.start+' to '+offer.end+' (US Eastern Time)';
    const list=`Landing page: ${route(offer.landing)}\nPromo codes: ${brand.coupons}\nBanners: ${route(offer.banner)}\nTop Sellers: ${top}`;
    const listZh=`落地页：${route(offer.landing)}\n折扣码清单：${brand.coupons}\nBanner：${route(offer.banner)}\n畅销品：${top}`;
    return {
      subject:`${name} US Affiliate Update: ${offer.name}`,subjectZh:`${name} 美国站活动更新｜${offer.name}`,
      body:[greeting,`Thank you for supporting ${name} US. Here’s what to update for ${offer.name}.`,
        `Offer: ${offer.offer}\n${offer.code?'Code(s): '+offer.code+'\n':''}Live dates: ${validity}`,list,
        'Please update the code and creative for the new dates. If you have room for extra coverage, let us know which placements or banner sizes would work best.',sign].join('\n\n'),
      zh:[greetingZh,`感谢你们支持 ${name} 美国站。以下为「${offer.name}」的活动更新。`,
        `优惠说明（原文）：${offer.offer}\n${offer.code?'折扣码：'+offer.code+'\n':''}活动日期：${offer.start} 至 ${offer.end}（美国东部时间）`,listZh,
        '请在新档期更新折扣码和素材。如可增加曝光，请告诉我们适合的版位或 Banner 尺寸。',signZh].join('\n\n'),
      sections:{品牌名:name,发件人:sender,回邮邮箱:email,项目编号:programId,折扣码页:brand.coupons,素材页:brand.banners,活动名:offer.name,优惠:offer.offer,折扣码行:offer.code?'Code(s): '+offer.code:'',中文折扣码行:offer.code?'折扣码：'+offer.code:'',
        开始日期:offer.start,结束日期:offer.end,活动页:route(offer.landing),横幅页:route(offer.banner),品牌主页:resources,畅销品页:top},
      asset:offer.name,assetCodes:offer.code,date,version,hasSubject:true
    };
  }
  const basis=a.checkedAt?a.partnershipFit:partnershipFit(a,b);
  const fit=basis?`We’re impressed by how you ${basis.practiceEn}. Our ${basis.goodsEn} could be a useful addition to your ${basis.placementEn}.`:
    'We’d like to learn which of your US placements could feature our home and garden products.';
  const fitZh=basis?`我们很欣赏贵方${basis.practiceZh}的做法。我们的${basis.goodsZh}适合在${basis.placementZh}推广。`:
    '想了解贵方有哪些美国站版位适合推广我们的家居园艺商品。';
  const program=`the ${name} US Affiliate Program on Awin (Program ID: ${programId})`;
  const programZh=`${name} 美国站 Awin 联盟计划（项目 ID ${programId}）`;
  const relationship=invitation?`We’d be delighted to invite you to join ${program}.`:`Thank you for joining ${program}.`;
  const relationshipZh=invitation?`诚邀你们加入 ${programZh}。`:`感谢加入 ${programZh}。`;
  const intro=`I’m ${sender}, Affiliate Executive at ${name}. ${invitation?fit+' '+relationship:relationship+' '+fit}`;
  const introZh=`我是 ${name} 的联盟营销专员 ${sender}。${invitation?fitZh+relationshipZh:relationshipZh+fitZh}`;
  const cpa=`${b.commission}% base CPA, up to ${b.cap}% based on performance`;
  const cpaZh=`基础 CPA ${b.commission}%，按表现最高 ${b.cap}%`;
  const subject=invitation?`US Affiliate Invitation: ${name} x ${a.name} ($${b.aov}+ AOV & Tiered CPA)`:`${name} x ${a.name}: Exclusive Offers, CPA Support & Campaign Activation`;
  const subjectZh=invitation?`美国站联盟合作邀请｜${name} x ${a.name}（平均客单价 $${b.aov}+）`:`${name} x ${a.name}｜专属优惠、CPA 支持与活动激活`;
  const briefFit=basis?`We’re impressed by how you ${basis.practiceEn}. `:'';
  const shortForm=channel==='form';
  const crossMarket=/\b(?:UK|United Kingdom|Europe|Canada|Canadian)\b/i.test([a.profile,a.evidence].filter(Boolean).join(' '));
  const sections={
    品牌名:name,发件人:sender,回邮邮箱:email,折扣码页:brand.coupons,素材页:brand.banners,
    商品数量:b.skuCount||'100,000',
    推荐品类:basis?.goodsEn||'home and garden products',
    合作版位:basis?.placementEn||'relevant US placements',
    中文合作版位:basis?.placementZh||'适合美国受众的版位',
    标准邀请开头:basis?`We are impressed by how you ${basis.practiceEn}. Connecting your audience with ${name}’s ${basis.goodsEn} feels like a natural fit.`:fit,
    中文标准邀请开头:basis?`我们很欣赏贵方${basis.practiceZh}的做法。${name} 的${basis.goodsZh}与贵方受众有契合点。`:fitZh,
    未知账号开头:basis?`We like how you ${basis.practiceEn}. ${name}’s ${basis.goodsEn} could suit your ${basis.placementEn}.`:fit,
    中文未知账号开头:fitZh,
    激活开头:basis?`We appreciate how you ${basis.practiceEn}, which gives us a concrete starting point for discussing ${basis.placementEn}.`:fit,
    中文激活开头:basis?`我们很欣赏贵方${basis.practiceZh}的做法，也希望以${basis.placementZh}为切入点探讨合作。`:fitZh,
    称呼:greeting, 中文称呼:greetingZh,
    开头:channel==='mail'?intro:channel==='awin'?`I’m ${sender} from ${name}. ${briefFit}${relationship}`:`${intro} Could you route this message to your affiliate or partnerships team?`,
    项目编号:programId,个性化契合点:fit,中文个性化契合点:fitZh,合作阶段句:relationship,中文合作阶段句:relationshipZh,
    品牌品类:b.category,客单价:b.aov,基础佣金:b.commission,最高佣金:b.cap,品牌主页:resources,畅销品页:top,
    中文开头:shortForm?introZh+'烦请将此消息转给联盟营销或商务合作团队。':introZh,
    品牌介绍:`${name} US focuses on ${b.category} and has a $${b.aov}+ average order value. ${basis?`We can prepare a focused product selection for your ${basis.placementEn}.`:'We can suggest products based on your available placements.'}`,
    中文品牌介绍:`${name} 美国站主营 ${b.category}，平均客单价超过 $${b.aov}。${basis?`我们可为${basis.placementZh}准备一份精选商品清单。`:'我们可以按贵方可用的版位挑选商品。'}`,
    合作支持:channel==='mail'?`Partnership support:\n• Tiered CPA: ${cpa}.\n• Approved exclusive codes and promotional support: product feeds, Top Sellers, and banner assets.\n• Placements and sponsorships: we’re open to discussing a budget for suitable placements.`:
      `$${b.aov}+ AOV. ${cpa}. Approved codes, product feeds and banners are available.`,
    中文合作支持:channel==='mail'?`合作支持\n• 阶梯佣金：${cpaZh}。\n• 可提供已批准的专属码、商品 Feed、畅销品和 Banner。\n• 可就适合的版位讨论预算和赞助。`:
      `平均客单价超过 $${b.aov}。${cpaZh}。可提供已批准的优惠码、商品 Feed 和 Banner。`,
    推广资源:`Website: ${resources||'Pending'}\nTop Sellers: ${top||'Pending'}`,
    中文推广资源:`官网：${resources||'待补充'}\n畅销品：${top||'待补充'}`,
    下一步:shortForm?'Please share the best contact for a short call about this opportunity.':invitation?
      'Could you share your latest media kit, rate card, or any placement guidelines? We’d also be happy to arrange a short call.':
      basis?`Could you share the timing and submission requirements for your ${basis.placementEn}?`:'Could you share the first US placement you’d suggest and its timeline?',
    中文下一步:shortForm?'方便提供可以约简短通话的合作联系人吗？':invitation?
      '方便分享最新媒体资料包、刊例或版位指南吗？我们也很乐意安排一次简短通话。':basis?`方便分享${basis.placementZh}的档期和提交要求吗？`:'方便推荐一个适合美国受众的起步版位，并分享档期吗？',
    跨站附言:crossMarket?'P.S. If you also reach shoppers in the UK, Europe, or Canada, we’d be happy to explore opportunities in those markets on Awin down the road.':'',
    中文跨站附言:crossMarket?'附言：如果贵方也覆盖英国、欧洲或加拿大，我们也愿意探讨在这些市场通过 Awin 合作的机会。':'',
    签名:shortForm||channel==='awin'?[sign,email].filter(Boolean).join('\n'):sign,
    中文签名:shortForm||channel==='awin'?[signZh,email].filter(Boolean).join('\n'):signZh
  };
  const order=channel==='mail'?['称呼','开头','品牌介绍','合作支持','推广资源','下一步','跨站附言','签名']:
    ['称呼','开头','合作支持','推广资源','下一步','签名'];
  const join=prefix=>order.map(key=>sections[prefix+key]).filter(Boolean).join('\n\n');
  const hasSubject=channel!=='form'||Boolean(a.formSubject);
  return {subject:hasSubject?subject:'',subjectZh:hasSubject?subjectZh:'',body:join(''),zh:join('中文'),sections,fitBasis:basis,asset:'',assetCodes:'',date,version,hasSubject};
}
export function quoteAmount(message) {
  const match=message.body.match(/\$([\d,]+(?:\.\d{1,2})?)/);
  return match?Number(match[1].replaceAll(',','')):null;
}
export function advice(message,budget) {
  const amount=quoteAmount(message);
  if(message.id==='m-code') return {amount,text:'先在 Awin 核实美国站加入状态，再确认独家码条件并起草回复。',en:'Thanks for your interest. We will check your US Awin partnership status and confirm which exclusive offer options are available for your deals page.',zh:'感谢你们的合作意向。我们会核实美国站 Awin 合作状态，并确认适合你们优惠页面的独家优惠选项。'};
  if(message.replyDraft) return {amount,text:message.next,...message.replyDraft};
  if(message.kind==='退信') return {amount,text:'核实商务邮箱；如原地址不可用，查看站内信或已核实的商务表单。'};
  if(amount===null) return {amount,text:message.next||'归档参考',en:'Thanks for your message. Could you share a little more detail?',zh:'感谢来信，方便补充更多详情吗？'};
  return amount>budget
    ? {amount,text:'超出预算，询问替代版位',en:'Thank you for the proposal. Could you share a lower-cost placement option and its expected reach?',zh:'感谢提供方案。可以分享费用更低的版位和预计覆盖人数吗？'}
    : {amount,text:'预算范围内，继续核实交付条件',en:'Thank you for the proposal. Could you confirm the live dates, placement details and expected reach before we proceed?',zh:'感谢提供方案。继续推进前，能否确认上线日期、版位详情和预期覆盖人数？'};
}
export function recordSentReply(state,message,keys,snapshot,date) {
  if(!message||message.kind!=='人工回复'||!snapshot?.body.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<(message.date||DEMO_DATE))return false;
  if(state.logs.some(log=>log.messageId===message.id&&log.purpose==='reply'&&log.status==='已发送'))return false;
  const chosen=[...new Set(keys)].filter(key=>message.keys.includes(key)&&state.accounts.some(a=>a.key===key));
  if(!chosen.length)return false;
  const followUpDate=outreachDue(date);
  state.reviews[message.id]={...state.reviews[message.id],keys:chosen,decision:'已发送回复',date:followUpDate,sentDate:date,budget:state.brand.budget};
  delete state.pausedItems?.[message.id];
  const taskId=message.taskId||message.id;
  const task=state.tasks.find(item=>item.id===taskId);
  const needsInternalCheck=message.id==='m-code'&&!task?.done;
  if(needsInternalCheck){
    const next={id:taskId,keys:chosen,date:followUpDate,title:message.next,done:false};
    if(task)Object.assign(task,next);else state.tasks.push(next);
  }else if(task){task.done=true;}
  for(const key of chosen){
    state.logs.unshift({...snapshot,id:crypto.randomUUID(),key,messageId:message.id,thread:message.thread,channel:'mail',purpose:'reply',date,followUpDate,status:'已发送'});
    (state.progress??={})[key]={...state.progress?.[key],stage:needsInternalCheck?'待我确认':'等待回复',summary:`已回复 · ${message.summary}`,next:needsInternalCheck?message.next:'跟进邮件回复',date:followUpDate};
  }
  return true;
}

export function confirmReview(state,message,keys,date=outreachDue(state.workDate || DEMO_DATE)) {
  if (!message || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const chosen=[...new Set(keys)].filter(key=>message.keys.includes(key)&&state.accounts.some(a=>a.key===key));
  if(!chosen.length||!['人工回复','退信'].includes(message.kind)) return false;
  const decision=advice(message,state.brand.budget);
  state.reviews[message.id]={keys:chosen,decision:decision.text,budget:state.brand.budget,date};
  const id=message.taskId || message.id;
  const existing=state.tasks.find(t=>t.id===id);
  if(existing) Object.assign(existing,{keys:chosen,date});
  else state.tasks.push({id,title:message.next,keys:chosen,done:false,date});
  return true;
}
export function counts(state) {
  return {
    screening:state.accounts.filter(a=>a.score==='待筛选').length,
    followUp:state.tasks.filter(t=>!t.done).length,
    inbox:state.scanned?messagesFor(state).filter(m=>['人工回复','退信'].includes(m.kind)&&!state.reviews[m.id]&&!currentlyPaused(state.pausedItems?.[m.id],state.workDate||DEMO_DATE)).length:0
  };
}

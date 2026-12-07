import {textSources,evidenceMatch} from './evidence.mjs?v=awin-outreach-v3';
import {mediaKitFilesColumn,mediaNames} from './media-kits.mjs';
export const types = ['BNPL', 'Cashback', 'Comparison Shopping', 'Content & Influencer', 'Coupon & Deal', 'Display & Media', 'Retargeting', 'Search', 'Sub Networks', 'Technology', 'Social Shopping'];
export const statusMap = {
  'not joined':'未加入', 'joined':'已加入', 'active partnership':'已加入',
  'partnership ended':'合作终止', '合作已结束':'合作终止', 'left':'联盟客已退出',
  'application pending':'申请待审核', 'pending':'申请待审核', 'application rejected':'申请已拒绝',
  'application reject':'申请已拒绝', 'rejected':'申请已拒绝', 'invite rejected':'邀请被拒绝',
  'invitation rejected':'邀请被拒绝', 'invite declined':'邀请被拒绝', 'invitation declined':'邀请被拒绝',
  'invited':'已邀请 · 待回应', 'invite sent':'已邀请 · 待回应', 'waiting for response':'已邀请 · 待回应',
  '邀请待处理':'已邀请 · 待回应', 'awin 邀请待处理':'已邀请 · 待回应', 'unknown':'待核实'
};
export const statusOptions = ['未加入','已加入','已邀请 · 待回应','合作终止','申请待审核','申请已拒绝','邀请被拒绝','联盟客已退出','待核实'];
export const stopReasons = ['推广网站无法打开','推广网站风险较高','推广方式不符合品牌规则','市场不符','品类不符','其他'];
export const candidateHeaders = ['Campaign ID','联盟客名称','Awin 类型','Awin 项目状态','联盟客简介','推广网站','Media Kit','主推市场','主营品类','主要推广方式'];

export function projectStatus(value) {
  const normalized=String(value||'').trim();
  const key=normalized.toLowerCase().replace(/[_-]+/g,' ');
  if(Object.hasOwn(statusMap,key))return statusMap[key];
  return statusOptions.includes(normalized)?normalized:'待核实';
}

export const awinColumns=['publisherId','company','status','email','website','type','joinDate','state','country'];

function normalizeAwinDate(raw) {
  if(!raw)return '';
  const iso=raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const stamp=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?: ([01]\d|2[0-3]):[0-5]\d:[0-5]\d)?$/);
  const parts=iso?[iso[1],iso[2],iso[3]]:stamp?[stamp[3],stamp[1].padStart(2,'0'),stamp[2].padStart(2,'0')]:null;
  if(!parts)return null;
  const date=parts.join('-');
  const parsed=new Date(date+'T00:00:00Z');
  return Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===date?date:null;
}

export function planPartnerships(accounts,records) {
  const byId=new Map(accounts.map(account=>[account.id,account]));
  const seen=new Set(),rows=[];
  let missing=0;
  for(const row of records){
    const id=row.publisherId||row['Campaign ID']||row['Publisher ID']||row.id;
    if(!id){rows.push({name:'—',result:'缺少 publisherId'});continue;}
    const account=byId.get(id);
    if(!account){missing++;continue;}
    const name=account.name;
    if(seen.has(id)){rows.push({name,result:'重复行 · 使用首次有效记录'});continue;}
    const raw=row.status||row['Awin 项目状态']||row.Status;
    const status=projectStatus(raw);
    if(!raw||status==='待核实'&&!['待核实','unknown'].includes(raw.toLowerCase())){
      rows.push({name,result:'未识别状态 · 保留原记录'});continue;
    }
    const joinedDate=status==='已加入'?normalizeAwinDate(row.joinDate||row['加入日期']||row.joinedDate):'';
    if(joinedDate===null){rows.push({name,result:'joinDate 无法识别 · 未更新'});continue;}
    seen.add(id);
    const previous=account.status==='未知'?'待核实':account.status;
    rows.push({name,account,status,joinedDate,result:previous===status?'维持 '+status:previous+' → '+status});
  }
  if(missing)rows.push({name:`${missing} 条未匹配账号`,result:'保留现有台账。可通过候选导入添加需要跟进的账号。'});
  return rows;
}

const validUrl = value => {
  try { return ['https:','http:'].includes(new URL(value).protocol); }
  catch { return false; }
};

export function candidateRow(record,project,{allowUnknownType=false}={}) {
  const [id,name,type,status,profile,website,kit,markets,sectors,promotions] = candidateHeaders.map(key=>String(record[key]||'').trim());
  const labels=type.split(/[|;；、，,]/).map(label=>label.trim()).filter(Boolean);
  if (!/^\d+$/.test(id)||!name||!allowUnknownType&&!labels.length||!labels.every(label=>types.includes(label))||!status) return null;
  const normalized=projectStatus(status);
  if (normalized==='待核实'&&!['待核实','unknown'].includes(status.toLowerCase())) return null;
  if ([website,kit].some(value=>value&&!validUrl(value))) return null;
  return {key:`${project}:${id}`,id,name,awinTypes:labels,type:labels[0]||'待核实',status:normalized,profile,website,kit,awinFields:{markets,sectors,promotions},score:'待筛选'};
}

export function planImport(state,records,project) {
  const seen=new Set(state.accounts.map(account=>account.key));
  return records.map(record=>{
    const account=candidateRow(record,project);
    if (!account) return {name:record[candidateHeaders[1]]||record[candidateHeaders[0]]||'未命名',result:'无效 · 检查必填字段、类型、状态和网址'};
    if (seen.has(account.key)) return {name:account.name,result:'重复 · 保留已有记录'};
    seen.add(account.key);
    return {account,name:account.name,result:'可导入',mediaNames:mediaNames(record[mediaKitFilesColumn])};
  });
}

const methodPatterns = [
  ['Sub Networks', /sub[- ]?networks?|publisher network|network of.{0,30}publishers|network of.{0,30}merchants|\d[,.\d]* merchants and .{0,15} affiliate networks|(?:monetize|monetise).{0,40}(?:product links|commerce content)|子网盟|子联盟/i],
  ['Retargeting', /retargeting|remarketing|重定向|再营销/i],
  ['Cashback', /cashback|返现|返利/i],
  ['Comparison Shopping', /price compar|comparison shopping|比价/i],
  ['Coupon & Deal', /coupon|voucher|deals? platform|best daily deals|daily deals|deals and discounts|promo codes|折扣码|优惠券/i],
  ['Content & Influencer', /editorial|buying guide|product reviews?|editors and testers|in-depth reviews|creator|选购指南|测评|评测/i],
  ['Display & Media', /display ads|display advertising|display media|展示广告/i],
  ['BNPL', /buy now pay later|\bBNPL\b|先买后付/i],
  ['Search', /paid search|search ads|搜索广告/i],
  ['Technology', /shopping assistant|conversion technology|购物助手/i],
  ['Social Shopping', /social shopping|社交购物/i],
];

const markets={
  US:/\b(?:US|USA|U\.S|United States(?: of America)?|American shoppers|Americans)\b(?![\s.]*\$)|美国|\b(?:Dallas|Austin|Houston|Chicago|Seattle|Boston|San Francisco|Los Angeles|New York|Nashville), (?:TX|IL|WA|MA|CA|NY|TN)\b/,
  UK:/\b(?:UK|United Kingdom|British shoppers)\b|英国/i,CA:/\b(?:Canada|Canadian shoppers)\b|加拿大/i,
  DE:/\b(?:Germany|German shoppers|Deutschland)\b|德国/i,AU:/\b(?:Australia|Australian shoppers)\b|澳大利亚/i
};
const knownMethods={
  'Cashback':['Cashback','Loyalty'],'Content & Influencer':['Editorial Content','Content Creators & Influencers','Media Content','Communities & User-Generated Content'],
  'Coupon & Deal':['Coupon Code','Shopping Directory'],'Comparison Shopping':['Comparison Engine','Comparison Shopping Service (CSS)'],
  'Sub Networks':['Sub Networks','Editorial Content'],'Display & Media':['Ad Networks','Contextual Targeting','Media Brokers'],
  'Retargeting':['Retargeting (Display)','Retargeting (Email)'],'Search':['Direct Linking','Linking via Landing Pages','Mobile Search','Social Search','Domain Parking']
};
const exclusionPatterns={
  '站内弹窗':/站内弹窗|(?:on[- ]site |sitewide )?pop[- ]up (?:ads?|advertising|placements?)|pop[- ]unders?/i,
  '投放品牌词':/投放品牌词|brand(?:ed)? keyword bidding|bidding on brand terms|brand bidding/i
};
const negativeContext=/\b(?:do(?:es)? not (?:offer|accept|allow|support|run|use|permit)|never (?:use|run)|prohibit\w*|forbid\w*|not permitted|not allowed|restrictions? on|against)\b|禁止|不允许|不得|不接受|不提供/i;
const escapePattern=value=>value.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');

function activeProof(sources,pattern) {
  for(const source of sources){
    for(const line of source.text.split(/\n+|(?<=[.!?。！？])\s+/)){
      if(pattern.test(line)&&!negativeContext.test(line))return evidenceMatch([{...source,text:line}],pattern);
    }
  }
  return null;
}

export function assessCandidate(account,brand) {
  const sources=textSources(account);
  const evidence=pattern=>evidenceMatch(sources,pattern);
  const platform=(account.awinTypes||[account.type]).filter(Boolean).join('、');
  let method,methodProof;
  for(const source of sources){
    const matches=methodPatterns.map(entry=>({entry,proof:activeProof([source],entry[1])})).filter(item=>item.proof);
    if(matches.length){({entry:method,proof:methodProof}=matches[0]);break;}
  }
  const type=account.manualType||method?.[0]||'待核实';
  const typeReason=methodProof?methodProof.quote:platform?'Awin 标签：'+platform+'。实际推广类型待核实。':'需要具体推广方式的资料。';
  const market=brand.market||'US';
  const target=markets[market]||markets.US;
  const marketProof=activeProof(sources.map(source=>({...source,text:source.text.split('\n').filter(line=>!/^.{0,40}\b\d{5}(?:-\d{4})?[, ]+(?:the )?(?:United States|USA)\b|\b(?:time zone|business address|registered office)\b/i.test(line)).join('\n')})),target);
  const exclusive=/\b(?:United Kingdom|UK|US|United States|Canada|Germany|Australia) (?:only|exclusively)\b|仅(?:覆盖)?(?:英国|美国|加拿大|德国|澳大利亚)/i;
  const exclude=/不(?:覆盖|包含)(?:美国|英国|加拿大|德国|澳大利亚)|\b(?:excludes?|unavailable in|not available in) (?:the )?(?:US|UK|United States|United Kingdom|Canada|Germany|Australia)\b/i;
  const excluded=activeProof(sources,exclude);
  const only=activeProof(sources,exclusive);
  const marketMismatch=(excluded&&target.test(excluded.quote)&&excluded)||(only&&!target.test(only.quote)&&only);
  const categories=String(brand.category||'').split(/[、，,/]+/).map(value=>value.trim()).filter(Boolean);
  const categoryTerms=categories.flatMap(value=>/home|garden|家居|园艺/i.test(value)?
    [value,'home improvement','furniture','standing desks?','home and garden','garden','gardening','gardening equipment','home depot','raised beds?','garden tools?','patio furniture','home furniture','家居','园艺']:
    [escapePattern(value).replace(/ +/g,'\\s+')]);
  const categoryPattern=categoryTerms.length?new RegExp('(?:\\b(?:'+categoryTerms.filter(term=>!/[^\x00-\x7F]/.test(term)).join('|')+')\\b|家居园艺|园艺工具|庭院)','i'):null;
  const categoryProof=categoryPattern&&((categories.some(value=>/home|garden|家居|园艺/i.test(value))&&evidence(/\b(?:home (?:and|&) garden|gardening equipment|garden tools|DIY home improvement)\b|家居园艺/i))||evidence(categoryPattern));
  const categoryMismatch=!categoryProof&&activeProof(sources,/\b(?:concert tickets?|event tickets?|sports betting|fashion|beauty) (?:only|exclusively)\b|(?:仅售|仅推广)演唱会门票/i);
  const known=knownMethods[type]||[];
  const allowedChoices=[...(brand.promotionChoices||[]),...String(brand.customPromotions||'').split(/[、，,;；\n]+/).map(value=>value.trim()).filter(Boolean)];
  const matchedChoice=allowedChoices.find(choice=>known.includes(choice)||activeProof(sources,new RegExp(escapePattern(choice),'i')));
  const blocked=String(brand.blockedMethods??'站内弹窗').split(/[、，,;；\n]+/).map(value=>value.trim()).filter(Boolean)
    .map(rule=>({rule,proof:activeProof(sources,exclusionPatterns[rule]||new RegExp(escapePattern(rule),'i'))})).find(item=>item.proof);
  const risky=activeProof(sources,/(?:online casino|casino bonus|sports betting tips|pornographic content|博彩优惠|成人色情|枪击视频)/i);
  const display=brand.blockDisplay&&activeProof(sources,/display (?:advertising|ads|media placements)/i);
  const ruleProof=blocked?.proof||risky||display;
  const result=(score,reason,reasonGroup='')=>({
    score,reason,reasonGroup,type,typeReason,
    proof:[['推广类型',methodProof],['实际推广方式',methodProof],['目标市场',marketMismatch||marketProof],['品类',categoryMismatch||categoryProof],...(ruleProof?[['品牌限制',ruleProof]]:[])]
  });
  if(blocked||display)return result('建议停止触达','已找到命中品牌禁止规则「'+(blocked?.rule||'Display & Media')+'」的推广内容。',stopReasons[2]);
  if(risky)return result('建议停止触达','资料显示该渠道推广高风险内容。',stopReasons[1]);
  if(marketMismatch)return result('建议停止触达','资料明确显示推广范围与目标市场 '+market+' 不符。',stopReasons[3]);
  if(categoryMismatch)return result('建议停止触达','资料显示该渠道仅覆盖与项目不符的品类。',stopReasons[4]);
  if(methodProof&&allowedChoices.length&&!matchedChoice&&known.length){
    return result('待核实','已识别推广方式，请核实品牌是否允许该方式，或是否可以指定合适的版位。');
  }
  if(marketProof&&categoryProof&&methodProof)return result('建议触达','资料显示覆盖目标市场 '+market+'，有相关品类与可用于合作的推广方式'+(matchedChoice?'（'+matchedChoice+'）':'')+'。');
  const missing=[!marketProof&&'目标市场 '+market,!categoryProof&&'品牌相关品类',!methodProof&&'实际推广方式'].filter(Boolean);
  return result('待核实',(sources.length?'目前需要补充':'暂未取得可用资料，请补充')+missing.join('、')+'的证据。');
}

export function writingStage(account) {
  const status=projectStatus(account.status);
  return status==='未加入'||account.awinAccount==='unknown'?'待写邀请信':status==='已加入'?'待写激活信':status==='已邀请 · 待回应'?'已邀请 · 待回应':'待核实加入状态';
}


import {readMediaEvidence,evidenceMatch} from './evidence.mjs?v=awin-outreach-v3';

function publisherUrl(value) {
  try{
    const url=new URL(value);
    if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return null;
    return url;
  }catch{return null;}
}

function pageParagraphs(html) {
  const template=document.createElement('template');
  template.innerHTML=html;
  return Array.from(template.content.querySelectorAll('main p,article p,p'),node=>node.textContent.trim())
    .filter(text=>text.length>25&&text.length<550).join('\n').slice(0,12000);
}

export async function readOfficialSite(value,progress=()=>{},evidencePage='') {
  const url=publisherUrl(value);
  if(!url)return {status:'invalid',sources:[]};
  const general=await readPublicSite(url,progress,evidencePage);
  if(!/^(?:www\.)?klarna\.com$/i.test(url.hostname))return general;
  try{
    const response=await fetch('api/site-evidence?website='+encodeURIComponent(url.origin),{signal:AbortSignal.timeout(9000)});
    if(!response.ok)return general;
    const publisher=await response.json();
    progress(publisher.name+' 官方资料');
    const results=await Promise.all(publisher.pages.map(async page=>{
      const fallback=page.extract?[{...page.extract,name:page.name,url:page.url,cached:true}]:[];
      try{
        const upstream=await fetch('api/site-source/'+encodeURIComponent(page.key),{signal:AbortSignal.timeout(9000)});
        if(!upstream.ok)return fallback;
        if(page.kind==='html'){
          const text=pageParagraphs(await upstream.text());
          return text?[{name:page.name,url:page.url,text}]:[];
        }
        const blob=await upstream.blob();
        const read=await readMediaEvidence([{id:page.key,name:page.name,mediaType:'application/pdf'}],()=>blob);
        return read.sources.length?read.sources.map(source=>({...source,url:page.url})):fallback;
      }catch{return fallback;}
    }));
    return {...general,name:publisher.name,awinAppWebId:publisher.awinAppWebId,status:results.some(rows=>rows.length)?'read':general.status,
      sources:[...general.sources,...results.flat()],cached:results.filter(rows=>rows.some(source=>source.cached)).length,
      count:general.count+results.filter(rows=>rows.length).length,missed:[...general.missed,...publisher.pages.filter((_,index)=>!results[index].length).map(page=>page.name)]};
  }catch{return general;}
}

async function readPublicSite(url,progress,evidencePage) {
  const name=url.hostname.replace(/^www\./,'');
  const empty={name,status:'unavailable',sources:[],contacts:[],count:0,missed:[]};
  try{
    progress(name+' 官网');
    const query=new URLSearchParams({website:url.href});
    if(evidencePage)query.set('evidencePage',evidencePage);
    const response=await fetch('api/public-website?'+query,{signal:AbortSignal.timeout(15000)});
    if(!response.ok)return empty;
    const result=await response.json();
    const sources=result.pages.map(page=>({name:page.title?'官网 · '+page.title:'官网',text:page.text,url:page.url}));
    return {...empty,status:result.status,sources,count:sources.length,contacts:result.contacts,
      missed:result.missed.map(page=>page.failure+' · '+new URL(page.url).pathname)};
  }catch{return empty;}
}

export const siteReadLabel={
  read:'已取得官网相关证据',unsupported:'初版暂未接入该官网，可继续使用简介、截图或 Media Kit。',
  unavailable:'本次未能读取官网资料，可重试或补充截图、简介或 Media Kit。',invalid:'请填写有效的官网链接。'
};

const usPattern=/\bUnited States\b|\bU\.S\.\s|Publisher IDs:\s*US/i;
const appHeading=/\bApp\s*&\s*Web\b/i;

export function websiteAccountFacts(id,official,brand) {
  if(official.status!=='read')return null;
  const match=(pattern,sources=official.sources)=>evidenceMatch(sources,pattern);
  const idTable=official.sources.find(source=>appHeading.test(source.text));
  const accountId=id||official.awinAppWebId;
  if(!idTable||accountId!==official.awinAppWebId)return null;
  const rowPattern=new RegExp('(?:^|\\n)'+accountId+'[ \\t]+\\d+[ \\t]+\\d+(?=\\n|$)');
  if(!rowPattern.test(idTable.text))return null;
  const evidenceLink=match(appHeading,[idTable]);
  const accountProof={...evidenceLink,quote:evidenceLink.quote+' · '+idTable.text.match(rowPattern)[0].trim()};
  const marketProof=match(usPattern,[idTable]);
  const recommendations=match(/recommendation engine/i);
  const placementProof=match(/Collections\s*\(lists of/i)||recommendations;
  if(!placementProof||!marketProof)return null;
  const categoryMatches=/home|garden|DIY|家居|园艺/i.test(brand.category||'');
  const brandCheck=brand.market==='US' || !brand.market;
  const blocked=(brand.blockedMethods||'').split(/[、，,;；\n]+/).map(x=>x.trim()).filter(Boolean)
    .find(term=>term.length>2&&placementProof.quote.toLowerCase().includes(term.toLowerCase()));
  const allowed=!(brand.promotionChoices?.length)||brand.promotionChoices.some(value=>['Shopping Directory','Editorial Content','Content Creators & Influencers','Media Content','Coupon Code'].includes(value));
  const gain=categoryMatches&&brandCheck&&allowed&&!blocked;
  const method=recommendations||placementProof;
  const fit=gain?{
    practiceEn:recommendations?'use in-app recommendations to help shoppers discover relevant products':'curate in-app Deals and Collections around seasonal shopping moments',
    practiceZh:recommendations?'通过 App 个性化推荐帮助用户发现合适的商品':'用 App 内优惠和购物合集承接用户的季节性购物需求',
    placementEn:'US app shopping recommendations or seasonal collections',
    placementZh:'美国站 App 商品推荐或季节购物合集',
    goodsEn:'seasonal garden tools and compact cedar raised beds',
    goodsZh:'当季园艺工具和紧凑型雪松花床',
    proof:method,
    productProof:null
  }:null;
  return {
    id:accountId,channel:'App & Web',type:'Social Shopping',score:blocked?'建议停止触达':gain?'建议触达':'待核实',partnershipFit:fit,
    reason:blocked?`该渠道资料命中品牌限制「${blocked}」。`:gain?
      '值得跟进。官方资料确认美国站 App & Web 渠道和商品发现版位，可探讨家居园艺专题，具体版位待对方确认。':
      '已找到美国站 App & Web 渠道和推广方式，需核对当前品牌市场、品类或允许的推广方式。',
    typeReason:'按官方 Publisher ID 对照表识别 App & Web 渠道，主类型归为购物导购。',
    proof:[['Awin 账号与渠道',accountProof],['市场',marketProof],['实际推广方式',placementProof],
      ['品类与机会',gain?{source:'品牌配置 · Home & Garden',quote:'可洽询季节性园艺推荐。公开资料未确认此账号已有家居园艺版位。'}:null]]
  };
}

const pageLimit=6;
// Optional discovery seeds. The reader fetches and evaluates each page on every run.
const publisherDiscovery={
  'skimlinks.com':[
    'https://www.skimlinks.com/merchants/',
    'https://www.skimlinks.com/insights/best-affiliate-programs-for-bloggers/'
  ],
  'fatcoupon.com':[
    'https://fatcoupon.com/deals',
    'https://fatcoupon.com/shop/home-depot-deals-and-promo-codes',
    'https://partner.fatcoupon.com/privacy'
  ],
  'dealnews.com':[
    'https://advertise.dealnews.com/',
    'https://www.dealnews.com/c747/Home-Garden/Garden/Garden-Tools/',
    'https://advertise.dealnews.com/about-us'
  ]
};
const byteLimit=1_500_000;
const publicAddressPattern=/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]*[a-z0-9])$/i;
function publicPageUrl(input,base) {
  try {
    const url=new URL(input,base);
    if(!['http:','https:'].includes(url.protocol)||url.port||url.username||url.password||
      !publicAddressPattern.test(url.hostname)||/\.(?:local|localhost|internal|home|onion|invalid|test|example)$/i.test(url.hostname))return null;
    url.hash='';
    return url;
  }catch{return null;}
}

function addressIsPublic(address) {
  if(address.includes(':'))return /^[23][0-9a-f]{3}:/i.test(address)&&!/^2001:db8:/i.test(address);
  const [a,b,c]=address.split('.').map(Number);
  return a>0&&a<224&&![10,127].includes(a)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&
    !(a===192&&(b===168||b===0||b===88&&c===99))&&!(a===100&&b>=64&&b<=127)&&
    !(a===198&&(b===18||b===19||b===51))&&!(a===203&&b===0&&c===113);
}

async function canReadDomain(host,signal,dnsCache) {
  if(!dnsCache.has(host))dnsCache.set(host,(async()=>{
    const resolveWith=async(endpoint,type)=>{
      const query=new URL(endpoint);
      query.searchParams.set('name',host);
      query.searchParams.set('type',type);
      const response=await fetch(query.href,{signal,redirect:'manual',headers:{Accept:'application/dns-json'}});
      if(!response.ok)throw new Error('resolver HTTP '+response.status);
      const result=JSON.parse(await response.text());
      if(result.Status===3)return [];
      if(result.Status!==0)throw new Error('invalid DNS reply');
      return (result.Answer||[]).filter(record=>[1,28].includes(record.type)).map(record=>record.data);
    };
    const answers=await Promise.all(['A','AAAA'].map(async type=>{
      try{return await resolveWith('https://dns.google/resolve',type);}
      catch{return resolveWith('https://cloudflare-dns.com/dns-query',type);}
    }));
    return answers.flat().length>0&&answers.flat().every(addressIsPublic);
  })());
  return dnsCache.get(host);
}

async function fetchPublicPage(start,signal,dnsCache) {
  let url=start,stage='域名解析';
  try {
    for(let redirects=0;redirects<=4;redirects++){
      stage='域名解析';
      if(!await canReadDomain(url.hostname,signal,dnsCache))return {url:url.href,failure:'不可访问的域名'};
      stage='网页读取';
      const reply=await fetch(url.href,{redirect:'manual',signal,headers:{Accept:'text/html,application/xhtml+xml'}});
      if(reply.status>=300&&reply.status<400){
        const location=reply.headers.get('Location');
        await reply.body?.cancel();
        const next=location&&publicPageUrl(location,url);
        if(!next||url.protocol==='https:'&&next.protocol!=='https:')return {url:url.href,failure:'跳转目标不可读取'};
        url=next;
        continue;
      }
      const type=reply.headers.get('Content-Type')||'';
      if(!reply.ok||!/(?:html|text\/plain)/i.test(type)||!reply.body){
        await reply.body?.cancel();
        return {url:url.href,failure:!reply.ok?'访问返回 HTTP '+reply.status:'网页格式暂不支持'};
      }
      const reader=reply.body.getReader(),decoder=new TextDecoder();
      let bytes=0,html='';
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        bytes+=value.byteLength;
        html+=decoder.decode(value.subarray(0,Math.max(0,byteLimit-(bytes-value.byteLength))),{stream:true});
        if(bytes>=byteLimit){await reader.cancel();break;}
      }
      return parsePublicPage(url,html+decoder.decode());
    }
    return {url:url.href,failure:'跳转次数过多'};
  }catch(error){
    const message=String(error?.message||'');
    const reason=/disallow|denied|restricted|permission|not allowed|disabled/i.test(message)?'运行环境限制了外部访问':stage+'未成功';
    const code=message.match(/^resolver HTTP (\d{3})$/)?.[1];
    console.warn('public website read',stage,error?.name, message.replace(/https?:\/\/[^\s]+/g,'[url]').slice(0,160));
    return {url:url.href,failure:signal.aborted?'读取超时':reason+(code?' · HTTP '+code:'')};
  }
}

const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',rsquo:'’'};
function plain(value) {
  return value.replace(/<[^>]*>/g,' ').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(all,code)=>{
    if(code[0]!=='#')return entities[code.toLowerCase()]??all;
    const point=code[1].toLowerCase()==='x'?parseInt(code.slice(2),16):Number(code.slice(1));
    return point>0&&point<=0x10ffff?String.fromCodePoint(point):all;
  });
}
const businessWords=/advertis|merchant|partnership|\b(?:affiliates?|sales|business|clientservices)@|商务合作/i;
const publicMailbox=/^(?:partnerships?|affiliates?|advertisers?|merchants?|business|sales|support|contact|info|hello|help|customerservice|clientservices|[a-z]{2,15}team)@/i;
function siteMailbox(url,email){
  const domain=email.toLowerCase().split('@')[1].replace(/^www\./,'');
  const host=url.hostname.replace(/^www\./,'');
  return host===domain||host.endsWith('.'+domain);
}
const contactWords=/\bcontact (?:us|sales|team)\b|(?:^|[ /])contact(?:[-_](?:us|sales))?(?=[/?\s]|$)|book (?:a )?demo|advertiser (?:support|request)|merchant (?:inquir|sign up)|partnership (?:inquir|application)|get in touch|requests\/new|submit (?:a support ticket|an advertiser request)|联系我们|商务合作/i;
const evidenceWords=/merchant|advertiser|affiliate|publisher|partner|how it works|about|store categor|home.?garden|home improvement|contact|support|about|\/privacy\/?$/i;
function parsePublicPage(url,html) {
  const markup=html.replace(/<!--[\s\S]*?-->|<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
  const title=plain(markup.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'').trim().slice(0,160);
  if(/just a moment|access denied|verify you are human|attention required/i.test(title))return {url:url.href,failure:'网站限制自动访问'};
  const links=[],contacts=[];
  for(const anchor of markup.matchAll(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))[^>]*>([\s\S]*?)<\/a\s*>/gi)){
    const path=plain(anchor[1]??anchor[2]??anchor[3]).trim();
    const label=plain(anchor[4]).replace(/\s+/g,' ').trim().slice(0,120);
    const email=path.match(/^mailto:([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i)?.[1];
    if(email&&publicMailbox.test(email)&&siteMailbox(url,email))contacts.push({kind:'email',value:email,label,source:url.href,role:businessWords.test(email+' '+label)?'business':'general'});
    const target=publicPageUrl(path,url);
    if(!target||!path||path.startsWith('#'))continue;
    const hint=label+' '+target.pathname;
    const contact=contactWords.test(hint)&&!/(?:contact[- ]lens|terms|privacy|articles|youtube|instagram|facebook)/i.test(hint);
    if(evidenceWords.test(hint)){
      const priority=/^home (?:and|&) garden$|\bgarden tools\b|home improvement/i.test(label)?6:
        /advertise on|advertiser (?:support|request)|partnership (?:inquir|application)|requests\/new/i.test(hint)?5:
        contact?4:/merchant|about/i.test(hint)?3:/home.?garden/i.test(target.pathname)?2:1;
      links.push({url:target.href,label:label||target.pathname,priority});
    }
    if(contact)contacts.push({kind:'link',value:target.href,label:label||target.pathname,source:url.href,role:businessWords.test(label+' '+target.href)?'business':'general'});
  }
  const content=markup.replace(/<(header|nav|footer)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
  const lines=plain(content.replace(/<\/(?:p|li|h[1-6]|div|section|td|article)\s*>|<br\s*\/?>/gi,'\n'))
    .split('\n').map(line=>line.replace(/\s+/g,' ').trim()).filter(line=>line.length>10);
  const distinct=[...new Set(lines)];
  const text=distinct.join('\n').slice(0,31000);
  const prose=plain(markup).replace(/\s+/g,' ');
  for(const match of prose.matchAll(/\b([a-z0-9._%+-]{2,64}@[a-z0-9.-]+\.[a-z]{2,})\b/gi)){
    const value=match[1];
    if(siteMailbox(url,value)&&publicMailbox.test(value))contacts.push({kind:'email',value,label:'官网公开邮箱',source:url.href,role:businessWords.test(value)?'business':'general'});
  }
  const form=/<form\b[\s\S]{0,20000}?(?:textarea|name=["'](?:message|comments)|contact-form)[\s\S]{0,10000}?<\/form>/i.test(markup);
  if(form&&contactWords.test(url.pathname+' '+title))contacts.unshift({kind:'form',value:url.href,label:'官网联系表单',source:url.href,role:businessWords.test(url.pathname+' '+title)?'business':'general'});
  return {url:url.href,title,text,links,contacts,failure:text.length<90?'网页可打开，但可读取正文不足':''};
}

async function readPublicWebsite(input,additional) {
  const start=publicPageUrl(input);
  if(!start)return {status:'invalid',pages:[],contacts:[],missed:[]};
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  const dnsCache=new Map();
  try {
    const home=await fetchPublicPage(start,controller.signal,dnsCache);
    if(!home.links)return {status:'unavailable',pages:[],contacts:[],missed:[home]};
    const homeUrl=new URL(home.url);
    const sameSite=target=>{
      const host=target.hostname.replace(/^www\./,'');
      const base=homeUrl.hostname.replace(/^www\./,'');
      return host===base||host.endsWith('.'+base);
    };
    const candidates=new Map(home.links.filter(link=>link.url!==home.url&&sameSite(new URL(link.url))).map(link=>[link.url,link]));
    const shortlist=[...candidates.values()].sort((a,b)=>b.priority-a.priority);
    const relevant=shortlist.find(link=>[6,3,2].includes(link.priority));
    const extra=additional&&publicPageUrl(additional);
    const supplied=extra&&sameSite(extra)&&extra.href!==home.url?{url:extra.href}:null;
    const seeds=(Object.hasOwn(publisherDiscovery,homeUrl.hostname.replace(/^www\./,''))?
      publisherDiscovery[homeUrl.hostname.replace(/^www\./,'')]:[]).map(url=>({url}));
    const selected=[...new Map([supplied,...seeds,relevant,...shortlist].filter(Boolean).map(link=>[link.url,link])).values()].slice(0,pageLimit-1);
    const pages=[home,...await Promise.all(selected.map(link=>fetchPublicPage(new URL(link.url),controller.signal,dnsCache)))];
    const visited=new Set([home.url,...selected.map(link=>link.url),...pages.map(page=>page.url)]);
    const next=[...new Map(pages.flatMap(page=>page.links||[])
      .filter(link=>!visited.has(link.url)&&sameSite(new URL(link.url))&&
        (link.priority>=4||/\b(?:[a-z0-9-]+\.)?partner[.]/i.test(new URL(link.url).hostname)&&/\/privacy\/?$/.test(new URL(link.url).pathname)))
      .map(link=>[link.url,link])).values()].sort((a,b)=>b.priority-a.priority).slice(0,3);
    pages.push(...await Promise.all(next.map(link=>fetchPublicPage(new URL(link.url),controller.signal,dnsCache))));
    const officialPages=pages.filter(page=>sameSite(new URL(page.url)));
    const contacts=[...new Map(officialPages.flatMap(page=>page.contacts||[]).sort((a,b)=>(a.role==='business'?-2:0)+(a.kind==='email'?0:a.kind==='form'?1:2)-(b.role==='business'?-2:0)-(b.kind==='email'?0:b.kind==='form'?1:2)).map(item=>[item.value.toLowerCase(),item])).values()].slice(0,12);
    const usable=[...new Map(officialPages.filter(page=>!page.failure&&!/\/(?:sign-in|login)\b/i.test(new URL(page.url).pathname)).map(({url,title,text})=>[url,{url,title,text}])).values()];
    return {status:usable.length?'read':'unavailable',pages:usable,contacts,missed:pages.filter(page=>page.failure).map(({url,failure})=>({url,failure}))};
  }finally{clearTimeout(timer);}
}

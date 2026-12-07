const readerRoot=new URL('./evidence-reader/',import.meta.url);
const asset=name=>new URL(name,readerRoot).href;
const meaningful=text=>/\p{L}{3}/u.test(text)&&text.trim().length>=15;
const normalize=text=>text.replace(/[\t\u00a0 ]+/g,' ').trim();
const sourceLabel=entry=>entry.page?`${entry.name} · 第 ${entry.page} 页`:entry.name;

export async function readMediaEvidence(attachments, loadFile, progress=()=>{}, options={}) {
  const sources=[],results=[];
  let ocr;
  async function recognize(image) {
    if(!ocr){
      const {default:{createWorker}}=await import(asset('tesseract.esm.min.js'));
      ocr=await createWorker('eng',1,{
        workerPath:asset('worker.min.js'),corePath:asset('tesseract-core-lstm.js'),
        langPath:readerRoot.href,workerBlobURL:false,cacheMethod:'none'
      });
    }
    const {data}=await ocr.recognize(image,{},options.layout?{text:true,blocks:true}:undefined);
    const lines=options.layout?(data.blocks||[]).flatMap(block=>block.paragraphs||[])
      .flatMap(paragraph=>paragraph.lines||[]).map(line=>({text:line.text.trim(),box:line.bbox,words:(line.words||[]).map(word=>({text:word.text,box:word.bbox}))})):undefined;
    return {text:normalize(data.text),lines};
  }
  try {
    for(const item of attachments){
      const counts={name:item.name,read:0,failed:0,skipped:0};
      results.push(counts);
      progress(item.name);
      try {
        const file=await loadFile(item.id);
        if(!file)throw new Error('File missing');
        if(item.mediaType!=='application/pdf'){
          const image=await createImageBitmap(file);
          const canvas=document.createElement('canvas');
          try {
            const scale=Math.min(options.layout?1.5:1,(options.layout?2800:2200)/Math.max(image.width,image.height));
            canvas.width=Math.max(1,Math.round(image.width*scale));
            canvas.height=Math.max(1,Math.round(image.height*scale));
            const context=canvas.getContext('2d');
            context.fillStyle='#fff';
            context.fillRect(0,0,canvas.width,canvas.height);
            context.drawImage(image,0,0,canvas.width,canvas.height);
            const {text,lines}=await recognize(canvas);
            if(!meaningful(text))throw new Error('No text');
            sources.push({id:item.id,name:item.name,text:text.slice(0,16000),lines});
            counts.read++;
          }finally{image.close();canvas.width=0;}
          continue;
        }
        const pdf=await import(asset('pdf.min.mjs'));
        pdf.GlobalWorkerOptions.workerSrc=asset('pdf.worker.min.mjs');
        const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,wasmUrl:asset('wasm/')});
        try {
          const doc=await task.promise;
          const limit=Math.min(doc.numPages,18);
          counts.skipped=doc.numPages-limit;
          for(let page=1;page<=limit;page++){
            progress(item.name,page,limit);
            try {
              const docPage=await doc.getPage(page);
              const content=await docPage.getTextContent();
              let text=normalize(content.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join(''));
              if(!meaningful(text)){
                const canvas=document.createElement('canvas');
                const original=docPage.getViewport({scale:1});
                const viewport=docPage.getViewport({scale:Math.min(2.25,2100/Math.max(original.width,original.height))});
                canvas.width=Math.ceil(viewport.width);
                canvas.height=Math.ceil(viewport.height);
                try{
                  await docPage.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;
                  text=(await recognize(canvas)).text;
                }finally{canvas.width=0;}
              }
              if(!meaningful(text))throw new Error('No text');
              sources.push({name:item.name,page,text:text.slice(0,16000)});
              counts.read++;
            }catch{counts.failed++;}
          }
        }finally{await task.destroy();}
      }catch{counts.failed++;}
    }
  }finally{if(ocr)await ocr.terminate().catch(()=>{});}
  return {sources,results};
}

export function textSources(account) {
  return [
    ...(account.websiteEvidence||[]),
    ...(account.readEvidence||[]),
    ...(account.awinScreenshotEvidence||[]),
    {name:'核对后填写的 Awin 资料',text:[
      account.awinFields?.markets&&'Countries: '+account.awinFields.markets,
      account.awinFields?.sectors&&'Sectors: '+account.awinFields.sectors,
      account.awinFields?.promotions&&'Promotional Types: '+account.awinFields.promotions
    ].filter(Boolean).join('\n')},
    {name:'Awin 简介',text:account.profile},
    {name:'人工核对的推广资料',text:account.evidence,url:account.evidenceUrl},
    {name:'已记录推广版位',text:account.placement},
    {name:'已记录推广内容',text:/^https?:\/\//i.test(account.website||'')?'':account.website}
  ].filter(source=>source.text);
}

export function evidenceMatch(sources,pattern) {
  for(const entry of sources){
    const match=pattern.exec(entry.text);
    if(!match)continue;
    const parts=entry.text.split(/(?<=[.!?。！？])\s+|\n+/);
    const line=parts.find(part=>pattern.test(part))||entry.text;
    const index=pattern.exec(line)?.index||0;
    const start=Math.max(0,index-70);
    return {source:sourceLabel(entry),url:entry.url?(entry.page?entry.url+'#page='+entry.page:entry.url):'',quote:(start?'…':'')+line.trim().slice(start,start+175)+(line.length>start+175?'…':'')};
  }
  return null;
}

const offers=[
  {signal:/standing desks?|home[- ]office furniture/i,goods:'standing desks and home-office furniture',zh:'升降桌和家庭办公家具'},
  {signal:/raised (?:garden )?beds?|planters?|small (?:yards?|gardens?)|patio garden|花床|种植箱/i,goods:'compact cedar raised beds',zh:'紧凑型雪松花床'},
  {signal:/pruning|garden tools?|园艺工具|修枝/i,goods:'pruning sets and garden tools',zh:'修枝工具和园艺用品'},
  {signal:/garage organi[sz]|workshop storage|车库收纳/i,goods:'garage organizers',zh:'车库收纳架'},
  {signal:/outdoor living|patio furniture|户外家具/i,goods:'outdoor furniture',zh:'户外家具'}
];
const specificAngles=[
  [/how we found the best standing desks|standing desks based on in-depth reviews/i,
    'compare standing desks using criteria such as stability, height range, and weight capacity','在升降桌评测中解释稳定性、高度范围和承重等对比标准','standing-desk comparison guides','升降桌选购对比指南'],
  [/distribution across (?:AI agents, browsers and apps|partner apps)|offers.{0,100}partner (?:consumer )?apps/i,
    'make merchant offers discoverable across browsers and partner apps through one integration','通过一次接入让商家优惠在浏览器和合作伙伴 App 内被发现','merchant offers in US partner apps','美国站合作伙伴 App 的商家优惠版位'],
  [/editors and testers|editors.*(?:tested|evaluated).*(?:home|outdoor)|(?:home|outdoor).{0,45}(?:tested picks|tested products)/i,
    'help shoppers choose home and outdoor products through hands-on editorial testing','通过编辑实测帮助读者挑选家居和户外商品','editor-tested home and outdoor product roundups','家居和户外商品实测合集']
];
const angles=[
  [/\b(?:compare|comparison|side.by.side)\b.{0,95}\b(?:yard|garden|bed|sizes?)\b|按.{0,12}(?:庭院|花园).{0,10}(?:对比|比较)/i,
    'help shoppers compare options for different yard sizes','帮助读者按不同庭院空间比较选项','size-based comparisons','按空间大小做对比的内容'],
  [/planting guides?|buying guides?|product reviews?|roundups?|选购指南|测评|评测/i,
    'give shoppers practical guidance when they’re choosing products','为正在挑选商品的读者提供实用建议','shopping guides','选购指南'],
  [/merchant director(?:y|ies)|shop directory|retailer discovery|商家目录/i,
    'help shoppers discover relevant stores through your merchant directory','通过商家目录帮助用户发现合适的店铺','merchant discovery listings','商家目录版位'],
  [/product discovery|shoppable|购物推荐|商品发现/i,
    'make relevant products easier to discover and shop through your content','通过可购物内容帮用户发现相关商品并下单','shoppable recommendations','可购物推荐'],
  [/automatically.{0,55}(?:affiliate links?|monetize product links)|turn.{0,45}product links.{0,50}affiliate|commerce content monetization|integration and one contract.{0,100}affiliate networks|premium publisher network/i,
    'connect merchants with multiple commerce publishers through one integration','通过一次接入让商家连接多个商业内容媒体','editorial shopping guides on your publisher network','旗下内容媒体的选购指南版位'],
  [/cashback|返现|返利/i,'bring shoppers back to participating stores with cashback offers','用返现优惠引导用户回到参与活动的店铺','cashback placements','返现版位'],
  [/coupons?|deals?|优惠券|折扣码|优惠页/i,'keep shopping offers easy to find through your deals content','通过优惠内容让用户方便地找到商品活动','deals placements','优惠版位'],
  [/community|forum|社群|论坛/i,'give readers a place to exchange practical advice in your community','为读者提供交流实用经验的社区','community features','社区专题']
];

export function partnershipFit(account,brand) {
  const sources=textSources(account);
  const material=sources.map(x=>x.text).join('\n');
  if(/\b(?:casino|gambling|pornography)\b|博彩|色情/i.test(material))return null;
  const category=String(brand.category||'');
  if(!/home|garden|DIY|furniture|家居|园艺|工具/i.test(category))return null;
  const preferred=account.methodProof?.source;
  const retailerEvidence=evidenceMatch(sources,/home depot.{0,45}(?:coupon|promo code)|(?:coupon|promo code).{0,45}home depot/i);
  if(retailerEvidence&&account.methodProof&&account.type==='Cashback'){
    return {practiceEn:'organize coupons and savings on dedicated retailer pages such as your Home Depot page',
      practiceZh:'通过 Home Depot 等商家专页归拢优惠和省钱信息',
      placementEn:'home-improvement retailer offer pages',placementZh:'家装商家优惠页',
      goodsEn:'selected garden tools and other home-improvement products',goodsZh:'精选园艺工具与其他家装商品',
      proof:account.methodProof,productProof:retailerEvidence};
  }
  const ordered=preferred?[...sources].sort((a,b)=>Number(sourceLabel(b)===preferred)-Number(sourceLabel(a)===preferred)):sources;
  const specific=specificAngles.map(angle=>({angle,method:evidenceMatch(sources,angle[0])})).filter(entry=>entry.method);
  const candidates=specific.length?specific:ordered.flatMap(source=>angles.map(angle=>({angle,method:evidenceMatch([source],angle[0])})));
  for(const {angle:[,practiceEn,practiceZh,placementEn,placementZh],method} of candidates){
    if(!method)continue;
    const product=offers.find(offer=>offer.signal.test(method.quote))||
      offers.find(offer=>offer.signal.test(material));
    if(!product&&!/home|garden|outdoor|家居|园艺/i.test(material))continue;
    const goods=product||{goods:'selected home and garden products',zh:'精选家居园艺商品'};
    const productSource=product?evidenceMatch(sources,product.signal):evidenceMatch(sources,/home|garden|outdoor|家居|园艺/i);
    return {practiceEn,practiceZh,placementEn,placementZh,goodsEn:goods.goods,goodsZh:goods.zh,proof:method,productProof:productSource};
  }
  return null;
}

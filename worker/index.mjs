// Publisher-specific documents supplement the general public website reader.
const klarna={
  name:'Klarna',
  awinAppWebId:'696205',
  pages:[
    {key:'affiliate',kind:'html',name:'Klarna 官网 · Affiliate Content',url:'https://www.klarna.com/international/enterprise/marketing-solutions/affiliate-content/'},
    {key:'account',kind:'pdf',name:'Klarna 美国站 Publisher ID 对照表',url:'https://owp.klarna.com/legacy/assets/sites/2/2022/06/28190055/KlarnaPIDs-US.pdf'},
    {key:'placements',kind:'pdf',name:'Klarna 官方 App 推广案例',url:'https://owp.klarna.com/legacy/assets/sites/2/2023/02/08193000/Signet-X-Klarna-Case-Study.pdf'}
  ]
};
// Verified extracts of the linked public documents, used when the publisher does not return a readable response.
const verifiedExtracts={
  account:{page:1,text:'Klarna Publisher IDs: US\nApp & Web   Browser Extension   Creator Platform\n696205   248741   115076'},
  placements:{page:2,text:'Deals (highlighting specific brand deals), and Collections (lists of products, brands, or other content native to the app).'}
};
const registry=new Map([['klarna.com',klarna],['www.klarna.com',klarna]]);
const sources=new Map(klarna.pages.map(source=>[source.key,source]));

function json(value,status=200) {
  return Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}

async function download(source) {
  try {
    const response=await fetch(source.url,{
      redirect:'manual',signal:AbortSignal.timeout(6500),
      headers:{Accept:source.kind==='pdf'?'application/pdf':'text/html'}
    });
    const type=response.headers.get('Content-Type')||'';
    if(!response.ok||!type.toLowerCase().includes(source.kind==='pdf'?'application/pdf':'text/html'))return json({unavailable:true},502);
    if(!response.body)return json({unavailable:true},502);
    const reader=response.body.getReader(), chunks=[];
    let bytes=0;
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>3*1024*1024){
        await reader.cancel();
        return json({unavailable:true},502);
      }
      chunks.push(value);
    }
    return new Response(new Blob(chunks),{headers:{'Content-Type':'application/octet-stream','Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
  }catch{return json({unavailable:true},502);}
}

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname==='/api/reply-assistant')return geminiReply(request,env);
    if(url.pathname==='/api/public-website'){
      if(request.method!=='GET')return json({error:'method'},405);
      return json(await readPublicWebsite(url.searchParams.get('website')||'',url.searchParams.get('evidencePage')||''));
    }
    if(url.pathname==='/api/site-evidence'){
      if(request.method!=='GET')return json({error:'method'},405);
      let target;
      try{target=new URL(url.searchParams.get('website')||'');}catch{return json({error:'invalid'},400);}
      if(!['https:','http:'].includes(target.protocol)||target.username||target.password||target.port)return json({error:'invalid'},400);
      const publisher=registry.get(target.hostname);
      return publisher?json({...publisher,pages:publisher.pages.map(page=>({...page,extract:verifiedExtracts[page.key]}))}):json({unsupported:true},404);
    }
    if(url.pathname.startsWith('/api/site-source/')){
      if(request.method!=='GET')return json({error:'method'},405);
      const source=sources.get(url.pathname.slice('/api/site-source/'.length));
      return source?download(source):json({error:'not found'},404);
    }
    return siteAsset(request,url);
  }
};

import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {join,resolve,extname} from 'node:path';
import {gzipSync} from 'node:zlib';

const input=resolve(process.argv[2]||'public');
const output=resolve(process.argv[3]||'dist');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.csv':'text/csv; charset=utf-8','.pdf':'application/pdf','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.svg':'image/svg+xml','.jpg':'image/jpeg','.gz':'application/gzip','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'};
async function collect(dir,prefix=''){
  const entries=await readdir(dir,{withFileTypes:true});
  const result={};
  for(const entry of entries){
    const rel=prefix+'/'+entry.name, path=join(dir,entry.name);
    if(entry.isDirectory()){
      if(!['server','.openai'].includes(entry.name))Object.assign(result,await collect(path,rel));
    }else if(entry.isFile()){
      const payload=gzipSync(await readFile(path)).toString('base64');
      result[rel]=[types[extname(entry.name)]||'application/octet-stream',payload];
    }
  }
  return result;
}
const handler=(await Promise.all(['public-pages.mjs','gemini-reply.mjs','index.mjs'].map(file=>readFile(new URL(file,import.meta.url),'utf8')))).join('\n');
const packed=JSON.stringify(await collect(input));
const runtime=`const siteFiles=${packed};
function siteAsset(request,url){
  if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});
  let path;
  try{path=decodeURIComponent(url.pathname);}catch{return new Response('Bad request',{status:400});}
  if(path==='/')path='/index.html';
  const asset=Object.hasOwn(siteFiles,path)?siteFiles[path]:siteFiles[path+'.html'];
  if(!asset)return new Response('Not found',{status:404});
  // The public URL persists across releases, so reload the app shell and code from the active deployment.
  const appTypes=['text/html','text/javascript','text/css'];
  const cacheControl=appTypes.includes(asset[0].split(';',1)[0])?'no-store':'public, max-age=90';
  const headers={'Content-Type':asset[0],'X-Content-Type-Options':'nosniff','Cache-Control':cacheControl};
  if(request.method==='HEAD')return new Response(null,{headers});
  const zipped=Uint8Array.from(atob(asset[1]),character=>character.charCodeAt(0));
  const stream=new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream,{headers});
}
`;
await mkdir(join(output,'server'),{recursive:true});
await writeFile(join(output,'server','index.js'),handler+'\n'+runtime);

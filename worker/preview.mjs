import {execFileSync} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import http from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {fileURLToPath,pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const output=await mkdtemp(join(tmpdir(),'bridgepilot-preview-'));
try {
  execFileSync(process.execPath,[join(root,'worker','build.mjs'),join(root,'public'),output],{cwd:root,stdio:'inherit'});
  const {default:worker}=await import(pathToFileURL(join(output,'server','index.js')));
  const server=http.createServer(async (request,response)=>{
    try {
      const result=await worker.fetch(new Request('http://127.0.0.1:'+port+request.url,{method:request.method,headers:request.headers,
        ...(['GET','HEAD'].includes(request.method)?{}:{body:Readable.toWeb(request),duplex:'half'})}),process.env);
      response.writeHead(result.status,Object.fromEntries(result.headers));
      if(result.body)Readable.fromWeb(result.body).on('error',()=>response.destroy()).pipe(response);
      else response.end();
    }catch(error){
      response.writeHead(500).end('Preview unavailable');
      console.error(error);
    }
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const {port}=server.address();
  console.log('http://127.0.0.1:'+port+'/#screen');
  await new Promise(resolve=>{
    for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(resolve));
  });
}finally{
  await rm(output,{recursive:true,force:true});
}

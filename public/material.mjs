import { materialFile } from './brand-assets.mjs?v=media-kits-v1';

const status=document.querySelector('#file-status');
try {
  const id=decodeURIComponent(location.hash.slice(1));
  const state=JSON.parse(localStorage.getItem('bridgepilot-us-demo-v1')||'{}');
  const kit=state.accounts?.flatMap(a=>a.kitFiles||[]).find(x=>x.id===id);
  const entry=state.materials?.find(x=>x.id===id)||kit;
  if(kit){
    const back=document.querySelector('#material-back');
    back.href='index.html#screen';
    back.textContent='返回联盟客筛选';
  }
  const file=entry&&await materialFile(id);
  if(!file)throw new Error('Missing file');
  const pdf=/\.pdf$/i.test(file.name)&&await file.slice(0,5).text()==='%PDF-';
  const image=['image/png','image/jpeg','image/webp','image/gif'].includes(entry.mediaType);
  const url=URL.createObjectURL(file.slice(0,file.size,pdf?'application/pdf':image?entry.mediaType:'application/octet-stream'));
  document.querySelector('#file-name').textContent=entry.name;
  status.textContent=file.name;
  const download=document.createElement('a');
  download.href=url;
  download.download=file.name;
  download.textContent='下载原文件';
  document.querySelector('#file-actions').append(download);
  if(pdf){
    const preview=document.createElement('iframe');
    preview.className='material-preview';
    preview.title='PDF 预览';
    preview.src=url;
    document.querySelector('#file-preview').append(preview);
  }
  if(image){
    const preview=document.createElement('img');
    preview.className='material-image';
    preview.alt=entry.name;
    preview.src=url;
    document.querySelector('#file-preview').append(preview);
  }
  addEventListener('pagehide',event=>{if(!event.persisted)URL.revokeObjectURL(url);});
} catch { status.textContent='当前浏览器中找不到该素材。请从上传该文件的浏览器打开。'; }

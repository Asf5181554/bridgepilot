export const mediaKitFilesColumn='Media Kit 文件名';
export const mediaKitAccept='.pdf,.png,.jpg,.jpeg,.webp,.gif';
const maxSize=20*1024*1024;
const nameKey=name=>name.trim().normalize('NFC').toLowerCase();
const fileKey=file=>JSON.stringify([nameKey(file.name),file.size,file.lastModified]);
export const mediaNames=value=>[...new Set(String(value||'').split('|').map(name=>name.trim()).filter(Boolean))];

export function mergeMediaFiles(previous,selected) {
  const files=new Map(previous.map(file=>[fileKey(file),file]));
  for(const file of selected)files.set(fileKey(file),file);
  return [...files.values()];
}

export async function validateMediaFiles(files) {
  const signatures={
    pdf:['application/pdf',bytes=>[0x25,0x50,0x44,0x46,0x2d].every((value,index)=>bytes[index]===value)],
    png:['image/png',bytes=>[0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a].every((value,index)=>bytes[index]===value)],
    jpg:['image/jpeg',bytes=>bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff],
    gif:['image/gif',bytes=>['GIF87a','GIF89a'].includes(new TextDecoder().decode(bytes.slice(0,6)))],
    webp:['image/webp',bytes=>new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&
      new TextDecoder().decode(bytes.slice(8,12))==='WEBP']
  };
  const validated=[];
  for(const file of files){
    const name=file.name;
    const ext=name.split('.').at(-1).toLowerCase().replace(/^jpeg$/,'jpg');
    const signature=Object.hasOwn(signatures,ext)?signatures[ext]:null;
    if(!signature||!file.size||file.size>maxSize)throw new Error(`「${name}」请选择 20 MB 以内的 PDF、PNG、JPG、WebP 或 GIF。`);
    const bytes=new Uint8Array(await file.slice(0,12).arrayBuffer());
    if(!signature[1](bytes))throw new Error(`「${name}」的内容与文件格式不符，请检查后重试。`);
    validated.push({file,type:signature[0]});
  }
  return validated;
}

export function mediaImportAssignment(rows,shared,perRow) {
  const byName=new Map();
  const used=new Set();
  for(const file of shared){
    const name=nameKey(file.name);
    if(!byName.has(name))byName.set(name,[]);
    byName.get(name).push(file);
  }
  const plans=rows.filter(row=>row.account).map(row=>{
    const explicit=perRow.get(row.account.key)||[];
    const match=[],issues=[];
    for(const name of row.mediaNames||[]){
      if(explicit.some(file=>nameKey(file.name)===nameKey(name)))continue;
      const options=byName.get(nameKey(name))||[];
      if(options.length===1){
        match.push(options[0]);
        used.add(fileKey(options[0]));
      }else issues.push(options.length?`有同名附件「${name}」，请在此行选择。`:`缺少「${name}」。`);
    }
    explicit.forEach(file=>used.add(fileKey(file)));
    return {key:row.account.key,files:mergeMediaFiles(match,explicit),issues};
  });
  return {plans,unmatched:shared.filter(file=>!used.has(fileKey(file)))};
}

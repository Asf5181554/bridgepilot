import {usMailCopy} from './us-mail-copy.mjs?v=six-fixes-v1';
import {outreachCopy,otherCopy} from './default-copy.mjs?v=six-fixes-v1';
export const templateKinds = {
  invitation:'邀请邮件', activation:'激活邮件',
  welcome:'欢迎邮件', discount:'折扣码更新', campaign:'营销活动同步', custom:'自定义邮件'
};

const standardText = {
  title:'{{发送标题}}', subjectZh:'{{中文标题}}',
  body:'{{称呼}}\n\n{{开头}}\n\n{{正文}}\n\n{{签名}}',
  zh:'{{中文称呼}}\n\n{{中文开头}}\n\n{{中文正文}}\n\n{{中文签名}}'
};
const outreachKinds=['invitation','activation'];
const shortChannels={mail:'邮件',awin:'站内信',form:'表单'};
const templates=Object.entries(templateKinds).filter(([kind])=>!outreachKinds.includes(kind))
  .map(([kind,name])=>({id:kind,kind,channel:'mail',name,...standardText,...otherCopy[kind]}))
  .concat(outreachKinds.flatMap(kind=>Object.entries(shortChannels).map(([channel,label])=>{
    const purpose=kind==='invitation'?'邀请':'激活';
    return {id:channel==='mail'?kind:kind+'-'+channel,kind,channel,name:purpose+label+'模板',...(channel==='mail'?usMailCopy(kind):outreachCopy(kind,channel))};
  }))).concat({id:'invitation-unknown',kind:'invitation',channel:'mail',name:'邀请邮件模板（Awin 账号未知）',...usMailCopy('invitation',true)});

export const templateSlots=templates.map(({id,kind,channel,name})=>({id,kind,channel,name}));
export function templatesFor(state) {
  const overrides=state.writingTemplates||{};
  const builtIn=templates.map(t=>{
    const prior=state.templateChoices?.[t.kind];
    const saved=overrides[t.id]||(t.channel==='mail'&&t.id===t.kind&&prior!=='invitation-unknown'&&overrides[prior]?.kind===t.kind?overrides[prior]:null);
    return {...t,...saved,id:t.id,kind:t.kind,channel:t.channel,name:t.name,slot:t.id};
  });
  return [...builtIn,...Object.values(overrides).filter(item=>item.customTemplate&&templateSlots.some(slot=>slot.id===item.slot))];
}
export function chosenTemplate(state,kind,channel='mail',account,selected='') {
  const slot=kind==='invitation'&&channel==='mail'&&account&&!account.id?'invitation-unknown':channel==='mail'?kind:kind+'-'+channel;
  const choices=templatesFor(state).filter(item=>item.slot===slot);
  return choices.find(item=>item.id===selected)||choices.find(item=>item.id===state.templateDefaults?.[slot])||choices.find(item=>item.id===slot);
}
export function applyTemplate(template,draft,account) {
  if(!template)return draft;
  const parts=text=>{
    const lines=text.trim().split(/\n{2,}/);
    const greeting=lines.shift()||'';
    const closing=lines.pop()||'';
    const intro=lines.shift()||'';
    return [greeting,intro,lines.join('\n\n'),closing];
  };
  const enParts=parts(draft.body),zhParts=parts(draft.zh);
  const values=Object.fromEntries(['称呼','开头','正文','签名'].map((key,i)=>[key,enParts[i]]));
  ['中文称呼','中文开头','中文正文','中文签名'].forEach((key,i)=>{values[key]=zhParts[i];});
  Object.assign(values,{
    发送标题:draft.subject,中文标题:draft.subjectZh,联盟客名称:account.name,品牌名:'NORDHAUS',
    CampaignID:account.id,对方诉求:draft.request||'',邮件用途:draft.customLabel||'',...draft.sections
  });
  const resources=new Set(['品牌主页','畅销品页','素材页','折扣码页']);
  const fill=(pattern,chinese=false)=>pattern.replace(/{{\s*([^{}]+?)\s*}}/g,(match,key)=>
    resources.has(key)&&!values[key]?(chinese?'待补充':'Pending'):values[key]??match)
    .replace(/\n{3,}/g,'\n\n').trim();
  return {...draft,subject:draft.hasSubject===false?'':fill(template.title),subjectZh:draft.hasSubject===false?'':fill(template.subjectZh,true),
    body:fill(template.body),zh:fill(template.zh,true),templateName:template.name,edited:false};
}

// Word DOCX stores the main document as an XML entry in a ZIP container.
export async function readWordTemplate(file) {
  if(!/\.docx$/i.test(file.name)||!file.size||file.size>8*1024*1024)throw new Error('请选择 8 MB 以内的 Word（.docx）文件。');
  const bytes=await file.arrayBuffer(), view=new DataView(bytes);
  let end=-1;
  for(let p=view.byteLength-22;p>=Math.max(0,view.byteLength-65557);p--){
    if(view.getUint32(p,true)===0x06054b50&&p+22+view.getUint16(p+20,true)===view.byteLength){end=p;break;}
  }
  if(end<0)throw new Error('文件无法读取，请用 Word 另存为 .docx。');
  let cursor=view.getUint32(end+16,true);
  const text=new TextDecoder();
  const entries=view.getUint16(end+10,true);
  for(let i=0;i<entries&&cursor+46<=end;i++){
    if(view.getUint32(cursor,true)!==0x02014b50)break;
    const length=view.getUint16(cursor+28,true);
    if(text.decode(bytes.slice(cursor+46,cursor+46+length))==='word/document.xml'){
      const zipSize=view.getUint32(cursor+20,true),xmlSize=view.getUint32(cursor+24,true);
      const offset=view.getUint32(cursor+42,true),method=view.getUint16(cursor+10,true);
      if(xmlSize>2*1024*1024||offset+30>cursor||view.getUint32(offset,true)!==0x04034b50)break;
      const start=offset+30+view.getUint16(offset+26,true)+view.getUint16(offset+28,true);
      if(start+zipSize>cursor||![0,8].includes(method))break;
      let xmlBytes=bytes.slice(start,start+zipSize);
      if(method===8){
        const reader=new Blob([xmlBytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        const chunks=[];
        let total=0;
        try {
          for(;;){
            const {done,value}=await reader.read();
            if(done)break;
            total+=value.byteLength;
            if(total>2*1024*1024)throw new Error('Word 正文过长。');
            chunks.push(value);
          }
          xmlBytes=await new Blob(chunks).arrayBuffer();
        } finally {await reader.cancel();}
      }
      const xml=new DOMParser().parseFromString(text.decode(xmlBytes),'application/xml');
      const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      const lines=Array.from(xml.getElementsByTagNameNS(ns,'p'),p=>Array.from(p.getElementsByTagNameNS(ns,'t'),n=>n.textContent).join(''));
      const body=lines.join('\n').trim();
      if(body)return body;
      break;
    }
    cursor+=46+length+view.getUint16(cursor+30,true)+view.getUint16(cursor+32,true);
  }
  throw new Error('没有读到 Word 正文，请检查文件或直接粘贴模板。');
}

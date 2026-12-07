import {readMediaEvidence} from './evidence.mjs?v=awin-outreach-v3';
import {categories} from './brand-assets.mjs';
import {projectStatus,types} from './screening.mjs';

export const awinImageAccept='.png,.jpg,.jpeg,.webp,.gif';
const words=String.raw`United States(?: of America)?|United Kingdom|Canada|Australia|Austria|Belgium|Czech Republic|Denmark|Finland|France|Germany|Greece|Hungary|Ireland|Italy|Netherlands|Norway|Poland|Portugal|Romania|Slovakia|Spain|Sweden|Switzerland|Mexico|Brazil|Japan|China|India|New Zealand|Singapore|United Arab Emirates|South Africa|South Korea|Taiwan|Hong Kong`;
const markets=new RegExp('\\b(?:'+words+')\\b','gi');
const additionalTags=['Direct Linking','Mobile Search','Mobile Traffic','Retargeting (Display)','Lead Generation (Email)','Communities & User-Generated Content','Media Content','Newsletters'];
const additionalSectors=['Credit Cards','Insurance','Savings & Investments','Loans','Mortgages','Personal Banking','Property','Business Services (B2B)'];
const typeMap=[
  ['Shopping Directory','Social Shopping'],['Editorial Content','Content & Influencer'],['Social Content','Content & Influencer'],['Content','Content & Influencer'],
  ['Ad Networks','Display & Media'],['Sub Networks','Sub Networks'],['Cashback','Cashback'],['Discount Code','Coupon & Deal'],
  ['Loyalty','Cashback'],['Coupon Code','Coupon & Deal'],['Comparison Engine','Comparison Shopping'],['Search','Search'],['Display','Display & Media'],
  ...types.map(type=>[type,type])
];
const sectionHeader=/^(?:About|Countries|Sectors|Promotional Types|Promotional Spaces|Media|Performance)(?:\s*[ⓘi!])?$/i;
const clean=value=>String(value||'').replace(/\s+/g,' ').trim();
const normalized=value=>clean(value).toLowerCase();
const unique=list=>[...new Set(list.filter(Boolean))];
const idPattern=/\b(?:publisher\s+id|campaign\s+id|id)\s*[:#]\s*(\d{3,12})\b/i;
const neighborhoodStatus=/\b(active partnership|partnership ended|not joined|application pending|application rejected?|invite sent|waiting for response|invitation (?:rejected|declined)|invited|joined)\b/i;
const countryName=name=>/^united states/i.test(name)?'United States of America':name;
const escPattern=text=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const hasTerm=(text,term)=>new RegExp('(?:^|[^a-z])'+escPattern(term)+'(?=$|[^a-z])','i').test(text);

function headingBox(lines,label) {
  const tokens=label.toLowerCase().split(' ');
  for(const line of lines){
    const words=line.words||[];
    const index=words.findIndex((word,i)=>tokens.every((token,j)=>normalized(words[i+j]?.text)===token));
    if(index>=0)return words[index].box;
    if(normalized(line.text)===label.toLowerCase())return line.box;
  }
  return null;
}
function wordsWithin(line,left,right){
  const words=(line.words||[]).filter(word=>word.box.x0>=left&&word.box.x0<right);
  return line.words?.length?words.map(word=>word.text).join(' '):
    line.box.x0>=left&&line.box.x0<right?line.text:'';
}
function area(lines,label) {
  const start=headingBox(lines,label);
  if(!start)return '';
  const headers=['About','Countries','Sectors','Promotional Types','Promotional Spaces','Media','Performance']
    .filter(header=>header!==label).map(header=>headingBox(lines,header)).filter(Boolean);
  const right=headers.filter(box=>box.x0>start.x0+80&&Math.abs(box.y0-start.y0)<65).sort((a,b)=>a.x0-b.x0)[0];
  const bottom=headers.filter(box=>Math.abs(box.x0-start.x0)<115&&box.y0>start.y0+30).sort((a,b)=>a.y0-b.y0)[0];
  return lines.filter(line=>line.box.y0>start.y0+10&&line.box.y0<(bottom?.y0??start.y0+530))
    .map(line=>wordsWithin(line,start.x0-38,right?.x0??start.x0+850)).filter(Boolean).join('\n');
}
function section(text,label) {
  const lines=text.split('\n');
  const index=lines.findIndex(line=>normalized(line)===label.toLowerCase());
  if(index<0)return '';
  const ending=lines.findIndex((line,i)=>i>index&&sectionHeader.test(clean(line)));
  return lines.slice(index+1,ending<0?undefined:ending).join('\n');
}
function urlIn(text) {
  for(const match of text.matchAll(/(?:https?:\/\/|www\.)[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s]*)?/gi)){
    const value=match[0].replace(/[.,);\]}]+$/,'');
    try{return new URL(/^www\./i.test(value)?'https://'+value:value).href;}catch{}
  }
  return '';
}

export function parseAwinScreenshot(source,file) {
  const text=source?.text||'';
  const lines=(source?.lines||[]).filter(line=>line.box&&clean(line.text));
  const idLine=lines.find(line=>idPattern.test(line.text));
  const recognized=unique([...text.matchAll(new RegExp(idPattern.source,'gi'))].map(match=>match[1]));
  const id=recognized.length===1?recognized[0]:'';
  const plain=text.split('\n').map(clean).filter(Boolean);
  const idIndex=plain.findIndex(line=>idPattern.test(line));
  const prior=idLine?lines.filter(line=>line.box.y1<=idLine.box.y0&&idLine.box.y0-line.box.y1<92)
    .sort((a,b)=>b.box.y1-a.box.y1).map(line=>wordsWithin(line,idLine.box.x0-170,idLine.box.x0+270)).find(Boolean):plain[idIndex-1];
  const name=id&&prior&&!sectionHeader.test(prior)&&!/[|@]|https?:|[!?]$/.test(prior)&&prior.length<100?clean(prior):'';
  const profile=clean(area(lines,'About')||section(text,'About')).split(/\bShow (?:less|more)\b/i)[0].slice(0,2600);
  const places=area(lines,'Promotional Spaces')||section(text,'Promotional Spaces');
  const tagArea=area(lines,'Promotional Types')||section(text,'Promotional Types');
  const identity=lines.length&&idLine?lines.filter(line=>line.box.x0<idLine.box.x0+100&&line.box.y0>=idLine.box.y0&&
    line.box.y0<idLine.box.y0+460).map(line=>wordsWithin(line,0,idLine.box.x0+390)).join('\n'):plain.slice(Math.max(0,idIndex),Math.max(0,idIndex)+14).join('\n');
  const tagText=tagArea||identity;
  const labels=unique([...typeMap.map(([tag])=>tag),...additionalTags].filter(tag=>hasTerm(tagText,tag)))
    .filter(tag=>!['Content','Display'].includes(tag)||tag==='Content'&&/(?:Shopping Directory|United States of America)\s+Content\b/i.test(tagText)||hasTerm(tagText.split('\n').filter(line=>normalized(line)===normalized(tag)).join('\n'),tag));
  const normalizedTypes=unique(typeMap.filter(([tag])=>labels.includes(tag)).map(([,type])=>type));
  const countryText=area(lines,'Countries')||section(text,'Countries')||identity;
  const sectorsText=area(lines,'Sectors')||section(text,'Sectors')||places||area(lines,'Performance');
  const countries=unique((countryText.match(markets)||[]).map(countryName));
  const sectors=[...categories,...additionalSectors].filter(value=>hasTerm(sectorsText,value));
  const statusText=identity.match(neighborhoodStatus)?.[0]||text.match(/\b(?:Active Partnership|Partnership Ended|Application Pending|Application Rejected)\b/i)?.[0]||'';
  const status=normalized(statusText)==='active partnership'?'已加入':statusText?projectStatus(statusText):'待核实';
  const filename=file.name;
  const hierarchy=(file.webkitRelativePath||'').split('/');
  const folder=hierarchy.slice(1,-1).join('/');
  const folderHint=hierarchy.slice(0,-1).join('/');
  return {id,name,website:urlIn(places)||urlIn(text),profile,labels,types:normalizedTypes,countries,sectors,status,statusText,filename,folder,folderHint,
    issue:recognized.length>1?'截图内读到多个 Campaign ID':!text?'未读到文字':'',file};
}

export async function readAwinScreens(files,progress) {
  const {sources}=await readMediaEvidence(files.map((entry,id)=>({id,name:entry.file.name,mediaType:entry.type})),
    id=>files[id]?.file,progress,{layout:true});
  const byId=new Map(sources.map(source=>[source.id,source]));
  return files.map((entry,id)=>parseAwinScreenshot(byId.get(id),entry.file));
}

export function screenEvidence(screens) {
  return screens.map(screen=>({name:'Awin 截图 · '+screen.filename,text:[
    screen.countries.length?'Countries: '+screen.countries.join(', '):'',
    screen.sectors.length?'Sectors: '+screen.sectors.join(', '):'',
    screen.labels.length?'Promotional Types: '+screen.labels.join(', '):'',
    screen.profile
  ].filter(Boolean).join('\n').slice(0,3700)}));
}

export function assignAwinScreens(screens,knownIds,manual={}) {
  const ids=new Set([...knownIds,...screens.map(screen=>screen.id).filter(Boolean)]);
  const folderIds=new Map();
  for(const screen of screens){
    if(!screen.folder||!screen.id)continue;
    if(!folderIds.has(screen.folder))folderIds.set(screen.folder,new Set());
    folderIds.get(screen.folder).add(screen.id);
  }
  const byId=new Map(),pending=[];
  screens.forEach((screen,index)=>{
    if(manual[index]==='skip')return;
    const hints=unique(((screen.folderHint||screen.folder)+'/'+screen.filename).match(/\d{3,12}/g)||[]).filter(id=>ids.has(id));
    const relatives=[...(folderIds.get(screen.folder)||[])];
    const strong=screen.issue?'':screen.id||(hints.length===1?hints[0]:!hints.length&&screen.folder&&relatives.length===1?relatives[0]:'');
    const target=manual[index]||strong;
    if(!target||!ids.has(target)){pending.push({index,screen});return;}
    if(!byId.has(target))byId.set(target,[]);
    byId.get(target).push(screen);
  });
  return {byId,pending};
}

export function mergeAwinScreens(screens) {
  const one=key=>unique(screens.map(screen=>screen[key]))[0]||'';
  const statuses=unique(screens.map(screen=>screen.statusText));
  const normalizedStatuses=unique(screens.map(screen=>screen.status).filter(status=>status!=='待核实'));
  return {name:one('name'),website:one('website'),profile:one('profile'),types:unique(screens.flatMap(screen=>screen.types)),
    labels:unique(screens.flatMap(screen=>screen.labels)),countries:unique(screens.flatMap(screen=>screen.countries)),
    sectors:unique(screens.flatMap(screen=>screen.sectors)),statusText:statuses.join(' / '),
    status:normalizedStatuses.length===1?normalizedStatuses[0]:'待核实',statusConflict:normalizedStatuses.length>1,
    evidence:screenEvidence(screens)};
}

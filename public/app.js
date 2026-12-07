import {brandIdentity} from './brand-identity.mjs?v=six-fixes-v1';
import {isInitialOutreach,makeOutreachMail,translateOutreachDraft} from './outreach-ai.mjs?v=six-fixes-v1';
import {awinImageAccept,readAwinScreens,assignAwinScreens,mergeAwinScreens} from './awin-screens.mjs?v=writer-ai-v1';
import {readOfficialSite,siteReadLabel,websiteAccountFacts} from './site-evidence.mjs?v=writer-ai-v1';
import {readMediaEvidence,partnershipFit} from './evidence.mjs?v=writer-ai-v1';
import {mediaKitAccept,mediaImportAssignment,mergeMediaFiles,validateMediaFiles} from './media-kits.mjs';
import {templatesFor,templateSlots,chosenTemplate,applyTemplate,readWordTemplate} from './writing.mjs?v=six-fixes-v1';
import {assetFields, categories, promotionGroups, defaultPromotions, ruleList, presetBlocks, setupAssets, assetStatus, assetRecord, assetKey, webLink, couponDemoUrl, bestSellerFiles, materialFile, writeMaterialFiles} from './brand-assets.mjs?v=writer-ai-v1';
import {candidateHeaders, statusOptions, stopReasons, candidateRow, planImport, planPartnerships, projectStatus, writingStage} from './screening.mjs?v=writer-ai-v1';
import {PROJECT, DEMO_DATE, types, channels, purposes, messagesFor, appendSampleScan, seed, addHomeSamples, addWorkbenchSamples, pauseFollowUp, assess, newest, nextStep, usableAssets, buildDraft, advice, recordSentReply, counts, accountProgress, followUpQueue, outreachDue, homeCategories, todayProspectKeys, manualStages} from './model.mjs?v=six-fixes-v1';

const routes={home:'首页',screen:'联盟客筛选',outreach:'写信台',ledger:'跟进总表',inbox:'回信简报',brand:'品牌资产与规则'};
const key='bridgepilot-us-demo-v1';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pill=(label,kind='neutral')=>`<span class="pill ${kind}">${esc(label)}</span>`;
const btn=(label,action,data='',style='secondary')=>`<button type="button" class="${style}" data-action="${action}" data-value="${esc(data)}">${esc(label)}</button>`;
const head=(title,desc,actions='')=>`<div class="head"><div><h1>${title}</h1><p>${desc}</p></div><div class="actions">${actions}</div></div>`;
const select=(options,current)=>Object.entries(options).map(([v,label])=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(label)}</option>`).join('');
const tabs=(options,current,action)=>`<div class="tabs" role="tablist">${Object.entries(options).map(([v,label])=>`<button type="button" class="tab" role="tab" aria-selected="${v===current}" data-action="${action}" data-value="${esc(v)}">${esc(label)}</button>`).join('')}</div>`;
function table(headers,rows,empty='暂无记录') {
  return `<div class="table"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')||`<tr><td class="empty" colspan="${headers.length}">${empty}</td></tr>`}</tbody></table></div>`;
}
const listPages={ledger:1,reply:1,inbox:1};
const listPageSize=10;

function pagedTable(scope,headers,entries,renderRow,empty) {
  const totalPages=Math.max(1,Math.ceil(entries.length/listPageSize));
  const page=listPages[scope]=Math.min(listPages[scope],totalPages);
  const start=(page-1)*listPageSize;
  const window=entries.slice(start,start+listPageSize);
  const pageButton=(label,target,{disabled=false,current=false}={})=>
    `<button type="button" class="${current?'primary':'secondary'}" data-action="list-page" data-value="${scope}:${target}"${current?' aria-current="page"':''}${disabled?' disabled':''}>${label}</button>`;
  const numbers=Array.from({length:totalPages},(_,index)=>index+1).map(number=>pageButton(number,number,{current:number===page})).join('');
  return `<div data-paged-list="${scope}">${table(headers,window.map(renderRow),empty)}
    ${entries.length?`<nav class="list-pagination" aria-label="列表分页">
      <small>第 ${start+1}–${start+window.length} 条，共 ${entries.length} 条 · 第 ${page} / ${totalPages} 页</small>
      ${totalPages>1?`<div class="actions">${pageButton('上一页',page-1,{disabled:page===1})}${numbers}${pageButton('下一页',page+1,{disabled:page===totalPages})}</div>`:''}
    </nav>`:''}</div>`;
}

function loadState() {
  try {const stored=localStorage.getItem(key); if(stored) return addWorkbenchSamples(addHomeSamples(JSON.parse(stored)));}
  catch { /* A fresh demo is available when local storage is blocked. */ }
  return seed();
}
let state=setupAssets(loadState());
let brandTab='coupons', editAsset='', brandPlan=[], editingCandidate='';
const resourceLink=(url,label,download=false)=>url?`<a href="${esc(url)}" ${download?'download':'target="_blank" rel="noopener noreferrer"'}>${esc(label)}</a>`:'';

let route=Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'home';
let selected=state.accounts[0].key, detail='', filter='全部', adding=false, purpose='activation', channel='mail';
let ledgerFilter='全部', ledgerQuery='', ledgerKey='', followUpDate='';
let screenMode="pending", uploadPlan=[], decisionKeys=[], decisionMode="", decisionFromBatch=false;
const checkedKeys=new Set();
let websiteOpen=false,websiteBusy=false,websiteWriting=false,websiteResult=null,websiteDraft=null;
const screeningNow=new Map();
let sharedKitFiles=[], mediaBusy=false;
const rowKitFiles=new Map();
let singleScreens=[], awinBatch=null, awinBusy=false;

let pauseItemId='', homeFilter='all', fromHomeMail=false, followingUp=false, followRecord=false;
let mailId='', inboxFilter='all', savedBudgetMsg='', date=DEMO_DATE, version='A', asset='', preview=null;
let timer;
const account=()=>state.accounts.find(a=>a.key===selected)||state.accounts[0];
const draftKey=()=>JSON.stringify([account().key,purpose,channel,date,version,asset,...(followingUp?[true]:[])]);
const draft=()=>{
  const candidate=state.drafts[draftKey()];
  const revision=state.brand.copyRevision||0;
  return candidate&&(candidate.copyRevision??0)===revision&&(candidate.profileRevision??0)===(account().profileRevision||0)?candidate:undefined;
};
const currentMail=()=>messagesFor(state).find(m=>m.id===mailId);
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{notify('浏览器存储不可用，当前更改保留在此页面。');}}
function notify(msg){const node=$('#notice');node.textContent=msg;node.hidden=false;clearTimeout(timer);timer=setTimeout(()=>node.hidden=true,3700);}
function go(page){route=page; history.replaceState(null,'','#'+page+(page==='outreach'&&batchId?'/batch/'+batchId:''));render();window.scrollTo(0,0);}

function home() {
  const workDate = state.workDate || DEMO_DATE;
  const queue = followUpQueue(state).filter(item => !item.date || item.date <= workDate);
  const visible = homeFilter === 'all' ? queue : queue.filter(item => item.category === homeFilter);
  const scanTime = state.lastScanAt && new Date(state.lastScanAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const descriptions={
    reply:'已收到需要处理的来信，例如索要素材、询问合作规则或提出报价。',
    progress:'已明确下一步，今天需要核实交付、确认排期、检查上线或复盘。',
    prospect:'已列入今日触达计划，仍需筛选、准备邀请或激活文案，或完成首次触达。',
    overdue:'已发出邀请信或激活信，到了跟进日，仍未收到实质回复。'
  };
  const filters=Object.fromEntries(Object.entries(homeCategories).map(([key,label])=>[key,`${label} (${key==='all'?queue.length:queue.filter(item=>item.category===key).length})`]));
  return `<header class="home-head"><div><h1>每日工作台</h1><p class="muted">NORDHAUS</p></div></header>
  <div class="workbench-summary" aria-label="今日待办概览">${Object.entries(descriptions).map(([category,description])=>`
    <div class="summary-card ${homeFilter===category?'active':''}"><button class="summary-select" data-action="summary-filter" data-value="${category}" aria-pressed="${homeFilter===category}">
      <span>${homeCategories[category]}</span><strong>${queue.filter(item=>item.category===category).length}</strong></button>
      <div class="summary-help"><button type="button" aria-label="${homeCategories[category]}的含义" aria-describedby="hint-${category}">ⓘ</button><span role="tooltip" id="hint-${category}">${description}</span></div></div>`).join('')}</div>
  <section class="panel home-queue" id="home-queue" tabindex="-1">
    <div class="row queue-head"><h2>今日需跟进联盟客 <small>${queue.length} 项</small></h2>${btn('扫描示例回信','scan')}</div>
    <div class="home-tabs">${tabs(filters,homeFilter,'home-filter')}</div>
    ${visible.length?`<ol class="queue-items">${visible.map(homeTask).join('')}</ol>`:'<p class="home-empty muted">当前没有需要处理的事项。</p>'}
  </section>
  <div class="workbench-bottom">
    <section class="panel scan-card"><h2>回信扫描</h2><p>示例邮箱 · 手动扫描</p><p>${scanTime?`最近扫描 ${esc(scanTime)}（北京时间）`:'已预载示例回信'}</p><small>当前载入 ${messagesFor(state).length} 封 · ${queue.filter(item=>item.category==='reply').length} 项待处理</small></section>
    <section class="panel rule-card"><h2>处理规则</h2><ul><li>核对邮件与关联账号后再更新总表。</li><li>商务条件和合作状态由你确认。</li><li>对外邮件由你发送。</li></ul></section>
  </div>
  ${pauseDialog(workDate)}`;
}
function homeTask(item) {
  const publisher = state.accounts.find(a => a.key === item.keys[0]);
  const message = item.message;
  const progress = publisher && accountProgress(state,publisher);
  const last = progress?.followUpLog || progress?.lastContact;
  let update = progress?.summary || item.title;
  let suggestion = progress?.next || item.title;
  if (message) {
    update = `${message.at} ${message.kind === '退信'?'退信':'回复'} · ${message.summary}`;
    suggestion = advice(message,state.brand.budget).text;
  } else if (item.category === 'overdue') {
    update = `${last?.date||'待补日期'} 已发${purposes[last?.purpose]||'触达'} · 已等 ${item.waitDays??0} 天，尚无实质回复`;
    suggestion = item.switchChannel?'已等待至少 5 天，可考虑改用 Awin 站内信或已核实的商务表单。':'查看上次触达，考虑沿原邮件线程跟进。';
  } else if (item.category === 'prospect') {
    update = publisher?.reason || `Awin ${publisher?.status||'未知'}，待核实市场与版位。`;
    suggestion = /写/.test(item.title)?`按模板${item.title}，带入已核实的品类与版位。`:'核实美国站受众与版位，再按合作状态选择邀请或激活模板。';
  }
  const badge = item.category==='progress'?item.kind:message?.tags?.[0] || item.kind;
  const partnerIds = item.keys.map(key=>state.accounts.find(a=>a.key===key)?.id).filter(Boolean).join('、');
  return `<li class="queue-item"${publisher?.sampleScanBatch?` data-sample-id="${esc(publisher.id)}"`:''}><div class="queue-text">
    <div class="queue-publisher"><strong>${esc(publisher?.name||'待匹配')}</strong>${pill(badge,item.category==='overdue'?'warn':'neutral')}${publisher?.sampleScanBatch?pill('示例'):''}</div>
    <p class="task-meta">${esc(publisher?.type||'类型待核实')} · ${partnerIds?`Campaign ID ${esc(partnerIds)}`:'Campaign ID 待补'}</p>
    <p>${esc(update)}</p>
    <p class="task-advice">建议：${esc(suggestion)}</p>
    </div><div class="queue-actions">${btn('跟进处理',item.action,item.value,'primary')}${btn('暂不跟进','open-pause',item.id)}</div></li>`;
}
const partnershipLabels=Object.fromEntries(statusOptions.map(value=>[value,value]));
const typeLabels=Object.fromEntries(types.map(value=>[value,value]));
const projectLabel=account=>projectStatus(account.status==='Awin 邀请待处理'?'Invited':account.status);
const alreadyTracked=account=>Boolean(newest(state,account.key)||state.progress?.[account.key]||
  state.tasks.some(task=>task.keys.includes(account.key))||Object.values(state.reviews).some(review=>review.keys.includes(account.key)));

function candidateQueue() {
  return state.accounts.filter(a=>!a.sampleScanBatch&&!a.screenDecision&&!alreadyTracked(a))
    .sort((a,b)=>(b.count??-1)-(a.count??-1));
}
function visibleCandidates() {
  return candidateQueue().filter(a=>filter==='全部'||(a.score==='暂不触达'?'建议停止触达':a.score)===filter);
}
function lastStoppedBatch() {
  const id=state.lastCandidateStopBatch;
  return id?state.accounts.filter(a=>a.screenDecision==='stop'&&a.candidateStopBatch===id):[];
}
function restoreCandidates(accounts) {
  for(const account of accounts){
    delete account.screenDecision;
    delete account.decisionReason;
    delete account.decisionDate;
    delete account.candidateStopBatch;
  }
  screenMode='pending';filter='全部';detail='';
  save();render();
}
function screen() {
  const candidates=visibleCandidates();
  const selectedCount=candidates.filter(a=>checkedKeys.has(a.key)).length;
  const stoppedCount=lastStoppedBatch().length;
  const records=screenMode==='history'?state.accounts.filter(a=>a.screenDecision):candidates;
  const rows=records.map(a=>`<tr>
    ${screenMode==='pending'?`<td><input type="checkbox" data-candidate="${esc(a.key)}" aria-label="选择 ${esc(a.name)}" ${checkedKeys.has(a.key)?'checked':''}></td>`:''}
    <td>${btn(a.name,'detail',a.key,'plain')}<small>Campaign ID ${esc(a.id)}</small></td>
    <td>${esc(a.type)}</td><td>${pill(projectLabel(a))}</td>
    <td>${pill(screenMode==='history'?(a.screenDecision==='continue'?'已确认跟进':'已停止触达'):a.score,a.score==='建议触达'?'':'neutral')}
    <small>${esc(a.decisionReason||a.reason||'等待筛选')}</small>${a.checkedAt?`<small>已筛选 · ${esc(a.checkedAt)}</small>`:''}${screenMode==='history'?`<small>${esc(a.decisionDate)}</small>`:''}</td>
    <td><div class="actions">${btn('编辑资料','edit-candidate',a.key,'plain')}${screenMode==='pending'?(screeningNow.has(a.key)?'<span role="status">正在核查资料…</span>':btn(a.checkedAt?'重新筛选':'开始筛选','screen-one',a.key,'plain'))+btn('继续触达','ask-continue',a.key,'primary')+btn('停止触达','ask-stop',a.key):
      (a.screenDecision==='stop'?btn('恢复候选','screen-restore',a.key):btn('打开跟进记录','work-record',a.key))}</div></td></tr>`);
  const a=state.accounts.find(account=>account.key===detail);
  return head('联盟客筛选','根据导入资料核对市场、品类和推广方式，再决定是否触达。',
    btn('官网快筛','website-panel','','primary')+btn('单条添加','import-panel','single')+btn('批量导入','import-panel','csv')+btn('导入 Awin 合作名单','import-panel','awin')+btn('试用资料筛选','evidence-sample'))+
    (websiteOpen?websiteScreenPanel():'')+(adding?candidateImport():'')+
    tabs({pending:'待筛选队列',history:'筛选历史'},screenMode,'screen-mode')+
    `<div class="status-box actions"><button type="button" class="secondary" data-action="screen-undo-stop" aria-describedby="screen-undo-status" ${stoppedCount?'':'disabled'}>撤销本批操作</button>
      <span id="screen-undo-status" role="status" class="muted">${stoppedCount?`最近一批停止触达 · ${stoppedCount} 家可恢复`:'确认批量停止触达后可撤销'}</span></div>`+
    (screenMode==='pending'?tabs(Object.fromEntries(['全部','待筛选','建议触达','待核实','建议停止触达'].map(label=>[label,label==='建议停止触达'?'不建议触达':label])),filter,'filter')+
      `<div class="selection-bar actions"><label class="check"><input id="select-screen" type="checkbox" ${candidates.length&&selectedCount===candidates.length?'checked':''}>全选当前结果</label><span class="muted">已选 ${selectedCount} 项</span>${btn('批量筛选','screen-batch','','primary')}${selectedCount?btn('批量继续触达','ask-continue')+btn('批量停止触达','ask-stop'):''}</div>`:'')+
    `<div class="screen-grid ${a?'with-detail':''}">${table([...(screenMode==='pending'?['选择']:[]),'联盟客','主类型','Awin 项目状态','建议与依据','操作'],rows,'当前没有候选记录。')}${a?candidateDetail(a):''}</div>`+
    (decisionMode?screenDecisionDialog():'');
}
function mediaInput(label,name,extra='') {
  return `<label>${esc(label)}<input type="file" name="${esc(name)}" accept="${mediaKitAccept}" multiple ${extra}></label>`;
}
function mediaList(account) {
  const link=safeLink(account.kit,'打开 Media Kit 链接');
  const items=(account.kitFiles||[]).map(file=>`<li><a href="material.html#${encodeURIComponent(file.id)}" target="_blank" rel="noopener">${esc(file.name)}</a> <small>${Math.ceil(file.size/1024)} KB</small></li>`);
  return (link?`<p>${link}</p>`:'')+(items.length?`<ul class="kit-list">${items.join('')}</ul>`:link?'':'<p class="muted">暂无资料</p>');
}
function batchMediaPreview() {
  const {plans,unmatched}=mediaImportAssignment(uploadPlan,sharedKitFiles,rowKitFiles);
  const byKey=new Map(plans.map(plan=>[plan.key,plan]));
  return (unmatched.length?`<p class="status-box warn">${unmatched.length} 个已选文件未匹配。可使用对应行的「添加附件」指定归属。</p>`:'')+
    table(['记录','处理结果','Media Kit 附件'],uploadPlan.map(row=>{
      const kit=byKey.get(row.account?.key);
      return `<tr><td>${esc(row.name)}${row.account?`<small>Campaign ID ${esc(row.account.id)}</small>`:''}</td><td>${esc(row.result)}</td><td>
        ${kit?(kit.files.length?`<ul class="kit-list">${kit.files.map(file=>`<li>${esc(file.name)}</li>`).join('')}</ul>`:'')+
          kit.issues.map(issue=>`<small class="overdue">${esc(issue)}</small>`).join('')+
          mediaInput('添加附件','row-files',`data-kit-row="${esc(kit.key)}" aria-label="为 ${esc(row.name)} 添加附件"`):'—'}</td></tr>`;
    }))+(plans.length?`<div class="actions">${mediaInput('补选批次附件','more-kit', 'id="batch-kit-extra"')}<button type="button" class="primary" data-action="import-commit" ${plans.some(kit=>kit.issues.length)?'disabled':''}>确认导入</button></div>`:'');
}
function resetMediaSelection() {
  sharedKitFiles=[];
  rowKitFiles.clear();
}
const selectedMedia=values=>values.getAll('kit-files').filter(file=>typeof file?.name==='string'&&file.name);
const mediaMetadata=({id,file,type})=>({id,name:file.name,size:file.size,mediaType:type});
async function mediaEntries(files) {
  return (await validateMediaFiles(files)).map(entry=>({...entry,id:crypto.randomUUID()}));
}
async function saveCandidateMedia(entries,update) {
  await writeMaterialFiles(entries);
  const latest=state.accounts;
  try{
    state.accounts=update(latest);
    localStorage.setItem(key,JSON.stringify(state));
  }catch(error){
    state.accounts=latest;
    await writeMaterialFiles(entries,true).catch(()=>{});
    throw error;
  }
}

function screenshotPicker(name,folder=false) {
  return `<label>${folder?'上传 Awin 截图文件夹':'上传 Awin 截图（自动识别，可多选）'}<input type="file" name="${name}" ${folder?'webkitdirectory directory':'accept="'+awinImageAccept+'"'} multiple></label>`;
}
const readScreens=async(files,progress)=>{
  const images=[...new Map(files.filter(file=>/\.(png|jpe?g|webp|gif)$/i.test(file.name))
    .map(file=>[(file.webkitRelativePath||file.name)+'|'+file.size+'|'+file.lastModified,file])).values()];
  if(!images.length)throw new Error('请选择 PNG、JPG、WebP 或 GIF 截图。');
  return readAwinScreens(await validateMediaFiles(images),progress);
};
function screenshotSummary(merged) {
  return [merged.countries.length&&'市场 '+merged.countries.join('、'),merged.sectors.length&&'品类 '+merged.sectors.join('、'),
    merged.labels.length&&'Awin 原始标签 '+merged.labels.join('、'),merged.statusText&&'截图状态 '+merged.statusText].filter(Boolean).join(' · ');
}
function batchScreenshotPreview() {
  if(!awinBatch)return '';
  const {screens,records,manual}=awinBatch;
  const idFor=batchIdFor;
  const {byId,pending}=assignAwinScreens(screens,records.map(idFor).filter(id=>/^\d+$/.test(id)),manual);
  const ids=[...new Set([...records.map(idFor),...byId.keys()].filter(id=>/^\d+$/.test(id)))];
  const choices=Object.fromEntries(ids.map(id=>[id,id]));
  return `<form id="confirm-awin-batch" class="stack"><h3>核对截图和候选信息</h3>
    ${screens.length?table(['截图','归属'],screens.map((shot,index)=>{
      const match=[...byId].find(([,items])=>items.includes(shot))?.[0]||'';
      return `<tr><td>${esc(shot.filename)} <a href="${esc(screenshotPreviewUrl(shot.file))}" target="_blank" rel="noopener">查看原图</a><small>${esc(shot.issue||shot.folder||'')}</small></td><td><select aria-label="截图归属 ${esc(shot.filename)}" data-awin-match="${index}">${select({'':'待确认',...choices,skip:'本次跳过'},manual[index]||match)}</select></td></tr>`;
    })):''}
    ${pending.length?`<p class="status-box warn">${pending.length} 张截图待确认，可选择对应 Campaign ID，或本次跳过。</p>`:''}
    ${table(['Campaign ID','联盟客名称','推广网站','Awin 项目状态','截图提取'],ids.map(id=>{
      const record=records.find(row=>idFor(row)===id)||{};
      const merged=mergeAwinScreens(byId.get(id)||[]);
      const keep=awinBatch.edits[id]||{};
      const extracted=extractedFields(merged);
      const existing=candidateByPublisherId(id);
      return `<tr><td>${esc(id)}${existing?'<small>已有记录，将补充资料</small>':''}</td>
        <td><input aria-label="联盟客名称 ${id}" name="name-${id}" value="${esc(keep.name??(existing?.manualProfile?.name??(record['联盟客名称']||record.company||merged.name||existing?.name||'')))}" required></td>
        <td><input aria-label="推广网站 ${id}" name="website-${id}" type="url" value="${esc(keep.website??(existing?.manualProfile?.website??(record['推广网站']||record.website||merged.website||existing?.website||'')))}"></td>
        <td><select aria-label="Awin 项目状态 ${id}" name="status-${id}">${select(partnershipLabels,keep.status??existing?.manualProfile?.status??batchStatus(record,merged,existing))}</select></td>
        <td>${Object.entries(screenshotFields).map(([label,field])=>`<label>${label}<input name="${field}-${id}" value="${esc(keep[field]??(record[label]||extracted[field]||existing?.awinFields?.[field]||''))}"></label>`).join('')}
        ${(merged.statusConflict||!!(record['Awin 项目状态']||record.status)&&merged.status!=='待核实'&&projectStatus(record['Awin 项目状态']||record.status)!==merged.status)?'<small class="overdue">资料中的项目状态冲突，请核实。</small>':''}<small>${esc(screenshotSummary(merged)||'')}</small></td></tr>`;
    }),'没有可导入的 Campaign ID。')}
    ${ids.length?'<p class="muted">请核对识别结果，特别是截图是否属于当前 Awin 项目；资料缺失的字段可以补填。</p><button class="primary">确认并开始筛选</button>':''}</form>`;
}
const screenshotPreviews=new WeakMap();
function screenshotPreviewUrl(file) {
  if(!screenshotPreviews.has(file))screenshotPreviews.set(file,URL.createObjectURL(file));
  return screenshotPreviews.get(file);
}
const screenshotFields={'主推市场':'markets','主营品类':'sectors','主要推广方式':'promotions'};
const extractedFields=merged=>({markets:merged.countries.join(' | '),sectors:merged.sectors.join(' | '),promotions:merged.labels.join(' | ')});
function batchStatus(record,merged,existing){
  const csvStatus=record['Awin 项目状态']||record.status;
  const read=projectStatus(csvStatus||merged.status);
  if(merged.statusConflict||csvStatus&&merged.status!=='待核实'&&read!==merged.status)return '待核实';
  return csvStatus||merged.statusText?read:projectStatus(existing?.status);
}
const batchIdFor=row=>String(row['Campaign ID']||row.publisherId||row['Publisher ID']||'').trim();
function attachAwinData(account,merged,saved=[]) {
  return {...account,awinTypes:account.awinTypes?.length?account.awinTypes:merged.types,type:account.type&&account.type!=='待核实'?account.type:merged.types[0]||'待核实',
    awinScreenshotEvidence:[...new Map([...(account.awinScreenshotEvidence||[]),...merged.evidence].map(item=>[item.name+'|'+item.text,item])).values()],
    awinScreenshotFiles:[...(account.awinScreenshotFiles||[]),...saved.map(mediaMetadata)],
    awinScreenshotMeta:{countries:merged.countries,sectors:merged.sectors,labels:merged.labels,statusText:merged.statusText}};
}
async function screenImported(keys){
  let done=0;
  for(const key of keys){
    const item=state.accounts.find(account=>account.key===key);
    if(!item||route!=='screen')continue;
    detail=key;
    try{if(await applyAssessment(item))done++;}catch{/* Remaining rows can still be screened. */}
  }
  notify(`已筛选 ${done} / ${keys.length} 家`);
}
function candidateImport() {
  const close=btn('收起','import-panel','','plain');
  if(adding==='single')return `<section class="panel import-box"><div class="row"><h2>单条添加</h2>${close}</div>
    <form id="add-account" class="stack"><div class="actions">${screenshotPicker('awin-single')}</div><div class="actions" id="awin-single-files"></div><p id="awin-single-summary" role="status"></p><div class="field-grid">
      <label>Campaign ID<input name="Campaign ID" inputmode="numeric" pattern="[0-9]+" required></label>
      <label>联盟客名称<input name="联盟客名称" required></label>
      <label>Awin 类型<select name="Awin 类型" multiple size="4">${select(typeLabels,'')}</select><small>可多选</small></label>
      <label>Awin 项目状态<select name="Awin 项目状态">${select(partnershipLabels,'待核实')}</select></label>
      ${Object.keys(screenshotFields).map(label=>`<label>${label}（选填）<input name="${label}"></label>`).join('')}
      <label>推广网站（选填）<input name="推广网站" type="url"></label>
      <label>Media Kit 链接（选填）<input name="Media Kit" type="url"></label>
    </div><div class="kit-upload">${mediaInput('Media Kit 附件（选填，可多选）','kit-files')}
      <small>支持 PDF、PNG、JPG、WebP、GIF。每个文件最多 20 MB。</small> <a href="sample-media-kit.pdf" download>下载虚构 Media Kit 样例</a></div><label>联盟客简介（选填）<textarea name="联盟客简介"></textarea></label><button class="primary">确认并开始筛选</button></form></section>`;
  const partnership=adding==='awin';
  return `<section class="panel import-box"><div class="row"><h2>${partnership?'导入 Awin 合作名单':'批量导入联盟客'}</h2>${close}</div>
    <p class="muted">${partnership?'可直接上传 Awin Publisher Management 导出的 currentAffiliates CSV。按 publisherId 匹配当前项目内的 Campaign ID，更新合作状态和加入日期。未匹配或未出现在导出中的账号保留原记录。':'每行一个账号。Awin 多标签用 | 分隔，填写「Media Kit 文件名」可自动匹配同时选择的附件，多个文件名用 | 分隔。也可以预览后逐行添加附件。'}</p>
    <div class="actions"><a download href="${partnership?'Awin合作名单模板.csv':'候选导入模板.csv'}">下载${partnership?' Awin 合作名单':' CSV'}模板</a>${partnership?'<a download href="Awin合作名单示例.csv">下载示例 CSV</a>':''}</div>
    <form id="screen-upload"><label>CSV 文件${partnership?'':'（选填）'}<input name="file" type="file" accept=".csv,text/csv" ${partnership?'required':''}></label>
      ${partnership?'':`<div class="actions">${screenshotPicker('awin-many')}${screenshotPicker('awin-folder',true)}</div>`}
      ${partnership?'':mediaInput('Media Kit 附件（选填，可多选）','kit-files')}
      <button class="secondary">预览导入</button></form>
    <div id="awin-batch-preview">${batchScreenshotPreview()}</div>
    ${uploadPlan.length?partnership?table(['记录','处理结果'],uploadPlan.map(row=>`<tr><td>${esc(row.name)}</td><td>${esc(row.result)}</td></tr>`))+
      (uploadPlan.some(row=>row.account)?btn('确认导入','import-commit','','primary'):''):batchMediaPreview():''}
    </section>`;
}
function evidenceOrigin(proof) {
  return proof.url?safeLink(proof.url,proof.source):esc(proof.source);
}
function websiteScreenPanel() {
  const result=websiteResult;
  const draft=websiteDraft;
  return `<section class="panel stack import-box" aria-label="官网快筛"><div class="row"><h2>官网快筛</h2>${btn('收起','website-panel','','plain')}</div>
    <form id="website-screen" class="stack">
      <label>联盟客官网<input name="website" type="url" placeholder="https://www.klarna.com" value="${esc(result?.website||'')}" required></label>
      <label>同站版位或商务页面（选填）<input name="evidencePage" type="url" value="${esc(result?.evidencePage||'')}"></label>
      <label>联盟客名称（选填）<input name="publisherName" value="${esc(result?.publisherName||'')}"></label>
      <label>Campaign ID（选填）<input name="publisherId" inputmode="numeric" pattern="[0-9]*" value="${esc(result?.enteredId||'')}"></label>
      <label>Awin 项目状态<select name="projectStatus">${select(partnershipLabels,result?.projectStatus||'待核实')}</select></label>
      <label>Awin 简介（选填）<textarea name="profile">${esc(result?.profile||'')}</textarea></label>
      <label>其他已核实的推广资料（选填）<textarea name="manualEvidence">${esc(result?.manualEvidence||'')}</textarea></label>
      <label>推广资料出处（选填）<input name="manualSource" type="url" value="${esc(result?.manualSource||'')}"></label>
      <label>Media Kit（选填，可多选）<input name="kitFiles" type="file" accept="${esc(mediaKitAccept)}" multiple></label>
      <p class="muted">优先读公开官网，再用 Media Kit 和 Awin 简介补足证据。项目状态按你在 Awin 核实的结果填写。</p>
      <button class="primary" ${websiteBusy?'disabled':''}>${websiteBusy?'正在读取官网资料…':'开始官网快筛'}</button>
    </form>
    ${result?`<section class="stack" aria-label="官网筛选结果"><h3>${esc(result.name)} · 官网筛选结果</h3>
      <p role="status">${pill(result.score==='建议停止触达'?'不建议触达':result.score)} ${esc(result.reason)}</p>
      ${websiteReadSummary(result.official)}
      ${result.facts?.type?`<p>Awin Publisher ID ${esc(result.facts.id||result.enteredId||'待核实')} · ${esc(result.facts.channel||result.facts.type)} · 项目状态 ${esc(result.projectStatus)}</p>`:''}
      ${proofList(result.proof)}
      ${publicContacts(result.official?.contacts)}
      ${result.fit&&result.score==='建议触达'&&!websiteWriting?'<div class="actions">'+btn('继续触达','website-continue','','primary')+'</div>':''}
      ${result.fit&&result.projectStatus==='已邀请 · 待回应'?'<p class="muted">已在 Awin 邀请。可留存证据，按现有邀请跟进。</p>':''}
      ${websiteWriting?'<p role="status">正在根据出处生成英文稿并翻译…</p>':''}
      ${draft?`<article class="panel stack" aria-label="官网取证邮件草稿"><h3>${draft.purpose==='activation'?'激活信草稿':'邀请信草稿'}</h3>
        ${outreachDraftStatus(draft)}${fitEvidence(draft.fitBasis)}<div class="split"><div><h4>英文发送稿</h4><strong>${esc(draft.subject)}</strong><div class="quote" lang="en">${esc(draft.body)}</div>
        <div class="actions">${btn('复制主题','copy-text',draft.subject)}${btn('复制英文正文','copy-text',draft.body)}</div></div>
        <div><h4>中文核对稿</h4><strong>${esc(draft.subjectZh)}</strong><div class="quote">${esc(draft.zh)}</div></div></div></article>`:''}
    </section>`:''}</section>`;
}
function publicContacts(contacts=[]) {
  return `<section class="stack"><h4>官网公开联系方式</h4>${contacts.length?contacts.map(item=>{
    const label=item.kind==='email'?item.value:item.label;
    const contact=item.kind==='email'?`<a href="mailto:${esc(item.value)}">${esc(label)}</a>`:safeLink(item.value,label);
    return `<div>${contact} <small>${item.kind==='email'&&item.role==='business'?'商务邮箱':item.kind==='email'?'公开邮箱，用途待核实':item.kind==='form'?'联系表单':'联系入口'} · ${safeLink(item.source,'来源')}</small></div>`;
  }).join(''):'<p class="muted">本次读取范围内未找到公开邮箱或合作入口。</p>'}</section>`;
}
function outcome(account,official){
  const input={...account,websiteEvidence:official?.sources||[]};
  const assessed=assess(input,state.brand);
  const verified=official&&websiteAccountFacts(input.id,official,state.brand);
  const approved=verified&&assessed.score!=='建议停止触达';
  const decision=approved?{...assessed,...verified,type:input.manualType||verified.type}:assessed;
  return {...decision,partnershipFit:decision.score==='建议触达'?(decision.partnershipFit||partnershipFit({...input,type:decision.type,methodProof:decision.proof?.find(([label])=>label==='实际推广方式')?.[1]},state.brand)):null};
}
function proofList(proof=[]) {
  return `<dl class="evidence-facts">${proof.map(([label,item])=>`<dt>${esc(label)}</dt><dd>${item?`<small>${evidenceOrigin(item)}</small><p>${esc(item.quote)}</p>`:'<span class="muted">暂无直接证据</span>'}</dd>`).join('')}</dl>`;
}
function websiteReadSummary(official) {
  if(!official)return '';
  return `<p class="muted">${esc(siteReadLabel[official.status])}${official.status==='read'?` · ${esc(official.count)} 份来源`:''}</p>
    ${official.cached?`<small>本次有 ${esc(official.cached)} 份来源使用已核验的官方资料摘录。</small>`:''}
    ${official.missed?.length?`<small>未能读取：${esc(official.missed.join('、'))}</small>`:''}`;
}
function fitEvidence(fit) {
  return fit?`<div class="status-box"><strong>个性化依据</strong><p>${esc(fit.practiceZh)}，可探讨在${esc(fit.placementZh)}推荐${esc(fit.goodsZh)}。</p><small>${evidenceOrigin(fit.proof)} · ${esc(fit.proof.quote)}</small>${fit.productProof&&fit.productProof.quote!==fit.proof.quote?`<small>${esc(fit.productProof.source)} · ${esc(fit.productProof.quote)}</small>`:''}</div>`:'';
}
function screeningReport(a) {
  const running=screeningNow.get(a.key);
  if(running)return `<p class="status-box" id="screen-progress" role="status">${esc(running)}</p>`;
  if(!a.checkedAt)return '';
  return `<section class="stack" aria-label="筛选报告"><h3>筛选报告 · 规则核查</h3>
    <p>${pill(a.score==='建议停止触达'?'不建议触达':a.score)} ${esc(a.reason)}</p>
    <p class="muted">本次读取 ${a.evidenceCount||0} 段资料${a.website&&!a.officialSite?.status&&/^https?:/i.test(a.website)?' · 官网 URL 待人工查阅':''}</p>
    ${(a.fileReadResults||[]).map(item=>`<p><small>${esc(item.name)} · 读取 ${item.read} 页／张${item.failed?' · '+item.failed+' 处未读到文字':''}${item.skipped?' · '+item.skipped+' 页超出本次读取范围':''}</small></p>`).join('')}
    ${websiteReadSummary(a.officialSite)}
    ${proofList(a.proof)}
    ${publicContacts(a.websiteContacts)}
    ${fitEvidence(a.partnershipFit)}
  </section>`;
}
function candidateEditor(a) {
  const input=(field,label,type='text',required=false)=>
    `<label>${label}<input name="${field}" type="${type}" value="${esc(a[field])}" ${required?'required':''}></label>`;
  return `<form id="candidate-edit" class="subtle stack">
    <h3>编辑联盟客资料</h3><input type="hidden" name="key" value="${esc(a.key)}">
    ${input('name','联盟客名称','text',true)}${input('id','Campaign ID')}
    <label>推广类型<select name="type">${select({'待核实':'待核实',...typeLabels},a.type)}</select></label>
    <label>Awin 项目状态<select name="status">${select(partnershipLabels,projectLabel(a))}</select></label>
    ${input('website','推广网站','url')}${input('email','商务邮箱','email')}${input('awinUrl','站内信入口','url')}${input('formUrl','商务表单','url')}
    <div class="actions"><button class="primary">保存资料</button>${btn('取消','cancel-candidate-edit')}</div>
  </form>`;
}
const candidateByPublisherId=id=>state.accounts.find(a=>a.id===id)||
  state.accounts.find(a=>a.originalAwinId===id);

function candidateDetail(a) {
  const evidence=a.evidence||(!/^https?:/i.test(a.website||'')?a.website:'')||'';
  return `<aside class="panel detail stack" aria-label="联盟客证据"><div class="row"><h2>${esc(a.name)}</h2>${btn('收起','close-detail','','plain')}</div>
    ${editingCandidate===a.key?candidateEditor(a):''}
    <p>Awin 原始类型 · ${esc((a.awinTypes||[a.type]).join('、'))}</p><p>${esc(a.typeReason||'完成筛选后显示主类型依据。')}</p>
    ${a.awinScreenshotMeta?`<p><strong>Awin 截图</strong> · ${esc(screenshotSummary(a.awinScreenshotMeta))}</p><small>请对照原图核对名称、Campaign ID 和项目状态。</small>${(a.awinScreenshotFiles||[]).map(file=>`<a href="material.html#${encodeURIComponent(file.id)}" target="_blank" rel="noopener">${esc(file.name)}</a>`).join('')}`:''}
    <h3>联盟客简介</h3><p class="quote">${esc(a.profile||'暂无简介')}</p>
    <p>推广网站 · ${safeLink(a.website,'查看推广网站')||esc(a.website||'暂无推广网站')}</p><section class="stack"><h3>Media Kit</h3>${mediaList(a)}
    <form id="candidate-media"><input type="hidden" name="accountKey" value="${esc(a.key)}">${mediaInput('补充附件','kit-files')}<button class="secondary">保存附件</button></form></section>
     ${screeningReport(a)}
    ${a.screenDecision?'':`<form id="evidence" class="stack"><label>补充核查证据<textarea name="evidence">${esc(evidence)}</textarea></label><button class="secondary">保存并重新筛选</button></form>
    <form id="override" class="stack"><label>修正主类型<select name="type">${select({'':'沿用系统建议',...typeLabels},a.manualType||'')}</select></label>
    <label>修正筛选结论<select name="score">${select({'':'沿用系统建议','建议触达':'建议触达','待核实':'待核实','建议停止触达':'建议停止触达'},a.manualScore||'')}</select></label><label>判断依据<input name="reason" value="${esc(a.manualReason||'')}"></label><button class="secondary">保存人工判断</button></form>`}
  </aside>`;
}
function safeLink(value,label) {
  if(!/^https?:\/\//i.test(value||''))return '';
  return `<a href="${esc(value)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}
function screenDecisionDialog() {
  const list=state.accounts.filter(a=>decisionKeys.includes(a.key));
  const stop=decisionMode==='stop';
  return `<dialog id="screen-decision" aria-labelledby="screen-decision-title"><form id="screen-decision-form" class="stack">
    <h2 id="screen-decision-title">${stop?'停止触达':'继续触达'} · ${list.length} 家</h2>
    ${stop?`<label>排除原因<select name="reason">${select(Object.fromEntries(stopReasons.map(value=>[value,value])),list[0]?.reasonGroup||'其他')}</select></label><label>补充备注<input name="note"></label>`:
    table(['联盟客','总表与写信台'],list.map(a=>`<tr><td>${esc(a.name)}</td><td>${esc(writingStage(a))}</td></tr>`))}
    <div class="actions"><button class="primary">${stop?'确认停止触达':'确认继续触达'}</button>${btn('取消','screen-cancel')}</div>
   </form></dialog>`;
}
function ledger() {
  const today=state.workDate||DEMO_DATE;
  const filters=['全部','等待回复','超期跟进','洽谈中','待我确认'];
  const entries=state.accounts.map(a=>({a,p:accountProgress(state,a)})).filter(({a,p})=>
    a.sampleScanBatch||a.screenDecision==='continue'||alreadyTracked(a)||p.pause||a.joinedDate&&a.screenDecision!=='stop');
  const filtered=entries.filter(({a,p})=>{
    const isOverdue=p.date&&p.date<today&&p.stage!=='暂不合作';
    const matchesFilter=ledgerFilter==='全部'||(ledgerFilter==='超期跟进'?isOverdue:ledgerFilter==='待我确认'?p.stage==='待我确认'||p.task:p.stage===ledgerFilter);
    return matchesFilter&&[a.name,a.id,a.type,a.email].some(value=>value?.toLowerCase().includes(ledgerQuery.toLowerCase()));
  }).sort((left,right)=>(right.a.sampleScanBatch||0)-(left.a.sampleScanBatch||0)||(left.p.date||'9999').localeCompare(right.p.date||'9999'));
  const renderRow=({a,p})=>
    `<tr${a.sampleScanBatch?` data-sample-id="${esc(a.id)}"`:''}><td>${btn(a.name,'open-ledger-row',a.key,'plain')}<small>${esc(a.id||'ID 待补')} · ${esc(a.type)}${a.sampleScanBatch?' · 示例':''}</small></td><td>${pill(projectLabel(a))}</td><td>${pill(p.completedRound?'本轮触达完成 · 待回复':p.stage,p.reply?'':'neutral')}</td><td>${esc(p.summary||'—')}<small>${esc(p.conditions)}</small>${simulationMarks(a)}</td><td>${contactsCell(a)}</td><td>${recentContact(a,p.lastContact,p.sampleReply)}</td><td>${esc(p.next)}<small class="${p.date&&p.date<today?'overdue':''}">${esc(p.date||'待安排')}</small></td></tr>`;
  const a=state.accounts.find(item=>item.key===ledgerKey);
  const list=pagedTable('ledger',['联盟客','Awin 状态','合作阶段','进展与条件','联盟客联系方式','最近联系','下一步'],filtered,renderRow,'当前视图暂无联盟客。');
  return head('跟进总表','查看最近联系、当前合作阶段和下一次跟进。')+
    `<form id="ledger-search" class="ledger-search"><label>搜索联盟客<input name="query" type="search" placeholder="名称、Campaign ID、类型或邮箱" value="${esc(ledgerQuery)}"></label><button class="secondary">搜索</button>${ledgerQuery?btn('清空','clear-search'):''}</form>`+
    tabs(Object.fromEntries(filters.map(value=>[value,value])),ledgerFilter,'ledger-filter')+
    (a?`<div class="cols ledger-cols">${list}${progressDetail(a)}</div>`:list);
}
function contactsCell(account) {
  return `<small>邮箱 · ${account.email?`<a href="mailto:${esc(account.email)}">${esc(account.email)}</a>`:'待补'}</small>
    <small>${safeLink(account.awinUrl,'打开 Awin 站内信')||'站内信入口待补'}</small>
    <small>${safeLink(account.formUrl,'打开商务表单')||(account.noForm?'暂无表单':'表单待核实')}</small>
    ${(account.websiteContacts||[]).filter(item=>item.kind==='link'&&item.value!==account.formUrl).slice(0,2).map(item=>`<small>${safeLink(item.value,item.role==='business'?'商务联系入口':'公开联系入口')}${item.role==='business'?'':' · 用途待核实'}</small>`).join('')}`;
}
function recentContact(account,last,sampleReply) {
  if(sampleReply&&(!last||last.date<sampleReply.date))return `<time class="contact-date">${esc(sampleReply.date)}</time><small>邮件 · 联盟客来信</small>`;
  if(!last){
    const scheduled=state.logs.find(log=>log.key===account.key&&log.status==='模拟已预约');
    return scheduled?`<time>${esc(scheduled.date)}</time><small>邮件已预约 · ${esc(purposes[scheduled.purpose])}</small>`:'—';
  }
  const labels=[...new Set(state.logs.filter(log=>log.key===account.key&&['模拟已触达','已发送'].includes(log.status)&&log.purpose===last.purpose&&
    (last.round?log.round===last.round:log.date===last.date)).map(log=>simulationChannels[log.channel]))];
  return `<time class="contact-date">${esc(last.date)}</time><small>${esc((labels.length?labels:[simulationChannels[last.channel]]).join(' + '))} · ${esc(last.customLabel||purposes[last.purpose])}</small>`;
}
function progressDetail(a) {
  const current=accountProgress(state,a);
  const note=state.progress?.[a.key];
  const logs=state.logs.filter(l=>l.key===a.key);
  const reviews=messagesFor(state).filter(m=>m.id===current.sampleReply?.id||state.reviews[m.id]?.keys.includes(a.key));
  const tasks=state.tasks.filter(t=>t.keys.includes(a.key));
  const last=current.followUpLog;
  const followChannelOptions = (last && followRecord) ? Object.entries(channels).filter(([key])=>
    key==='awin'?a.id:key==='mail'?a.email:a.form) : [];
  const followPanel = last&&followRecord?`<section class="status-box stack"><h3>上次触达 · ${esc(last.date)}</h3><p>${esc(channels[last.channel])} · ${esc(last.customLabel||purposes[last.purpose])}</p><div class="quote" lang="en">${esc(last.subject)}
${esc(last.body)}</div>
    <div class="actions">${followChannelOptions.map(([key,label])=>btn(`用${label}跟进`,'prepare-follow-up',key)).join('')}</div>
    <details class="space"><summary>记录其他渠道回复</summary><form class="stack" id="channel-reply"><label>回复渠道<select name="channel"><option value="awin">Awin 站内信</option><option value="form">官网商务表单</option></select></label>
    <label>回复摘要<input name="summary" required></label><button class="secondary">保存回复记录</button></form></details></section>`:'';
  return `<aside class="panel detail stack" aria-label="合作进展"><div class="row"><h2>${esc(a.name)}</h2>${btn('收起','close-record','','plain')}</div>
    <div class="actions">${pill(a.status)}${pill(current.stage)}</div>
    ${followPanel}<form id="progress-form" class="stack"><label>合作阶段<select name="stage">${select({'':'根据触达与回信推断',...Object.fromEntries(manualStages.map(value=>[value,value]))},note?.stage||'')}</select></label>
    <label>最新进展<textarea name="summary" rows="2">${esc(note?.summary||'')}</textarea></label><label>我方条件或待核实报价<input name="conditions" value="${esc(note?.conditions||'')}" placeholder="${esc(current.conditions||'例如：待核实版位发布时间')}"></label>
    <label>下一步动作<input name="next" value="${esc(note?.next||'')}" placeholder="例如：确认版位的上线时间"></label><label>下次跟进日<input name="date" type="date" value="${esc(note?.date||current.date)}"></label><button class="primary">更新联盟客状态</button></form>
    <details class="subtle"><summary>编辑联盟客联系方式</summary><form class="stack" id="contact-form">
    <label>商务邮箱<input type="email" name="email" value="${esc(a.email||'')}"></label>
    <label>Awin 站内信链接<input type="url" name="awinUrl" value="${esc(a.awinUrl||'')}"></label>
    <label>商务表单链接<input type="url" name="formUrl" value="${esc(a.formUrl||'')}"></label>
    <label class="check"><input type="checkbox" name="noForm" ${a.noForm?'checked':''}>已核实无商务表单</label>
    <button class="secondary">保存联系方式</button></form></details>
    <h3>待办</h3>${tasks.map(t=>`<div class="subtle">${esc(t.title)}<small>${t.keys.length>1?'共享待办 · ':''}${t.done?'已完成':esc(t.date)}</small>${!t.done?btn('标记完成','finish-task',t.id,'plain'):''}</div>`).join('')||'<p class="muted">暂无商务待办</p>'}
    ${a.kit||a.kitFiles?.length?`<h3>Media Kit</h3>${mediaList(a)}`:''}
    ${simulationMarks(a)?`<div><h3>模拟触达记录</h3>${simulationMarks(a)}</div>`:''}
    <h3>往来记录</h3>${reviews.map(m=>`<div>${btn('查看回信','work-mail',m.id,'plain')}<small>${esc(m.subject)}</small></div>`).join('')}
    ${logs.map(l=>`<details class="subtle"><summary>${esc([l.date,purposes[l.purpose],simulationChannels[l.channel],l.status].join(' · '))}</summary><div class="quote">${esc(l.subject)}\n${esc(l.body)}${l.asset?'\n活动：'+esc(l.asset):''}</div></details>`).join('')}${!logs.length&&!reviews.length?'<p class="muted">暂无往来记录</p>':''}</aside>`;
}
const writerTabs={outreach:'邀请 / 激活信撰写',reply:'联盟客回复邮件撰写',other:'其他邮件'};
const otherKinds={welcome:'欢迎邮件',discount:'折扣码更新',campaign:'营销活动同步',custom:'自由撰写'};
const appOrigin=()=>location.origin+location.pathname.replace(/\/[^/]*$/,'').replace(/\/$/,'');
const currentBrand=()=>brandIdentity(state.brand,appOrigin());
let writerMode='outreach', legacyWriter=false, returnWriterMode='outreach', templateEdit='', otherKind='welcome';
let replyId='', batchId=/^#outreach\/batch\/([a-z0-9-]+)$/i.exec(location.hash)?.[1]||'';
let selectedBatchAccount='', editingOutput='', calledTemplate='';
if(batchId) route='outreach';

const storedBatch=()=>state.writingBatches?.find(batch=>batch.id===batchId);
const replyDraftFor=id=>state.replyDrafts?.[id];
function activeMailPause(id) {
  const pause=state.pausedItems?.[id];
  return pause&&(!pause.resumeDate||pause.resumeDate>(state.workDate||DEMO_DATE))?pause:null;
}
function pauseDialog(workDate) {
  return `<dialog id="pause-dialog" aria-labelledby="pause-title"><form id="pause-form" class="stack"><h2 id="pause-title">暂不跟进</h2><p id="pause-context"></p>
    <label>原因<select name="reason"><option value="budget">报价超预算，暂缓本次提案</option><option value="later">对方希望之后再谈</option><option value="declined">对方拒绝或本次合作结束</option></select></label>
    <label>补充说明（可选）<input name="note" maxlength="200"></label>
    <label id="resume-label">恢复跟进日<input type="date" name="resume" min="${esc(outreachDue(workDate,1))}"></label>
    <p class="muted">暂缓可约定恢复日期。处理结果会同步到跟进总表。</p><div class="actions"><button type="submit" class="primary">确认暂不跟进</button>${btn('取消','cancel-pause')}</div></form></dialog>`;
}
const replyWork=new Map();
const replyErrors=new Map();
const replyAiErrors={
  missing_key:'AI 尚未配置。当前可查看规则建议并手动写稿。',
  quota:'Gemini 当前额度或调用频率受限，请稍后重试。',
  provider_access:'Gemini 未接受当前配置，请检查密钥和模型权限。',
  timeout:'等待 Gemini 超时，请重试。',
  invalid_output:'Gemini 没有返回完整内容，请重试。'
};
function replyContext(message){
  const partner=state.accounts.find(account=>message.keys.includes(account.key));
  return {publisher:message.name,contactName:message.contactName,subject:message.subject,body:message.body,market:state.brand.market||'US',
    budget:state.brand.budget,awinStatus:partner?projectLabel(partner):'待核实',
    stage:partner?accountProgress(state,partner).stage:'',
    rules:[state.brand.blockedMethods,state.brand.blockDisplay?'限制展示广告':''].filter(Boolean).join('、')};
}
async function runReplyAssistant(message,operation){
  const id=message.id;
  if(replyRecord(id)||replyWork.has(id))return;
  const draft=replyDraftFor(id);
  const context=operation==='translate'?{subject:draft?.subject,body:draft?.body}:replyContext(message);
  if(operation==='translate'&&!context.body?.trim())return notify('请先填写英文正文。');
  if(operation==='draft')context.points=state.replyPoints?.[id]?.trim();
  if(operation==='draft'&&!context.points)return notify('请先输入回复要点。');
  const initial=draft?JSON.stringify(draft):'';
  replyWork.set(id,operation);
  replyErrors.delete(id);
  const current=()=>route==='outreach'&&writerMode==='reply'&&replyId===id;
  if(current())render();
  try{
    const response=await fetch('api/reply-assistant',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({operation,...context})});
    const result=await response.json();
    if(!response.ok)throw new Error(replyAiErrors[result.error]||'AI 暂时不可用，保留你的回复要点和草稿。');
    if(replyRecord(id))return;
    if(operation==='advice'){
      (state.replyAdvice??={})[id]={advice:result.advice,basis:result.basis,points:result.points};
    }else if((replyDraftFor(id)?JSON.stringify(replyDraftFor(id)):'')===initial){
      const {subject,body,subjectZh,zh}=result;
      (state.replyDrafts??={})[id]=operation==='translate'?{...draft,subjectZh,zh,edited:false}:
        {subject,body,subjectZh,zh,edited:false,source:'Gemini'};
    }else if(current())notify('草稿有新编辑，已保留，请按需重试。');
    save();
  }catch(error){
    replyErrors.set(id,error instanceof SyntaxError?'AI 服务暂时不可用，请稍后重试。':error.message);
  }finally{
    replyWork.delete(id);
    if(current())render();
  }
}
let batchWriting=false;
const mailWriting=new Set();
const mailTranslating=new WeakSet();
async function makeBatch(values) {
  if(batchWriting)return '';
  const mode=writerMode, kindForOther=otherKind, templateId=calledTemplate;
  const date=values.get('sendDate');
  if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return '请核对预计发送日。';
  const other=writerMode==='other';
  const partners=other?otherAudience(otherKind):batchAccounts();
  if(!partners.length)return '当前没有符合条件的联盟客。';
  const asset=String(values.get('asset')||'');
  const selected=templatesFor(state).find(item=>item.id===calledTemplate);
  const customPurpose=other&&otherKind==='custom'&&(selected?.customTemplate?selected:chosenTemplate(state,'custom'));
  const usingCustom=customPurpose?.customTemplate;
  const label=usingCustom?customPurpose.name:String(values.get('label')||'').trim();
  const extras={enTopic:String(values.get('enTopic')||'').trim(),extraEn:String(values.get('extraEn')||'').trim(),extraZh:String(values.get('extraZh')||'').trim()};
  if(other&&otherKind==='custom'&&!usingCustom){
    if(!label)return '请填写本次邮件用途。';
    if(!extras.extraEn||!extras.extraZh)return '请为自定义邮件填写英文要点和对应中文。';
  }
  batchWriting=true;render();
  try {
    const entries=[];
    for(const a of partners){
      const kind=other?kindForOther:writerStage(a);
      const outputs=[];
      for(const ch of other?['mail']:Object.keys(channels).filter(ch=>canOutreach(a,kind,ch))){
        const options={date,asset,label,...extras,templateId};
        const d=await prepareMail(a,kind,ch,options);
        outputs.push({...d,channel:ch,warning:batchChannelIssue(ch,d,a)});
      }
      entries.push({key:a.key,name:a.name,campaignId:a.id,type:a.type,kind,outputs});
    }
    const id=crypto.randomUUID();
    (state.writingBatches??=[]).unshift({id,mode,date,asset,entries,customLabel:label,
      title:other?label||otherKinds[kindForOther]:'邀请 / 激活邮件批次'});
    if(route==='outreach'&&writerMode===mode){
      calledTemplate='';save();actions['batch-open'](id);notify('批次文案已生成');
    }else save();
  }catch(e){return e.message;}
  finally {batchWriting=false;if(route==='outreach')render();}
  return '';
}
function batchAssetsValid(batch,d,date=batch.date) {
  const item=batch.entries.find(entry=>entry.outputs.includes(d));
  if(item?.kind==='campaign')return usableAssets(state,date).some(a=>a.name===batch.asset&&a.code===d.assetCodes);
  if(item?.kind==='discount')return state.coupons.some(a=>a.code===batch.asset&&['生效中','长期有效'].includes(assetStatus(a,date)));
  return true;
}

const replyMessage=()=>messagesFor(state).find(message=>message.id===replyId);
const replyRecord=id=>state.logs.find(log=>log.purpose==='reply'&&log.messageId===id&&log.status==='已发送');
const replyDraft=()=>state.replyDrafts?.[replyId];
const writerStage=a=>projectStatus(a.status)==='已加入'?'activation':'invitation';
const canOutreach=(account,kind,ch='mail')=>{
  const status=projectStatus(account.status);
  if(kind==='activation')return !!account.id&&status==='已加入';
  return status==='未加入'&&!!account.id||account.awinAccount==='unknown'&&ch!=='awin'&&['未加入','待核实'].includes(status);
};
const batchAccounts=()=>state.accounts.filter(a=>a.screenDecision==='continue'&&canOutreach(a,writerStage(a))
  &&!getRound(a,writerStage(a))?.completedAt).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));

function preparedDraft(a,kind,ch,options={}) {
  const t=kind==='reply'?null:chosenTemplate(state,kind,ch,a,options.templateId);
  const sendDate=options.date||state.workDate||DEMO_DATE;
  const brand=currentBrand();
  if(['invitation','activation','campaign'].includes(kind)){
    const base=buildDraft(state,a,kind,ch,sendDate,'A',appOrigin(),options.asset);
    if(ch==='awin'){
      const mail=applyTemplate(chosenTemplate(state,kind,'mail',a),base,a);
      base.subject=mail.subject;
      base.subjectZh=mail.subjectZh;
    }
    return applyTemplate(t,base,a);
  }
  const assets=state.coupons.filter(x=>['生效中','长期有效'].includes(assetStatus(x,sendDate)));
  const coupon=assets.find(x=>x.code===options.asset);
  if(kind==='discount'&&!coupon)throw new Error('请选择预计发送日有效的折扣码。');
  const subject={
    welcome:`Welcome to the ${brand.name} US affiliate programme`,
    discount:`${brand.name} US Promo Code Update: `+(coupon?.collection||'Current Offers'),
    custom:options.enTopic||`${brand.name} US Affiliate Update`,
    reply:options.mail?.subject
  }[kind];
  const zhSubject={welcome:`欢迎加入 ${brand.name} 美国站联盟项目`,discount:`${brand.name} 美国站折扣码更新`,custom:options.label,reply:'回复｜'+(options.mail?.next||'联盟合作')}[kind];
  const intro={
    welcome:'Thank you for joining our US affiliate programme.',
    discount:`Here is the latest approved ${brand.name} US promotion for your audience.`,
    custom:`I’m reaching out from the ${brand.name} US affiliate team.`,
    reply:''
  }[kind];
  const zhIntro={welcome:'感谢加入我们的美国站联盟项目。',discount:`与您同步最新的 ${brand.name} 美国站优惠。`,custom:`我是 ${brand.name} 美国站联盟团队的 ${brand.sender}。`,reply:''}[kind];
  const decision=options.mail&&advice(options.mail,state.brand.budget);
  const couponLink=coupon?.landing?new URL(coupon.landing,appOrigin()+'/').href:'';
  const en={
    welcome:`Getting started:\n• Website: ${brand.website}\n• Top Sellers: ${brand.topSellers}\n• Banners and active offers: ${brand.banners}\n\nCould you share your planned launch timing and the domains or placements you’d like to use? Let us know if you need a specific banner size or would like to discuss a dedicated code.`,
    discount:coupon?`Code: ${coupon.code}. Offer: ${coupon.offer}. Valid from ${coupon.start}${coupon.end?' through '+coupon.end:''}.${couponLink?' Landing page: '+couponLink:''}\n\nPlease update applicable US placements for the effective dates and share a live link or screenshot once the update is in place.`:'',
    custom:options.extraEn||'',reply:decision?.en
  }[kind];
  const zh={
    welcome:`推广资源\n• 官网：${brand.website}\n• 畅销品：${brand.topSellers}\n• Banner 和有效优惠：${brand.banners}\n\n方便分享计划上线时间、推广域名和版位吗？如果需要指定尺寸的素材或想讨论专属码，也欢迎告诉我们。`,
    discount:coupon?`折扣码：${coupon.code}。优惠说明（原文）：${coupon.offer}。自 ${coupon.start} 起${coupon.end?'，至 '+coupon.end:''}。${couponLink?' 落地页：'+couponLink:''}\n\n请在生效日期更新适用的美国站版位，更新后欢迎发送上线链接或截图。`:'',
    custom:options.extraZh||'',reply:decision?.zh
  }[kind];
  const name=options.mail?.contactName;
  const sign=kind==='reply'?`Best regards,\n${brand.sender}`:`Best regards,\n${brand.sender} | ${brand.name} Affiliate Team`;
  const signZh=kind==='reply'?`此致\n${brand.sender}`:`此致\n${brand.sender}｜${brand.name} 联盟团队`;
  return applyTemplate(t,{
    subject,subjectZh:zhSubject,body:[`Hi ${name||a.name+' Team'},`,intro,en,sign].filter(Boolean).join('\n\n'),
    zh:[`${name||a.name+' 团队'}，你好！`,zhIntro,zh,signZh].filter(Boolean).join('\n\n'),
    sections:{品牌名:brand.name,发件人:brand.sender,项目编号:brand.programId,回邮邮箱:brand.email,品牌主页:brand.website,畅销品页:brand.topSellers,素材页:brand.banners,折扣码页:brand.coupons,折扣码:coupon?.code||'',优惠:coupon?.offer||'',开始日期:coupon?.start||'',结束日期:coupon?.end||'Open-ended',中文结束日期:coupon?.end||'长期有效',落地页:couponLink},
    request:options.mail?.summary,customLabel:options.label,date:sendDate,asset:coupon?.code||'',subjectIsCustom:kind==='custom'
  },a);
}
function prepareMail(a,kind,ch,options={}){
  const revision=state.brand.copyRevision||0;
  const renderDraft=publisher=>({...preparedDraft(publisher,kind,ch,options),copyRevision:revision,profileRevision:a.profileRevision||0});
  return isInitialOutreach(kind,ch)?makeOutreachMail(a,state.brand,renderDraft):renderDraft(a);
}
function outreachDraftStatus(d){
  return [d.personalizationStatus,d.translationStatus].filter(Boolean)
    .map(status=>pill(status,status==='已按出处个性化'?'':'warn')).join(' ');
}
async function syncOutreachChinese(d,refresh){
  if(!d?.body.trim()||mailTranslating.has(d))return;
  const previous={body:d.body,subject:d.subject};
  mailTranslating.add(d);
  try{
    const translation=await translateOutreachDraft(previous);
    if(d.body!==previous.body||d.subject!==previous.subject)return notify('英文稿有新改动，请再次同步中文。');
    Object.assign(d,translation);save();refresh();notify('中文已按当前英文同步');
  }catch(err){notify(err.message);}
  finally{mailTranslating.delete(d);}
}
function templateLibrary() {
  if(writerMode==='reply')return '';
  const outreach=writerMode==='outreach';
  const kinds=outreach?['invitation','activation']:['welcome','discount','campaign','custom'];
  const slots=templateSlots.filter(slot=>kinds.includes(slot.kind));
  const list=templatesFor(state).filter(t=>kinds.includes(t.kind)&&(t.id!=='custom'||t.customTemplate));
  const adding=templateEdit==='new';
  const item=adding?{name:'',title:'',subjectZh:'',body:'',zh:''}:list.find(t=>t.id===templateEdit);
  const field=(name,title,value,rows=4)=>`<label>${title}<textarea id="template-${name}" name="${name}" rows="${rows}">${esc(value)}</textarea></label>`;
  const card=t=>`<article class="template-option"><strong>${esc(t.name)}</strong>
    ${state.templateDefaults?.[t.slot]===t.id||(!state.templateDefaults?.[t.slot]&&t.id===t.slot)?pill('默认'):''}
    ${t.customTemplate?`<small>${esc(slots.find(slot=>slot.id===t.slot)?.name||'')}</small>`:''}
    <div class="actions">${btn('查看 / 修改','template-edit',t.id,'plain')}${btn('调用','template-use',t.id)}
    ${state.templateDefaults?.[t.slot]!==t.id&&(t.id!==t.slot||state.templateDefaults?.[t.slot])&&t.slot!=='custom'?btn('设为默认','template-default',t.id,'plain'):''}</div></article>`;
  const group=items=>`<div class="template-grid template-row">${items.map(card).join('')}</div>`;
  const grid=outreach?kinds.map(kind=>group(list.filter(t=>t.kind===kind))).join(''):group(list);
  return `<section class="panel stack writer-library" id="writer-templates"><div class="row"><h2>模板库</h2>${btn('新增模板','template-edit','new','primary')}</div>${grid}
    ${item?`<form class="stack template-editor" id="save-template"><div class="row"><h3>${esc(adding?'新增模板':item.name)}</h3>${btn('收起编辑','template-edit','')}</div>
      ${adding||item.customTemplate?`<label>模板名称<input name="name" maxlength="80" required value="${esc(item.name)}"></label>`:''}
      ${adding?`<label>适用场景与渠道<select name="slot" required>${select(Object.fromEntries(slots.map(slot=>[slot.id,slot.id==='custom'?'自定义用途（邮件）':slot.name])),outreach?'invitation':otherKind)}</select></label>`:''}
      <label>从 Word 导入英文正文<input id="word-template" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"></label>
      <small>可以粘贴英中文案。保留 {{联盟客名称}} 等字段，生成时会填入对应资料。</small>
      <div class="split"><div>${field('title','英文主题',item.title,2)}${field('body','英文正文',item.body,9)}</div><div>
        ${field('subjectZh','中文主题',item.subjectZh,2)}${field('zh','中文核对稿',item.zh,9)}</div></div>
      <div class="actions"><button class="primary">保存模板</button></div>
    </form>`:''}</section>`;
}
const readyOutreach=d=>Boolean(d?.body?.trim()&&d?.zh?.trim())&&!d.translationStatus;
function batchChannelIssue(ch,d,a) {
  if((d.copyRevision||0)!==(state.brand.copyRevision||0)||(d.profileRevision||0)!==(a.profileRevision||0))return '资料或品牌配置已更新，请重新生成。';
  if(!readyOutreach(d))return '中文核对完成后可登记触达。';
  if(ch==='mail'&&!a.email)return '商务邮箱待核实';
  if(ch==='awin'&&Array.from(d.body).length>1000)return '英文正文超过 1,000 字符，请先精简。';
  if(ch==='form'&&!a.form)return a.noForm?'无适用表单':'商务表单入口待核实';
  return '';
}
function batchSnapshot(batch) {
  const selectedItem=batch.entries.find(x=>x.key===selectedBatchAccount)||batch.entries[0];
  const link=appOrigin()+'/#outreach/batch/'+batch.id;
  const partner=state.accounts.find(a=>a.key===selectedItem.key);
  const round=partner&&getRound(partner,selectedItem.kind);
  return `<article class="panel stack batch-snapshot">
    <div class="row"><div><h2>${esc(batch.title)}</h2><p class="muted">${esc(batch.date)} · ${batch.entries.length} 家联盟客</p></div><div class="actions">${btn('复制批次链接','copy-text',link)}${btn('返回批次列表','batch-close')}</div></div>
    <nav class="actions" aria-label="批次名单">${batch.entries.map(item=>btn(item.name,'batch-account',item.key,item===selectedItem?'primary':'secondary')).join('')}</nav>
    <section class="batch-entry stack"><h3>${esc(partner?.name||selectedItem.name)}</h3><p>${esc(partner?.type||selectedItem.type)} · Campaign ID ${esc(partner?.id||selectedItem.campaignId)} · ${esc(batch.customLabel||purposes[selectedItem.kind]||selectedItem.kind)}${partner?.email?' · '+esc(partner.email):''}</p>
    ${selectedItem.outputs.map(output=>`<details ${output.channel==='mail'||output.channel===editingOutput?'open':''} class="brand-option"><summary>${esc(channels[output.channel])} ${output.status||round?.channels[output.channel]?pill(output.status||round.channels[output.channel].status):''}</summary>
      ${outreachDraftStatus(output)}
      ${output.channel==='mail'?fitEvidence(output.fitBasis):''}
      ${output.templateName?`<small>模板 · ${esc(output.templateName)}</small>`:''}
      ${partner&&batchChannelIssue(output.channel,output,partner)?`<p class="muted">${esc(batchChannelIssue(output.channel,output,partner))}</p>`:''}
      ${editingOutput===output.channel?`<form class="stack" id="batch-draft-edit"><input type="hidden" name="channel" value="${esc(output.channel)}">
        <div class="split"><div>${output.hasSubject===false?'':`<label>英文主题<input name="subject" value="${esc(output.subject)}"></label>`}<label>英文正文<textarea name="body" rows="8" required>${esc(output.body)}</textarea></label></div>
        <div>${output.hasSubject===false?'':`<label>中文主题<input name="subjectZh" value="${esc(output.subjectZh)}"></label>`}<label>中文核对稿<textarea name="zh" rows="8">${esc(output.zh)}</textarea></label></div></div>
        <div class="actions"><button class="primary">保存文案</button>${btn('取消','batch-edit','')}</div></form>`:`
      <div class="split writer-copy"><div><h4>英文发送稿</h4>${output.subject?`<p><strong>${esc(output.subject)}</strong></p>`:''}<div class="quote" lang="en">${esc(output.body)}</div>${output.channel==='awin'?`<small>${Array.from(output.body).length} / 1,000 字符</small>`:''}
        <div class="actions">${output.subject?btn('复制主题','copy-text',output.subject):''}${btn('复制正文','copy-text',output.body)}${!output.status?btn('编辑文案','batch-edit',output.channel):''}${!output.status&&['invitation','activation'].includes(selectedItem.kind)?btn('更新中文','outreach-translate-batch',output.channel):''}${!output.status&&!round?.channels[output.channel]&&!(partner&&batchChannelIssue(output.channel,output,partner))?btn('登记模拟触达','batch-log',output.channel,'primary'):''}</div></div><div><h4>中文核对稿</h4><p><strong>${esc(output.subjectZh)}</strong></p><div class="quote">${esc(output.zh||'待补中文核对稿')}</div></div></div>`}</details>`).join('')}${partner?simulationPanel(partner,selectedItem.kind,'initial','batch'):''}</section></article>`;
}
function writerBatches() {
  const mode=writerMode;
  const isOther=mode==='other';
  const waiting=batchAccounts();
  const batches=(state.writingBatches||[]).filter(batch=>batch.mode===mode);
  if(storedBatch())return batchSnapshot(storedBatch());
  return `<section class="panel stack"><h2>${isOther?'新建其他邮件批次':'待写邀请 / 激活'}</h2>
    ${isOther?tabs(otherKinds,otherKind,'other-kind'):`<p class="muted">待写队列 ${waiting.length} 家。已核实加入的写激活邮件，未加入的写邀请邮件。</p>
      <div class="actions">${waiting.map(a=>btn(a.name+' · '+writingStage(a),'home-outreach',a.key)).join('')}</div>
      ${!waiting.length?btn('前往联盟客筛选','writer-candidates'):''}`}
    <form class="stack" id="make-batch" tabindex="-1">
      ${calledTemplate?`<p class="muted">本次已调用 ${esc(templatesFor(state).find(item=>item.id===calledTemplate)?.name)}。适用的邮件会使用该模板。</p>`:''}
      <div class="field-grid"><label>预计发送日<input name="sendDate" id="batch-date" type="date" value="${esc(batchDate||state.workDate||DEMO_DATE)}" required></label>
</div>
      ${isOther?otherOptions():''}
      <div class="actions"><button class="primary" ${batchWriting||!isOther&&!waiting.length?'disabled':''}>${batchWriting?'正在逐家生成…':'生成批次文案'}</button></div>
    </form>
  </section>
  <section class="panel stack"><h2>已生成批次</h2>${batches.length?table(['批次','预计发送日','联盟客'],batches.map(batch=>`<tr><td>${btn(batch.title,'batch-open',batch.id,'plain')}</td><td>${esc(batch.date)}</td><td>${batch.entries.length} 家</td></tr>`)):'<p class="muted">暂无批次。</p>'}</section>`;
}
let batchDate='';
function otherOptions() {
  const dateValue=batchDate||state.workDate||DEMO_DATE;
  const isCampaign=otherKind==='campaign', isDiscount=otherKind==='discount';
  const labelOnly=otherKind==='custom'&&!templatesFor(state).some(item=>item.id===calledTemplate&&item.slot==='custom'&&item.customTemplate);
  const customText=labelOnly?`<div class="field-grid"><label>本次邮件用途<input name="label" placeholder="例如：节日问候" required maxlength="100"></label>
    <label>英文主题（可选）<input name="enTopic" maxlength="120"></label></div>
    <div class="split"><label>英文要点或正文<textarea name="extraEn" rows="3" maxlength="10000"></textarea></label><label>对应中文<textarea name="extraZh" rows="3" maxlength="10000"></textarea></label></div>`:'';
  const options=isCampaign?usableAssets(state,dateValue).map(x=>[x.name,x.name]):state.coupons.filter(x=>['生效中','长期有效'].includes(assetStatus(x,dateValue))).map(x=>[x.code,`${x.code} · ${x.collection}`]);
  const recipients=otherAudience(otherKind);
  return `<label>收件范围 <span class="muted">${recipients.length} 家已加入且可联系的联盟客${otherKind==='welcome'?'，排除已登记欢迎邮件的账号':''}</span></label>
    ${isCampaign||isDiscount?`<label>${isCampaign?'关联营销活动':'关联折扣码'}<select name="asset" required>${select({'':'请选择',...Object.fromEntries(options)},'')}</select></label>`:''}
    ${customText}`;
}
function otherAudience(kind) {
  return state.accounts.filter(a=>a.status==='已加入'&&a.email&&a.screenDecision!=='stop'&&!accountProgress(state,a).pause&&
    (kind!=='welcome'||!newest(state,a.key,'welcome')));
}
function replyWriter() {
  const m=replyMessage();
  if(!m){
    const entries=followUpList('reply');
    return `<section class="panel stack"><div class="row"><h2>联盟客跟进</h2>${btn('打开回信简报','writer-inbox')}</div>
      ${pagedTable('reply',['联盟客','Awin 状态','合作阶段','对方诉求或进展','最近联系','下一步'],entries,entry=>followUpListRow(entry,'reply'),'当前没有需要处理的联盟客。')}</section>`;
  }
  const d=replyDraft();
  const sent=replyRecord(m.id);
  const recommendation=state.replyAdvice?.[m.id];
  const busy=replyWork.get(m.id);
  const error=replyErrors.get(m.id);
  const partners=m.keys.map(key=>state.accounts.find(a=>a.key===key)).filter(Boolean);
  return `<section class="panel stack">
    <div class="row"><div><h2>${esc(m.name)}</h2><p>${esc(m.summary)}</p></div><div class="actions">${btn('返回这封来信','writer-message',m.id)}${btn('返回联盟客跟进','reply-list')}</div></div>
    ${sent?`<p class="status-box">已于 ${esc(sent.date)} 登记发送。</p><div class="split"><div><h3>英文发送记录</h3><div class="quote">${esc(sent.body)}</div></div><div><h3>中文核对稿</h3><div class="quote">${esc(sent.zh||'待补中文核对稿')}</div></div></div>`:`
      <details class="brand-option"><summary>查看最新来信</summary><div class="split writer-copy"><div><h4>英文原文</h4><div class="quote">${esc(m.body)}</div></div><div><h4>中文译文</h4><div class="quote">${esc(m.bodyZh||'暂无中文译文')}</div></div></div></details>
      <section class="stack" aria-label="回复建议">
        <div class="row"><h3>回复建议</h3><button type="button" class="secondary" data-action="reply-advice" ${busy?'disabled':''}>${busy==='advice'?'正在获取建议…':recommendation?'更新 AI 建议':'获取 AI 建议'}</button></div>
        ${recommendation?`<div class="status-box"><strong>${esc(recommendation.advice)}</strong><p>${esc(recommendation.basis)}</p>
          <p>${esc(recommendation.points)}</p>${btn('带入回复要点','reply-use-points')}</div>`:
          `<p class="muted">规则参考　${esc(advice(m,state.brand.budget).text)}</p>`}
      </section>
      ${error?`<p class="status-box warn" role="status">${esc(error)}</p>`:''}
      <form class="stack" id="reply-compose">
        <label>我的回复要点<textarea id="reply-points" name="points" rows="4" maxlength="2500" required placeholder="用中文写下要回应的问题、可以提供的条件和需要向对方确认的信息。">${esc(state.replyPoints?.[m.id]||'')}</textarea></label>
        <div class="actions"><button class="primary" ${busy?'disabled':''}>${busy==='draft'?'正在起草…':d?'按要点重写英中稿':'按要点生成英中稿'}</button>
        ${!d?btn('手动起草','reply-manual','','plain'):''}</div>
      </form>
      ${d?`<form class="stack" id="reply-send">
        <div class="split"><div><h3>英文发送稿</h3><label>英文主题<input name="subject" id="reply-subject" required value="${esc(d.subject)}"></label><label>英文正文<textarea name="body" id="reply-body" rows="10" required>${esc(d.body)}</textarea></label><div class="actions">${btn('复制主题','copy-reply','subject')}${btn('复制正文','copy-reply','body')}${btn('复制整封英文','copy-reply','full')}</div></div>
        <div><h3>中文核对稿</h3><label>中文主题<input name="subjectZh" id="reply-subjectZh" value="${esc(d.subjectZh)}"></label><label>中文正文<textarea name="zh" id="reply-zh" rows="10" placeholder="待补中文核对稿">${esc(d.zh)}</textarea></label><div class="actions">${btn('复制中文','copy-reply','fullZh')}<button type="button" data-action="reply-translate" class="secondary" ${busy?'disabled':''}>${busy==='translate'?'正在翻译…':'同步中文'}</button></div><small id="reply-review-hint"  ${d.edited?'':'hidden'}>英文有改动，请核对中文。</small></div></div>
        ${partners.length>1?`<fieldset><legend>写入跟进总表的账号</legend>${partners.map(a=>`<label class="check"><input type="checkbox" name="account" value="${esc(a.key)}" checked>${esc(a.name)} · Campaign ID ${esc(a.id)}</label>`).join('')}</fieldset>`:''}
        <label class="follow-date">实际发送日期<input type="date" name="sentDate" value="${esc(state.workDate||DEMO_DATE)}" min="${esc(m.date||DEMO_DATE)}" required></label>
        <div class="actions"><button class="primary">确认已发送</button><small>请在邮箱发送后登记。下次跟进日期自动写入总表。</small></div>
      </form>`:''}
    `}
  </section>`;
}
function followUpList(scope) {
  const allMail=state.scanned?messagesFor(state):[];
  const sampleAccountKeys=new Set(state.accounts.filter(account=>account.sampleScanBatch).map(account=>account.key));
  const queue=new Map(followUpQueue(state).flatMap(item=>item.keys.map(key=>[key,item])));
  const samples=state.accounts.filter(account=>sampleAccountKeys.has(account.key))
    .sort((left,right)=>right.sampleScanBatch-left.sampleScanBatch)
    .filter(account=>scope!=='inbox'||inboxFilter==='all'||queue.has(account.key))
    .map(account=>({partners:[account],message:accountProgress(state,account).sampleReply,item:queue.get(account.key),sample:true}));
  const otherMail=allMail.filter(message=>!message.keys.some(key=>sampleAccountKeys.has(key))).flatMap(message=>{
    const partners=message.keys.map(key=>state.accounts.find(account=>account.key===key)).filter(Boolean);
    const pending=!state.reviews[message.id]&&!activeMailPause(message.id);
    if(scope==='reply'){
      const task=state.tasks.find(entry=>entry.id===(message.taskId||message.id));
      if(!partners.length||message.kind!=='人工回复'||replyRecord(message.id)||activeMailPause(message.id)||
        (!pending&&!replyDraftFor(message.id)&&(!task||task.done)))return [];
    }else if(inboxFilter==='pending'&&(!pending||!['人工回复','退信'].includes(message.kind)))return [];
    return [{partners,message}];
  });
  return [...samples,...otherMail];
}

function followUpListRow({partners,message,item,sample},scope) {
  const partner=partners[0];
  const progress=partner&&accountProgress(state,partner);
  const ids=partners.map(account=>account.id).filter(Boolean);
  const name=sample?partner.name:message.name;
  const lastContact=message?`<time>${esc(message.at)}</time><small>${esc(message.kind)}</small>`:recentContact(partner,progress.lastContact);
  const nameCell=`<td><strong>${esc(name)}</strong>${ids.length?`<small>Campaign ID ${esc(ids.join('、'))}${sample?' · 示例':''}</small>`:''}${message?`<small>${esc(message.subject)}</small>`:''}</td>`;
  const info=message?.summary||progress?.summary||item?.title||progress?.next;
  const sent=message&&replyRecord(message.id);
  const status=sent?'已回复':progress?.pause?.label||(message&&activeMailPause(message.id)?.label)||
    (item?homeCategories[item.category]:sample?progress.stage:scope==='reply'?progress.stage:message.kind);
  const rowAttr=sample?` data-sample-id="${esc(partner.id)}"`:'';
  const record=partner?btn('查看跟进','work-record',partner.key,'plain'):'';
  if(scope==='inbox'){
    const action=message?btn('查看回信','open-mail',message.id):
      progress.lastContact?btn('查看触达记录','follow-record',partner.key):record;
    const next=sent?'':item?.title||message?.next||progress?.next;
    return `<tr${rowAttr}><td>${lastContact}</td>${nameCell}<td>${pill(status)}</td><td>${esc(info)}</td>
      <td>${esc(next||'')}${action?`<div class="actions follow-up-controls">${action}</div>`:''}</td></tr>`;
  }
  let action=record;
  if(message&&(!progress.pause||sent)){
    action=btn(sent?'查看回复记录':replyDraftFor(message.id)?'继续写回复':'写回复','reply-start',message.id,'primary');
  }else if(item?.category==='prospect'){
    action=btn(item.title,'home-outreach',partner.key,'primary');
  }else if(item?.category==='overdue'){
    action=btn('写跟进邮件','home-follow',partner.key,'primary');
  }
  return `<tr${rowAttr}>${nameCell}<td>${pill(projectLabel(partner))}</td><td>${pill(status)}</td><td>${esc(info)}</td>
    <td>${lastContact}</td><td>${action}</td></tr>`;
}

function writingDesk() {
  const batch=storedBatch();
  if(batch)writerMode=batch.mode;
  return head('写信台','批量准备触达文案，也可在同一处撰写联盟客回复。',btn('打开跟进总表','ledger'))+
    tabs(writerTabs,writerMode,'writer-mode')+
    (writerMode==='reply'?replyWriter():writerMode==='outreach'&&legacyWriter?outreach():writerBatches())+templateLibrary();
}

const simulationChannels={...channels,invite:'Awin 项目邀请'};
const initialPurpose=kind=>['invitation','activation'].includes(kind);
const roundKey=(a,kind,scope='initial')=>JSON.stringify([a.key,kind,scope]);
const getRound=(a,kind,scope)=>state.outreachRounds?.[roundKey(a,kind,scope)];
const activeRoundScope=()=>followingUp?followUpScope:'initial';
let followUpScope='';
function requiredChannels(a,kind,scope) {
  const list=a.awinAccount==='unknown'?['mail','form']:Object.keys(channels);
  if(scope==='initial'&&kind==='invitation'&&a.id&&a.awinAccount!=='unknown'&&projectLabel(a)==='未加入')list.push('invite');
  return list;
}
function setRoundMark(a,kind,scope,ch,reason='') {
  const rounds=state.outreachRounds??={};
  const id=roundKey(a,kind,scope);
  const round=rounds[id]??={id,key:a.key,kind,scope,channels:{}};
  if(round.completedAt||round.channels[ch])return null;
  round.channels[ch]={status:reason?'模拟跳过':'模拟已触达',at:new Date().toISOString(),reason};
  return round;
}
function roundSummary(round) {
  if(!round)return '';
  return Object.entries(round.channels).map(([ch,mark])=>{
    const label=ch==='invite'&&mark.status==='模拟已触达'?'模拟已邀请':mark.status;
    const stamp=new Date(mark.at).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
    return `<small>${esc(simulationChannels[ch])} · ${esc(label)} · ${esc(stamp)}${mark.reason?' · '+esc(mark.reason):''}</small>`;
  }).join('');
}
function simulationPanel(a,kind,scope,context,ch='') {
  if(!initialPurpose(kind)||a.screenDecision==='stop'||!canOutreach(a,kind))return '';
  const required=requiredChannels(a,kind,scope);
  const current=getRound(a,kind,scope);
  const draftChannels=context==='batch'?required.filter(key=>key!=='invite'):[ch];
  const status=roundSummary(current);
  const token=key=>JSON.stringify([context,key]);
  const controls=required.filter(key=>!current?.channels[key]).map(key=>{
    if(key==='invite'&&(context==='batch'||ch==='awin'))return btn('登记模拟项目邀请','round-invite',context);
    if(!draftChannels.includes(key))return '';
    return btn('跳过'+simulationChannels[key],'round-skip',token(key),'plain');
  }).join('');
  return `<section class="subtle stack simulation-panel"><h3>本轮模拟触达</h3>
    ${status||'<p class="muted">尚未登记渠道结果。</p>'}
    ${current?.completedAt?pill('本轮触达完成'): `<div class="actions">${controls}${btn('完成本轮触达，下一家','round-finish',context,'primary')}</div>`}
  </section>`;
}
function simulationContext(context) {
  if(context==='single')return {a:account(),kind:purpose,scope:activeRoundScope(),date};
  const batch=storedBatch();
  const item=batch?.entries.find(entry=>entry.key===selectedBatchAccount)||batch?.entries[0];
  return {a:state.accounts.find(account=>account.key===item?.key),kind:item?.kind,scope:'initial',date:batch?.date,batch,item};
}
function simulationMarks(account) {
  const rounds=Object.values(state.outreachRounds||{}).filter(round=>round.key===account.key).reverse();
  return rounds.map(round=>roundSummary(round)).join('');
}
function finishSimulation(context) {
  const {a,kind,scope,date:sendDate,batch,item}=simulationContext(context);
  if(!a||a.screenDecision==='stop'||!initialPurpose(kind)||!canOutreach(a,kind))return;
  const round=getRound(a,kind,scope);
  const missing=requiredChannels(a,kind,scope).filter(ch=>!round?.channels[ch]);
  if(missing.length)return notify('请先登记或跳过：'+missing.map(ch=>simulationChannels[ch]).join('、'));
  if(round.completedAt)return;
  const sent=Object.values(round.channels).some(mark=>mark.status==='模拟已触达');
  const singleQueue=batch?[]:batchAccounts();
  round.completedAt=new Date().toISOString();
  if(sent){
    const previous=accountProgress(state,a);
    const nextDate=context==='single'?followUpDate||outreachDue(sendDate):outreachDue(state.workDate||DEMO_DATE);
    round.followUpDate=nextDate;
    if(!previous.reply&&!previous.sampleReply&&!previous.pause&&!['暂不合作','合作终止'].includes(previous.stage)&&
      (!(state.progress?.[a.key]?.stage)||previous.stage==='等待回复')){
      (state.progress??={})[a.key]={...state.progress?.[a.key],stage:'等待回复',date:nextDate};
    }
  }
  save();
  if(batch){
    const from=batch.entries.indexOf(item);
    const rest=batch.entries.slice(from+1).concat(batch.entries.slice(0,from));
    const next=rest.find(entry=>{
      const partner=state.accounts.find(account=>account.key===entry.key);
      return partner&&partner.screenDecision!=='stop'&&!getRound(partner,entry.kind)?.completedAt;
    });
    if(next){selectedBatchAccount=next.key;editingOutput='';render();}
    else actions['batch-close']();
  }else{
    const from=singleQueue.findIndex(account=>account.key===a.key);
    const rest=singleQueue.slice(from+1).concat(singleQueue.slice(0,Math.max(from,0)));
    const next=rest[0];
    if(next)loadWriter(next,writerStage(next));
    else actions['writer-mode']('outreach');
  }
  notify(sent?'本轮触达完成 · 待回复':'本轮已登记，所有渠道均已跳过');
}
function outreach() {
  const a=account(), d=draft(), identity=currentBrand();
  const status=channel==='form'&&!a.form?'待核实商务表单':channel==='mail'&&!a.email?'待核实商务邮箱':'';
  const needsScreening=!followingUp&&!a.joinedDate&&a.screenDecision!=='continue'&&todayProspectKeys(state).includes(a.key)&&a.score!=='建议触达';
  const original=followingUp&&accountProgress(state,a).followUpLog;
  const mismatch=!followingUp&&(needsScreening||a.screenDecision==='stop'||!canOutreach(a,purpose,channel));
  const assetInvalid=d?.asset&&!usableAssets(state,date).some(x=>x.name===d.asset&&(!Object.hasOwn(d,'assetCodes')||x.code===d.assetCodes));
  const invalid=channel==='awin'&&d&&Array.from(d.body).length>1000;
  const writingQueue=batchAccounts();
  const currentRound=getRound(a,purpose,activeRoundScope());
  const savedChannel=Boolean(currentRound?.channels[channel]);
  return head('单家触达',followingUp?'基于上次触达准备简短跟进文案。':'保留各渠道的草稿、预约与触达记录。',btn(returnWriterMode==='reply'?'返回联盟客跟进':'返回批次写作','writer-mode',returnWriterMode))+
  (writingQueue.length?`<section class="panel writing-queue"><h2>待写作与核实</h2><div class="actions">${writingQueue.map(partner=>btn(`${partner.name} · ${writingStage(partner)}`,'home-outreach',partner.key)).join('')}</div></section>`:'')+
  `<div class="cols"><section class="panel stack"><label>联盟客<select id="writer-account">${select(Object.fromEntries([[a.key,a.name]]),a.key)}</select></label>${followingUp?pill('再次跟进'):tabs({invitation:'邀请',activation:'激活'},purpose,'purpose')}${tabs(a.awinAccount==='unknown'?{mail:channels.mail,form:channels.form}:channels,channel,'channel')}
  ${original?`<details class="subtle"><summary>上次触达 · ${esc(original.date)} · ${esc(channels[original.channel])}</summary><p>${esc(original.subject)}</p><div class="quote">${esc(original.body)}</div></details>`:''}
  ${needsScreening?`<div class="status-box">请先核实联盟客的市场、品类和推广方式。${btn('打开筛选详情','writer-screen',a.key)}</div>`:''}
  ${status?`<p class="status-box warn">${status}。可准备文案，触达结果待核实。</p>`:''}
  ${mismatch?`<p class="status-box warn">${a.screenDecision==='stop'?'该账号已停止触达。':`请先核对账号、项目状态或所选文案用途（${esc(projectLabel(a))}）。`}</p>`:''}
  ${mailWriting.has(draftKey())?'<p role="status">正在根据出处起草并翻译…</p>':''}
  ${d?`${outreachDraftStatus(d)}${fitEvidence(d.fitBasis)}<div class="split"><div><h3>英文使用稿</h3>${d.hasSubject!==false?`<label>标题<input id="subject" value="${esc(d.subject)}"></label>`:''}<label>英文正文<textarea id="copy-body" class="copy-body">${esc(d.body)}</textarea></label>${channel==='awin'?`<p id="length">${Array.from(d.body).length} / 1,000 字符</p>`:''}${btn('复制英文','copy')}</div><div><h3>中文核对稿</h3><p id="outreach-review-hint" ${d.edited?'':'hidden'}>${pill('中文待更新','warn')}</p><p><strong>${esc(d.subjectZh)}</strong></p><pre class="copy-zh">${esc(d.zh)}</pre>${btn('更新中文','outreach-translate')}</div></div><div class="actions space">${!savedChannel&&!mismatch&&!status&&!invalid&&!assetInvalid&&readyOutreach(d)?btn('登记模拟触达','log','模拟已触达','primary'):''}${channel==='mail'&&!mismatch&&!status&&!assetInvalid&&readyOutreach(d)?btn('预览模拟预约','queue'):''}${btn('重生成文案','generate', '', 'plain')}</div>`:`<div class="status-box">按联盟客资料、模板和当前品牌规则生成双语草稿。</div>${!mismatch?btn('生成英中文案','generate','','primary'):''}`}
  ${simulationPanel(a,purpose,activeRoundScope(),'single',channel)}
  ${assetInvalid?'<p class="status-box warn">活动或折扣码已有变更，请重新生成文案再登记。</p>':''}
  ${d&&purpose!=='campaign'?`<label class="follow-date">下次跟进日<input id="follow-date" type="date" min="${esc(date)}" value="${esc(followUpDate||outreachDue(date))}"></label>`:''}
  ${preview?`<div class="status-box"><strong>模拟预约预览</strong><p>${esc(a.email)} · ${esc(scheduleText(date,a.zone))}</p>${btn('确认模拟预约','log','模拟已预约','primary')} ${btn('取消','cancel-preview')}</div>`:''}
  </section><aside class="panel detail stack"><h2>联系信息与素材</h2><p>To · ${esc(a.email||'待核实')}</p><p>推广版位 · ${esc(a.placement||'待核实')}</p><label>预计发送日期<input id="send-date" type="date" value="${date}"></label><p class="subtle">个性化依据来自本账号的推广版位。佣金与素材来自当前品牌规则。</p>${[[identity.website,'品牌官网'],[identity.topSellers,'畅销品清单'],[identity.banners,'Banner 素材库']].map(([url,label])=>safeLink(url,label)||`<p class="muted">${label}待补充</p>`).join('')}</aside></div>`;
}
function inbox() {
  const message=currentMail();
  if(message) return mailDetail(message);
  return head('回信简报','查看联盟客往来与待跟进事项。',btn('扫描示例回信','scan','','primary'))+
    tabs({all:'全部记录',pending:'待处理'},inboxFilter,'inbox-filter')+
    pagedTable('inbox',['最近联系','联盟客或发件方','当前状态','来信摘要或跟进进展','下一步'],followUpList('inbox'),entry=>followUpListRow(entry,'inbox'),
      state.scanned?'当前视图没有记录。':'点击「扫描示例回信」载入合成邮件。');
}
function mailDetail(m) {
  const a=advice(m,state.brand.budget);
  const review=state.reviews[m.id];
  const sent=replyRecord(m.id);
  const pause=activeMailPause(m.id);
  const reviewable=['人工回复','退信'].includes(m.kind);
  const accounts=m.keys.map(k=>state.accounts.find(account=>account.key===k)).filter(Boolean);
  const earlier=messagesFor(state).filter(other=>other.id!==m.id&&other.thread===m.thread&&(other.at||'')<m.at);
  const logHistory=state.logs.filter(log=>log.thread===m.thread&&log.messageId!==m.id);
  const actionButtons=reviewable&&!sent&&!pause?[
    m.kind==='人工回复'?btn(replyDraftFor(m.id)?'继续写回复':'跟进邮件','reply-start',m.id,'primary'):btn('核实联系方式','work-record',accounts[0]?.key,'primary'),
    btn('暂不跟进','open-pause',m.id)
  ].join(''):'';
  return head(esc(m.name),esc(m.at)+'（北京时间） · '+esc(m.kind)+(accounts.some(account=>account.sampleScanBatch)?' · 示例':''),btn(fromHomeMail?'返回今日跟进':'返回回信列表',fromHomeMail?'back-home':'close-mail'))+
    `<article class="mail-reading stack">
      <section class="panel stack"><h2>对方诉求</h2><p>${esc(m.summary)}</p>
        <p class="muted">${esc(accounts.map(x=>`Campaign ID ${x.id}`).join(' · '))}</p>
        <h3>下一步建议</h3><p>${esc(a.text)}</p>
        ${a.amount!==null?`<div class="status-box ${a.amount>state.brand.budget?'warn':''}"><strong>$${a.amount} 报价 / $${state.brand.budget} 单版位预算</strong><div class="actions">${btn('修改品牌预算','budget-link')}${btn('重新分析','reanalyze')}</div></div>`:''}
        ${sent?`<p class="status-box">已登记发送 · ${esc(sent.date)}。<button type="button" class="plain" data-action="reply-start" data-value="${esc(m.id)}">查看发送记录</button></p>`:''}
        ${pause?`<p class="status-box">${esc(pause.label)} · ${esc(pause.title)}${pause.resumeDate?' · '+esc(pause.resumeDate)+' 恢复跟进':''}</p><div>${btn('恢复跟进','resume-mail',m.id)}</div>`:''}
        ${review&&!sent&&!pause?pill('已入总表') : ''}
        ${actionButtons?`<div class="actions reply-actions">${actionButtons}</div>`:''}
      </section>
      <section class="panel stack"><h2>最新来信</h2><p class="muted">${esc(m.at)}（北京时间） · ${esc(m.subject)}</p><div class="split"><div><h3>中文译文</h3><div class="quote">${esc(m.bodyZh||'暂无中文译文')}</div></div><div><h3>英文原文</h3><div class="quote" lang="en">${esc(m.body)}</div></div></div></section>
      ${earlier.length||logHistory.length?`<details class="panel"><summary>此前往来</summary>${earlier.map(item=>`<div class="subtle"><p>${esc(item.at)} · ${esc(item.subject)}</p><p>${esc(item.bodyZh||item.summary)}</p></div>`).join('')}${logHistory.map(item=>`<div class="subtle"><p>${esc([item.date,purposes[item.purpose],item.status,item.subject].join(' · '))}</p><div class="quote">${esc(item.body)}</div></div>`).join('')}</details>`:''}
    </article>${pauseDialog(state.workDate||DEMO_DATE)}`;
}
function brand() {
  const b=state.brand;
  const identity=currentBrand();
  const today=state.workDate||DEMO_DATE;
  const kind=brandTab;
  const campaign=kind==='assets';
  const isMaterial=kind==='materials';
  const itemLabel=campaign?'活动':'折扣码';
  const download=campaign?'campaign-template.csv':'coupon-template.csv';
  const fields=assetFields[kind]||[];
  const rows=state[kind];
  const current=rows.find(x=>!isMaterial&&assetKey(x)===editAsset);
  const formatDate=x=>esc(x.start||'即日起')+' 至 '+esc(x.end||'长期有效');
  const assetLinks=(x)=>[resourceLink(x.landing,'落地页'),resourceLink(x.banner,'Banner')].filter(Boolean).join(' · ')||'—';
  const otherLinks=state.materials.map(x=>[x.name,x.url||`material.html#${encodeURIComponent(x.id)}`]);
  const topLinks=b.topSellers===undefined?bestSellerFiles.map(([label,url])=>resourceLink(url,label,label!=='网页')).join(' · '):
    resourceLink(identity.topSellers,'畅销品清单')||'畅销品清单待补充';
  const upcoming=isMaterial?[]:rows.map(x=>{
    const status=assetStatus(x,today);
    return `<tr><td><strong>${esc(x.name||x.collection)}</strong><small>${esc(x.dealType||x.sizes||'')}</small></td><td>${esc(x.code||'—')}</td><td>${esc(x.offer)}</td><td>${formatDate(x)}</td><td>${pill(status,['生效中','长期有效'].includes(status)?'':'neutral')}</td><td>${assetLinks(x)}</td><td>${btn('编辑','asset-edit',assetKey(x),'plain')}</td></tr>`;
  });
  const checks=(list,name,values)=>list.map(label=>`<label class="check"><input type="checkbox" name="${name}" value="${esc(label)}" ${values.includes(label)?'checked':''}>${esc(label)}</label>`).join('');
  const chosenPromotions=b.promotionChoices??defaultPromotions;
  const chosenCategories=b.categoryChoices??ruleList(b.category);
  const restrictions=ruleList(b.blockedMethods??'站内弹窗');
  const canImport=brandPlan.some(x=>x.value);
  const csvPreview=brandPlan.length?`<div class="stack space"><h4>导入预览 · ${brandPlan.filter(x=>x.value).length} 条可导入</h4>${table(['CSV 记录','名称或编码','结果'],brandPlan.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.label)}</td><td>${esc(x.error||(x.replace?'覆盖已有记录':'新增'))}</td></tr>`))}<div class="actions"><button type="button" class="primary" data-action="asset-import" ${canImport?'':'disabled'}>确认导入</button>${btn('清空预览','asset-cancel')}</div></div>`:'';
  return head('品牌资产与规则',esc(identity.name)+' · Awin 项目 '+esc(identity.programId)+' · USD',mailId?btn('返回报价回信','return-mail'):'')+
    `<div class="brand-layout">
      <section class="panel brand-section"><h2>品牌资产</h2>
        ${tabs({coupons:'折扣码',assets:'品牌营销活动与素材',materials:'其他营销素材'},kind,'brand-tab')}
        ${isMaterial?`
          ${table(['素材','查看或下载'],[`<tr><td><strong>Top Sellers 爆品清单</strong></td><td>${topLinks}</td></tr>`,...otherLinks.map(([name,url])=>`<tr><td>${esc(name)}</td><td>${resourceLink(url,'打开素材')}</td></tr>`)])}
          <form class="space" id="material-add"><h3>添加素材</h3><div class="field-grid"><label>素材名称<input name="name" required></label><label>素材链接<input name="url" type="url" placeholder="https://"></label><label>或上传 PDF / Excel<input type="file" name="file" accept=".pdf,.xlsx,.xls"></label></div><small>上传的文件可通过当前浏览器内的素材链接查看或下载。</small><button class="secondary">添加素材</button></form>`: `
          <div class="actions brand-actions">${btn('单条添加'+itemLabel,'asset-edit','new')}${btn('CSV 批量导入','asset-edit','csv')}${resourceLink(download,'下载'+itemLabel+' CSV 模板',true)}</div>
          ${editAsset==='csv'?`<form class="space brand-edit" id="asset-csv"><label>选择 CSV 文件<input type="file" name="file" required accept=".csv,text/csv"></label><small>模板自带一条示例，填写时可替换。接受 YYYY-MM-DD、美式日期及英文月份，链接列请填完整网址。</small><div class="actions"><button class="secondary">预览并校验</button>${btn('关闭','asset-cancel')}</div></form>${csvPreview}`:''}
          ${editAsset&&editAsset!=='csv'?`<form class="space brand-edit" id="new-asset"><h3>${current?'编辑':'新增'}${itemLabel}</h3><div class="field-grid">${fields.filter(([key])=>key!=='status').map(([key,label])=>`<label>${esc(label)}<input name="${key}" type="${['start','end'].includes(key)?'date':['landing','banner'].includes(key)?'url':'text'}" value="${esc(['landing','banner'].includes(key)&&current?.[key]?new URL(current[key],location.href).href:current?.[key])}" ${['dealType','collection','offer','start','name',...(!campaign?['code']:['end'])].includes(key)?'required':''}></label>`).join('')}</div><label class="check"><input type="checkbox" name="enabled" ${current?.enabled===false?'':'checked'}>启用</label><div class="actions"><button class="primary">保存${itemLabel}</button>${btn('取消','asset-cancel')}</div></form>`:''}
          <p class="muted">状态按工作日期 ${esc(today)} 显示。写信时按预计发送日期匹配活动及折扣码。</p>
          ${table([itemLabel,'折扣码','优惠','有效期','状态','素材','操作'],upcoming)}`}
      </section>
      <form id="brand-form" class="panel brand-section"><h2>项目配置</h2>
        <div class="field-grid">
          ${[['name','品牌名','text'],['sender','发件人','text'],['programId','项目 ID','text'],['email','合作回邮邮箱','email'],['website','品牌官网','url'],['topSellers','畅销品清单','url'],['banners','Banner 素材库','url'],['coupons','折扣码清单','url']].map(([key,label,type])=>`<label>${label}<input name="brand-${key}" type="${type}" value="${esc(identity[key])}" ${['name','sender','programId'].includes(key)?'required':''}></label>`).join('')}
        </div>
        <p class="muted">官网或素材链接留空时，文案会提示待补充。</p>
        <div class="field-grid"><label>主营市场<select name="market">${select({US:'美国（US）',CA:'加拿大（CA）',UK:'英国（UK）',DE:'德国（DE）',AU:'澳大利亚（AU）'},b.market||'US')}</select></label><label>单个付费版位预算上限（USD）<input name="budget" type="number" min="0" step=".01" required value="${esc(b.budget)}"></label></div>
        <details class="brand-option"><summary>主营品类 <span class="muted">${esc(chosenCategories.join('、'))}</span></summary><input type="search" id="category-query" aria-label="搜索品类" placeholder="搜索品类"><div class="brand-checks">${checks(categories,'categoryChoice',chosenCategories)}</div></details>
        <h3>允许的推广方式</h3>
        <div class="brand-groups">${Object.entries(promotionGroups).map(([group,methods])=>`<details class="brand-option"><summary>${group}</summary><div class="brand-checks">${checks(methods,'promotion',chosenPromotions)}</div></details>`).join('')}</div>
        <label>自定义推广方式<input name="customPromotions" value="${esc(b.customPromotions||'')}" placeholder="用顿号分隔"></label>
        <h3>品牌禁止规则</h3><div class="brand-checks">${checks(presetBlocks,'block',restrictions)}<label class="check"><input type="checkbox" name="blockDisplay" ${b.blockDisplay?'checked':''}>排除 Display &amp; Media 主类型</label></div>
        <label>其他禁止规则<input name="blockedMethods" value="${esc(restrictions.filter(x=>!presetBlocks.includes(x)).join('、'))}" placeholder="用顿号分隔"></label>
        <div class="field-grid"><label>基础 CPA（%）<input name="commission" type="number" min="0" max="100" step=".01" required value="${esc(b.commission)}"></label><label>最高 CPA（%）<input name="cap" type="number" min="0" max="100" step=".01" required value="${esc(b.cap)}"></label></div>
        <label class="check"><input name="samples" type="checkbox" ${b.samples?'checked':''}>支持寄样</label><button class="primary">保存项目配置</button><p class="muted" role="status">${esc(savedBudgetMsg)}</p>
      </form>
      <section class="panel brand-section"><h2>品牌资产链接</h2>
        <ul class="brand-links">
          <li>${resourceLink(identity.website,identity.name+' 品牌主页')||'品牌主页待补充'}</li>
          <li>${resourceLink(identity.coupons,'折扣码清单')||'折扣码清单待补充'}</li>
          <li>${resourceLink('resources#campaigns','营销活动与素材')} · ${resourceLink(identity.banners,'Banner 素材库')||'Banner 素材待补充'}</li>
          <li>Top Sellers 爆品清单 · ${topLinks}</li>
          ${state.assets.filter(x=>webLink(x.landing)||webLink(x.banner)).map(x=>`<li>${esc(x.name)} · ${assetLinks(x)}</li>`).join('')}
          ${state.coupons.filter(x=>webLink(x.landing)).map(x=>`<li>${esc(x.code)} · ${resourceLink(x.landing,'折扣码落地页')}</li>`).join('')}
          ${otherLinks.map(([name,url])=>`<li>${resourceLink(url,name)}</li>`).join('')}
        </ul>
      </section>
    </div>`;
}
function render() {
  $('#breadcrumb').textContent=routes[route];
  document.querySelectorAll('[data-route]').forEach(node=>node.setAttribute('aria-current',node.dataset.route===route?'page':'false'));
  $('#view').innerHTML=({home,screen,outreach:writingDesk,ledger,inbox,brand})[route]();
  $('#screen-decision')?.showModal();
}

function scheduleText(value,zone) {
  let day=new Date(value+'T00:00:00Z');
  if(Number.isNaN(day.valueOf())) return '日期待核实';
  while([0,6].includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate()+1);
  const dayText=day.toISOString().slice(0,10);
  if(!zone) return dayText+' · 北京时间 21:30（时区待核实）';
  const zoneParts=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'shortOffset'}).formatToParts(new Date(dayText+'T15:00:00Z'));
  const offset=zoneParts.find(p=>p.type==='timeZoneName')?.value.match(/GMT([+-]\d+)(?::(\d+))?/);
  const sameDayMinutes=offset?(Number(offset[1])*60+Math.sign(Number(offset[1]))*Number(offset[2]||0)):0;
  const instant=new Date(new Date(dayText+'T09:30:00Z').getTime()-sameDayMinutes*60000);
  const beijing=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(instant);
  return `${dayText} 09:30（${zone}） · 北京 ${beijing}`;
}
function addLog(status) {
  const a=account(),d=draft();
  if(!d||a.screenDecision==='stop'||!readyOutreach(d)||!followingUp&&!canOutreach(a,purpose,channel)||(channel==='mail'&&!a.email)||(channel==='form'&&!a.form)) return notify('先核对渠道和账号状态。');
  if(channel==='awin'&&Array.from(d.body).length>1000) return notify('站内信英文正文超过 1,000 字符。');
  if(d.asset&&!usableAssets(state,date).some(x=>x.name===d.asset&&(!Object.hasOwn(d,'assetCodes')||d.assetCodes===x.code))) return notify('活动或折扣码已有变更，请重新生成文案。');
  const nextDate=purpose==='campaign'?'':followUpDate||outreachDue(date);
  if(nextDate&&nextDate<date) return notify('下次跟进日应在发送日当天或之后。');
  const latest=newest(state,a.key,purpose,channel);
  if(latest?.status===status&&latest.body===d.body&&latest.subject===d.subject&&latest.date===date) return notify('同一条记录已保存，可在跟进总表调整下次跟进日。');
  const simulation=status==='模拟已触达'&&initialPurpose(purpose);
  const record=simulation?setRoundMark(a,purpose,activeRoundScope(),channel):null;
  if(simulation&&!record)return notify('该渠道本轮已登记。');
  const prior=newest(state,a.key,purpose);
  const round=record?.id||(prior?.date===date&&prior.channel!==channel?prior.round||prior.id:crypto.randomUUID());
  if(prior?.id===round)prior.round=round;
  state.logs.unshift({...d,id:crypto.randomUUID(),key:a.key,purpose,channel,round,status,date,followUpDate:nextDate,thread:a.group==='MeadowBridge'?'meadowbridge-us':a.key});
  if(followingUp&&status==='模拟已触达'&&state.progress?.[a.key]?.stage==='等待回复'){
    state.progress[a.key].date=nextDate;
  }
  preview=null;save();render();notify('已登记到跟进台账');
}
async function applyAssessment(a) {
  if(screeningNow.has(a.key))return;
  const progress=(name,page,total)=>{
    const label=name?`正在读取 ${name}${page?` · ${page}/${total} 页`:''}`:'正在核查资料…';
    screeningNow.set(a.key,label);
    const node=$('#screen-progress');
    if(node&&detail===a.key)node.textContent=label;
  };
  progress();render();
  try {
    const [read,official]=await Promise.all([
      readMediaEvidence(a.kitFiles||[],materialFile,progress),
      /^https?:/i.test(a.website||'')?readOfficialSite(a.website,progress):null
    ]);
    const current=state.accounts.find(item=>item.key===a.key);
    if(!current)return;
    const input={...current,readEvidence:read.sources,websiteEvidence:official?.sources||[]};
    input.awinTypes??=[input.type];
    const result=outcome(input,official);
    const checkedAt=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date());
    const {sources,results}=read;
    Object.assign(current,result,{awinTypes:input.awinTypes,checkedAt,
      score:input.manualScore||result.score,reason:input.manualReason||result.reason,fileReadResults:results,
      officialSite:official?{status:official.status,count:official.count,missed:official.missed,cached:official.cached}:null,
      websiteContacts:official?.contacts||[],
      evidenceCount:(official?.sources.length||0)+sources.length+[input.profile,input.evidence,input.placement,input.website&&!/^https?:/i.test(input.website)?input.website:''].filter(Boolean).length,
      partnershipFit:result.partnershipFit});
    save();
    return true;
  } finally {screeningNow.delete(a.key);render();}
}
function loadWriter(a,p,chosenChannel='mail',isFollowUp=false) {
  returnWriterMode=route==='outreach'&&writerMode==='reply'?'reply':'outreach';
  followUpScope=isFollowUp?accountProgress(state,a).followUpLog?.id||'reminder':'initial';
  writerMode='outreach';legacyWriter=true;batchId='';followingUp=isFollowUp;selected=a.key;purpose=p;channel=chosenChannel;asset='';version='A';date=state.workDate||DEMO_DATE;followUpDate='';preview=null;go('outreach');
}
async function makeDraft() {
  const target=draftKey();
  if(mailWriting.has(target))return;
  const publisher=account(), identity=currentBrand(), revision=state.brand.copyRevision||0, profileRevision=publisher.profileRevision||0, active=()=>route==='outreach'&&legacyWriter&&draftKey()===target;
  mailWriting.add(target);if(active())render();
  try {
    const prior=accountProgress(state,publisher).followUpLog;
    const d=followingUp && prior?{
      subject:channel==='form'&&!publisher.formSubject?'':`Follow-up: ${identity.name} US and ${publisher.name}`,
      subjectZh:channel==='form'&&!publisher.formSubject?'':`跟进 ${identity.name} 美国站联盟合作`,
      hasSubject:channel!=='form'||Boolean(publisher.formSubject),
      body:`Hi ${publisher.name} Team,

I'm following up on our ${purpose==='invitation'?'invitation to join':purpose==='reply'?'last reply about':'note about activating'} the ${identity.name} US affiliate programme. Could you let us know whether it might be a fit, or point us to the right contact?

Best regards,
${identity.sender} | ${identity.name} Affiliate Team`,
      zh:`${publisher.name} 团队，你们好！

想跟进一下此前的 ${identity.name} 美国站联盟合作${purpose==='invitation'?'邀请':purpose==='reply'?'回复':'激活邮件'}。方便告诉我们是否有合作意向，或推荐合适的联系人吗？

谢谢！
${identity.sender}｜${identity.name} 联盟团队`,
      asset:'',date,version
    }:await prepareMail(publisher,purpose,channel,{date,asset,templateId:calledTemplate});
    if((state.brand.copyRevision||0)!==revision||(publisher.profileRevision||0)!==profileRevision)return;
    state.drafts[target]={...d,copyRevision:revision,profileRevision};save();
    if(active())notify(d.translationStatus||d.personalizationStatus||'英中文案已生成');
  } catch(e){notify(e.message);}
  finally{mailWriting.delete(target);if(active())render();}
}
function parseCsv(raw){
  const rows=[];let row=[],field='',quoted=false;
  const push=()=>{row.push(field.trim());field='';if(row.some(Boolean))rows.push(row);row=[];};
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(c==='"'&&quoted&&raw[i+1]==='"'){field+='"';i++;}
    else if(c==='"')quoted=!quoted;
    else if(!quoted&&c===','){row.push(field.trim());field='';}
    else if(!quoted&&c==='\n')push();
    else field+=c;
  }
  if(quoted)throw new Error('CSV 含有未闭合的引号。');
  push();const headers=rows.shift()||[];
  return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
}
function openScreenDecision(mode,key) {
  decisionKeys=key?[key]:visibleCandidates().filter(a=>checkedKeys.has(a.key)).map(a=>a.key);
  if(!decisionKeys.length)return notify('请先勾选联盟客');
  decisionMode=mode;decisionFromBatch=!key;render();
}
const actions={
  'website-panel'(){websiteOpen=!websiteOpen;render();},
  async 'website-continue'(){
    if(websiteWriting)return;
    const result=websiteResult;
    if(!result?.fit||result.score!=='建议触达')return;
    const id=result.facts?.id||result.enteredId||'';
    const status=projectStatus(result.projectStatus);
    if(!id&&['已加入','已邀请 · 待回应'].includes(status))return notify('请补充该 Awin 账号的 Campaign ID 后再继续。');
    const publisherKey=id?PROJECT+':'+id:PROJECT+':site:'+new URL(result.website).hostname.toLowerCase().replace(/^www\./,'');
    const existing=state.accounts.find(a=>a.key===publisherKey);
    if(existing?.screenDecision==='stop')return notify('此联盟客已停止触达，请先在筛选历史核对。');
    const contacts=result.official?.contacts||[];
    const account={...existing,key:publisherKey,id,name:result.name,website:result.website,
      type:result.facts?.type||'待核实',status:status==='待核实'&&existing?projectStatus(existing.status):status,
      awinAccount:id?'known':'unknown',screenDecision:'continue',checkedAt:'website',score:result.score,
      reason:result.reason,proof:result.proof,profile:result.profile,partnershipFit:result.fit,
      websiteContacts:contacts,decisionDate:state.workDate||DEMO_DATE};
    account.email||=contacts.find(item=>item.kind==='email'&&item.role==='business')?.value;
    account.formUrl||=contacts.find(item=>item.kind==='form'&&item.role==='business')?.value;
    account.form||=Boolean(account.formUrl);
    if(existing)Object.assign(existing,account);else state.accounts.push(account);
    const kind=writerStage(account);
    websiteDraft=null;
    save();
    if(!canOutreach(account,kind)){render();return notify('已加入总表，待核实项目状态或跟进现有邀请。');}
    websiteWriting=true;render();
    const sendDate=state.workDate||DEMO_DATE;
    try{
      const generated=await prepareMail(account,kind,'mail',{date:sendDate});
      const key=JSON.stringify([account.key,kind,'mail',sendDate,'A','']);
      state.drafts[key]??=generated;
      if(websiteResult===result)websiteDraft={...generated,purpose:kind};
      save();
    }finally{websiteWriting=false;if(route==='screen')render();}

  },
  start(){detail=state.accounts[0].key;filter='全部';go('screen');},
  'summary-filter'(v){homeFilter=v;render();$('#home-queue').scrollIntoView({block:'nearest'});},
  'open-pause'(id){
    const m=route==='inbox'&&currentMail()?.id===id?currentMail():null;
    const item=m?{id,keys:m.keys,title:m.next,message:m}:followUpQueue(state).find(row=>row.id===id);
    if(!item)return;
    pauseItemId=id;
    const form=$('#pause-form');
    form.reset();
    form.elements.reason.value=item.message && advice(item.message,state.brand.budget).amount!==null?'budget':'later';
    $('#resume-label').hidden=false;
    $('#pause-context').textContent=state.accounts.find(a=>a.key===item.keys[0])?.name||item.title;
    $('#pause-dialog').showModal();
  },
  'cancel-pause'(){$('#pause-dialog').close();},
  'home-follow'(key){
    const a=state.accounts.find(account=>account.key===key);
    const last=a&&accountProgress(state,a).followUpLog;
    if(last){loadWriter(a,last.purpose,a.awinAccount==='unknown'||a.email?'mail':'awin',true);if(!draft())makeDraft();}
  },
  'home-outreach'(key){
    const a=state.accounts.find(account=>account.key===key);
    if(a)loadWriter(a,writerStage(a),a.awinAccount==='unknown'||a.email?'mail':'awin');
  },
  'writer-screen'(key){detail=key;filter='全部';go('screen');},
  'home-filter'(v){homeFilter=v;render();document.querySelector(`[data-action="home-filter"][data-value="${v}"]`)?.focus({preventScroll:true});},
  'back-home'(){mailId='';fromHomeMail=false;go('home');},
  'toggle-prospect'(v){
    const keys=todayProspectKeys(state);
    state.todayProspects=keys.includes(v)?keys.filter(key=>key!==v):[...keys,v];
    save();render();
  },
  'edit-candidate'(key){editingCandidate=detail=key;render();$('#candidate-edit input[name=name]')?.focus();},
  'cancel-candidate-edit'(){editingCandidate='';render();},
  detail(v){editingCandidate='';detail=v;render();},
  'close-detail'(){detail='';render();},
  filter(v){filter=v;render();},
  async 'read-awin-single'(){
    if(awinBusy||mediaBusy)return;
    const form=$('#add-account');
    const field=$('#awin-single-summary');
    if(!form||!field)return;
    awinBusy=true;
    try{
      const screens=await readScreens([...form.elements['awin-single'].files],name=>{field.textContent='正在识别 '+name;});
      const ids=[...new Set(screens.map(shot=>shot.id).filter(Boolean))];
      if(ids.length>1||screens.some(shot=>shot.issue.includes('多个')))throw new Error('这些截图包含多个 Campaign ID，请在批量导入中分组。');
      if(!form.isConnected)return;
      singleScreens=screens;
      const merged=mergeAwinScreens(screens);
      const links=$('#awin-single-files');
      links.replaceChildren(...screens.map(shot=>{
        const link=document.createElement('a');link.href=screenshotPreviewUrl(shot.file);link.textContent='查看原图 · '+shot.filename;link.target='_blank';link.rel='noopener';return link;
      }));
      for(const [label,value] of [['Campaign ID',ids[0]],['联盟客名称',merged.name],['推广网站',merged.website],['联盟客简介',merged.profile]]){
        const el=form.elements[label];
        if(value&&!el.value)el.value=value;
      }
      const fields=extractedFields(merged);
      for(const [label,key] of Object.entries(screenshotFields))if(!form.elements[label].value)form.elements[label].value=fields[key];
      if(form.elements['Awin 项目状态'].value==='待核实')form.elements['Awin 项目状态'].value=merged.status;
      if(!form.elements['Awin 类型'].selectedOptions.length)
        for(const option of form.elements['Awin 类型'].options)if(merged.types.includes(option.value))option.selected=true;
      const missing=['Campaign ID','联盟客名称','推广网站',...Object.keys(screenshotFields)].filter(name=>!form.elements[name].value);
      field.textContent=[screenshotSummary(merged),missing.length?'可补填：'+missing.join('、'):'',
        merged.statusConflict?'截图项目状态冲突，请人工确认。':merged.statusText?'请确认截图属于当前项目。':'Awin 项目状态待核实。'].filter(Boolean).join('。');
    }catch(error){singleScreens=[];field.textContent=error.message;}
    finally{awinBusy=false;}
  },
  'import-panel'(mode){if(mediaBusy||awinBusy)return;adding=adding===mode?'':mode;uploadPlan=[];singleScreens=[];awinBatch=null;resetMediaSelection();render();},
  'screen-mode'(mode){screenMode=mode;detail='';checkedKeys.clear();render();},
  async 'evidence-sample'(){
    const sampleKey=`${PROJECT}:9299`;
    if(mediaBusy||screeningNow.has(sampleKey))return;
    const existing=state.accounts.find(a=>a.key===sampleKey);
    if(existing){
      detail=sampleKey;filter='全部';screenMode=existing.screenDecision?'history':'pending';
      render();
      if(!existing.screenDecision)return actions['screen-one'](sampleKey);
      return;
    }
    mediaBusy=true;
    try {
      const response=await fetch('sample-media-kit.pdf');
      if(!response.ok)throw new Error('无法打开样例 PDF，请重试。');
      const file=new File([await response.blob()],'Harborleaf Media Kit.pdf',{type:'application/pdf'});
      const entries=await mediaEntries([file]);
      await saveCandidateMedia(entries,accounts=>accounts.concat({
        key:sampleKey,id:'9299',name:'Harborleaf Garden Guides',type:'Content & Influencer',
        awinTypes:['Content & Influencer'],status:'未加入',score:'待筛选',
        email:'partners@harborleaf.example',kitFiles:entries.map(mediaMetadata)
      }));
    }catch(error){return notify(error.message||'无法载入样例。');}
    finally{mediaBusy=false;}
    detail=sampleKey;filter='全部';screenMode='pending';
    return actions['screen-one'](sampleKey);
  },
  async 'screen-one'(key){
    const candidate=candidateQueue().find(item=>item.key===key);
    if(!candidate||screeningNow.has(key))return;
    detail=key;filter='全部';
    try {if(await applyAssessment(candidate))notify('筛选完成 · '+candidate.score);}
    catch{notify('本次筛选未完成，请重新筛选。');}
  },
  async 'screen-batch'(){
    const list=visibleCandidates().filter(a=>checkedKeys.has(a.key)&&!screeningNow.has(a.key));
    if(!list.length)return notify('请先勾选要筛选的联盟客');
    filter='全部';
    let count=0;
    for(const candidate of list){
      if(route!=='screen')break;
      detail=candidate.key;
      try{if(await applyAssessment(candidate))count++;}catch{/* report partial completion below */}
    }
    notify(`已完成 ${count} / ${list.length} 家筛选`);
  },
  'ask-continue'(key){openScreenDecision('continue',key);},
  'ask-stop'(key){openScreenDecision('stop',key);},
  'screen-cancel'(){decisionMode='';decisionKeys=[];render();},
  'screen-restore'(key){
    const a=state.accounts.find(x=>x.key===key&&x.screenDecision==='stop');
    if(a)restoreCandidates([a]);
  },
  'screen-undo-stop'(){
    const batch=lastStoppedBatch();
    if(!batch.length)return;
    delete state.lastCandidateStopBatch;
    restoreCandidates(batch);
    notify(`已恢复 ${batch.length} 家联盟客到待筛选队列`);
  },
  async 'import-commit'(){
    if(mediaBusy)return;
    const rows=uploadPlan.filter(result=>result.account);
    if(!rows.length)return;
    let count=0, attachmentCount=0;
    if(adding==='awin'){
      for(const row of rows){
        const a=state.accounts.find(account=>account.key===row.account.key);
        if(!a)continue;
        const changed=a.status!=='已加入';
        a.status=row.status;
        if(row.status==='已加入'&&(changed||!a.joinedDate||row.joinedDate))a.joinedDate=row.joinedDate||a.joinedDate||state.workDate||DEMO_DATE;
        if(row.status!=='已加入')delete a.joinedDate;
        count++;
      }
      save();
    }else{
      const {plans}=mediaImportAssignment(rows,sharedKitFiles,rowKitFiles);
      if(plans.some(plan=>plan.issues.length))return notify('请补齐预览里列出的 Media Kit 附件。');
      mediaBusy=true;
      try{
        const files=[], additions=[];
        for(const [index,row] of rows.entries()){
          if(candidateByPublisherId(row.account.id)||state.accounts.some(a=>a.key===row.account.key))continue;
          const entries=await mediaEntries(plans[index].files);
          files.push(...entries);
          additions.push({...row.account,kitFiles:entries.map(mediaMetadata)});
        }
        await saveCandidateMedia(files,accounts=>accounts.concat(additions));
        count=additions.length;
        attachmentCount=files.length;
      }catch(error){return notify(error.message||'无法保存导入文件，请检查浏览器存储空间。');}
      finally{mediaBusy=false;}
    }
    uploadPlan=[];resetMediaSelection();adding='';screenMode='pending';filter='全部';render();
    notify(`已处理 ${count} 条${attachmentCount?` · ${attachmentCount} 个附件`:''}`);
  },
  'sample-evidence'(){const field=$('#evidence textarea');field.value='Our US readers browse the Garden Workshop buying guide, featuring garden tools and raised beds.';field.focus();},
  next(v){const [k,a]=JSON.parse(v);selected=k;if(a==='detail'){detail=k;render();}else if(a==='ledger'){actions['work-record'](k);}else if(a==='inbox'){actions['work-mail'](messagesFor(state).find(m=>state.reviews[m.id]?.keys.includes(k))?.id||'');}else loadWriter(account(),a);},
  purpose(v){purpose=v;preview=null;render();},
  channel(v){channel=v;preview=null;render();},
  generate:makeDraft,
  'outreach-translate'(){const d=draft();return syncOutreachChinese(d,()=>{if(route==='outreach'&&draft()===d)render();});},
  'outreach-translate-batch'(ch){
    const batch=storedBatch();
    const entry=batch?.entries.find(item=>item.key===selectedBatchAccount)||batch?.entries[0];
    const d=entry?.outputs.find(output=>output.channel===ch&&!output.status);
    return syncOutreachChinese(d,()=>{
      const partner=state.accounts.find(a=>a.key===entry.key);
      d.warning=batchChannelIssue(ch,d,partner||{});save();
      if(storedBatch()===batch)render();
    });
  },
  async copy(){const d=draft();if(!d)return;try{await navigator.clipboard.writeText([d.subject,d.body].filter(Boolean).join('\n\n'));notify('英文已复制');}catch{const field=$('#copy-body');field.focus();field.select();notify('请选择复制英文正文');}},
  queue(){preview=true;render();},
  'cancel-preview'(){preview=null;render();},
  'round-skip'(value){
    const [context,ch]=JSON.parse(value);
    const {a,kind,scope}=simulationContext(context);
    if(!a||a.screenDecision==='stop'||!initialPurpose(kind)||!requiredChannels(a,kind,scope).includes(ch))return;
    const suggested=ch==='mail'&&!a.email?'暂无商务邮箱':ch==='form'&&!a.form?'暂无商务表单':'';
    const reason=window.prompt('填写跳过原因',suggested)?.trim();
    if(!reason||!setRoundMark(a,kind,scope,ch,reason.slice(0,200)))return;
    save();render();notify('已登记模拟跳过');
  },
  'round-invite'(context){
    const {a,kind,scope, date:sendDate}=simulationContext(context);
    if(!a||a.screenDecision==='stop'||!requiredChannels(a,kind,scope).includes('invite'))return;
    const round=setRoundMark(a,kind,scope,'invite');
    if(!round)return notify('该项目邀请本轮已登记。');
    state.logs.push({id:crypto.randomUUID(),key:a.key,purpose:kind,channel:'invite',round:round.id,status:'模拟已触达',
      date:context==='single'?sendDate:state.workDate||DEMO_DATE,followUpDate:outreachDue(sendDate),subject:'模拟 Awin 项目邀请',body:'',thread:a.key});
    save();render();notify('已单独登记模拟项目邀请');
  },
  'round-finish':finishSimulation,
  log:addLog,
  ledger(){followRecord=false;ledgerFilter='全部';ledgerQuery='';ledgerKey='';go('ledger');},
  'ledger-filter'(v){ledgerFilter=v;ledgerKey='';listPages.ledger=1;render();},
  'clear-search'(){ledgerQuery='';ledgerKey='';listPages.ledger=1;render();},
  'work-record'(v){followRecord=false;ledgerFilter='全部';ledgerQuery='';ledgerKey=v;go('ledger');},
  'follow-record'(v){followRecord=true;ledgerFilter='全部';ledgerQuery='';ledgerKey=v;go('ledger');},
  'prepare-follow-up'(v){
    const a=state.accounts.find(account=>account.key===ledgerKey);
    const prior=a&&accountProgress(state,a).followUpLog;
    if(prior){loadWriter(a,prior.purpose,v,true);makeDraft();}
  },
  'close-record'(){ledgerKey='';followRecord=false;render();},
  'work-mail'(v){fromHomeMail=route==='home';inboxFilter='all';mailId=v;go('inbox');},
  'inbox-filter'(v){inboxFilter=v;mailId='';listPages.inbox=1;render();},
  'open-ledger-row'(v){followRecord=false;ledgerKey=v;render();},
  'list-page'(value){
    const [scope,target]=value.split(':');
    listPages[scope]=Number(target);
    if(scope==='ledger')ledgerKey='';
    render();
    document.querySelector(`[data-paged-list="${scope}"] [aria-current="page"]`)?.focus();
  },
  'finish-task'(v){const t=state.tasks.find(x=>x.id===v);if(t){t.done=true;save();render();}},
  'finish-reminder'(id){
    if(!followUpQueue(state).some(item=>item.id===id&&item.reminder))return;
    (state.handledReminders??=[]).push(id);
    save();render();$('#home-queue').focus({preventScroll:true});notify('跟进提醒已标记为已处理');
  },
  scan(){
    if(route==='home'){
      const added=appendSampleScan(state);
      homeFilter='all';
      listPages.reply=listPages.ledger=listPages.inbox=1;
      ledgerFilter='全部';ledgerQuery='';ledgerKey='';inboxFilter='all';
      save();
      render();
      notify(`已新增 ${added} 条示例跟进记录`);
      return;
    }
    state.scanned=true;
    state.lastScanAt=new Date().toISOString();
    save();
    render();
    notify(`已读取 ${messagesFor(state).length} 封示例回信，${counts(state).inbox} 封待处理`);
  },
  'open-mail'(v){fromHomeMail=false;mailId=v;go('inbox');},
  'close-mail'(){mailId='';render();},
  'budget-link'(){go('brand');},
  'return-mail'(){go('inbox');},
  reanalyze(){render();notify('已按当前品牌预算重新分析');},
  'writer-mode'(mode){
    writerMode=mode;legacyWriter=false;batchId='';templateEdit='';calledTemplate='';if(mode==='reply')replyId='';go('outreach');
  },
  'other-kind'(kind){otherKind=kind;calledTemplate='';render();},
  'writer-candidates'(){go('screen');},
  'writer-inbox'(){mailId='';fromHomeMail=false;go('inbox');},
  'writer-message'(id){mailId=id;go('inbox');},
  'template-edit'(id){templateEdit=id;render();$('#save-template')?.scrollIntoView({block:'nearest'});},
  'template-use'(id){
    const t=templatesFor(state).find(item=>item.id===id);
    if(!t)return;
    if(legacyWriter&&['invitation','activation'].includes(t.kind)){
      const partner=account();
      if(!canOutreach(partner,t.kind,t.channel)||chosenTemplate(state,t.kind,t.channel,partner,id)?.id!==id){
        return notify('请选择与该联盟客的 Awin 账号和项目状态相符的模板。');
      }
      purpose=t.kind;channel=t.channel;calledTemplate=id;makeDraft();return;
    }
    if(writerMode==='other')otherKind=t.kind;
    batchId='';templateEdit='';calledTemplate=id;go('outreach');
    $('#make-batch')?.focus();notify('已调用「'+t.name+'」');
  },
  'template-default'(id){
    const item=templatesFor(state).find(template=>template.id===id);
    if(!item||item.slot==='custom')return;
    (state.templateDefaults??={})[item.slot]=id;
    save();render();notify('已设为该场景和渠道的默认模板');
  },
  'batch-open'(id){batchId=id;selectedBatchAccount='';editingOutput='';go('outreach');},
  'batch-close'(){batchId='';selectedBatchAccount='';go('outreach');},
  'batch-account'(key){selectedBatchAccount=key;editingOutput='';render();},
  'batch-edit'(ch){editingOutput=ch;render();},
  'batch-log'(ch){
    const batch=storedBatch();
    const item=batch?.entries.find(entry=>entry.key===selectedBatchAccount)||batch?.entries[0];
    const d=item?.outputs.find(output=>output.channel===ch);
    const partner=state.accounts.find(a=>a.key===item?.key);
    if(!d||!partner||batchChannelIssue(ch,d,partner)||d.status||partner.screenDecision==='stop')return;
    if(['invitation','activation'].includes(item.kind)&&!canOutreach(partner,item.kind,ch))return notify('项目状态已有变化，请重新生成文案。');
    if(!batchAssetsValid(batch,d))return notify('活动或折扣码已变更，请使用有效素材重新生成。');
    const sendDate=state.workDate||DEMO_DATE;
    if(sendDate<batch.date)return notify('工作日期早于预计发送日。请在实际触达后登记。');
    if(!batchAssetsValid(batch,d,sendDate))return notify('按登记日期检查，活动或折扣码已不适用。');
    const next=['invitation','activation'].includes(item.kind)?outreachDue(sendDate):'';
    const initial=initialPurpose(item.kind);
    const round=initial?setRoundMark(partner,item.kind,'initial',ch):null;
    if(initial&&!round)return notify('该渠道本轮已登记。');
    d.status='模拟已触达';
    state.logs.unshift({...d,id:crypto.randomUUID(),key:item.key,thread:partner.group==='MeadowBridge'?'meadowbridge-us':item.key,channel:ch,purpose:item.kind,
      date:sendDate,followUpDate:next,status:'模拟已触达',round:round?.id||batch.id,customLabel:batch.customLabel});
    save();render();notify('已更新跟进总表');
  },
  async 'copy-text'(value){try{await navigator.clipboard.writeText(value);notify('已复制');}catch{notify('无法访问剪贴板，请选中文案后手动复制。');}},
  'copy-reply'(field){
    const d=replyDraft();
    if(d)actions['copy-text'](field==='full'?[d.subject,d.body].join('\n\n'):field==='fullZh'?[d.subjectZh,d.zh].join('\n\n'):d[field]);
  },
  'reply-advice'(){const m=replyMessage();if(m)return runReplyAssistant(m,'advice');},
  'reply-translate'(){const m=replyMessage();if(m)return runReplyAssistant(m,'translate');},
  'reply-use-points'(){
    const suggestion=state.replyAdvice?.[replyId]?.points;
    if(!suggestion)return;
    const prior=state.replyPoints?.[replyId]?.trim();
    (state.replyPoints??={})[replyId]=prior?prior+'\n'+suggestion:suggestion;
    save();render();$('#reply-points')?.focus();
  },
  'reply-manual'(){
    const m=replyMessage();
    if(!m||replyRecord(m.id)||replyDraft())return;
    (state.replyDrafts??={})[m.id]={subject:/^re:/i.test(m.subject)?m.subject:'Re: '+m.subject,body:'',subjectZh:'',zh:'',edited:false};
    save();render();$('#reply-body')?.focus();
  },
  'reply-start'(id){
    const m=messagesFor(state).find(message=>message.id===id&&message.kind==='人工回复');
    if(!m)return;
    replyId=id;writerMode='reply';legacyWriter=false;batchId='';templateEdit='';
    go('outreach');
    if(!state.replyAdvice?.[id]&&!replyRecord(id))return runReplyAssistant(m,'advice');
  },
  'reply-list'(){replyId='';render();},
  'resume-mail'(id){delete state.pausedItems?.[id];save();render();notify('已恢复跟进');},
  'brand-tab'(value){brandTab=value;editAsset='';brandPlan=[];render();},
  'asset-edit'(value){editAsset=value;brandPlan=[];render();},
  'asset-cancel'(){editAsset='';brandPlan=[];render();},
  'asset-import'(){
    const rows=state[brandTab];
    const valid=brandPlan.filter(x=>x.value);
    if(!valid.length)return;
    for(const {value} of valid){
      const index=rows.findIndex(x=>assetKey(x)===assetKey(value));
      if(index<0)rows.push(value);else rows[index]=value;
    }
    save();editAsset='';brandPlan=[];render();notify(`已导入 ${valid.length} 条记录`);
  }

};
document.addEventListener('click', e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.route){if(button.dataset.route==='outreach'){writerMode='outreach';legacyWriter=false;batchId='';templateEdit='';calledTemplate='';}if(button.dataset.route==='inbox'){mailId='';fromHomeMail=false;}go(button.dataset.route);return;}
  if(button.id==='reset'){
    if(!window.confirm('恢复示例数据？这会清除当前浏览器里的工作台修改。'))return;
    listPages.reply=listPages.ledger=listPages.inbox=1;
    state=setupAssets(seed());writerMode='outreach';legacyWriter=false;batchId='';replyId='';calledTemplate='';templateEdit='';batchDate='';brandTab='coupons';editAsset='';brandPlan=[];homeFilter='all';followingUp=false;followRecord=false;fromHomeMail=false;selected=state.accounts[0].key;detail='';filter='全部';ledgerFilter='全部';ledgerQuery='';ledgerKey='';followUpDate='';mailId='';inboxFilter='all';savedBudgetMsg='';adding=false;asset='';version='A';purpose='activation';channel='mail';date=DEMO_DATE;preview=null;save();go('home');return;
  }
  actions[button.dataset.action]?.(button.dataset.value);
});
document.addEventListener('input',e=>{
  if(e.target.id==='category-query'){
    const query=e.target.value.trim().toLowerCase();
    e.target.parentNode.querySelectorAll('.brand-checks label').forEach(label=>{label.hidden=!label.textContent.toLowerCase().includes(query);});
  }

  if(e.target.id==='reply-points'&&replyId){
    (state.replyPoints??={})[replyId]=e.target.value;save();return;
  }
  if(e.target.id.startsWith('reply-')&&replyDraft()){
    const field=e.target.id.slice('reply-'.length);
    if(['subject','body','subjectZh','zh'].includes(field)){
      const current=replyDraft();current[field]=e.target.value;
      if(['subject','body'].includes(field)){current.edited=true;$('#reply-review-hint').hidden=false;}
      save();
    }
  }
  const d=draft();
  if(!d||!['copy-body','subject'].includes(e.target.id))return;
  d[e.target.id==='subject'?'subject':'body']=e.target.value;d.edited=true;
  d.translationStatus='中文待更新';
  if($('#outreach-review-hint'))$('#outreach-review-hint').hidden=false;
  save();
  if($('#length'))$('#length').textContent=`${Array.from(d.body).length} / 1,000 字符`;
});
document.addEventListener('cancel',e=>{
  if(e.target.id==='screen-decision'){decisionMode='';decisionKeys=[];render();}
},true);
document.addEventListener('change',async e=>{
  const el=e.target;
  if(el.id==='batch-kit-extra'||el.dataset?.kitRow){
    if(mediaBusy)return;
    const files=Array.from(el.files||[]);
    const mode=adding, current=uploadPlan;
    try{
      await validateMediaFiles(files);
      if(mode!=='csv'||adding!==mode||uploadPlan!==current)return;
      const row=el.dataset?.kitRow;
      if(row)rowKitFiles.set(row,mergeMediaFiles(rowKitFiles.get(row)||[],files));
      else sharedKitFiles=mergeMediaFiles(sharedKitFiles,files);
      render();
    }catch(error){notify(error.message);}
    return;
  }
  if(el.name==='awin-single'){
    singleScreens=[];
    if(el.files.length)await actions['read-awin-single']();
    return;
  }
  if(['awin-many','awin-folder'].includes(el.name)&&el.files.length){
    el.form.requestSubmit();return;
  }
  const edit=el.form?.id==='confirm-awin-batch'&&el.name.match(/^([a-z]+)-(\d+)$/);
  if(edit&&awinBatch){
    (awinBatch.edits[edit[2]]??={})[edit[1]]=el.value;
    return;
  }
  if(el.dataset.awinMatch!==undefined&&awinBatch){
    awinBatch.manual[el.dataset.awinMatch]=el.value;
    $('#awin-batch-preview').innerHTML=batchScreenshotPreview();return;
  }
  if(el.id==='word-template'){
    const file=el.files[0];
    if(!file)return;
    try{
      const body=await readWordTemplate(file);
      if(el.isConnected){$('#template-body').value=body;notify('已读取英文正文，请预览后保存模板。');}
    }catch(error){notify(error.message||'Word 文件无法读取。');}
    return;
  }
  if(el.id==='batch-date'){
    if(el.value){
      batchDate=el.value;
      const options=$('#make-batch select[name="asset"]');
      if(options){
        const list=otherKind==='campaign'?usableAssets(state,batchDate).map(x=>[x.name,x.name]):
          state.coupons.filter(x=>['生效中','长期有效'].includes(assetStatus(x,batchDate))).map(x=>[x.code,x.code+' · '+x.collection]);
        const prior=options.value;
        options.innerHTML=select({'':'请选择',...Object.fromEntries(list)},prior);
      }
    }
    return;
  }
  if(el.form?.id==='pause-form'&&el.name==='reason')$('#resume-label').hidden=el.value==='declined';
  if(el.id==='select-screen'){for(const a of visibleCandidates()){if(el.checked)checkedKeys.add(a.key);else checkedKeys.delete(a.key);}render();return;}
  if(el.dataset?.candidate){if(el.checked)checkedKeys.add(el.dataset.candidate);else checkedKeys.delete(el.dataset.candidate);render();return;}
  if(el.id==='writer-account'){const a=state.accounts.find(a=>a.key===el.value);return loadWriter(a,a.status==='未加入'?'invitation':'activation');}
  if(el.id==='send-date'){if(el.value)date=el.value;followUpDate='';preview=null;render();}
  if(el.id==='follow-date'){followUpDate=el.value;}
  if(el.id==='work-date'&&el.value){state.workDate=el.value;save();render();}
  if(el.id==='template'){version=el.value;render();}
  if(el.id==='asset'){asset=el.value;render();}
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const values=new FormData(e.target), form=e.target.getAttribute('id');
  if(form==='pause-form'){
    const m=route==='inbox'&&currentMail()?.id===pauseItemId?currentMail():null;
    const item=m?{id:m.id,keys:m.keys,title:m.next}:followUpQueue(state).find(row=>row.id===pauseItemId);
    const reason=values.get('reason'),resume=values.get('resume');
    if(m&&reason==='later'&&!resume)return notify('请选择之后重新跟进的日期。');
    if(!pauseFollowUp(state,item,reason,resume,String(values.get('note')||'').trim(),Boolean(m)))return notify('请核对暂缓原因和恢复日期。');
    $('#pause-dialog').close();save();render();notify('已移出今日清单并更新跟进总表');return;
  }
  if(form==='save-template'){
    const current=templatesFor(state).find(t=>t.id===templateEdit);
    const slot=templateSlots.find(t=>t.id===values.get('slot'));
    if(!current&&(!slot||templateEdit!=='new'))return;
    const item=current?{...current}:{...slot,id:crypto.randomUUID(),slot:slot.id,customTemplate:true};
    if(item.customTemplate){
      item.name=String(values.get('name')||'').trim();
      if(!item.name)return notify('请填写模板名称。');
    }
    for(const field of ['title','body','subjectZh','zh'])item[field]=String(values.get(field)||'').trim();
    if(!item.body)return notify('请填写英文正文。');
    if(item.customTemplate&&(!item.zh||item.channel!=='form'&&(!item.title||!item.subjectZh)))return notify('请填写英中正文和适用的邮件主题。');
    if(item.body.length+item.zh.length>40000)return notify('模板正文过长，请精简后保存。');
    (state.writingTemplates??={})[item.id]=item;
    templateEdit=item.id;
    save();render();notify('模板已保存，可在写信时调用。');return;
  }
  if(form==='batch-draft-edit'){
    const batch=storedBatch();
    const entry=batch?.entries.find(item=>item.key===selectedBatchAccount)||batch?.entries[0];
    const output=entry?.outputs.find(d=>d.channel===values.get('channel')&&!d.status);
    const partner=state.accounts.find(a=>a.key===entry?.key);
    if(!output||!partner)return;
    const body=String(values.get('body')||'').trim();
    if(!body)return notify('请填写英文正文。');
    const subject=String(values.get('subject')||'').trim();
    const changed=output.body!==body||output.subject!==subject;
    output.body=body;
    output.zh=String(values.get('zh')||'').trim();
    output.subject=subject;
    if(changed&&['invitation','activation'].includes(entry.kind))output.translationStatus='中文待更新';
    output.subjectZh=String(values.get('subjectZh')||'').trim();
    output.warning=batchChannelIssue(output.channel,output,partner);
    editingOutput='';save();render();notify('批次文案已更新');return;
  }
  if(form==='make-batch'){
    const error=await makeBatch(values);
    if(error)notify(error);
    return;
  }
  if(form==='reply-compose'){
    const m=replyMessage();
    if(!m||replyRecord(m.id))return;
    if(replyDraft()?.edited&&!window.confirm('重新生成会替换刚才编辑的草稿，继续吗？'))return;
    (state.replyPoints??={})[m.id]=String(values.get('points')||'');
    save();return runReplyAssistant(m,'draft');
  }
  if(form==='reply-send'){
    const m=replyMessage(),current=replyDraft();
    if(!m||!current)return;
    if(activeMailPause(m.id))return notify('请先在回信简报恢复这封邮件的跟进。');
    const snapshot={...current};
    for(const field of ['subject','body','subjectZh','zh'])snapshot[field]=String(values.get(field)||'').trim();
    const chosen=m.keys.length>1?values.getAll('account'):m.keys;
    if(!recordSentReply(state,m,chosen,snapshot,values.get('sentDate')))return notify('请核对发送日期、英文正文和关联账号。');
    save();
    mailId=m.id;go('inbox');
    notify('回复已登记，首页待办和跟进总表已更新。');return;
  }
  if(form==='ledger-search'){ledgerQuery=String(values.get('query')).trim();ledgerKey='';listPages.ledger=1;render();return;}
  if(form==='channel-reply'){
    const progress=state.progress??={};
    const note=progress[ledgerKey]||{};
    progress[ledgerKey]={...note,stage:'洽谈中',summary:`${state.workDate||DEMO_DATE} · ${channels[values.get('channel')]}回复：${String(values.get('summary')).trim()}`,date:''};
    followRecord=false;
    save();go('home');notify('已记录其他渠道回复，停止本次未回复提醒');return;
  }
  if(form==='contact-form'){
    const a=state.accounts.find(account=>account.key===ledgerKey);
    if(!a)return;
    const urls=[values.get('awinUrl'),values.get('formUrl')];
    if(urls.some(value=>value&&!/^https?:\/\//i.test(value)))return notify('请填写以 http 或 https 开头的链接');
    Object.assign(a,{email:values.get('email'),awinUrl:urls[0],formUrl:urls[1],noForm:!urls[1]&&values.has('noForm')});
    a.form=Boolean(a.formUrl);
    notify('联系方式已保存');
  }
  if(form==='progress-form'){
    const progress=state.progress??={};
    progress[ledgerKey]={stage:values.get('stage'),summary:String(values.get('summary')).trim(),conditions:String(values.get('conditions')).trim(),next:String(values.get('next')).trim(),date:values.get('date')};
    notify('合作进展已保存');
  }
  if(form==='evidence'){const a=state.accounts.find(x=>x.key===detail);a.evidence=String(values.get('evidence')).trim();return actions['screen-one'](a.key);}
  if(form==='override'){
    const a=state.accounts.find(x=>x.key===detail);
    a.manualType=values.get('type');a.manualScore=values.get('score');a.manualReason=String(values.get('reason')).trim();return actions['screen-one'](a.key);
  }
  if(form==='website-screen'){
    if(websiteBusy)return;
    const website=String(values.get('website')||'').trim();
    const enteredId=String(values.get('publisherId')||'').trim();
    const publisherName=String(values.get('publisherName')||'').trim();
    const profile=String(values.get('profile')||'').trim();
    const currentStatus=projectStatus(values.get('projectStatus'));
    const manualEvidence=String(values.get('manualEvidence')||'').trim();
    const manualSource=String(values.get('manualSource')||'').trim();
    const files=values.getAll('kitFiles').filter(file=>file.size);
    let media;
    try{media=await validateMediaFiles(files);}catch(error){return notify(error.message);}
    if(enteredId&&!/^\d+$/.test(enteredId))return notify('请填写数字形式的 Awin Publisher ID。');
    websiteBusy=true;websiteDraft=null;
    const evidencePage=String(values.get('evidencePage')||'').trim();
    const entered={website,enteredId,publisherName,profile,projectStatus:currentStatus,evidencePage,manualEvidence,manualSource};
    websiteResult={...entered,name:publisherName||'联盟客',score:'正在核查'};render();
    try{
      const official=await readOfficialSite(website,undefined,evidencePage);
      const read=await readMediaEvidence(media.map(({file,type},id)=>({id,name:file.name,mediaType:type})),id=>files[id]);
      const raw={id:enteredId,website,profile,evidence:manualEvidence,evidenceUrl:manualSource,readEvidence:read.sources};
      const facts=outcome(raw,official);
      websiteResult={...entered,official,facts,name:publisherName||official.name||'联盟客',score:facts.score,reason:facts.reason,
        fit:facts.partnershipFit,proof:facts.proof};
    } finally {websiteBusy=false;render();}
    return;
  }
  if(form==='confirm-awin-batch'){
    if(!awinBatch||awinBusy||mediaBusy)return;
    const {screens,records,manual,kitFiles}=awinBatch;
    const {byId,pending}=assignAwinScreens(screens,records.map(batchIdFor).filter(id=>/^\d+$/.test(id)),manual);
    if(pending.length)return notify('请先确认未匹配截图，或选择本次跳过。');
    const ids=[...new Set([...records.map(batchIdFor),...byId.keys()].filter(id=>/^\d+$/.test(id)))];
    const additions=[],entries=[];
    awinBusy=true;
    try{
      const mediaRows=ids.map(id=>({account:{key:PROJECT+':'+id},mediaNames:String(records.find(row=>batchIdFor(row)===id)?.['Media Kit 文件名']||'').split('|').map(name=>name.trim()).filter(Boolean)}));
      const {plans}=mediaImportAssignment(mediaRows,kitFiles,new Map());
      if(plans.some(plan=>plan.issues.length))throw new Error('请补齐 CSV 中指定的 Media Kit 附件。');
      for(const [index,id] of ids.entries()){
        const shots=byId.get(id)||[];
        const merged=mergeAwinScreens(shots);
        const record=records.find(row=>batchIdFor(row)===id)||{};
        const existing=candidateByPublisherId(id);
        const name=String(values.get('name-'+id)||'').trim();
        const website=String(values.get('website-'+id)||'').trim();
        if(!name)throw new Error('请填写 Campaign ID '+id+' 的联盟客名称。');
        const saved=await mediaEntries(plans[index].files);
        const savedScreens=await mediaEntries(shots.map(shot=>shot.file));
        entries.push(...saved,...savedScreens);
        const rawTypes=String(record['Awin 类型']||'').split(/[|;；、，,]/).map(value=>value.trim()).filter(value=>types.includes(value));
        additions.push(attachAwinData({...existing,key:existing?.key||PROJECT+':'+id,id:existing?.id||id,name,website,
          awinFields:Object.fromEntries(Object.values(screenshotFields).map(field=>[field,String(values.get(field+'-'+id)||'').trim()])),
          status:projectStatus(values.get('status-'+id)),type:rawTypes[0]||existing?.type||merged.types[0],
          awinTypes:rawTypes.length?rawTypes:existing?.awinTypes||merged.types,score:existing?.score||'待筛选',
          ...existing?.manualProfile,name,website,status:projectStatus(values.get('status-'+id)),
          profile:record['联盟客简介']||merged.profile||existing?.profile||'',
          kit:record['Media Kit']||existing?.kit||'',kitFiles:[...(existing?.kitFiles||[]),...saved.map(mediaMetadata)]},merged,savedScreens));
      }
      const byKey=new Map(additions.map(item=>[item.key,item]));
      await saveCandidateMedia(entries,current=>current.map(item=>byKey.get(item.key)||item).concat(additions.filter(item=>!current.some(previous=>previous.key===item.key))));
      awinBatch=null;uploadPlan=[];resetMediaSelection();adding='';screenMode='pending';filter='全部';render();
    }catch(error){return notify(error.message||'导入未完成。');}
    finally{awinBusy=false;}
    return screenImported(additions.map(item=>item.key));
  }
  if(form==='candidate-edit'){
    const a=state.accounts.find(item=>item.key===values.get('key'));
    if(!a||screeningNow.has(a.key))return;
    const fields=['id','name','type','status','website','email','awinUrl','formUrl'];
    const patch=Object.fromEntries(fields.map(field=>[field,String(values.get(field)||'').trim()]));
    const match=patch.id&&candidateByPublisherId(patch.id);
    if(!patch.name||patch.id&&!/^\d+$/.test(patch.id)||match&&match!==a)return notify('请核对名称和 Campaign ID，ID 不能重复。');
    if(['website','awinUrl','formUrl'].some(field=>patch[field]&&!/^https?:\/\//i.test(patch[field])))return notify('推广网站和联系方式需填写 HTTP 或 HTTPS 链接。');
    const changes=Object.fromEntries(fields.filter(field=>patch[field]!==String(a[field]||'')).map(field=>[field,patch[field]]));
    if(Object.hasOwn(changes,'id')&&a.id)a.originalAwinId??=a.id;
    if(Object.hasOwn(changes,'type'))a.manualType=patch.type;
    if(Object.hasOwn(changes,'status')&&patch.status!=='已加入')delete a.joinedDate;
    if(Object.hasOwn(changes,'id'))a.awinAccount=patch.id?'known':'unknown';
    if(Object.hasOwn(changes,'formUrl')){a.form=Boolean(patch.formUrl);a.noForm=false;}
    const corrected={...a.manualProfile,...changes};
    delete corrected.id;
    Object.assign(a,changes,{manualProfile:corrected});
    if(Object.keys(changes).length){
      a.profileRevision=(a.profileRevision||0)+1;
      if(Object.hasOwn(changes,'website')){a.websiteContacts=[];a.websiteEvidence=[];a.officialSite=null;}
    }
    editingCandidate='';save();render();notify('联盟客资料已保存');
    if(Object.keys(changes).length)return applyAssessment(a);
    return;
  }
  if(form==='candidate-media'||form==='add-account'){
    if(mediaBusy||awinBusy)return;
    const isNew=form==='add-account';
    let a;
    if(isNew){
      const record=Object.fromEntries(values);record['Awin 类型']=values.getAll('Awin 类型').join('|');
      const merged=mergeAwinScreens(singleScreens);

      a=candidateRow(record,PROJECT,{allowUnknownType:true});
      if(a&&singleScreens.length){
        a=attachAwinData(a,merged);
        const scannedId=singleScreens.find(shot=>shot.id)?.id;
        if(scannedId&&scannedId!==a.id)a.originalAwinId=scannedId;
        for(const field of ['name','website','status']){
          if(a[field]!==merged[field])(a.manualProfile??={})[field]=a[field];
        }
      }
      if(!a)return notify('请检查必填字段、类型和网址');
      if(candidateByPublisherId(a.id)||state.accounts.some(account=>account.key===a.key))return notify('此 Campaign ID 已有记录，请使用「编辑资料」。');
    }else a=state.accounts.find(account=>account.key===values.get('accountKey'));
    if(!a)return;
    const files=selectedMedia(values);
    if(!isNew&&!files.length)return notify('请选择要保存的 Media Kit 附件。');
    mediaBusy=true;
    try{
      const entries=await mediaEntries(files);
      const metadata=entries.map(mediaMetadata);
      const savedScreens=isNew?await mediaEntries(singleScreens.map(shot=>shot.file)):[];
      await saveCandidateMedia([...entries,...savedScreens],accounts=>isNew?accounts.concat({...a,kitFiles:metadata,awinScreenshotFiles:savedScreens.map(mediaMetadata)}):
        accounts.map(account=>account.key===a.key?{...account,kitFiles:[...(account.kitFiles||[]),...metadata]}:account));
      if(isNew){adding='';singleScreens=[];screenMode='pending';filter='全部';detail=a.key;}
      render();notify(isNew?'已添加候选':`已保存 ${entries.length} 个附件`);
    }catch(error){notify(error.message||'无法保存附件，请检查浏览器存储空间。');}
    finally{mediaBusy=false;}
    if(isNew&&state.accounts.some(item=>item.key===a.key))return screenImported([a.key]);
    return;
  }
  if(form==='screen-upload'){
    if(mediaBusy||awinBusy)return;
    const file=values.get('file');
    const importMode=adding;
    const shots=[...values.getAll('awin-many'),...values.getAll('awin-folder')].filter(image=>image.name);
    if(importMode==='csv'&&shots.length){
      if(file?.size>1024*1024)return notify('请选择 1 MB 以内的 CSV 文件。');
      awinBusy=true;
      try{
        const records=file?.size?parseCsv(await file.text()):[];
        if(records.length&&!records.some(row=>/^\d+$/.test(batchIdFor(row))))throw new Error('CSV 需要 Campaign ID 或 publisherId 列。');
        const kitFiles=selectedMedia(values);
        await validateMediaFiles(kitFiles);
        const screens=await readScreens(shots,name=>notify('正在识别 '+name));
        awinBatch={screens,records,kitFiles,manual:{},edits:{}};uploadPlan=[];
        $('#awin-batch-preview').innerHTML=batchScreenshotPreview();
      }catch(error){notify(error.message||'读取截图失败。');}
      finally{awinBusy=false;}
      return;
    }
    awinBatch=null;
    const maxMB=importMode==='awin'?5:1;
    if(!file?.size||file.size>maxMB*1024*1024)return notify(`请选择 ${maxMB} MB 以内的 CSV 文件。`);
    try{
      const files=importMode==='csv'?selectedMedia(values):[];
      await validateMediaFiles(files);
      const records=parseCsv(await file.text());
      if(importMode!==adding)return;
      if(importMode==='awin'&&records.length){
        const fields=Object.keys(records[0]);
        if(!['publisherId','Campaign ID','Publisher ID','id'].some(key=>fields.includes(key))||
          !['status','Status','Awin 项目状态'].some(key=>fields.includes(key))){
          uploadPlan=[];render();return notify('请上传含 publisherId 和 status 的 Awin 合作名单。');
        }
      }
      resetMediaSelection();
      sharedKitFiles=mergeMediaFiles([],files);
      uploadPlan=importMode==='awin'?planPartnerships(state.accounts,records):planImport(state,records,PROJECT);
      if(!records.length)notify('CSV 中没有数据行。');
      render();
    }catch(error){notify(error.message);}
    return;
  }
  if(form==='screen-decision-form'){
    const stop=decisionMode==='stop';
    let openDraft=null;
    const chosen=candidateQueue().filter(account=>decisionKeys.includes(account.key));
    const stopBatch=stop&&decisionFromBatch&&chosen.length?crypto.randomUUID():'';
    if(stopBatch)state.lastCandidateStopBatch=stopBatch;
    for(const a of chosen){
      a.screenDecision=stop?'stop':'continue';a.decisionDate=state.workDate||DEMO_DATE;
      if(stop){
        a.decisionReason=[values.get('reason'),values.get('note')].filter(Boolean).join(' · ');
        if(stopBatch)a.candidateStopBatch=stopBatch;
        else delete a.candidateStopBatch;
      }
      if(!stop){
        const found=a.websiteContacts||[];
        const email=found.find(item=>item.kind==='email'&&item.role==='business');
        const form=found.find(item=>item.kind==='form'&&item.role==='business');
        if(email&&!a.email&&!Object.hasOwn(a.manualProfile||{},'email'))a.email=email.value;
        if(form&&!a.formUrl&&!Object.hasOwn(a.manualProfile||{},'formUrl')){a.formUrl=form.value;a.form=true;}
      }
      if(!stop&&a.checkedAt&&a.score==='建议触达'&&a.partnershipFit&&canOutreach(a,writerStage(a))){
        if(decisionKeys.length===1)openDraft={account:a,kind:writerStage(a)};
      }
      if(!stop&&a.id==='9201'&&a.name==='Harborleaf Reviews'){a.email='partners@harborleaf.example';a.noForm=true;}
    }
    for(const key of decisionKeys)checkedKeys.delete(key);
    decisionMode='';decisionKeys=[];detail='';
    if(openDraft){save();loadWriter(openDraft.account,openDraft.kind);if(!draft())return makeDraft();return;}
    notify(stop?'已移到筛选历史':'已加入总表与待写任务');
  }
  if(form==='brand-form'){
    const commission=Number(values.get('commission')),cap=Number(values.get('cap'));
    if(cap<commission)return notify('最高 CPA 应不低于基础 CPA。');
    const categoryChoices=values.getAll('categoryChoice');
    if(!categoryChoices.length)return notify('请至少选择一个主营品类。');
    const promotionChoices=values.getAll('promotion');
    const customPromotions=values.get('customPromotions');
    const field=key=>String(values.get('brand-'+key)||'').trim();
    const identity=Object.fromEntries(['name','sender','programId','email','website','topSellers','banners','coupons'].map(key=>[key,field(key)]));
    if(!identity.name||!identity.sender||!identity.programId)return notify('请填写品牌名、发件人和项目 ID。');
    if(['website','topSellers','banners','coupons'].some(key=>identity[key]&&!/^https?:\/\//i.test(identity[key])))return notify('资源链接需使用 HTTP 或 HTTPS。');
    const before=currentBrand();
    if(Object.keys(identity).some(key=>identity[key]!==before[key])||commission!==state.brand.commission||cap!==state.brand.cap||
      categoryChoices.join('、')!==state.brand.category||values.get('market')!==(state.brand.market||'US')){
      state.brand.copyRevision=(state.brand.copyRevision||0)+1;
    }
    const {coupons,...brandFields}=identity;
    Object.assign(state.brand,brandFields,{couponPage:coupons});
    Object.assign(state.brand,{budget:Number(values.get('budget')),market:values.get('market'),category:categoryChoices.join('、'),categoryChoices,promotionChoices,customPromotions,methods:[...promotionChoices,...ruleList(customPromotions)].join('、'),blockedMethods:[...values.getAll('block'),...ruleList(values.get('blockedMethods'))].join('、'),blockDisplay:values.has('blockDisplay'),samples:values.has('samples'),commission,cap});
    savedBudgetMsg='项目配置已保存。再次筛选或起草时使用最新规则。';
  }
  if(form==='new-asset'){
    const rows=state[brandTab];
    const source=Object.fromEntries(values);
    const existing=rows.find(x=>assetKey(x)===editAsset);
    const {value,error}=assetRecord(brandTab,{...source,enabled:values.has('enabled')});
    if(error)return notify(error);
    if(rows.some(x=>x!==existing&&assetKey(x)===assetKey(value)))return notify('已有相同名称或折扣码，请编辑现有记录。');
    if(existing){rows[rows.indexOf(existing)]=value;}else rows.push(value);
    editAsset='';notify('素材已保存');
  }
  if(form==='asset-csv'){
    if(brandPlan.length){brandPlan=[];render();}
    const file=values.get('file'),kind=brandTab;
    if(!file?.size||file.size>1024*1024)return notify('请选择 1 MB 以内的 CSV 文件。');
    try {
      const records=parseCsv(await file.text());
      if(brandTab!==kind||editAsset!=='csv')return;
      if(!records.length)return notify('CSV 中没有数据行。');
      const missing=assetFields[kind].filter(([,label])=>!Object.hasOwn(records[0],label)).map(([,label])=>label);
      if(missing.length)return notify('请按模板补齐列名：'+missing.join('、'));
      const seen=new Set();
      brandPlan=records.map(source=>{
        const result=assetRecord(kind,source);
        const label=source.Campaign||source['Live Code']||'—';
        if(!result.value)return {label,error:result.error};
        const key=assetKey(result.value);
        if(seen.has(key))return {label,error:'文件内重复，保留首次有效记录'};
        seen.add(key);
        return {label,value:result.value,replace:state[kind].some(x=>assetKey(x)===key)};
      });
      render();
    }catch(err){notify(err.message);}
    return;
  }
  if(form==='material-add'){
    const raw=String(values.get('url')||'').trim(), url=webLink(raw), file=values.get('file');
    if(raw&&!url)return notify('请填写完整的 http 或 https 链接。');
    if(Boolean(url)===Boolean(file?.size))return notify('请选择填写链接或上传一个文件。');
    if(file?.size&&(!/\.(pdf|xlsx|xls)$/i.test(file.name)||file.size>20*1024*1024))return notify('请选择 20 MB 以内的 PDF 或 Excel。');
    const id=crypto.randomUUID();
    if(file?.size){
      try {await materialFile(id,file);}catch{return notify('当前浏览器无法保存该文件。');}
    }
    state.materials.push({id,name:String(values.get('name')).trim()||file?.name||'素材',url});
    notify('素材链接已添加');
  }
  save();render();
});
render();

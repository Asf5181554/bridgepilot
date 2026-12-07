import {assetFields,assetStatus,codeList,demoCampaigns,demoCoupons} from './brand-assets.mjs';
import {DEMO_DATE} from './model.mjs';

const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const active=record=>['生效中','长期有效'].includes(assetStatus(record,DEMO_DATE));
const link=(value,label)=>value?`<a href="${esc(value)}">${esc(label)}</a>`:'—';
const displayDate=value=>value?`<time datetime="${esc(value)}">${esc(value)}</time>`:'—';
const chips=codes=>codeList(codes).map(code=>`<code>${esc(code)}</code>`).join(' ')||'—';

function rowsTable(fields,records,cell,label) {
  const headers=fields.map(([,name])=>`<th scope="col">${esc(name)}</th>`).join('');
  const rows=records.map(record=>`<tr>${fields.map(([key])=>`<td>${cell(record,key)}</td>`).join('')}</tr>`).join('');
  return `<div class="resource-table" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
}
function couponCell(record,key) {
  if(key==='code')return `<button class="promo-code" type="button" data-code="${esc(record.code)}" ${active(record)?'':'disabled'} aria-label="复制 ${esc(record.code)}">${esc(record.code)}</button>`;
  if(key==='landing')return link(record.landing,'查看落地页');
  if(key==='status')return `<span class="pill ${active(record)?'':'neutral'}">${esc(assetStatus(record,DEMO_DATE))}</span>`;
  if(['start','end'].includes(key))return displayDate(record[key]);
  return esc(record[key]);
}
function campaignCell(record,key) {
  if(key==='code')return chips(record.code);
  if(key==='landing')return link(record.landing,'查看活动');
  if(key==='banner')return link(record.banner,'预览与下载');
  if(key==='name')return `<strong>${esc(record.name)}</strong><small>${esc(assetStatus(record,DEMO_DATE))}</small>`;
  if(['start','end'].includes(key))return displayDate(record[key]);
  return esc(record[key]||'—');
}
function drawCoupons(all=false) {
  $('#coupon-table').innerHTML=rowsTable(assetFields.coupons,all?demoCoupons:demoCoupons.filter(active),couponCell,'折扣码清单');
}
drawCoupons();
const featured=demoCampaigns.find(active);
if(featured)$('#current-promotion').textContent=`当期活动　${featured.name} · 至 ${featured.end}`;
$('#campaign-table').innerHTML=rowsTable(assetFields.assets,demoCampaigns,campaignCell,'营销活动清单');

for(const target of document.querySelectorAll('[data-campaign]')){
  const campaign=demoCampaigns.find(item=>item.name===target.dataset.campaign);
  if(!campaign)continue;
  target.innerHTML=`<p>${esc(campaign.offer)} · ${displayDate(campaign.start)} 至 ${displayDate(campaign.end)}（美国东部时间）</p><p>${chips(campaign.code)}</p>`;
}

function revealAnchor() {
  const id=location.hash.slice(1);
  const detail=document.getElementById(id);
  if(detail?.tagName==='DETAILS')detail.open=true;
}
revealAnchor();
window.addEventListener('hashchange',revealAnchor);

document.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.closest('.coupon-filter')){
    document.querySelectorAll('.coupon-filter button').forEach(control=>control.setAttribute('aria-pressed',String(control===button)));
    drawCoupons(button.value==='all');
  }
  if(button.dataset.code){
    const feedback=$('#resource-feedback');
    try{
      await navigator.clipboard.writeText(button.dataset.code);
      feedback.textContent='已复制 '+button.dataset.code;
    }catch{feedback.textContent='剪贴板不可用，请手动复制 '+button.dataset.code;}
  }
  if(button.id==='banner-download'){
    const img=document.querySelector('.banner-card img');
    try {
      await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=1200;canvas.height=400;
      canvas.getContext('2d').drawImage(img,0,0,1200,400);
      canvas.toBlob(blob=>{
        if(!blob)return;
        const url=URL.createObjectURL(blob),anchor=document.createElement('a');
        anchor.href=url;anchor.download='nordhaus-winter-workshop-1200x400.png';anchor.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
      },'image/png');
    }catch{alert('PNG 暂时无法生成，可以下载同一素材的 SVG 原件。');}
  }
});

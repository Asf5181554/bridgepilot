export const assetFields = {
  coupons: [['dealType','Deal Type'],['collection','Collection / Campaign'],['code','Live Code'],['offer','Offer'],['landing','Landing Page'],['start','Start Date'],['end','End Date'],['status','Status']],
  assets: [['name','Campaign'],['offer','Offer'],['code','Codes'],['start','Start Date'],['end','End Date'],['landing','Landing Page'],['sizes','Banner Sizes'],['banner','Banner Folder']]
};

export const categories = 'Audio Visual|Automotive|Baby & Toddler|Books & Subscriptions|Childrenswear|Clothing|Clothing Accessories|Computers|Department Stores|DIY|Electronic Accessories|Electronic Superstore|Entertainment Superstore|Erotic|FMCG|Furniture & Soft Furnishings|Gadgets|Gifts & Flowers|Green (Eco friendly)|Group Buying|Health & Beauty|Home & Garden|Jewellery|Lead Gen|Lingerie|Menswear|Music & DVD|Office Supplies|PC & Video Games|Pets & Pet Care|Pharmaceuticals|Photography|Photos & Print Services|Shoes|Sports Equipment|Sportswear|Toys & Games|White Goods|Wine, Spirits & Tobacco|Womenswear'.split('|');
export const promotionGroups = {
  Content: ['Cashback','Communities & User-Generated Content','Comparison Engine','Content Creators & Influencers','Coupon Code','Editorial Content','Lead Generation (Content)','Loyalty','Media Content','Shopping Directory','Virtual Incentives'],
  Display: ['Ad Networks','Contextual Targeting','Direct Traffic','Media Brokers','Mobile Traffic','Retargeting (Display)','Social Traffic','Sub Networks'],
  'E-mail': ['Lead Generation (Email)','Newsletters','Retargeting (Email)'],
  Search: ['Comparison Shopping Service (CSS)','Direct Linking','Domain Parking','Linking via Landing Pages','Mobile Search','Social Search']
};
export const defaultPromotions = ['Cashback','Content Creators & Influencers','Coupon Code','Editorial Content','Media Content','Sub Networks'];
export const ruleList = value => String(value||'').split(/[、，,;；\n]+/).map(x=>x.trim()).filter(Boolean);
export const codeList = value => String(value||'').split(/[,，;；|]+/).map(x=>x.trim()).filter(Boolean);
export const presetBlocks=['站内弹窗','投放品牌词'];
export const couponDemoUrl='resources#coupons';
export const bestSellerFiles=[['网页','resources#top'],['PDF','top-sellers.pdf'],['Excel','top-sellers.xlsx']];

export const demoCampaigns=[
  {name:'Winter Workshop',code:'DEMO-WORK10, DEMO-BED15',offer:'10% off tools or $15 off raised beds',start:'2026-12-01',end:'2026-12-10',landing:'resources#campaign',banner:'resources#banners',sizes:'900 × 300, 1200 × 400',enabled:true},
  {name:'Winter Storage Event',code:'DEMO-STORE8',offer:'8% off selected garage organizers',start:'2026-12-11',end:'2026-12-20',landing:'resources#storage-event',banner:'',sizes:'',enabled:true},
  {name:'Autumn Garden',code:'DEMO-AUTUMN8',offer:'8% off selected products',start:'2026-11-15',end:'2026-11-30',landing:'resources#autumn-garden',banner:'',sizes:'',enabled:true}
];
export const demoCoupons=[
  {dealType:'Site-wide',collection:'US store',code:'DEMO-HOME5',offer:'5% off orders over $100',start:'2026-09-01',end:'',landing:'resources#top',enabled:true},
  {dealType:'Category',collection:'Garden & DIY',code:'DEMO-DIY7',offer:'7% off selected DIY tools',start:'2026-11-01',end:'',landing:'resources#fieldsteel',enabled:true},
  ...demoCampaigns.flatMap(campaign=>codeList(campaign.code).map(code=>({
    dealType:'Event Promotion',collection:campaign.name,code,
    offer:code==='DEMO-WORK10'?'10% off selected garden tools':code==='DEMO-BED15'?'$15 off selected raised beds':campaign.offer,
    start:campaign.start,end:campaign.end,landing:campaign.landing,enabled:campaign.enabled
  })))
];
export function setupAssets(state) {
  state.materials??=[];
  state.coupons??=[];
  if(state.resourceSamples)return state;
  for(const coupon of demoCoupons){
    const previous=state.coupons.find(x=>x.code===coupon.code);
    if(!previous)state.coupons.push({...coupon});
    else if(previous.landing==='resources.html#campaign'&&previous.code==='DEMO-AUTUMN8'){
      previous.landing=coupon.landing;
    }
  }
  for(const campaign of demoCampaigns){
    const index=state.assets.findIndex(x=>x.name===campaign.name);
    if(index<0)state.assets.push({...campaign});
    else{
      const current=state.assets[index];
      const oldSample=['DEMO-WORK10','DEMO-AUTUMN8'].includes(current.code)&&
        (!current.landing||current.landing==='resources.html#campaign');
      if(oldSample)state.assets[index]={...campaign,enabled:current.enabled};
    }
  }
  state.resourceSamples=true;
  return state;
}

export function assetStatus(x,date) {
  if(x.enabled===false)return '已停用';
  if(x.start>date)return '未开始';
  if(x.end&&x.end<date)return '已过期';
  return x.end?'生效中':'长期有效';
}

function normalizeDate(value) {
  if(!value)return '';
  const monthNames=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  const iso=value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  const us=value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const long=value.match(/^([a-z]+)\.? (\d{1,2}),? (\d{4})$/i);
  const [year,month,day]=iso?iso.slice(1):us?[us[3],us[1],us[2]]:long?[long[3],monthNames.indexOf(long[1].slice(0,3).toLowerCase())+1,long[2]]:[];
  if(!year||!Number(month)||!Number(day))return null;
  const result=[year,String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
  const date=new Date(result+'T00:00:00Z');
  return !Number.isNaN(+date)&&date.toISOString().slice(0,10)===result?result:null;
}

export function webLink(value) {
  if(!/^https?:\/\//i.test(value||''))return '';
  try{return new URL(value).href;}catch{return '';}
}

export function assetRecord(kind,source) {
  const x=Object.fromEntries(assetFields[kind].map(([key,label])=>[key,String(source[label]??source[key]??'').trim()]));
  if(!(x.name||x.collection)||!x.offer||kind==='coupons'&&(!x.code||!x.dealType))return {error:'缺少必要字段'};
  for(const field of ['landing','banner']){
    if(x[field]&&!webLink(x[field]))return {error:'落地页和素材须填完整的 http 或 https 链接'};
  }
  const start=normalizeDate(x.start),end=normalizeDate(x.end);
  if(!start||end===null||end&&end<start||kind==='assets'&&!end)return {error:'日期无效，请核对活动起止日或使用 YYYY-MM-DD'};
  const enabled=!/^(disabled|inactive|已停用)$/i.test(x.status||'')&&source.enabled!==false;
  return {value:{...x,start,end,enabled,ongoing:!end}};
}

export function assetKey(x) {
  return (x.name||x.code).trim().toLowerCase();
}

export function availableCampaigns(state,date) {
  const coupons=state.coupons||[];
  return state.assets.filter(x=>['生效中','长期有效'].includes(assetStatus(x,date))).map(x=>{
    const codes=codeList(x.code).filter(code=>{
      const coupon=coupons.find(c=>assetKey(c)===code.toLowerCase());
      return !coupon||['生效中','长期有效'].includes(assetStatus(coupon,date));
    });
    return {...x,code:codes.join(', ')};
  });
}

function fileDatabase() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('bridgepilot-materials',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}

export async function materialFile(id,file) {
  const db=await fileDatabase();
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('files',file?'readwrite':'readonly');
      const store=tx.objectStore('files');
      const request=file?store.put(file,id):store.get(id);
      tx.oncomplete=()=>resolve(request.result);
      tx.onabort=()=>reject(tx.error);
    });
  } finally {db.close();}
}

export async function writeMaterialFiles(entries,remove=false) {
  if(!entries.length)return;
  const db=await fileDatabase();
  try {
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('files','readwrite');
      const store=tx.objectStore('files');
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
      try {
        for(const entry of entries){
          if(remove)store.delete(entry.id);
          else store.put(entry.file,entry.id);
        }
      }catch(error){tx.abort();reject(error);}
    });
  } finally {db.close();}
}

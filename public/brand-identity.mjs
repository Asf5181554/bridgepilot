const demoBrand={name:'NORDHAUS',sender:'Lena',programId:'BP-US-01',email:'partners@nordhaus.example'};
export function brandIdentity(brand,origin) {
  const base=origin+'/resources';
  const resolve=value=>{
    if(!value)return '';
    try {
      const url=new URL(value,origin+'/');
      return ['http:','https:'].includes(url.protocol)?url.href:'';
    }catch{return '';}
  };
  return {
    ...demoBrand,...Object.fromEntries(Object.keys(demoBrand).filter(key=>Object.hasOwn(brand,key)).map(key=>[key,brand[key]])),
    website:resolve(brand.website??base),topSellers:resolve(brand.topSellers??base+'#top'),
    banners:resolve(brand.banners??base+'#banners'),coupons:resolve(brand.couponPage??base+'#coupons')
  };
}

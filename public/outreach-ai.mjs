export const needsEvidence='个性化待补证';
export const isInitialOutreach=(kind,channel)=>channel==='mail'&&['invitation','activation'].includes(kind);

export async function requestOutreachAi(input,endpoint='api/reply-assistant') {
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  if(!response.ok)throw new Error('Gemini 暂时不可用，请重试。');
  return response.json();
}

export async function translateOutreachDraft(draft,request=requestOutreachAi) {
  const {subjectZh,zh}=await request({operation:'translate',subject:draft.subject,body:draft.body});
  return {subjectZh:draft.subject?subjectZh:'',zh,translationStatus:'',edited:false};
}

export async function makeOutreachMail(account,brand,renderDraft,request=requestOutreachAi) {
  const original=renderDraft(account);
  const fit=original.fitBasis;
  const evidence=[fit?.proof,fit?.productProof].filter(item=>item?.source&&item.quote?.trim());
  let basis=null,personalizationStatus=needsEvidence;
  if(fit&&evidence.length){
    try{
      const result=await request({operation:'outreach-fit',publisher:account.name,categories:brand.category,
        evidence,proposed:{practice:fit.practiceEn,goods:fit.goodsEn,placement:fit.placementEn}});
      if(result.supported==='yes'){
        basis={...fit,practiceEn:result.practice,goodsEn:result.goods,placementEn:result.placement};
        personalizationStatus='已按出处个性化';
      }
    }catch{
      personalizationStatus='个性化生成暂不可用，请重试';
    }
  }
  const draft=renderDraft({...account,checkedAt:account.checkedAt||'outreach',partnershipFit:basis});
  try{
    return {...draft,...await translateOutreachDraft(draft,request),personalizationStatus};
  }catch{
    const fallback=renderDraft({...account,checkedAt:account.checkedAt||'outreach',partnershipFit:fit||null});
    return {...fallback,personalizationStatus:fit?'已按出处套用双语模板':personalizationStatus,
      translationStatus:fallback.zh?'':'中文核对稿待生成'};
  }
}

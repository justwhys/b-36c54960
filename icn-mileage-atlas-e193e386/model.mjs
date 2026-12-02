export const keyRoute='ke_direct_30day_map_and_icn_winter';
export function dateOK(s){return /^\d{4}-\d\d-\d\d$/.test(s||'') && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s}
export function award(a,r,c,out,back,count){
 const bad=()=>({season:'날짜 선택',miles:null});
 if(out&&back&&back<out)return {legs:[bad(),bad()],total:null,invalid:true};
 const group=r.awardRegion==='northeast_asia'?(r.countryCode==='JP'?'japan':'china_northeast_asia'):r.awardRegion;
 const seats=c!=='premium'||a.premiumClassObservedRouteIata.includes(r.iata);
 function leg(day,table){
  if(!dateOK(day))return bad();
  if(!a.supportedPeakYears.includes(+day.slice(0,4)))return {season:'이 연도 미지원',miles:null};
  const p=a.peak2027.international_non_americas.some(([start,end])=>day>=start&&day<=end);
  return {season:p?'성수기':'평수기',miles:r.route.status===keyRoute&&seats?(table?.[c]?.[p?'peak':'offPeak']??null):null};
 }
 const legs=[leg(out,a.rates[r.awardRegion]),leg(back,a.returnRates[group])];
 const per=legs.every(l=>l.miles!==null)?legs.reduce((s,l)=>s+l.miles,0):null;
 return {legs,per,total:per!==null?per*count:null};
}
export function reconcile(scope,old){const key=JSON.stringify(scope);return old?.key===key?old:{key,rows:{}}}
export function amount(row){if(!row?.verified || !row.source?.trim() || !row.at || typeof row.amount!=='string'||!/^\d{1,12}(\.\d{1,2})?$/.test(row.amount))return null;return Math.round(Number(row.amount)*100)}
export function compare(a,b,c){
 const values=[a,b,c].map(amount);if(values.includes(null)||!a.currency||new Set([a.currency,b.currency,c.currency]).size!==1)return null;
 return {currency:a.currency,mixed:(values[1]+values[2])/100,saving:(values[0]-values[1]-values[2])/100};
}
// Provider boundary: the released implementation never sends credentials or trip data.
export const quoteProvider=Object.freeze({mode:'manual',available:false});

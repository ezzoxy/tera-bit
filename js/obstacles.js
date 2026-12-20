(function(){
const R=typeof window!=='undefined'?window:globalThis;const TB=R.TB=R.TB||{};
/* المرحلة 1: ملاحظات يدوية. المرحلة 2: تحليل LOS/فرينل يحتاج مزوّد ارتفاعات DEM حقيقي. */
const O=TB.obstacles={provider:null};
const LABELS={clear:'خط نظر مفتوح',possible:'احتمال وجود عائق',blocked:'خط نظر محجوب',insufficient:'بيانات غير كافية'};
O.LABELS=LABELS;
O.manualNotes=function(t){
  return [['حالة البرج',TB.towers.STATUS[t.status]||t.status],['المنطقة',t.region],
    ['ارتفاع البرج',t.height!=null?t.height+' م':''],['ارتفاع الهوائي',t.antennaHeight!=null?t.antennaHeight+' م':''],
    ['التردد',t.frequency!=null?t.frequency+' GHz':''],['ملاحظات العوائق',t.obstacles],
    ['مبانٍ مرتفعة (الجهات)',t.tallBuildings],['تلال/مرتفعات (الجهات)',t.hills],
    ['مناطق التغطية',t.coverage],['ملاحظات الفنيين',t.techNotes]].filter(r=>r[1]);
};
/* provider = { getElevations(points:[{latitude,longitude}]) -> Promise<number[]> (متر عن سطح البحر) } */
O.setElevationProvider=p=>{O.provider=p;};
O.analyzeLOS=async function(user,tower,opt){
  opt=opt||{};
  const f=tower.frequency,ha=tower.antennaHeight!=null?tower.antennaHeight:tower.height;
  if(!O.provider||!user||!f||ha==null)return {status:'insufficient',label:LABELS.insufficient};
  const N=opt.samples||40,D=tower.distance||TB.nav.haversine(user.latitude,user.longitude,tower.latitude,tower.longitude);
  const pts=[];for(let i=0;i<=N;i++){const k=i/N;pts.push({latitude:user.latitude+(tower.latitude-user.latitude)*k,longitude:user.longitude+(tower.longitude-user.longitude)*k});}
  let el;try{el=await O.provider.getElevations(pts);}catch(e){return {status:'insufficient',label:LABELS.insufficient};}
  if(!el||el.length!==N+1||el.some(v=>typeof v!=='number'||isNaN(v)))return {status:'insufficient',label:LABELS.insufficient};
  const h1=el[0]+(opt.userHeight!=null?opt.userHeight:2),h2=el[N]+ha,Re=6371000,k=4/3,Dk=D/1000;
  let min=Infinity;
  for(let i=1;i<N;i++){
    const d1=D*i/N,d2=D-d1,los=h1+(h2-h1)*i/N,terrain=el[i]+d1*d2/(2*k*Re);
    const F1=17.32*Math.sqrt((d1/1000)*(d2/1000)/(f*Dk));
    min=Math.min(min,(los-terrain)/F1);
  }
  const status=min>=0.6?'clear':min>=0?'possible':'blocked';
  return {status,label:LABELS[status],fresnelClearance:min};
};
})();

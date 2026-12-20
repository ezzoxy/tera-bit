(function(){
const R=typeof window!=='undefined'?window:globalThis;const TB=R.TB=R.TB||{};
const G=TB.gps={state:'idle',position:null,message:'',listeners:[]};
let wid=null;
const emit=()=>G.listeners.forEach(f=>f(G));
G.on=f=>G.listeners.push(f);
function ok(p){
  G.position={latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy};
  G.state=p.coords.accuracy>50?'weak':'ok';
  G.message=G.state==='weak'?'إشارة GPS ضعيفة — اخرج إلى مكان مكشوف':'';
  emit();
}
function fail(e){
  if(e.code===1){G.state='denied';G.message='تم رفض إذن الموقع. فعّل الموقع للتطبيق من إعدادات المتصفح.';}
  else if(e.code===2){G.state='unavailable';G.message='تعذّر تحديد الموقع. تأكد من تشغيل GPS.';}
  else{G.state='timeout';G.message='انتهت مهلة تحديد الموقع. حاول مجدداً.';}
  emit();
}
G.start=function(){
  if(!navigator.geolocation){G.state='unsupported';G.message='المتصفح لا يدعم تحديد الموقع.';emit();return;}
  if(wid!==null)navigator.geolocation.clearWatch(wid);
  G.state='searching';G.message='';emit();
  wid=navigator.geolocation.watchPosition(ok,fail,{enableHighAccuracy:true,maximumAge:2000,timeout:20000});
};
/* تحديث يدوي: قراءة جديدة فورية دون تخزين أي سجل */
G.refresh=function(){
  if(!navigator.geolocation)return;
  G.state='searching';emit();
  navigator.geolocation.getCurrentPosition(ok,fail,{enableHighAccuracy:true,maximumAge:0,timeout:20000});
};
})();

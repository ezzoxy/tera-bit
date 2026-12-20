(function(){
const R=typeof window!=='undefined'?window:globalThis;const TB=R.TB=R.TB||{};
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI,norm=a=>((a%360)+360)%360;
const EARTH=6371008.8;
/* Haversine: المسافة الجوية المباشرة بالأمتار */
function haversine(lat1,lon1,lat2,lon2){
  const dp=rad(lat2-lat1),dl=rad(lon2-lon1);
  const h=Math.sin(dp/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dl/2)**2;
  return 2*EARTH*Math.asin(Math.min(1,Math.sqrt(h)));
}
/* Initial bearing من النقطة 1 إلى النقطة 2 (0..360 من الشمال الجغرافي، باتجاه عقارب الساعة) */
function bearing(lat1,lon1,lat2,lon2){
  const p1=rad(lat1),p2=rad(lat2),dl=rad(lon2-lon1);
  const y=Math.sin(dl)*Math.cos(p2);
  const x=Math.cos(p1)*Math.sin(p2)-Math.sin(p1)*Math.cos(p2)*Math.cos(dl);
  return norm(deg(Math.atan2(y,x)));
}
/* زاوية السهم بالنسبة لأعلى الهاتف: bearing - heading */
function relativeAngle(bearingDeg,headingDeg){return norm(bearingDeg-headingDeg);}
function signedAngle(rel){return rel>180?rel-360:rel;} /* + يمين ، - يسار */
function formatDistance(m){return m<1000?Math.round(m)+' م':(m/1000).toFixed(2)+' كم';}
const CARD=['شمال','شمال شرق','شرق','جنوب شرق','جنوب','جنوب غرب','غرب','شمال غرب'];
function cardinal(b){return CARD[Math.round(norm(b)/45)%8];}
function turnText(rel){
  const s=signedAngle(rel),a=Math.abs(Math.round(s));
  if(a<=5)return 'البرج أمامك مباشرة';
  if(a>=175)return 'البرج خلفك';
  return 'انعطف '+a+'° '+(s>0?'يميناً':'يساراً');
}
TB.nav={haversine,bearing,relativeAngle,signedAngle,formatDistance,cardinal,turnText,norm};
})();

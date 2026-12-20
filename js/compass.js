(function(){
const R=typeof window!=='undefined'?window:globalThis;const TB=R.TB=R.TB||{};
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI,norm=a=>((a%360)+360)%360;
/*
 انحراف مغناطيسي تقريبي لدير الزور (شرق الشمال المغناطيسي) بالدرجات.
 مستشعرات الهاتف تقيس الشمال المغناطيسي، والمطلوب الشمال الجغرافي:
 true = magnetic + declination. القيمة تقريبية (~5.5°) ويمكن تعديلها.
*/
const C=TB.compass={declination:5.5,state:'idle',source:null,heading:null,listeners:[]};
/*
 اتجاه الهاتف من alpha/beta/gamma عبر مصفوفة الدوران R=Rz(alpha)·Rx(beta)·Ry(gamma) (محاور العالم: شرق، شمال، أعلى):
 - الهاتف شبه أفقي (w=1): نستخدم الإسقاط الأفقي لحافة الهاتف العلوية (شرق=-sinA·cosB ، شمال=cosA·cosB) ⇒ heading = 360-alpha.
 - الهاتف مائل/قائم (w=0): نستخدم الإسقاط الأفقي للمحور الخلفي (-z) لأن الحافة العلوية تصبح رأسية.
 (صيغة W3C وحدها تعطي اتجاه الكاميرا الخلفية وتنعدم عند الوضع الأفقي، لذلك لا تكفي.)
*/
function tiltHeading(alpha,beta,gamma){
  const a=rad(alpha),b=rad(beta),g=rad(gamma);
  const cA=Math.cos(a),sA=Math.sin(a),cB=Math.cos(b),sB=Math.sin(b),cG=Math.cos(g),sG=Math.sin(g);
  /* مزج مستمر بين المتجهين (بعد التطبيع) لتفادي قفزة عند التبديل */
  const u=u_=>{const m=Math.hypot(u_[0],u_[1]);return m<1e-6?[0,0]:[u_[0]/m,u_[1]/m];};
  const top=u([-sA*cB,cA*cB]),back=u([-(cA*sG+sA*sB*cG),-(sA*sG-cA*sB*cG)]);
  const w=Math.min(1,Math.max(0,(Math.abs(cB*cG)-0.5)/0.4));
  const e=w*top[0]+(1-w)*back[0],n=w*top[1]+(1-w)*back[1];
  return norm(deg(Math.atan2(e,n)));
}
C.tiltHeading=tiltHeading;
let sx=null,sy=null,raf=0,timer=0,started=false;
function smooth(h){ /* مرشح دائري لتفادي القفزة 359→0 */
  const k=0.25,x=Math.cos(rad(h)),y=Math.sin(rad(h));
  if(sx===null){sx=x;sy=y;}else{sx+=(x-sx)*k;sy+=(y-sy)*k;}
  return norm(deg(Math.atan2(sy,sx)));
}
function setState(s){if(C.state!==s){C.state=s;emit();}}
function emit(){C.listeners.forEach(f=>{try{f(C)}catch(e){console.error(e)}});}
C.on=f=>C.listeners.push(f);
function screenAngle(){return (R.screen&&screen.orientation&&screen.orientation.angle)||R.orientation||0;}
function handle(e,isAbsEvent){
  let mag=null,src=null;
  if(typeof e.webkitCompassHeading==='number'&&!isNaN(e.webkitCompassHeading)){ /* iOS */
    if(typeof e.webkitCompassAccuracy==='number'&&e.webkitCompassAccuracy<0){setState('calibrate');return;}
    mag=e.webkitCompassHeading;src='ios';
  }else if(e.alpha!=null&&e.beta!=null&&e.gamma!=null&&(isAbsEvent||e.absolute===true)){ /* Android: اتجاه مطلق فقط */
    mag=tiltHeading(e.alpha,e.beta,e.gamma);src='absolute';
  }else return; /* alpha نسبي: لا يُعتمد عليه كشمال */
  clearTimeout(timer);
  mag=norm(mag+screenAngle());
  C.source=src;C.heading=smooth(norm(mag+C.declination));
  C.state='ok';
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;emit();});
}
C.start=async function(){
  if(started&&C.state==='ok')return;
  if(!R.DeviceOrientationEvent){setState('unsupported');return;}
  if(!R.isSecureContext){setState('insecure');return;}
  try{
    if(typeof DeviceOrientationEvent.requestPermission==='function'){ /* iOS: بعد لمسة المستخدم */
      const r=await DeviceOrientationEvent.requestPermission();
      if(r!=='granted'){setState('denied');return;}
    }
  }catch(err){setState('denied');return;}
  if(!started){
    started=true;
    if('ondeviceorientationabsolute' in R)R.addEventListener('deviceorientationabsolute',e=>handle(e,true),true);
    R.addEventListener('deviceorientation',e=>handle(e,false),true);
  }
  setState('waiting');
  clearTimeout(timer);
  timer=setTimeout(()=>{if(C.state!=='ok')setState('unavailable');},3000);
};
})();

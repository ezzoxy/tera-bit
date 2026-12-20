(function(){
const TB=window.TB,$=id=>document.getElementById(id);
let target=null,sorted=[];
const STATUS_TXT={idle:'GPS',searching:'جارٍ تحديد الموقع…',ok:'GPS يعمل',weak:'GPS ضعيف',denied:'الإذن مرفوض',unavailable:'GPS غير متاح',timeout:'انتهت المهلة',unsupported:'غير مدعوم'};
const COMPASS_MSG={
  unsupported:'هذا الجهاز أو المتصفح لا يوفر مستشعر الاتجاه، لذلك البوصلة غير متاحة.',
  insecure:'مستشعر الاتجاه يتطلب فتح التطبيق عبر HTTPS.',
  denied:'تم رفض إذن مستشعر الاتجاه. اضغط «تفعيل البوصلة» وامنح الإذن.',
  calibrate:'البوصلة تحتاج معايرة: حرّك الهاتف على شكل رقم 8 عدة مرات.',
  unavailable:'لا يوفر الجهاز اتجاهاً مطلقاً (شمال) موثوقاً، لذلك لم تُعرض بوصلة مضلّلة. جرّب Chrome على Android أو Safari على iPhone وتأكد من عمل المستشعر.',
  waiting:'جارٍ قراءة المستشعر…'};
function render(){
  const g=TB.gps,c=TB.compass,pos=g.position;
  const pill=$('gpsPill');pill.className='gps '+(g.state==='ok'?'ok':g.state==='weak'?'weak':(['denied','unavailable','timeout','unsupported'].includes(g.state)?'bad':''));
  $('gpsText').textContent=STATUS_TXT[g.state]||'GPS';
  $('accText').textContent='دقة الموقع: '+(pos?'±'+Math.round(pos.accuracy)+' م':'—');
  sorted=TB.towers.withDistance(pos);
  target=TB.towers.target(sorted);
  $('btnAuto').hidden=TB.towers.mode!=='manual';
  const msgs=[];if(g.message)msgs.push(g.message);
  if(c.state!=='ok'&&c.state!=='idle'&&COMPASS_MSG[c.state])msgs.push(COMPASS_MSG[c.state]);
  const al=$('alert');al.hidden=!msgs.length;al.textContent=msgs.join(' — ');al.className='alert'+(['denied','unsupported'].includes(g.state)?' err':'');
  $('btnCompass').hidden=c.state==='ok'||c.state==='waiting'||c.state==='unsupported';
  if(!target){$('targetName').textContent='لا توجد أبراج';return;}
  $('targetName').textContent=target.name+(TB.towers.mode==='auto'&&pos?' (الأقرب)':'');
  $('targetStatus').textContent='حالة البرج: '+(TB.towers.STATUS[target.status]||'');
  const haveHeading=c.state==='ok'&&c.heading!=null;
  $('dial').style.transform=haveHeading?'rotate('+(-c.heading)+'deg)':'none';
  const arrow=$('arrow');
  if(pos&&haveHeading){
    const rel=TB.nav.relativeAngle(target.bearing,c.heading);
    arrow.style.transform='rotate('+rel+'deg)';arrow.classList.remove('off');
    $('turnText').textContent=TB.nav.turnText(rel);
  }else{
    arrow.classList.add('off');arrow.style.transform='none';
    $('turnText').textContent=!pos?'بانتظار إشارة GPS…':'البوصلة غير جاهزة';
  }
  $('dist').textContent=pos?TB.nav.formatDistance(target.distance):'—';
  $('bear').textContent=pos?Math.round(target.bearing)+'°':'—';
  $('card').textContent=pos?TB.nav.cardinal(target.bearing):'—';
  $('nearList').innerHTML=rows(sorted.slice(0,3));
  const info=TB.obstacles.manualNotes(target);
  $('infoCard').hidden=!info.length;
  $('info').innerHTML=info.map(r=>'<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>').join('');
  renderLOS();
  if(!$('sheet').hidden)renderAll();
}
let losKey='';
async function renderLOS(){
  if(!target)return;const pos=TB.gps.position;
  const key=target.id+(pos?pos.latitude.toFixed(4)+pos.longitude.toFixed(4):'');
  if(key===losKey)return;losKey=key;
  const r=await TB.obstacles.analyzeLOS(pos,target);
  $('los').textContent='تحليل خط النظر: '+r.label+(r.status==='insufficient'?' (لم تُربط بيانات ارتفاعات DEM بعد)':'');
}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function rows(list){
  return list.map(t=>'<li data-id="'+esc(t.id)+'"'+(target&&t.id===target.id?' class="sel"':'')+'><span>'+esc(t.name)+
   (t.status!=='operational'?' <span class="badge '+t.status+'">'+esc(TB.towers.STATUS[t.status])+'</span>':'')+
   '</span><span class="d">'+(t.distance!=null?TB.nav.formatDistance(t.distance):'')+'</span></li>').join('');
}
function renderAll(){$('allList').innerHTML=rows(TB.towers.search(sorted,$('search').value))||'<li>لا توجد نتائج</li>';}
function choose(e){const li=e.target.closest('li[data-id]');if(!li)return;TB.towers.select(li.dataset.id);$('sheet').hidden=true;losKey='';render();}
async function boot(){
  try{await TB.towers.load();}catch(e){$('targetName').textContent='تعذّر تحميل بيانات الأبراج';$('alert').hidden=false;$('alert').textContent='شغّل التطبيق عبر خادم (HTTPS) ولا تفتح الملف مباشرة.';return;}
  TB.gps.on(render);TB.compass.on(render);
  $('btnRefresh').onclick=()=>TB.gps.refresh();
  $('btnPick').onclick=()=>{$('sheet').hidden=false;renderAll();$('search').focus();};
  $('btnClose').onclick=()=>{$('sheet').hidden=true;};
  $('sheet').onclick=e=>{if(e.target.id==='sheet')$('sheet').hidden=true;};
  $('search').oninput=renderAll;
  $('allList').onclick=choose;$('nearList').onclick=choose;
  $('btnAuto').onclick=()=>{TB.towers.auto();losKey='';render();};
  $('btnCompass').onclick=()=>TB.compass.start();
  render();TB.gps.start();
  if(typeof DeviceOrientationEvent==='undefined'||typeof DeviceOrientationEvent.requestPermission!=='function')TB.compass.start();
  else{TB.compass.state='denied';render();} /* iOS: يتطلب لمسة */
}
boot();
})();

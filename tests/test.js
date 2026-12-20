/* تشغيل: node tests/test.js */
const fs=require('fs'),assert=require('assert');
require('../js/navigation.js');require('../js/compass.js');
const {nav,compass}=globalThis.TB;let n=0;const t=(m,f)=>{f();n++;console.log('✓',m);};
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,(m||'')+' got '+a+' expected '+b);
t('مثال الطلب: bearing=125 ، heading=80 → 45° يميناً',()=>{near(nav.relativeAngle(125,80),45,1e-9);assert.strictEqual(nav.turnText(45),'انعطف 45° يميناً');});
t('لفّ حول الصفر: bearing=10 ، heading=350 → 20° يميناً',()=>near(nav.relativeAngle(10,350),20,1e-9));
t('bearing=350 ، heading=10 → 20° يساراً',()=>{near(nav.signedAngle(nav.relativeAngle(350,10)),-20,1e-9);});
t('Bearing: شمال/شرق/جنوب/غرب',()=>{near(nav.bearing(0,0,1,0),0,1e-6);near(nav.bearing(0,0,0,1),90,1e-6);near(nav.bearing(0,0,-1,0),180,1e-6);near(nav.bearing(0,0,0,-1),270,1e-6);});
t('Haversine: درجة عرض واحدة ≈ 111195 م',()=>near(nav.haversine(0,0,1,0),111195,30));
t('Haversine: لندن–باريس ≈ 343.5 كم',()=>near(nav.haversine(51.5074,-0.1278,48.8566,2.3522)/1000,343.5,1.5));
t('تنسيق المسافة',()=>{assert.strictEqual(nav.formatDistance(850),'850 م');assert.strictEqual(nav.formatDistance(2345),'2.35 كم');});
t('الجهات النصية',()=>{assert.strictEqual(nav.cardinal(0),'شمال');assert.strictEqual(nav.cardinal(92),'شرق');assert.strictEqual(nav.cardinal(358),'شمال');assert.strictEqual(nav.cardinal(225),'جنوب غرب');});
/* اتجاه الهاتف: على سطح أفقي heading = 360 - alpha */
t('tiltHeading أفقي: alpha=0→0 ، 90→270 ، 270→90 ، 180→180',()=>{[[0,0],[90,270],[270,90],[180,180]].forEach(([a,h])=>near(compass.tiltHeading(a,0,0),h,1e-6,'alpha '+a));});
t('tiltHeading قائم (beta=90 ، الكاميرا الخلفية): alpha=0→0 ، 90→270 ، 180→180',()=>{[[0,0],[90,270],[180,180],[270,90]].forEach(([a,h])=>near(compass.tiltHeading(a,90,0),h,1e-6,'alpha '+a));});
t('استمرارية: لا قفزات >3° لكل 1° ميل (gamma=0 و 10) ، وثبات 240 عند gamma=0',()=>{
  [0,10].forEach(g=>{let prev=compass.tiltHeading(120,0,g);for(let b=1;b<=90;b++){const h=compass.tiltHeading(120,b,g);let d=Math.abs(h-prev);d=Math.min(d,360-d);assert.ok(d<3,'beta '+b+' gamma '+g+' jump '+d);prev=h;if(g===0)near(h,240,1e-6);}});});
t('tiltHeading ثابت تقريباً مع ميل الهاتف (beta=30)',()=>{near(compass.tiltHeading(90,30,0),270,1e-6);});
t('الأبراج الاثنا عشر وإحداثياتها دون تغيير',()=>{
  const d=JSON.parse(fs.readFileSync(__dirname+'/../data/towers.json','utf8'));assert.strictEqual(d.length,12);
  const h=d.find(x=>x.id==='hamidiya');assert.strictEqual(h.latitude,35.329248);assert.strictEqual(h.longitude,40.149454);
  const m=d.find(x=>x.id==='maizila');assert.strictEqual(m.longitude,40.296114);
  const hq=d.find(x=>x.id==='howeqa');console.log('  الحميدية→الحويقة:',Math.round(nav.haversine(h.latitude,h.longitude,hq.latitude,hq.longitude)),'م ،',nav.bearing(h.latitude,h.longitude,hq.latitude,hq.longitude).toFixed(1)+'°');
});
console.log('\nنجحت',n,'اختبارات');

(function(){
const TB=window.TB,$=id=>document.getElementById(id);
/* حماية تجريبية فقط — تُكشف بسهولة. الحماية الحقيقية تتطلب خادماً ومصادقة (انظر README). */
const DEMO_PASSCODE='terabit-admin';
const FIELDS=['name','region','latitude','longitude','height','antennaHeight','frequency','status','obstacles','tallBuildings','hills','coverage','techNotes'];
const NUM=['latitude','longitude','height','antennaHeight','frequency'];
let editing=null;
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
function slug(n){return 'tower-'+Date.now().toString(36);}
function showPanel(){$('login').hidden=true;$('panel').hidden=false;refresh();}
async function refresh(){await TB.towers.load();$('aList').innerHTML=TB.towers.list.map(t=>'<li><span>'+esc(t.name)+'<span class="s">'+t.latitude+', '+t.longitude+'</span></span><span class="act"><button class="btn sm" data-a="v" data-id="'+esc(t.id)+'">معاينة</button><button class="btn sm" data-a="e" data-id="'+esc(t.id)+'">تعديل</button><button class="btn sm" data-a="d" data-id="'+esc(t.id)+'">حذف</button></span></li>').join('');}
function openForm(t){
  editing=t?t.id:null;$('formCard').hidden=false;$('formTitle').textContent=t?'تعديل: '+t.name:'إضافة برج';
  FIELDS.forEach(f=>{const v=t?t[f]:(f==='status'?'operational':'');$('f_'+f).value=v==null?'':v;});
  $('formCard').scrollIntoView({behavior:'smooth'});
}
async function save(e){
  e.preventDefault();
  const o={};FIELDS.forEach(f=>{const v=$('f_'+f).value.trim();o[f]=NUM.includes(f)?(v===''?null:Number(v)):v;});
  if(!o.name||o.latitude==null||o.longitude==null||isNaN(o.latitude)||isNaN(o.longitude)){alert('الاسم والإحداثيات مطلوبة');return;}
  const list=TB.towers.list.slice();
  if(editing){const i=list.findIndex(t=>t.id===editing);list[i]=Object.assign({},list[i],o);}
  else list.push(Object.assign({id:slug(o.name)},o));
  await TB.storage.saveTowers(list);$('formCard').hidden=true;await refresh();
}
async function click(e){
  const b=e.target.closest('button[data-a]');if(!b)return;
  const t=TB.towers.list.find(x=>x.id===b.dataset.id);if(!t)return;
  if(b.dataset.a==='e')openForm(t);
  if(b.dataset.a==='d'&&confirm('حذف «'+t.name+'» نهائياً؟')){await TB.storage.saveTowers(TB.towers.list.filter(x=>x.id!==t.id));await refresh();}
  if(b.dataset.a==='v'){
    const rows=[['الاسم',t.name],['الإحداثيات',t.latitude+', '+t.longitude]].concat(TB.obstacles.manualNotes(t));
    $('prev').innerHTML=rows.map(r=>'<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>').join('');$('prevCard').hidden=false;$('prevCard').scrollIntoView({behavior:'smooth'});
  }
}
function boot(){
  TB.storage.init({seedUrl:'../data/towers.json'});
  if(sessionStorage.getItem('tb_admin')==='1')showPanel();
  $('btnLogin').onclick=()=>{if($('pass').value===DEMO_PASSCODE){sessionStorage.setItem('tb_admin','1');showPanel();}else $('loginErr').textContent='كلمة المرور غير صحيحة';};
  $('pass').onkeydown=e=>{if(e.key==='Enter')$('btnLogin').click();};
  $('btnNew').onclick=()=>openForm(null);$('btnCancel').onclick=()=>{$('formCard').hidden=true;};
  $('form').onsubmit=save;$('aList').onclick=click;
  $('btnReset').onclick=async()=>{if(confirm('استعادة قائمة الأبراج الأصلية؟ ستُفقد التعديلات.')){await TB.storage.reset();await refresh();}};
  $('btnExport').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(TB.towers.list,null,2)],{type:'application/json'}));a.download='towers.json';a.click();};
}
boot();
})();

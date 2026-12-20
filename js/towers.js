(function(){
const R=typeof window!=='undefined'?window:globalThis;const TB=R.TB=R.TB||{};
const STATUS={operational:'يعمل',maintenance:'تحت الصيانة',offline:'متوقف'};
function normalize(t){
  return Object.assign({region:'',height:null,antennaHeight:null,frequency:null,status:'operational',
    obstacles:'',tallBuildings:'',hills:'',coverage:'',techNotes:''},t,
    {latitude:Number(t.latitude),longitude:Number(t.longitude)});
}
const T=TB.towers={list:[],selectedId:null,mode:'auto',STATUS,normalize};
T.load=async function(){T.list=(await TB.storage.getTowers()).map(normalize);return T.list;};
T.withDistance=function(pos){
  return T.list.map(t=>{
    const o=Object.assign({},t);
    if(pos){o.distance=TB.nav.haversine(pos.latitude,pos.longitude,t.latitude,t.longitude);
      o.bearing=TB.nav.bearing(pos.latitude,pos.longitude,t.latitude,t.longitude);}
    return o;
  }).sort((a,b)=>pos?a.distance-b.distance:a.name.localeCompare(b.name,'ar'));
};
T.search=(items,q)=>{q=(q||'').trim();return q?items.filter(t=>(t.name+' '+t.region).includes(q)):items;};
T.target=function(sorted){
  if(T.mode==='manual'){const t=sorted.find(x=>x.id===T.selectedId);if(t)return t;T.mode='auto';}
  return sorted[0]||null;
};
T.select=id=>{T.mode='manual';T.selectedId=id;};
T.auto=()=>{T.mode='auto';T.selectedId=null;};
})();

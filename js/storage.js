(function(){
const R=typeof window!=='undefined'?window:globalThis;const TB=R.TB=R.TB||{};
/*
 طبقة تخزين معزولة. كل محول يوفر نفس الواجهة غير المتزامنة:
 init(opts) / getTowers() / saveTowers(list) / reset()
 لاستبدالها بـ Supabase أو API: اكتب محولاً جديداً بنفس الدوال ثم عيّن TB.storage = محولك.
*/
const KEY='tb_towers_v1';
const LocalStorageAdapter={
  seedUrl:'data/towers.json',
  init(o){if(o&&o.seedUrl)this.seedUrl=o.seedUrl;},
  async fetchSeed(){const r=await fetch(this.seedUrl,{cache:'no-cache'});if(!r.ok)throw new Error('HTTP '+r.status);return r.json();},
  async getTowers(){
    try{const raw=localStorage.getItem(KEY);if(raw){const a=JSON.parse(raw);if(Array.isArray(a)&&a.length)return a;}}catch(e){}
    const seed=await this.fetchSeed();
    await this.saveTowers(seed);
    return seed;
  },
  async saveTowers(list){localStorage.setItem(KEY,JSON.stringify(list));return list;},
  async reset(){localStorage.removeItem(KEY);return this.getTowers();}
};
TB.storage=LocalStorageAdapter;
})();

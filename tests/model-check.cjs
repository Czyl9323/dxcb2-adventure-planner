const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('const glyphs')[0];
const {DEFAULT,HEROES,solve,heroKey,heroReferences}=new Function(src+';return {DEFAULT,HEROES,solve,heroKey,heroReferences}')();
for(const m of [12,13,25,53]){
 const heroes=heroReferences({...DEFAULT,m});
 const wanted=new Set(HEROES.flatMap(([,models,paths])=>models.flatMap(({model})=>paths.map(([job,star])=>(m<13?star:job)+'|'+model))));
 assert.deepEqual(new Set(heroes.map(heroKey)),wanted);
 assert.equal(heroes.length,wanted.size);
 console.log('All pairs checked',m,wanted.size);
}
const refs=heroReferences(DEFAULT),key='幻境先知|古森林贤者';
const deer=refs.find(t=>heroKey(t)===key),witch=refs.find(t=>heroKey(t)==='幻境先知|女巫');
assert.equal(deer.points/10000,8022);assert.equal(witch.points/10000,8047);
assert(deer.stats[2]>witch.stats[2]&&deer.stats[1]<witch.stats[1]);
const identity=team=>team.map(heroKey).sort().join('/');
for(const z of [DEFAULT,{...DEFAULT,m:53,b:20000,c:140,y:20},{...DEFAULT,m:13}]){
 for(const pinned of [null,key]){
  const grouped=solve({...z,pinned}).results;
  const byModel=solve({...z,pinned,rankMode:'models'}).results;
  assert.equal(byModel.length,5);assert.equal(byModel[0].score,grouped[0].score);
  assert.equal(new Set(byModel.map(t=>identity(t.team.map(x=>x.hero)))).size,5);
  for(const p of [...byModel,...grouped]){
   if(pinned)assert(p.team.some(x=>heroKey(x.hero)===key));
   assert.equal(p.score,p.team.reduce((s,t)=>s+t.score,0));
   assert.equal(p.base,p.team.reduce((s,t)=>s+t.hero.points,0));
  }
  // A combination needing the sixth-best distinct candidate for any slot cannot reach the top five.
  // Enumerate the remaining candidates independently, accounting for a compulsory pick.
  const catalog=heroReferences(z),combinations=[];
  for(const group of grouped){
   const slots=group.team.map(p=>p.r);
   if(pinned)slots.splice(slots.indexOf(3),1);
   const initial=pinned?[catalog.find(t=>heroKey(t)===pinned)]:[];
   function search(s,chosen,from){
    if(s===slots.length){
     combinations.push(chosen.reduce((t,h)=>t+h.points,group.score-group.base));return;
    }
    const pool=catalog.filter(h=>h.r===slots[s]).slice(0,5);
    for(let i=from;i<pool.length;i++)search(s+1,chosen.concat(pool[i]),slots[s+1]===slots[s]?i:0);
   }
   search(0,initial,0);
  }
  assert.deepEqual(byModel.map(t=>t.score),combinations.sort((a,b)=>b-a).slice(0,5));
 }
}
const roster=[['剑魔',7600,'战士'],['剑魔',7700,'战士'],['剑魔',7800,'剑士'],['幻境先知',7200,'古森林贤者'],['幻境先知',7400,'女巫'],['黑骑士',8050,'女剑士'],['剑魔',8000,'女剑士']];
const run=roster=>solve({...DEFAULT,heroMode:'mine',rankMode:'models',roster}).results;
const manual=run(roster),sets=new Map();
for(let mask=0;mask<2**roster.length;mask++){
 const chosen=roster.filter((_,i)=>mask>>i&1);
 if(chosen.length!==4)continue;
 const id=chosen.map(([n,,m])=>n+'|'+m).sort().join('/');
 sets.set(id,Math.max(sets.get(id)||0,run(chosen)[0].score));
}
assert.deepEqual(manual.map(x=>x.score),[...sets.values()].sort((a,b)=>b-a).slice(0,5));
console.log('Model rankings, pinned hero and measured roster passed');

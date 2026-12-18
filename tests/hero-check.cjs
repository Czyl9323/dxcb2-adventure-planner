const fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('index.html','utf8').split('<script>')[1].split('const glyphs')[0];
const {solve,DEFAULT,HEROES,heroReferences,meanGrowth,monumentProgress,pool}=new Function(src+';return {solve,DEFAULT,HEROES,heroReferences,meanGrowth,monumentProgress,pool}')();
const exhaustive=new Function(src.replace('ranking.length>=5','ranking.length>=210').replace('ranking.length>5','ranking.length>210')+';return solve')();
assert.equal(HEROES.flatMap(a=>a[1]).length,33);
assert.equal(HEROES.flatMap(a=>a[2]).length,29);
for(const [,models] of HEROES) for (const m of models) {
 assert(Math.abs(m.mean.reduce((a,b)=>a+b)-6.25)<1e-9);
 assert.deepEqual(m.mean.slice(-2),[0,0]);
}
assert(meanGrowth([1,1,1,1,1]).slice(0,5).every(x=>Math.abs(x-1.25)<1e-9));
const best=heroReferences(DEFAULT);
assert.equal(best.length,162);
assert.equal(new Set(best.map(h=>h.name)).size,29);
assert.equal(new Set(best.map(h=>h.model)).size,33);
assert.equal(new Set(best.map(h=>h.name+'|'+h.model)).size,162);
const knight=best.find(x=>x.name==='黑骑士');
assert.deepEqual(knight.promo,[270,0,229,207,9+12+16+23+133+350,88,46]);
assert.equal(knight.steps,293);assert.equal(knight.factor,1.7);
assert.equal(best.find(x=>x.name==='剑魔').points,79730000);
assert.equal(heroReferences({...DEFAULT,m:13})[0].steps,284);
assert.equal(heroReferences({...DEFAULT,m:17,level:1})[0].steps,284);
assert.equal(heroReferences({...DEFAULT,m:12})[0].steps,185);
const full={...DEFAULT,m:53,b:20000,c:140,y:20};
const historic={...DEFAULT,m:31,b:7200,c:100,y:15};
const shrineScores=[2044,2044,1979.6,2072,2044,2044,2016];
const maxScores=[5564,5584,5361.6,5652,5564,5564,5396];
const maxStats=[[880,0,880,680,1360],[1560,0,400,1160,680],[880,0,880,680,1360],[0,1560,1560,0,680],[400,0,1560,1160,680],[880,0,1560,680,680],[0,1560,1080,0,1160]];
const mp=monumentProgress(full);
assert.deepEqual(mp.sources.map(s=>s.levels),[360,150,30,60]);
assert.deepEqual(mp.roles.map(t=>t.total/1e4),maxScores);
assert.deepEqual(mp.roles.map(t=>t.stats.map((n,i)=>n+t.sunStats[i])),maxStats);
assert.deepEqual(mp.roles.map(t=>t.shrine/1e4),shrineScores);
assert.equal(monumentProgress({...full,m:25}).level,0);
assert.equal(monumentProgress(historic).level,390);
assert.equal(monumentProgress({...DEFAULT,m:31,b:7000,c:99,y:15}).level,390);
for (const [k,steps] of Object.entries({m:[[26,30],[27,90],[28,120],[29,180],[30,210],[31,240],[32,270],[33,300],[34,330],[35,360]],b:[[5400,30],[6000,60],[6800,90],[7600,120],[8000,150]],c:[[97,30]],y:[[15,30],[16,60]]})){
 let prev=0;
 for (const [v,n] of steps) {
  const points=x=>monumentProgress({...DEFAULT,m:26,[k]:x}).sources.find(s=>s.key===k).levels;
  assert.equal(points(v-1),prev);
  assert.equal(points(v),n);
  prev=n;
 }
}
for(const [m,y,ok] of [[25,13,false],[26,12,false],[26,13,true]]){
 assert.equal(pool({...DEFAULT,m,y}).some(d=>d[0]==='百臂巨人★'),ok);
}
const manual=[['黑骑士',8010],['剑魔',8401],['剑魔',7532],['剑魔',6600],['剑魔',6012],['剑魔',5502],['狂战神',8200],['岩浆法师',8112],['传奇法师',7268],['巨龙猎人',7302]];
const signature=t=>t.team.map(p=>p.r).join('');
for(const z of [DEFAULT,full,historic,{...DEFAULT,m:13},{...DEFAULT,m:12},{...DEFAULT,level:10},{...full,level:55,craft:false}, {...full,heroMode:'mine',roster:manual},{...DEFAULT,heroMode:'mine',roster:manual.slice(1,6)}]){
 const fraction=z.m===31?390/600:z.m===53?1:0;
 const adds=shrineScores.map((v,i)=>Math.round((v+(maxScores[i]-v)*fraction)*1e4));
 const refs=heroReferences(z),s=Array.from({length:7},()=>[]);
 if(z.heroMode==='mine')for(const [job,n] of z.roster)s[refs.find(h=>h.name===job).r].push(n*1e4);
 else for(const t of refs)s[t.r].push(t.points,t.points,t.points,t.points);
 s.forEach(a=>a.sort((a,b)=>b-a));
 const all=exhaustive({...z,heroMode:'gear'}).results.map(t=>{
  let base=0,counts=Array(7).fill(0);
  assert.equal(t.shrine+t.sun+t.base,0);
  for (const {r} of t.team)base+=s[r][counts[r]++]+adds[r];
  return [signature(t),base+t.score];
 }).filter(x=>Number.isFinite(x[1])).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const top=solve(z).results;
 assert.deepEqual(top.map(t=>[signature(t),t.score]),all.slice(0,5));
 for(const p of top){
  assert.equal(p.base+p.shrine+p.sun+p.equipment,p.score);
  assert.equal(p.team.reduce((a,t)=>a+t.score,0),p.score);
  for (const t of p.team)assert.equal(t.shrine+t.sun,adds[t.r]);
  assert.equal(p.team.reduce((x,y)=>x+y.hero.points,0),p.base);
 }
 console.log(z.heroMode,z.m,z.level,all.length,all[0][0],all[0][1]/10000);
}
const fixed=solve({...full,heroMode:'mine',roster:[['剑魔',8100],['黑骑士',8000],['狂战神',8001],['岩浆法师',8200]]}).results;
assert.equal(fixed.length,1);
assert.equal(fixed[0].base,323010000);
assert.equal(fixed[0].equipment,763955760);
assert.equal(fixed[0].shrine+fixed[0].sun,221616000);
const old=['星辰之剑','金板甲★','裁决之盾','自然守则','星骸大斧','万魔甲','焚天魔印','蛮荒之主项链','处刑大斧','魔狼战甲','地狱之眼','冥界之心','烈炎星陨杖','晚星吊坠','宝石龙晶坠'];
const ban=new Function(src+';return DB')().map(d=>d[0]).filter(n=>!old.includes(n));
const historicSet=solve({...historic,ban}).results;
assert.equal(signature(historicSet[0]),'0113');
assert.equal(historicSet[0].score-historicSet.find(t=>signature(t)==='1123').score,169240);
console.log('Wiki-only equipment check',historicSet.map(t=>[signature(t),t.score/1e4]));
console.log('Hero tests passed');

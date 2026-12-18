const fs=require("node:fs"),assert=require("node:assert/strict");
const index=fs.readFileSync("index.html","utf8"),src=index.split('<script>')[1].split('</script>')[0];
const core=src.slice(0,src.indexOf("const glyphs"));
const {DB,DEFAULT,solve,pool,runes,attributes,scaled,WEIGHTS,WEAPON,STAGES,discounted,randomStats}=new Function(core+";return {DB,DEFAULT,solve,pool,runes,attributes,scaled,WEIGHTS,WEAPON,STAGES,discounted,randomStats}")();
const runsOld=[
 {},{m:20,b:1200,c:65,y:11},{p:80,craft:false},{m:26,c:80,y:14,b:3900,p:80},{m:29,c:90,y:15,b:4500,p:80},
 {m:14,b:0,y:0,c:35,p:50},{m:31,b:7000,c:99,y:16,p:80},{m:53,c:140,y:20,b:20000,p:80},
 {m:1,b:0,y:0,c:0},{m:25,c:80,y:13,b:3700,p:65,ban:['万魔甲','通魔战刃','焚天魔印','金腐蚀之剑★']},
 {m:18,b:500,c:60,y:8,cap:true,p:81}
];
const runs=runsOld.map(({p,cap,...rest})=>({...rest,heroMode:'gear'}));
function computeReference(d,r){
 let vals=Array.from({length:12},(_,i)=>Array.isArray(d[6][i])?d[6][i][0]*.1+d[6][i][1]*.9:(d[6][i]||0));
 const w=WEIGHTS[r];
 let total=vals.reduce((s,v,i)=>s+v*w[i]/100,0);
 for(const [n,l,h] of d[7]){
 let mx=-1;for(let mask=0;mask<32;mask++){
  const picked=w.slice(0,5).filter((_,i)=>mask&(1<<i));
  if(picked.length===n)mx=Math.max(mx,picked.reduce((v,x)=>v+x,0));
 }
 total+=mx*(.1*l+.9*h)/100;
 }
 return Math.round(total*7000)
}
if(process.argv[2]==='independent'){
 const z={...DEFAULT,...runs[+process.argv[3]]},rs=runes(z);
 const scored=pool(z).map(d=>[d[0],d[1],d[2]==='饰品'?2:d[2]==='防具'?1:0,d[3],WEIGHTS.map((w,r)=>[WEAPON[r],"防具","饰品"].includes(d[2])?d[7]?computeReference(d,r):scaled(attributes(d,d[3]?rs[d[1]][r]:null,z),w):-1e9)]);
 console.log(JSON.stringify([z.m,scored,solve(z).results.map(a=>[a.team.map(t=>t.r).join(""),a.score])]));
 process.exit(0);
}
assert.equal(DB.length,new Set(DB.map(a=>a[0])).size);
assert.equal(DB.filter(d=>d[7]).length,28);
for(const d of DB.filter(d=>d[7]))for(let j=0;j<7;j++)assert.equal(discounted(d,j),computeReference(d,j));
const heart=DB.find(d=>d[0]==='肇始之心');assert.equal(discounted(heart,0),12728800);
assert(!index.includes('type="range"')&&!index.includes('id="perfect"')&&!index.includes('id="usual"'));
for(let n=0;n<35;n++)runs.push({m:12+n,c:Math.min(140,n*3+36),y:Math.min(20,n+4),b:Math.min(2e4,50+n*n*16),craft:n%2===0});
function available(key,x,n){return pool({...DEFAULT,...x,[key]:x[key]}).some(v=>v[0]===n)}
for(const [k,v,n,extra] of [['m',25,'焚天魔印'],['c',80,'通魔战铠'],['y',14,'德拉马曼光炮'],['b',3900,'星骸大斧'],['m',24,'金腐蚀之剑★'],['c',90,'命运战刃★'],['b',3700,'金辰光巨剑★'],['b',10000,'至高星国勋章★',{m:37}],['m',37,'至高星国勋章★',{b:10000}]]){
 assert(!available(k,{...extra,[k]:v-1},n),n);assert(available(k,{...extra,[k]:v},n),n)
}
let slow=0,tot=0;
for(const [i,a] of runs.entries()){
 const z={...DEFAULT,...a},start=performance.now(),list=solve(z).results,ms=performance.now()-start;
 slow=Math.max(slow,ms);tot+=ms;const seen=new Set();
 if(i===8){assert.equal(list.length,0);continue}
 assert.equal(list.length,5);
 let prev=Infinity;
 for(const res of list){
  assert(prev>=res.score);prev=res.score;
  let id=res.team.map(x=>x.r).join("");assert(!seen.has(id));seen.add(id);
  let sum=0;const used=new Set();
  assert.equal(res.team.length,4);
  for(const {r,gear,score,hero} of res.team){
   assert.deepEqual(gear.map(g=>g.d[2]),[WEAPON[r],'防具','饰品','饰品']);
   assert(gear.reduce((a,x)=>a+x.d[1],0)<=(z.m>=17?2:1));
   let s=0;
   for(const {d,rune,score:pts} of gear){
    assert(!z.ban.includes(d[0])&&d[4].every((u,k)=>u<=[z.m,z.b,z.c,z.y][k]));
    if(!d[3]){assert(!used.has(d[0]));used.add(d[0])}else assert(z.craft&&rune.name);
    assert.equal(d[7]?computeReference(d,r):scaled(attributes(d,rune,z),WEIGHTS[r]),pts);s+=pts;
   }
   const unit=res.team.find(t=>t.gear===gear);
   assert.equal(s+hero.points+unit.shrine+unit.sun,score);sum+=s
  }
  assert.equal(sum,res.equipment);assert.equal(sum+res.base+res.shrine+res.sun,res.score);
  assert.equal(res.team.reduce((s,t)=>s+t.score,0),res.score)
 }
 if(i<10)console.log(i,list.map(x=>[x.team.map(t=>t.r).join(""),x.score/10000]))
}
console.log({runs:runs.length,slow,mean:tot/runs.length,default:DEFAULT,db:DB.length})

const assert=require('node:assert/strict'), fs=require('node:fs');
const raw=fs.readFileSync('index.html','utf8'),src=raw.split('<script>')[1].split('</script>')[0];
class Stub{
 set value(s){this._value=String(s)} get value(){return this._value}
 constructor(id){this.id=id;this.value='';this.textContent='';this.style={setProperty(){}};this.dataset={};this.classList={toggle(){}}}
 set innerHTML(s){this.content=s;scan(s);
 if(this.id==='ranks')rs=Array.from(s.matchAll(/data-row="(\d+)"/g),m=>({dataset:{row:m[1]},classList:{toggle(){}},setAttribute(k,v){this[k]=v}}))}
 get innerHTML(){return this.content}
 addEventListener(k,f){this['on'+k]=f}
 setAttribute(k,v){this[k]=v}removeAttribute(k){delete this[k]}
 showModal(){this.open=true}close(){this.open=false}select(){}scrollIntoView(){}
}
const elements={},set={},data=new Map;let rs=[],clipboard='';
function scan(h){for(const [,id] of h.matchAll(/\bid="([-\w]+)"/g))elements[id]=new Stub(id)}
scan(raw.split('<script>')[0]);
const doc={getElementById(k){if(!elements[k])throw Error(k);return elements[k]},querySelectorAll(q){return q==='.ranking'?rs:[]},querySelector(q){return set[q]??=new Stub(q)}};
const storage={getItem(k){return data.get(k)||null},setItem(k,t){data.set(k,t)}};
let navigatorStub={clipboard:{writeText(t){clipboard=t}}}
const run=new Function('document','navigator','localStorage','matchMedia','setTimeout','clearTimeout',src+';return {calc,select,view:()=>ranking,state:()=>z,step,number,copyPlan,showGear,manage};');
const start=()=>run(doc,navigatorStub,storage,()=>({matches:true}),()=>1,()=>{});
(async()=>{
 const api=start(),e=elements;
 assert.equal(rs.length,5);
 assert.match(e.ranks.innerHTML,/黑骑<i>·白发/);
 await e.copy.onclick();assert(clipboard.includes('黑骑士 · 女剑士（白发）'));assert(clipboard.includes('剑士（男剑）'));
 e.modelRanks.onclick();assert.equal(api.state().rankMode,'models');
 e.groupRanks.onclick();assert.equal(api.state().rankMode,'groups');
 for(let i=0;i<5;i++){
   e.ranks.onclick({target:{closest:()=>rs[i]}});
   assert(e.place.innerHTML.includes('第 '+(i+1)+' 名'));assert.equal(rs[i]['aria-pressed'],'true');
   assert.equal(e.loadout.innerHTML.match(/data-gear=/g).length,16);
   await e.copy.onclick();assert(clipboard.includes('第'+(i+1)+'名'));assert(!clipboard.includes('肇始之心'));
 }
 e.rngOpen.onclick();assert(e.rngCompare.innerHTML.includes('1,272.88'));
 const ix=Number(e.rngCompare.innerHTML.match(/data-rng="(\d+)">肇始之心</)[1]);
 e.rngCompare.onclick({target:{closest:()=>({dataset:{rng:ix}})}});
 assert(e.modalBody.innerHTML.includes('1,818.40')&&e.modalBody.innerHTML.includes('70%')&&e.modalBody.innerHTML.includes('1,272.88'));
 e.rngBack.onclick();e.jobSelect.value="2";e.jobSelect.onchange();assert(e.rngCompare.innerHTML.includes('肇始之心'));e.close.onclick();
 e.help.onclick();assert(e.modal.open);e.close.onclick();assert(!e.modal.open)
 assert.equal(api.view()[0].equipment,501899080);assert.equal(api.view()[0].base,320880000);assert.equal(api.view()[0].score,902607080);
 assert.equal(api.view()[0].shrine,79828000);assert.equal(api.view()[0].sun,0);
 assert(clipboard.includes('满级圣迹')&&clipboard.includes('日冕（预估 0 级）'));
 e.progressInfo.onclick();assert(e.modalBody.innerHTML.includes('0 / 600'));e.close.onclick();
 e.ranks.onclick({target:{closest:()=>rs[0]}});
 e.loadout.onclick({target:{closest:()=>({dataset:{gear:'1-0'}})}})
 assert.equal(e.modalTitle.textContent,'金腐蚀之剑★');assert(e.modalBody.innerHTML.includes('恶魔剑士符文★'));
 e.exclude.onclick();assert(!e.loadout.innerHTML.includes('金腐蚀之剑★'));assert.equal(api.state().ban.length,1);
 e.manage.onclick();e.query.value='腐蚀之剑';e.query.oninput();assert(e.catalog.innerHTML.includes('金腐蚀之剑★'));e.clear.onclick();e.save.onclick();assert.equal(api.state().ban.length,0)
 assert.equal(api.view()[0].score,902607080);
 e.craft.checked=false;e.craft.onchange();assert.equal(api.view()[0].score,897059900);
 e.reset.onclick();assert.equal(api.view()[0].score,902607080)
 for(const [k,txt,v] of [['b','ZZZ+',3700],['b','1.2亿',12000],['b','7000 万',7000],['m','图26',26],['y','遗迹14',14],['c','裂隙90层',90],['b','辰光巨剑★蓝图',3700]]){e[k].value=txt;assert.equal(api.number(k),v);api.calc();assert.equal(api.state()[k],v)}
 api.step('b',1);assert.equal(api.state().b,3900)
 e.y.value='21';api.calc();assert.equal(e.workspace.hidden,true);
 e.y.value='15';api.calc();assert.equal(e.workspace.hidden,false);
 const api2=start();assert.equal(api2.state().y,15);assert.equal(api2.state().m,26);assert.equal(api2.state().b,3900);
 navigatorStub.clipboard=null;await e.copy.onclick();assert(e.clipboard.value.includes('图26'))
 data.set('adventure-team.v3',JSON.stringify({...api2.state(),heroMode:'mine',roster:[['剑魔',7800],['狂战神',8210],['黑骑士',8080],['幻境先知',8000,'古森林贤者']]}));
 const saved=start();assert.equal(saved.view()[0].base,320900000);
 assert(e.ranks.innerHTML.includes('未填模型')&&e.ranks.innerHTML.includes('鹿角'));
 await e.copy.onclick();assert(e.clipboard.value.includes('古森林贤者（鹿角）'));
 console.log('UI unit checks passed: five ranks, source/recipe, filters, 90% ordinary and 70% random scores, copy + fallback, stale/invalid inputs and local persistence.')
})()

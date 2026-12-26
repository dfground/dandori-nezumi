// 実行: node tests/puzzles.test.js  どのお題にも正解があり、最初の並びが正解でないことを見る
const assert=require('assert');
const {LEVELS,PUZZLES,goals,make,starts,broken}=require('../app/src/main/assets/puzzles.js');
const perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)]).map(r=>[x,...r]));
const IDS='park kinder pool grandma ensoku birthday bath cookie laundry trash bakery curry'.split(' ');
for(const id of IDS)assert(PUZZLES.some(p=>p.id===id),`保存済みの id ${id} が消えている`);
assert.strictEqual(new Set(PUZZLES.map(p=>p.id)).size,PUZZLES.length,'id が重複');
for(const q of PUZZLES)for(const g of goals(q)){
 const p=make(q,g,String);
 assert(goals(q).length>=3&&g%5===0,p.id);
 assert(!p.rules.some(r=>r[3]&&/\{t\}/.test(r.at(-1))),p.id);
 const ks=Object.keys(p.tasks),all=perm(ks);
 for(const [k,a,b] of p.rules){assert(ks.includes(a),p.id);if(['before','next','wait'].includes(k))assert(ks.includes(b),p.id)}
 for(const k of ks)assert(p.tasks[k][1]%5===0,p.id);
 const ok=all.filter(o=>!p.rules.some(r=>broken(p,o,r)));
 assert(ok.length>0,`${p.id}: 正解がない`);
 assert(p.rules.some(r=>broken(p,ks,r)),`${p.id}: 最初の並びが正解`);
 if(p.lv>=2){const loose=all.filter(o=>!p.rules.some(r=>['by','from'].includes(r[0])?false:r[0]==='wait'?o.indexOf(r[1])>o.indexOf(r[2]):broken(p,o,r)));
  assert(loose.length>ok.length,`${p.id}: 時間を考えなくても解ける`)}
 assert(ok.every(o=>starts(p,o)[0]>=6*60),`${p.id}: 始める時刻が早すぎる`);
 if(g===q.goal[0])console.log(`${LEVELS[p.lv].name} / ${p.title}: 正解 ${ok.length}通り`);
}

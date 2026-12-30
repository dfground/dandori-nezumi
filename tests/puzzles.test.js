// 実行: node tests/puzzles.test.js  どのお題にも正解があり、最初の並びが正解でないことを見る
const assert=require('assert');
const {LEVELS,PUZZLES,goals,make,starts,broken}=require('../app/src/main/assets/puzzles.js');
const perm=a=>a.length<2?[a]:a.flatMap((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)]).map(r=>[x,...r]));
// 前の版で保存された id。記録に残っているので、別のお題に使い回さない
const OLD='park kinder pool grandma ensoku birthday bath cookie laundry trash bakery curry library snow goodnight pancake swim camp jelly card futon parcel exercise zoo cousin party cleaning stars'.split(' ');
const IDS='entry bedtime ninja breakfast picnic afterninja hotwater call'.split(' ');
for(const id of IDS)assert(PUZZLES.some(p=>p.id===id),`保存済みの id ${id} が消えている`);
assert(!PUZZLES.some(p=>OLD.includes(p.id)),'前の版の id を使い回している');
assert.strictEqual(new Set(PUZZLES.map(p=>p.id)).size,PUZZLES.length,'id が重複');
assert(PUZZLES.every((p,i)=>!i||PUZZLES[i-1].lv<=p.lv),'段階の順に並んでいない');
for(const q of PUZZLES){
 const gs=goals(q),p=make(q,gs[0],String),ks=Object.keys(p.tasks),id=p.id;
 assert(gs.length>=2&&gs.every(g=>g%10===0),id);
 assert(p.aim&&p.aim.length<=50&&p.aim.endsWith('。'),`${id}: 最初の説明がない、または長い`);
 // 時をまたぐ回数
 if(q.lv<2)for(const g of gs){const x=make(q,g,String),s=[...starts(x,ks),g].map(t=>Math.floor(t/60));assert.strictEqual(s.at(-1)-s[0],q.lv,`${id}: ${g} で時をまたぐ回数が違う`)}
 for(const k of ks)assert(p.tasks[k][1]%10===0,id);
 assert(ks.length<=5&&q.rules.length<=3,`${id}: 難しすぎる`);
 for(const [k,a,b] of p.rules)if(k!=='note'){assert(ks.includes(a),id);if(['before','wait'].includes(k))assert(ks.includes(b),id)}
 assert(!p.rules.some(r=>r.at(-1).includes('{t}')),id);
 const notes=p.rules.filter(r=>r[0]==='note').map(r=>r[1]).join(),has=(...k)=>p.rules.some(r=>k.includes(r[0]));
 assert.strictEqual(notes.includes('ほかのことができる'),has('wait'),id);assert.strictEqual(notes.includes('何もしない時間'),has('wait','fix'),id);
 const all=perm(ks),ok=all.filter(o=>!p.rules.some(r=>broken(p,o,r)));
 assert(ok.length>0,`${id}: 正解がない`);
 // どのしめきりでも、正解と最初の並びの正誤が変わらない
 for(const g of gs){const x=make(q,g,String);
  assert(ok.every(o=>!x.rules.some(r=>broken(x,o,r))&&starts(x,o)[0]>=6*60),`${id}: しめきり ${g} で正解がくずれる`);
  assert(x.rules.some(r=>broken(x,ks,r)),`${id}: 最初の並びが正解`)}
 let n='';
 if(p.rules.some(r=>r[0]==='wait'||r[0]==='fix')){const loose=all.filter(o=>!p.rules.some(r=>r[0]==='fix'?false:r[0]==='wait'?o.indexOf(r[1])>o.indexOf(r[2]):broken(p,o,r)));
  assert(loose.length>=ok.length*2,`${id}: 時間を考えなくても解ける (${loose.length} -> ${ok.length})`);n=` (時間を考えないと ${loose.length}通り)`}
 console.log(`${LEVELS[p.lv].name} / ${p.title}: 正解 ${ok.length}通り${n}`);
}

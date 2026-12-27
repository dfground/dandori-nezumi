// お題と条件の判定。id は「できた」の記録に使うので変えない
// 前の28問の id (tests/puzzles.test.js の OLD) は記録に残っているので、別のお題に使い回さない
const T=(h,m=0)=>h*60+m;
const LEVELS=[
 {name:'はじめの3問',note:'ぜんぶ10分だよ'},
 {name:'時間が長くなる',note:'20分や30分もあるよ'},
 {name:'ちょっとむずかしい',note:'さいごの2問'}
];
// tasks: ブロック -> [名前, 分]。分は10分きざみ。書いた順が最初の並び
// rules: last a / first a / before a,b / wait a,b,min
//   fix a,m (しめきりの m分前に始めると決まっている。a は自分では動かせないブロックになり、始める時刻を最初から見せる)
// aim: 最初に大きなまとまりとして何をやるか
// goal: しめきりの範囲 [いちばん早い, いちばん遅い]。お題を開くたびに、この中から10分きざみで選ぶ
const PUZZLES=[
 {id:'entry',lv:0,title:'ようち園の朝',end:'しゅっぱつ',goal:[T(8,30),T(9)],
  aim:'ようち園に行く前に、身じたくをする。',
  tasks:{bag:['カバンのじゅんび',10],ha:['はみがき',10],ki:['着がえる',10]},
  rules:[['before','ha','bag','はみがきで使ったコップを、カバンに入れる']]},
 {id:'bedtime',lv:0,title:'絵本を読んでねる',end:'おやすみ',goal:[T(20),T(21)],
  aim:'ねるしたくをして、絵本を読む。',
  tasks:{ehon:['絵本を読む',10],ha:['はみがき',10],paja:['パジャマを着る',10]},
  rules:[['last','ehon','絵本は、ふとんの中で読む。読んだら、そのままねる']]},
 {id:'ninja',lv:0,title:'ランニングクラブに行く',end:'しゅっぱつ',goal:[T(15,40),T(16,40)],
  aim:'ランニングクラブに行くじゅんびをする。',
  tasks:{toi:['トイレ',10],ki:['着がえる',10],sui:['水とうのじゅんび',10]},
  rules:[['last','toi','お出かけの前に、トイレに行く']]},
 {id:'breakfast',lv:1,title:'朝ごはんを食べて行く',end:'しゅっぱつ',goal:[T(8,30),T(9)],
  aim:'朝ごはんを食べて、ようち園に行く。',
  tasks:{ha:['はみがき',10],asa:['朝ごはん',30],ki:['着がえる',10]},
  rules:[['before','asa','ha','朝ごはんで歯がよごれるから、はみがきはそのあと']]},
 {id:'picnic',lv:1,title:'公園でおべんとう',end:'しゅっぱつ',goal:[T(10),T(11,30)],
  aim:'おにぎりを持って、公園に行く。',
  tasks:{ryu:['リュックにつめる',10],oni:['おにぎりを作る',20],ki:['着がえる',10]},
  rules:[['before','oni','ryu','おにぎりができたら、リュックにつめる']]},
 {id:'afterninja',lv:1,title:'ランニングクラブから帰ったら',end:'夕ごはん',goal:[T(18),T(19)],
  aim:'夕ごはんの前に、おふろとそろばんをすませる。',
  tasks:{kata:['カバンの片付け',10],soro:['そろばん',20],furo:['おふろに入る',20]},
  rules:[['first','furo','あせをかいて帰ったから、まずおふろに入る']]},
 {id:'hotwater',lv:2,title:'お湯がたまるまで',end:'おやすみ',goal:[T(20),T(21)],
  aim:'おふろに入って、ねるしたくをする。',
  tasks:{ha:['はみがき',10],arau:['おふろあらい',10],furo:['おふろに入る',20],soro:['そろばん',20]},
  rules:[['wait','arau','furo',20,'おふろをあらってスイッチを入れると、20分でお湯がたまる']]},
 {id:'call',lv:2,title:'おじいちゃんと電話',end:'しゅっぱつ',goal:[T(10),T(11)],
  aim:'動物園に行く日。出かける前に、おじいちゃんと電話をする。',
  tasks:{oni:['おにぎりを作る',20],den:['おじいちゃんと電話',10],asa:['朝ごはん',30],ki:['着がえる',10]},
  rules:[['fix','den',30,'電話が始まるのは{t}。この時刻は動かせない']]}
];
const goals=q=>{const g=[];for(let t=q.goal[0];t<=q.goal[1];t+=10)g.push(t);return g};
// しめきりを決めて、遊べる形にする。f は時刻を文字にする関数
// 時間で順番が決まるお題には、共通のやくそく(note)を足す。書かないと、ただ待つ計画がなぜだめなのか分からない
function make(q,goal,f){
 const rules=q.rules.map(r=>r[0]==='fix'?[r[0],r[1],goal-r[2],r[3].replace('{t}',f(goal-r[2]))]:r),has=k=>rules.some(r=>r[0]===k);
 if(has('wait'))rules.push(['note','待っているあいだに、ほかのことができる']);
 if(has('wait')||has('fix'))rules.push(['note','何もしない時間は、作らない']);
 return {...q,goal,rules,fixed:Object.fromEntries(rules.filter(r=>r[0]==='fix').map(r=>[r[1],r[2]]))}; // fixed: ブロック -> 決まっている時刻
}
function starts(p,ord){let t=p.goal;const s=[];for(let i=ord.length-1;i>=0;i--){t-=p.tasks[ord[i]][1];s[i]=t}return s}
function broken(p,ord,r){ // 守れていなければ true
 const i=k=>ord.indexOf(k),d=k=>p.tasks[k][1],s=starts(p,ord),[k,a,b,c]=r;
 if(k==='last')return i(a)!==ord.length-1;
 if(k==='first')return i(a)!==0;
 if(k==='before')return i(a)>i(b);
 if(k==='wait')return i(a)>i(b)||s[i(b)]-(s[i(a)]+d(a))<c;
 if(k==='fix')return s[i(a)]!==b;
 return false;
}
if(typeof module!=='undefined')module.exports={LEVELS,PUZZLES,goals,make,starts,broken};

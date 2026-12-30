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
  tasks:{toi:['トイレ',10],bag:['カバンのじゅんび',10],ki:['着がえる',10],ha:['はみがき',10]},
  rules:[['before','ha','bag','はみがきで使ったコップを、カバンに入れる'],
   ['last','toi','お出かけの前に、トイレに行く']]},
 {id:'bedtime',lv:0,title:'絵本を読んでねる',end:'おやすみ',goal:[T(19,40),T(20,50)],
  aim:'ねるしたくをして、絵本を読む。',
  tasks:{futon:['ふとんをしく',10],ehon:['絵本を読む',10],omo:['おもちゃの片付け',10],ha:['はみがき',10]},
  rules:[['before','omo','futon','ゆかのおもちゃを片付けないと、ふとんをしけない'],
   ['last','ehon','絵本は、ふとんの中で読む。読んだら、そのままねる']]},
 {id:'ninja',lv:0,title:'ランニングクラブに行く',end:'しゅっぱつ',goal:[T(15,40),T(16,40)],
  aim:'ランニングクラブに行くじゅんびをする。',
  tasks:{toi:['トイレ',10],bag:['カバンにつめる',10],sui:['水とうにお茶',10],ki:['着がえる',10]},
  rules:[['before','sui','bag','水とうにお茶を入れてから、カバンにつめる'],
   ['last','toi','お出かけの前に、トイレに行く']]},
 {id:'breakfast',lv:1,title:'朝ごはんを食べて行く',end:'しゅっぱつ',goal:[T(8,30),T(9)],
  aim:'朝ごはんを食べて、ようち園に行く。',
  tasks:{ha:['はみがき',10],toi:['トイレ',10],ki:['着がえる',10],asa:['朝ごはん',30],bag:['カバンのじゅんび',10]},
  rules:[['before','asa','ha','朝ごはんで歯がよごれるから、はみがきはそのあと'],
   ['before','asa','ki','朝ごはんで服をよごすかもしれない。着がえはそのあと'],
   ['last','toi','お出かけの前に、トイレに行く']]},
 {id:'picnic',lv:1,title:'公園でおべんとう',end:'しゅっぱつ',goal:[T(10,30),T(11,30)],
  aim:'おにぎりを作って、公園に行く。',
  tasks:{ryu:['リュックにつめる',10],oni:['おにぎりを作る',20],kai:['のりを買いに行く',20],ki:['着がえる',10]},
  rules:[['before','ki','kai','パジャマのまま、買い物に行かない。着がえが先'],
   ['before','kai','oni','のりを買ってこないと、おにぎりを作れない'],
   ['before','oni','ryu','おにぎりができたら、リュックにつめる']]},
 {id:'afterninja',lv:1,title:'ランニングクラブから帰ったら',end:'夕ごはん',goal:[T(18,30),T(19,30)],
  aim:'夕ごはんの前に、おふろ、そろばん、片付けをすませる。',
  tasks:{sui:['水とうをあらう',10],sara:['お皿をならべる',10],kata:['カバンの片付け',10],soro:['そろばん',20],furo:['おふろに入る',20]},
  rules:[['first','furo','あせをかいて帰ったから、まずおふろに入る'],
   ['before','kata','sui','カバンから水とうを出さないと、あらえない'],
   ['before','soro','sara','そろばんをテーブルでする。お皿をならべるのはそのあと']]},
 {id:'hotwater',lv:2,title:'お湯がたまるまで',end:'おやすみ',goal:[T(20),T(21)],
  aim:'おふろに入って、ねるしたくをする。',
  tasks:{paja:['パジャマを着る',10],ha:['はみがき',10],arau:['おふろあらい',10],furo:['おふろに入る',20],soro:['そろばん',20]},
  rules:[['wait','arau','furo',20,'おふろをあらってスイッチを入れると、20分でお湯がたまる'],
   ['before','furo','paja','おふろから出たら、パジャマを着る']]},
 {id:'call',lv:2,title:'おじいちゃんとテレビ電話',end:'しゅっぱつ',goal:[T(10),T(11)],
  aim:'動物園に行く前に、おじいちゃんとテレビ電話をする。',
  tasks:{ryu:['リュックにつめる',10],oni:['おにぎりを作る',20],den:['テレビ電話',10],asa:['朝ごはん',30],ki:['着がえる',10]},
  rules:[['fix','den',40,'電話が始まるのは{t}。この時刻は動かせない'],
   ['before','ki','den','電話で顔がうつるから、パジャマから着がえておく'],
   ['before','oni','ryu','おにぎりができたら、リュックにつめる']]}
];
// 難しさは「時をまたぐ回数」でも分ける。lv0 はまたがない(8:50 -> 8:40)、lv1 は全体で1回だけまたぐ(9:10 -> 8:50)、lv2 は制限なし
const goals=q=>{const sum=Object.values(q.tasks).reduce((a,t)=>a+t[1],0),h=t=>Math.floor(t/60),g=[];
 for(let t=q.goal[0];t<=q.goal[1];t+=10)if(q.lv>1||h(t)-h(t-sum)===q.lv)g.push(t);return g};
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

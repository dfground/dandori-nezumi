// お題と条件の判定。id は「できた」の記録に使うので変えない
const T=(h,m=0)=>h*60+m;
const LEVELS=[
 {name:'じゅんばん',note:'何が先かな?'},
 {name:'時間の引き算',note:'うしろから考えよう'},
 {name:'待ち時間',note:'待つあいだに何をする?'},
 {name:'とちゅうのしめきり',note:'間に合うかな?'}
];
// rules: last a / first a / before a,b / next a,b(すぐあと) / wait a,b,min / by a,t / from a,t
const PUZZLES=[
 {id:'park',lv:0,title:'公園へ行く',end:'しゅっぱつ',goal:T(10),
  tasks:{kutsu:['くつをはく',5],cha:['水とうにお茶',5],ki:['着がえる',10]},
  rules:[['last','kutsu','くつをはくのは、いちばん最後'],['before','ki','cha','水とうは、着がえたあと']]},
 {id:'kinder',lv:0,title:'ようち園へ行く',end:'しゅっぱつ',goal:T(8,30),
  tasks:{kami:['かみを結ぶ',5],ha:['はみがき',5],ki:['着がえる',10],asa:['朝ごはん',20]},
  rules:[['before','asa','ha','はみがきは、朝ごはんを食べたあと'],['before','ha','ki','服をよごさないように、着がえは、はみがきのあと'],['last','kami','かみを結ぶのは、いちばん最後']]},
 {id:'pool',lv:0,title:'プールへ行く',end:'しゅっぱつ',goal:T(9),
  tasks:{toi:['トイレ',5],asa:['朝ごはん',25],mizu:['水着を入れる',5],bag:['カバンを出す',5]},
  rules:[['before','bag','mizu','カバンを出さないと、水着を入れられない'],['before','mizu','asa','朝ごはんは、水着を入れてから'],['last','toi','トイレは、出かける直前']]},
 {id:'grandma',lv:1,title:'おばあちゃんの家へ',end:'しゅっぱつ',goal:T(11,15),
  tasks:{omi:['おみやげを包む',10],ki:['着がえる',10],sou:['部屋のそうじ',25],kutsu:['くつをはく',5],te:['手紙を書く',20]},
  rules:[['before','te','omi','手紙は、おみやげの箱に入れてから包む'],['before','sou','ki','そうじで服がよごれるから、着がえはそのあと'],['before','ki','te','手紙は、着がえたあと'],['last','kutsu','くつをはくのは、いちばん最後']]},
 {id:'ensoku',lv:1,title:'遠足の朝',end:'しゅっぱつ',goal:T(7,50),
  tasks:{ryu:['リュックにつめる',15],asa:['朝ごはん',25],ki:['着がえる',10],ben:['おにぎりを作る',20],ha:['はみがき',5]},
  rules:[['before','ben','ryu','おにぎりは、リュックに入れる'],['before','asa','ha','はみがきは、朝ごはんを食べたあと'],['next','ki','ben','着がえたら、すぐにおにぎりを作る'],['before','ha','ki','着がえは、はみがきのあと']]},
 {id:'birthday',lv:1,title:'たん生日会のじゅんび',end:'お客さんが来る',goal:T(2,10),
  tasks:{kaza:['かざりをつける',30],kai:['買い物',35],sou:['部屋のそうじ',15],nara:['お皿をならべる',5],ke:['ケーキをかざる',20]},
  rules:[['before','kai','ke','ケーキの材料は、買い物で買ってくる'],['before','sou','kaza','かざりは、そうじした部屋につける'],['next','ke','nara','ケーキができたら、すぐにお皿をならべる'],['before','kaza','ke','ケーキは、かざりをつけたあと'],['first','kai','お店がこむ前に、買い物はいちばん最初']]},
 {id:'bath',lv:2,title:'おふろとねるしたく',end:'ふとんに入る',goal:T(8),
  tasks:{furo:['おふろに入る',20],kata:['つくえの片付け',5],yu:['お湯のスイッチ',5],soro:['そろばん',15],ha:['はみがき',5]},
  rules:[['wait','yu','furo',20,'お湯は、スイッチのあと20分でたまる'],['before','furo','ha','はみがきは、おふろのあと'],['before','soro','kata','そろばんが終わったら、つくえを片付ける']]},
 {id:'cookie',lv:2,title:'クッキーのおやつ',end:'おやつの時間',goal:T(3),
  tasks:{yaku:['クッキーを焼く',20],maze:['生地をまぜる',15],hon:['本を読む',20],mizu:['花に水やり',10],te:['テーブルをふく',5]},
  rules:[['wait','maze','yaku',30,'生地は、まぜたあと30分冷ぞう庫で休ませる'],['last','te','テーブルをふくのは、いちばん最後'],['before','hon','mizu','水やりは、すずしくなってから。本を読んだあと']]},
 {id:'laundry',lv:2,title:'お気に入りの服で',end:'しゅっぱつ',goal:T(11,20),
  tasks:{ki:['着がえる',10],asa:['朝ごはん',20],arau:['洗たく機オン',5],hosu:['かんそう機オン',5],sou:['部屋のそうじ',25],e:['絵をかく',35],kami:['かみを結ぶ',5]},
  rules:[['wait','arau','hosu',40,'洗たく機は、40分かかる'],['wait','hosu','ki',35,'かんそう機は、35分かかる'],['before','asa','sou','そうじは、朝ごはんのあと'],['last','kami','かみを結ぶのは、いちばん最後']]},
 {id:'trash',lv:3,title:'ごみの日の朝',end:'しゅっぱつ',goal:T(8,40),
  tasks:{asa:['朝ごはん',20],ki:['着がえる',10],gomi:['ごみを出す',5],ha:['はみがき',5],nimo:['荷物のじゅんび',15]},
  rules:[['by','gomi',T(8,5),'ごみ集めの車が来る。{t}までに、ごみを出し終える'],['before','ki','gomi','パジャマで外に出ない。着がえてから'],['before','asa','ha','はみがきは、朝ごはんを食べたあと'],['before','ha','nimo','歯ブラシも荷物に入れる。はみがきのあと']]},
 {id:'bakery',lv:3,title:'パン屋さんによって',end:'駅で待ち合わせ',goal:T(9,45),
  tasks:{eki:['駅まで歩く',15],pan:['パンを買う',10],ki:['着がえる',10],hana:['公園で花を見る',15],hon:['本を返す',10],niwa:['庭の水やり',15]},
  rules:[['from','pan',T(9,10),'パン屋さんは、{t}にあく'],['by','hon',T(9,5),'図書館の本は、{t}までに返し終える'],['before','ki','hon','外に出るのは、着がえたあと'],['before','ki','hana','公園に行くのも、着がえたあと'],['before','niwa','ki','水やりで服がぬれるから、着がえはそのあと'],['last','eki','駅まで歩くのは、いちばん最後']]},
 {id:'curry',lv:3,title:'カレーの夕ごはん',end:'いただきます',goal:T(6,30),
  tasks:{kome:['ごはんをたく',5],kiru:['野菜を切る',20],niru:['カレーをにる',30],furo:['おふろに入る',25],den:['電話をかける',10],sara:['お皿をならべる',5]},
  rules:[['wait','kome','sara',50,'ごはんは、スイッチを入れてから50分でたける'],['by','den',T(5,30),'おじいちゃんは出かける。電話は{t}までに終える'],['before','kiru','niru','切った野菜を、カレーに入れる'],['last','sara','お皿をならべるのは、いちばん最後'],['before','furo','niru','カレーは、おふろのあと'],['before','kome','kiru','野菜を切るのは、ごはんのスイッチを入れたあと']]}
];
function starts(p,ord){let t=p.goal;const s=[];for(let i=ord.length-1;i>=0;i--){t-=p.tasks[ord[i]][1];s[i]=t}return s}
function broken(p,ord,r){ // 守れていなければ理由を返す
 const i=k=>ord.indexOf(k),d=k=>p.tasks[k][1],s=starts(p,ord),[k,a,b,c]=r;
 if(k==='last')return i(a)!==ord.length-1;
 if(k==='first')return i(a)!==0;
 if(k==='before')return i(a)>i(b);
 if(k==='next')return i(b)!==i(a)+1;
 if(k==='wait')return i(a)>i(b)||s[i(b)]-(s[i(a)]+d(a))<c;
 if(k==='by')return s[i(a)]+d(a)>b;
 if(k==='from')return s[i(a)]<b;
}
if(typeof module!=='undefined')module.exports={LEVELS,PUZZLES,starts,broken};

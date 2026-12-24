/* 对手先独立决定，再用同一套规则结算所有人。第一位通常为玩家。 */
(() => {
  'use strict';
  const rules = {
    story:{name:'人生抉择', limit:3, moves:['合作','争取','守成'],
      hint:'选择会改变人生指标。搭档响应时合作更顺利，没人竞争时主动争取更有利。守成能避开摩擦。',
      matrix:[[2,-1,.7],[1.6,-2,1],[.2,.5,.25]]},
    split:{name:'一次分配',limit:1,moves:['平分','独吞','退出'],
      hint:'只分这一次。双方平分各得 2，你独吞而对方平分可得 5，双方独吞各亏 1。任一方退出，两人都拿 0。按 1 点投入计。',
      matrix:[[2,-3,0],[5,-1,0],[0,0,0]]},
    stag:{name:'猎鹿协作',limit:1,moves:['合力','单干','留力'],
      hint:'合力需要两人都加入，成功各得 4，落单亏 2。单干能先拿到小收获，双方都留力也能休整。',
      matrix:[[4,-2,-2],[2,1,0],[0,0,1]]},
    chicken:{name:'狭路相逢',limit:1,moves:['商量','硬抢','绕路'],
      hint:'双方商量各得 1.5。硬抢遇让步能得 3，两人都硬抢各亏 4。绕路保住小收益。',
      matrix:[[1.5,-1,1],[3,-4,2],[.3,.3,.3]]},
    commons:{name:'公共品',limit:3,moves:['全力共建','搭便车','出一半'],
      hint:'全投、搭便车、出一半分别贡献 1、0、0.5 份。每人分到人均贡献的 5.4 倍，再扣本人每份 2.3 和固定开销 0.9。'},
    repeat:{name:'重复互惠',limit:1,moves:['履约','违约','暂停'],
      hint:'双方履约各得 3。单方违约通常得 4，若上次也选了违约，这次违约再扣 3。连着互相履约各多得 1。暂停则双方止损。',
      matrix:[[3,-2,0],[4,-2,0],[0,0,0]]},
    auction:{name:'全付竞价',limit:2,moves:['低价','高价','退出'],
      hint:'奖池 5 份。出价最高者平分奖池，所有人都付自己的出价。低价付 1，高价付 3，退出无收支。'},
    volunteer:{name:'志愿者困境',limit:3,moves:['主动承担','等待他人','自备后路'],
      hint:'一个人承担就够了，承担者得 1，等候者得 2.5。无人承担时等候者亏 2.5。自备后路固定得 0.3，多人重复承担会多花力气。'}
  };
  const ids=Object.keys(rules);
  const weight = e=>1+(e-1)*.25;
  const tenths=x=>Math.round(10*x)/10;
  const baseBonds=[[2,-.5,.7],[-1.4,-1,-.3],[.5,0,.3]];
  const splitBonds=[[.4,-.6,0],[-.6,-.3,0],[0,0,0]];
  const repeatBonds=[[3,-2,0],[-4,-2,0],[0,0,0]];
  function resolve(rule,a,effort=1,memories=[],training=null){
    const spec=rules[rule], n=a.length;
    if(!spec||!Number.isInteger(effort)||effort<1||effort>3||!n||a.some(x=>x!==0&&x!==1&&x!==2))throw Error('无效博弈');
    if(n===1)return {pay:[0],bonds:[],note:'这次你独自做了决定。'};
    const count=[0,0,0];
    for(let i=0;i<n;i++)count[a[i]]++;
    const pay=[], bonds=[],scale=weight(effort);
    let note='';
    // 各人的付出和收益同时计算。重复互惠只在同一对手间继承承诺。
    const last=memories?.[0];
    const prior=rule==='repeat'&&n===2&&last?.rule==='repeat'?last:null;
    for(let i=0;i<n;i++){
      const x=a[i];
      let v=0;
      if(spec.matrix){
        for(let j=0;j<3;j++)v+=spec.matrix[x][j]*(count[j]-Number(j===x));
        v/=n-1;
        if(prior){
          const me=i?prior.move:prior.player;
          if(x===1&&me===1&&a[1-i]!==2)v-=3;
          if(x===0&&a[1-i]===0&&prior.move===0&&prior.player===0)v+=1;
        }
      }else if(rule==='commons'){
        v=5.4*(count[0]+count[2]*.5)/n-2.3*[1,0,.5][x]-.9;
      }else if(rule==='auction'){
        const top=count[1]?1:0;
        v=(x===top?5/count[top]:0)-[1,3,0][x];
      }else if(rule==='volunteer'){
        v=x===0?1-.4*(count[0]-1):x===1?(count[0]?2.5:-2.5):.3;
      }
      pay.push(tenths(v*scale));
      if(i){
        let b=(rule==='repeat'?repeatBonds:rule==='split'?splitBonds:baseBonds)[a[0]][x];
        if(rule==='auction')b=x===1&&a[0]===1?-.6:0;
        if(rule==='commons'||rule==='volunteer')b=a[0]===0?1.3:a[0]===1&&x===0?-1.3:0;
        if(prior?.player===1&&a[0]===0&&x===0)b=1.5;
        bonds.push(tenths(b));
      }
    }
    const me=a[0],them=a[1];
    switch(rule){
      case 'split': note=count[2]?'有人退出，分配取消。':count[1]===2?'谁都想独吞，两个人都吃了亏。':!count[1]?'两份都分得很公平。':me===1?'对方同意平分，你拿走了大头。':'对方拿走了大头，你的那份落了空。';break;
      case 'stag': note=count[0]===n?'大家同时出力，大目标实现了。':count[0]?'没凑齐人，合力的一方白费了功夫。':'大家各自收工，分头照顾自己的事。';break;
      case 'chicken': note=count[1]===n?'两边都不肯退让，这次两败俱伤。':count[1]?'一方抢到了先机，另一方避开了正面冲突。':count[2]?'有人另找出路，冲突平息了。':'你们找到了折中的做法。';break;
      case 'commons': note=n+' 人共投了 '+(count[0]+count[2]*.5)+' 份，每人分到 '+tenths(5.4*(count[0]+count[2]*.5)/n*scale)+' 份，再扣各自成本。';break;
      case 'repeat': note=count[2]?'约定暂时搁下，双方都没有损失。':!count[1]?(prior?.player===0&&prior.move===0?'你们再次守约，默契多换来一份回报。':'两人都守了约。'):((me===1&&prior?.player===1)||(them===1&&prior?.move===1))?'再次违约的一方支付了额外代价。':count[1]===2?'两边都没有守约。':me===1?'你先拿到了好处，对方记下了这次失约。':'对方没来兑现承诺，你承担了损失。';break;
      case 'auction': note=count[2]===n?'没有人出价，奖池留在原处。':(count[1]||count[0])+' 人以最高价分走奖池，各人仍要付自己的出价。';break;
      case 'volunteer': note=count[0]?count[0]+' 人主动出手，等候的人也受益了。':count[1]?'没有人出手，等待的人承担了损失。':'大家各自做了准备。';break;
      default: note=me===0?(count[0]>1?'有人接过你递来的那一半。':'你多承担了一些。'):me===1?(count[1]>1?'有人也想争取，彼此多花了力气。':'你得以按自己的打算往前走。'):'你留了一点余地。';
    }
    // 已经练成的办法改变这次的实际收获。不会改变对手同时作出的决定。
    const bonus=pay.map(()=>0);
    if(training&&training.move===me){
      if(me===0){
        if(count[0]>1){
          bonus[0]=1;
          for(let i=1;i<n;i++)if(a[i]===0)bonus[i]=.5;
        }else bonus[0]=Math.min(.5,Math.max(0,-pay[0]));
      }else if(me===1)bonus[0]=count[1]===1?1:Math.min(.6,Math.max(0,-pay[0]));
      else bonus[0]=.8;
      for(let i=0;i<n;i++)pay[i]=tenths(pay[i]+bonus[i]);
    }
    return {pay,bonds,note,bonus};
  }
  // Only use public memory. No decision or random number is sampled for the preview.
  function possibilities(rule,move,cast,effort,training=null){
    const rows=[],a=[move],mem=cast.map(n=>n.memory);
    function add(){
      if(a.length>cast.length){
        const out=resolve(rule,a,effort,mem,training);
        rows.push({moves:a.slice(1),pay:out.pay,bonds:out.bonds,bonus:out.bonus});
        return;
      }
      for(let j=0;j<3;j++){a.push(j);add();a.pop()}
    }
    add();return rows;
  }
  globalThis.Tables={ids,rules,resolve,weight,possibilities};
})();

;
// 用固定的时段推进街坊，玩家提前结束一天也不会让小镇停摆。
(()=>{
  'use strict';
  const total=r=>r<=10||r>=280?1:r>=250?2:3;
  const band=r=>[5,11,44,74,100,200].findLastIndex(x=>r>=x);
  function budget(r,energy){
    const n=total(r);
    if(r<=10)return 1;
    return Math.min(n*3,n+(energy>=70?3:energy<28?1:2));
  }
  function verify(plan,n,spent,points){
    if(!Array.isArray(plan)||plan.length!==n||Array.from(plan).some((v,i)=>!Number.isInteger(v)||v<1||v>3||spent[i]&&spent[i].effort!==v)
      ||plan.reduce((s,v)=>s+v,0)>points)throw Error('每处留 1 点，单处最多用 3 点，已经用掉的精力不能改。');
  }
  globalThis.Pace={total,band,budget,verify};
})();

;
/* 青溪镇的职业与作息。职业路径独立于玩家决策和世界行动随机数。 */
(() => {
  'use strict';
  const clamp=n=>Math.max(0,Math.min(100,n));
  const roster=new WeakMap();
  const hash=text=>{let h=2166136261;for(const c of String(text))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
  const pick=(seed,id,key)=>hash(seed+':'+id+':'+key);
  // code, title, site, sector, shift, usual weekly overtime, weekly workdays, resource income, exertion
  const rows=[
    ['post','邮局投递员','青溪镇邮局','postal','清晨分拣，白天投递',1,5,.35,.38],
    ['bus','公交司机','青溪公交总站','transport','早晚轮班驾驶',2,6,.40,.44],
    ['baker','糕点师','桂香糕点铺','food','天亮前备料，午后收工',1,5,.36,.34],
    ['cleaner','环卫工人','青溪环境服务站','sanitation','清晨清扫，午后交班',1,5,.33,.42],
    ['farmer','菜农','镇东菜地','agriculture','清晨下地，傍晚收菜',1,6,.35,.42],
    ['teacher','小学教师','青溪第一小学','education','白天上课，放学备课',1,5,.39,.30],
    ['math_teacher','中学数学教师','青溪中学','education','白天上课，下午答疑',2,5,.42,.32],
    ['music_teacher','音乐教师','青溪第二小学','education','白天授课，放学排练',1,5,.38,.29],
    ['librarian','图书管理员','青溪图书馆','library','白天借阅服务，闭馆整理',1,5,.34,.24],
    ['nurse','社区护士','青溪卫生院','health','门诊与晚班轮值',2,5,.43,.38],
    ['doctor','全科医生','青溪卫生院','health','日间门诊，轮流值守',2,5,.52,.38],
    ['pharmacist','药剂师','青溪卫生院','health','日间配药，交班核对',1,5,.42,.27],
    ['carer','养老护理员','河畔照护站','care','早晚轮班照护',2,5,.38,.41],
    ['carpenter','木匠','榆木作坊','craft','白天做工，傍晚收工具',1,5,.39,.37],
    ['mechanic','自行车修理师','桥头修车铺','craft','上午开门，傍晚收工',1,5,.36,.32],
    ['electrician','电工','青溪便民维修队','utility','日间巡检，轮流抢修',2,5,.43,.37],
    ['plumber','水暖工','青溪便民维修队','utility','日间上门，轮流值守',1,5,.39,.37],
    ['tailor','裁缝','春线裁缝铺','craft','白天裁衣，傍晚试样',1,5,.35,.27],
    ['potter','陶艺师','溪陶工坊','craft','上午拉坯，下午看窑',1,5,.36,.29],
    ['welder','焊工','青溪机械厂','industry','白天生产，轮流检修',2,5,.45,.44],
    ['machinist','车床操作员','青溪机械厂','industry','日间生产，交接设备',1,5,.42,.37],
    ['quality','质检员','青溪机械厂','industry','日间抽检，收工复核',1,5,.39,.28],
    ['cook','食堂厨师','青溪学校食堂','food','清晨备菜，午后整理',1,5,.36,.38],
    ['waiter','餐馆服务员','桥边面馆','food','午间和晚间忙碌',2,5,.31,.36],
    ['grocer','杂货店店员','青溪杂货铺','retail','白天营业，晚间盘点',1,5,.31,.27],
    ['florist','花艺师','春风花店','retail','清晨进花，白天扎花',1,5,.34,.27],
    ['barber','理发师','老街理发店','service','午前开门，傍晚收工',1,5,.35,.28],
    ['shoemaker','修鞋匠','老街修鞋摊','craft','日间修补，傍晚收摊',0,5,.31,.27],
    ['courier','快递分拣员','青溪物流站','transport','上午分拣，下午发车',2,5,.35,.39],
    ['freight','货运司机','青溪物流站','transport','清晨出车，傍晚返站',2,5,.44,.43],
    ['station','车站售票员','青溪公交总站','transport','早晚窗口轮班',1,5,.34,.29],
    ['gardener','园林工人','青溪公园管理处','sanitation','清晨养护，午后巡园',1,5,.34,.37],
    ['water','自来水巡检员','青溪供水站','utility','日间巡线，轮流值守',1,5,.38,.34],
    ['fire','消防队员','青溪消防站','public','日间训练，夜间轮值',2,5,.46,.43],
    ['officer','社区警务员','青溪社区警务室','public','日间走访，晚间轮巡',2,5,.45,.37],
    ['clerk','办事窗口职员','青溪镇政务中心','municipal','日间接待，闭厅整理',1,5,.36,.25],
    ['accountant','会计','青溪合作社','finance','白天核账，月底加班',1,5,.41,.26],
    ['bank','储蓄柜员','青溪储蓄所','finance','日间窗口，闭店清账',1,5,.40,.25],
    ['social_worker','社会工作者','青溪邻里中心','care','日间走访，傍晚回访',1,5,.36,.30],
    ['journalist','社区报编辑','青溪社区报社','culture','日间采访，晚间编稿',2,5,.39,.30],
    ['photographer','照相馆摄影师','青溪照相馆','culture','日间拍摄，傍晚修片',1,5,.36,.28],
    ['bookshop','书店店员','溪畔书屋','retail','白天看店，闭店上架',0,5,.32,.24],
    ['theatre','剧场灯光师','青溪小剧场','culture','午后布台，晚间演出',2,5,.39,.34],
    ['coach','体育教练','青溪运动馆','sport','日间带练，傍晚收队',1,5,.40,.36],
    ['swim','游泳救生员','青溪运动馆','sport','日间值台，交班清场',1,5,.37,.33],
    ['orchard','果园管理员','南坡果园','agriculture','清晨进园，午后分拣',1,6,.36,.39],
    ['beekeeper','养蜂人','南坡蜂场','agriculture','清晨看箱，午后巡场',0,5,.35,.32],
    ['fisher','鱼塘养殖员','河湾养殖场','agriculture','清晨投喂，傍晚巡塘',1,6,.36,.39],
    ['hotel','民宿管家','溪桥客栈','service','日间接待，晚间巡房',2,5,.35,.31],
    ['guide','乡镇讲解员','青溪文化馆','culture','日间带队，下午整理',1,5,.35,.30]
  ];
  const catalogue=rows.map(([code,title,site,sector,shift,overtime,days,pay,effort])=>Object.freeze({code,title,site,sector,shift,overtime,days,pay,effort,kind:'work',teacher:sector==='education',farmer:sector==='agriculture',mayor:false}));
  const byCode=Object.fromEntries(catalogue.map(j=>[j.code,j]));
  const mayor=Object.freeze({code:'mayor',title:'市长',site:'青溪镇政务中心',sector:'municipal',shift:'日间办公，傍晚处理来访',overtime:2,days:5,pay:.49,effort:.34,kind:'work',teacher:false,farmer:false,mayor:true});
  const jobSummary=j=>j?{code:j.code,title:j.title,kind:j.kind,site:j.site,sector:j.sector,shift:j.shift,overtime:j.overtime,teacher:!!j.teacher,farmer:!!j.farmer,mayor:!!j.mayor}:null;
  function normal(w,n){
    if(n.kin&&n.id===0)return byCode.post;
    if(n.kin&&n.id===1)return byCode.bus;
    if(n.kin&&n.id===2)return byCode.baker;
    if(n.id===w.careers.incomingFarmerId)return byCode.farmer;
    const phase=Math.max(0,Math.floor((Math.min(n.age,59)-22)/12));
    return catalogue[pick(w.seed,n.id,'job:'+phase)%catalogue.length];
  }
  function kindOf(n){return n.kin&&n.id===2?'retired':n.age<6?'child':n.age<22?'student':n.age<60?'work':'retired'}
  function desired(w,n){
    const kind=kindOf(n);
    if(kind==='work')return n.id===w.careers.mayorId?mayor:normal(w,n);
    const base={kind,sector:kind,days:kind==='student'?5:0,pay:kind==='retired'?.14:0,effort:0,overtime:0,teacher:false,farmer:false,mayor:false};
    if(kind==='child')return {...base,code:n.age<3?'toddler':'preschool',title:n.age<3?'幼儿':'幼儿园孩子',site:n.age<3?'家中':'青溪幼儿园',shift:n.age<3?'在家玩耍和午睡':'上午游戏，午后休息'};
    if(kind==='student'){
      const level=n.age<12?'primary':n.age<18?'secondary':'college';
      return {...base,code:level,title:n.age<12?'小学生':n.age<18?'中学生':'进修学生',site:n.age<12?n.career.school:n.age<18?'青溪中学':'青溪职业学院',shift:'白天学习，放学后有自己的时间'};
    }
    const past=n.career.lastWork||jobSummary(normal(w,n));
    return {...base,code:'retired',title:'退休'+past.title,site:'家中与邻里',shift:'上午慢慢出门，午后自由安排',past};
  }
  function arrived(w,n,round){
    if(n.career&&n.career.personId===n.id)return;
    const fresh=round>1,migrant=!fresh&&!n.kin&&n.age>=22&&pick(w.seed,n.id,'origin')%4===0;
    const school=pick(w.seed,n.id,'school')%2?'青溪第一小学':'青溪第二小学';
    const isFarmer=n.id===w.careers.incomingFarmerId;
    let origin=n.kin?'一直住在青溪镇，家里的老物件记着许多往事。':fresh?'在青溪镇出生，家人正带着认识这座小镇。':n.age<22?'在青溪镇长大，放学路上的小店都很熟悉。':migrant?'几年前从邻镇搬来，慢慢有了熟悉的街坊。':'在青溪镇住了许多年，记得老街从前的样子。';
    if(isFarmer)origin='刚从河湾村搬来，租下镇东的一小片菜地，正学着认街坊。';
    n.career={personId:n.id,school,origin,migrant:migrant||isFarmer,firstArrivalRound:isFarmer?1:fresh?round:0,
      history:[],previous:null,previousWork:null,lastWork:null,worked:0,overtimeCount:0,workLog:[],earnings:0,energyDelta:0,last:null};
    if(kindOf(n)==='retired'){
      n.career.lastWork=jobSummary(normal(w,n));n.career.previous={...n.career.lastWork};n.career.previousWork={...n.career.lastWork};
      n.career.history.push({round:0,age:Math.min(59,n.age-1),...n.career.lastWork,reason:'退休前的工作'});
    }
  }
  function chooseMayor(w,round){
    const c=w.careers,old=c.mayorId,incumbent=w.byId.get(old),term=Math.floor((round-1)/20)+1;
    if(term===c.term&&incumbent&&kindOf(incumbent)==='work')return;
    let candidates=w.npcs.filter(n=>!n.kin&&kindOf(n)==='work'&&n.id!==c.incomingFarmerId);
    const mature=candidates.filter(n=>n.age>=35);if(mature.length)candidates=mature;
    const alternatives=candidates.filter(n=>n.id!==old);if(alternatives.length)candidates=alternatives;
    let winner=null,best=-1;
    for(const n of candidates){const score=pick(w.seed,n.id,'election:'+term+':'+round);if(score>best){winner=n;best=score}}
    c.mayorId=winner?.id??null;c.term=term;
    if(c.mayorId!==old)c.mayorEvents.push({round,term,from:old,to:c.mayorId,fromName:incumbent?.name||c.mayorName||'',toName:winner?.name||'',reason:old===null?'上任':!incumbent?'离镇后的接替':kindOf(incumbent)!=='work'?'退休后的接替':'任满交接'});
    c.mayorName=winner?.name||'';
  }
  function plan(w,n,round){
    const spec=desired(w,n),c=n.career,prior=n.job;
    if(n.id===w.careers.incomingFarmerId&&round>3)c.origin='刚搬来时在镇东租下一片菜地，如今已经认得许多老街坊。';
    if(!prior||prior.code!==spec.code){
      if(prior){c.previous=jobSummary(prior);if(prior.kind==='work')c.previousWork=jobSummary(prior)}
      if(spec.kind==='work')c.lastWork=jobSummary(spec);
      if(spec.kind==='retired'&&!c.previous)c.previous={...c.lastWork};
      c.history.push({round,age:n.age,...jobSummary(spec),reason:!prior?'当时的生活':spec.kind==='retired'?'退休':spec.kind==='student'?'入学或升学':prior.kind==='student'?'开始工作':spec.mayor?'接任市长':prior.mayor?'任期结束后回到工作':'转岗培训后的新工作'});
      n.job={...spec,origin:c.origin,migrant:c.migrant,firstArrivalRound:c.firstArrivalRound,school:c.school};
    }
    const job=n.job;job.origin=c.origin;
    const day=(round-1)%7,week=Math.floor((round-1)/7),rotation=pick(w.seed,n.id,'rest:'+job.code)%7,index=(day+rotation)%7;
    job.onDuty=job.days>0&&index<job.days;
    const lateRotation=job.days?pick(w.seed,n.id,'late:'+job.code+':'+week)%job.days:0;
    job.late=job.kind==='work'&&job.onDuty&&(index+lateRotation)%job.days<job.overtime;
    job.scheduleRound=round;job.shift=!job.onDuty&&job.kind==='work'?'轮休，今天不去单位':!job.onDuty&&job.kind==='student'?'休息日，可以自己安排':job.late?spec.shift+'，晚些回家':spec.shift;
    job.previous=c.previous;job.previousWork=c.previousWork;job.history=c.history;job.worked=c.worked;job.overtimeCount=c.overtimeCount;job.last=c.last;
  }
  function summarize(w){
    const c=w.careers,counts={child:0,student:0,work:0,retired:0},sectors={},titles={};let late=0,onDuty=0;
    for(const n of w.npcs){const j=n.job;counts[j.kind]++;if(j.late)late++;if(j.onDuty)onDuty++;if(j.kind==='work'){sectors[j.sector]=(sectors[j.sector]||0)+1;titles[j.title]=(titles[j.title]||0)+1}}
    c.counts=counts;c.sectors=sectors;c.titles=titles;c.scheduledLate=late;c.scheduledOnDuty=onDuty;
  }
  function init(w){
    if(w.careers){if(!roster.has(w))roster.set(w,w.npcs.slice());return w.careers}
    let farmer=w.npcs.find(n=>!n.kin&&n.age>=25&&n.age<46)||w.npcs.find(n=>!n.kin&&n.age>=22&&n.age<60);
    w.careers={version:1,round:0,scheduleRound:1,term:0,mayorId:null,mayorName:'',mayorEvents:[],incomingFarmerId:farmer?.id??null,worked:0,overtimeCount:0,totalIncome:0,last:null,history:[]};
    for(const n of w.npcs)arrived(w,n,1);
    chooseMayor(w,1);for(const n of w.npcs)plan(w,n,1);summarize(w);roster.set(w,w.npcs.slice());return w.careers;
  }
  function finish(w,round){
    if(!w.careers)init(w);
    const c=w.careers;
    if(!Number.isInteger(round)||round!==c.round+1||round>300)throw new RangeError('职业结算回合须连续');
    let worked=0,late=0,income=0,energy=0;
    const previous=roster.get(w)||w.npcs;
    for(const n of previous){
      const j=n.job,record=n.career;if(!j||j.scheduleRound!==round)continue;
      const working=j.kind==='work'&&j.onDuty;
      const money=j.kind==='retired'?.14:working?j.pay+(j.late?.12:0):j.kind==='student'&&j.onDuty?-.04:0;
      const fatigue=j.kind==='child'?.3:j.kind==='retired'?.28:j.kind==='student'?(j.onDuty?-.12:.4):working?-j.effort-(j.late?.62:0):.65;
      const beforeEnergy=n.stats?.energy??0,beforeWealth=n.wealth;
      if(n.stats)n.stats.energy=clamp(beforeEnergy+fatigue);n.wealth=clamp(n.wealth+money);
      const energyDelta=(n.stats?.energy??0)-beforeEnergy,resourceDelta=n.wealth-beforeWealth;
      if(working){worked++;record.worked++;if(j.late){late++;record.overtimeCount++}}
      record.workLog.push(round*4+(working?1:0)+(working&&j.late?2:0));
      record.earnings+=resourceDelta;record.energyDelta+=energyDelta;
      record.last={round,code:j.code,title:j.title,site:j.site,kind:j.kind,onDuty:j.onDuty,late:!!(working&&j.late),shift:j.shift,energy:energyDelta,resources:resourceDelta};
      j.last=record.last;j.worked=record.worked;j.overtimeCount=record.overtimeCount;income+=resourceDelta;energy+=energyDelta;
    }
    c.round=round;c.worked+=worked;c.overtimeCount+=late;c.totalIncome+=income;
    c.last={round,worked,overtime:late,resources:income,energy};c.history.push({...c.last});
    // Only the living roster advances. New arrivals never execute a predecessor's shift.
    const next=Math.min(300,round+1);
    for(const n of w.npcs)arrived(w,n,next);
    if(round<300){chooseMayor(w,next);for(const n of w.npcs)plan(w,n,next);c.scheduleRound=next}
    else for(const n of w.npcs)if(!n.job)plan(w,n,300);
    summarize(w);roster.set(w,w.npcs.slice());return c.last;
  }
  function profile(n){
    if(!n?.job)return null;const j=n.job;
    return {code:j.code,title:j.title,kind:j.kind,site:j.site,sector:j.sector,shift:j.shift,overtime:j.overtime,late:!!j.late,onDuty:!!j.onDuty,
      origin:j.origin,migrant:!!j.migrant,firstArrivalRound:j.firstArrivalRound,school:j.school,teacher:!!j.teacher,farmer:!!j.farmer,mayor:!!j.mayor,
      scheduleRound:j.scheduleRound,worked:j.worked,overtimeCount:j.overtimeCount,previous:j.previous?{...j.previous}:null,previousWork:j.previousWork?{...j.previousWork}:null,
      history:j.history.map(h=>({...h})),last:j.last?{...j.last}:null};
  }
  globalThis.Careers={init,finish,profile,catalogue:[...catalogue,mayor],kindOf};
  if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.Careers;
})();

;
/* 青溪镇。关系以居民编号为准，位置只用于加快读取。每条边由两人共享。
   一次传话只能沿一条已有边走一步。本人在同一回合中的行动已全部确定，之后才会收到消息。 */
(()=>{
 'use strict';
 const types={kin:'亲人',friend:'朋友',classmate:'同学',colleague:'同事'};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 function draw(seed,a,b,c=0){
   let k=seed^Math.imul(0x85ebca6b,1+a)^Math.imul(0xc2b2ae35,3+b)^Math.imul(0x9e3779b1,5+c);
   k=Math.imul(k^(k>>>16),0x7feb352d);k=Math.imul(k^(k>>>15),0x846ca68b);
   return ((k^(k>>>16))>>>0)/4294967296;
 }
 const other=(e,id)=>e.a===id?e.b:e.a;
 const typeOf=(e,id)=>e.a===id?e.toB:e.toA;
 function link(w,a,b,kind,r,ab=types[kind],ba=ab,site=''){
   if(!a||!b||a===b||a.links.some(e=>other(e,a.id)===b.id))return false;
   const base=({kin:.88,friend:r?.45:.69,classmate:.59,colleague:.54})[kind];
   const e={a:a.id,b:b.id,i:a.slot,j:b.slot,kind,site,toB:ab,toA:ba,since:r,
     closeness:base+.12*draw(w.seed,a.id,b.id),meetings:0,last:0,former:false,shared:0};
   a.links.push(e);b.links.push(e);w.bonds.edges.push(e);
   if(r)w.bonds.formed++;
   return true;
 }
 function allocate(n){
   n.links=[];
   n.social={
     news:null,received:[],next:null,weight:0,watched:0,visits:0,encounters:0,firstIndirect:0,
     shared:0,examples:[0,0,0],norm:[0,0,0],bias:[0,0,0],listening:[0,0,0],seen:0,
     mate:-1,met:0,place:'',school:'',working:false,ageBand:0
   };
 }
 function band(n){return n.age<6?0:n.age<18?1:2}
 function friendOK(a,b){
   return a&&b&&a!==b&&band(a)===band(b)&&band(a)>0&&Math.abs(a.age-b.age)<(a.age<18?4:26);
 }
 function family(w,n,r){
   if(n.kin)return;
   const first=Math.floor(draw(w.seed,n.id,349)*w.count);
   // One family generation is 21–39 years apart. New infants find a carer, never a prior slot's family.
   for(let i=0;i<w.count;i++){
     const p=w.npcs[(first+i)%w.count],gap=p.actualAge-n.actualAge;
     if(gap>=21&&gap<=39&&!p.kin&&p.links.filter(e=>e.kind==='kin').length<4&&link(w,n,p,'kin',r,'家长','子女'))return;
   }
 }
 function origin(w,r){
   const starts=new Map();
   for(const n of w.npcs){
     const age=band(n);if(!age)continue;
     const group=Math.floor((n.age-6)/(age===1?3:15))+(age===1?0:20);
     if(!starts.has(group))starts.set(group,[]);
     starts.get(group).push(n);
   }
   for(const peers of starts.values()){
     peers.sort((a,b)=>draw(w.seed,a.id,753)-draw(w.seed,b.id,753));
     for(let i=0;i<peers.length;i++){
       const a=peers[i],b=peers[(i+1)%peers.length];
       if(friendOK(a,b))link(w,a,b,'friend',r);
     }
   }
 }
 function school(w,n,r){
   const site=n.job.school||n.job.site;
   if(!site||n.age<6)return;
   const start=Math.floor(draw(w.seed,n.id,102)*w.count);
   for(let i=0,m=0;i<w.count&&m<2;i++){
     const p=w.npcs[(start+i)%w.count];
     if(p===n||p.age<6||Math.abs(p.age-n.age)>1||site!==(p.job.school||p.job.site)||band(n)!==band(p))continue;
     if(p.links.filter(e=>e.kind==='classmate').length>=3)continue;
     if(link(w,n,p,'classmate',r,'同学','同学',site))m++;
   }
 }
 function job(w,n,r){
   if(n.job.kind!=='work')return;
   const start=Math.floor(draw(w.seed,n.id,73)*w.count);
   for(let i=0,m=0;i<w.count&&m<2;i++){
     const p=w.npcs[(start+i)%w.count];
     if(p===n||p.job.kind!=='work'||p.job.site!==n.job.site||p.links.filter(e=>e.kind==='colleague'&&!e.former).length>=4)continue;
     if(link(w,n,p,'colleague',r,'同事','同事',n.job.site))m++;
   }
 }
 function connect(w,n,r){
   const s=n.social,stage=band(n),j=n.job;
   if(stage&&!s.ageBand){
     school(w,n,r);
     if(r&&stage===1){
       const k=Math.floor(draw(w.seed,n.id,33)*w.count);
       for(let i=0;i<w.count;i++){
         const p=w.npcs[(k+i)%w.count];if(friendOK(n,p)&&link(w,n,p,'friend',r))break;
       }
     }
   }
   if(j.kind==='work'&&(!s.working||s.place!==j.site))job(w,n,r);
   s.working=j.kind==='work';s.place=j.site;s.ageBand=stage;
 }
 function init(w){
   w.bonds={edges:[],formed:0,ended:0,relayed:0,maxDepth:0,events:[],recent:null,longest:null,latest:null};
   for(const n of w.npcs)allocate(n);
   const [a,b,c]=w.npcs;
   link(w,a,b,'kin',0,'丈夫','妻子');link(w,a,c,'kin',0,'母亲','女儿');link(w,b,c,'kin',0,'岳母','女婿');
   for(const n of w.npcs)family(w,n,0);
   for(const n of w.npcs)connect(w,n,0);
   origin(w,0);retire(w,0);
 }
 function witness(w,members,r,part,action,outcome,scene={}){
   if(!members.length)return;
   const key=r*4+part;
   const entry={key,r,part,title:scene.title||'一起做的事',choice:scene.choice||['合作','争取','守成'][action],action,
     pay:outcome.pay[0],witnesses:members.map(n=>[n.id,n.name]),depth:0,reached:0,remote:0};
   w.bonds.events.push(entry);
   for(let i=0;i<members.length;i++){
     const n=members[i],s=n.social;
     s.watched++;s.visits++;
     // 成功的办法较易被效仿。若亲历者吃了亏，有时会转为提醒朋友谨慎。
     const caution=(outcome.pay[i+1]<0&&action===1&&n.temperament===2)||(outcome.pay[0]<0&&n.temperament===2);
     const cue=caution?2:action;
     const value=clamp(1.22+outcome.pay[0]*.08+n.bond*.003,.85,1.55);
     const note={event:w.bonds.events.length-1,key,day:r,cue,value,route:[{id:n.id,name:n.name,job:n.job.title,at:r,via:'在场'}]};
     s.received.push(key);s.next=note;s.weight=value;
   }
 }
 function offer(w,a,b,e,r,t){
   const packet=a.social.news,s=b.social;
   if(!packet||packet.day!==r-1||packet.route.length>4||s.next?.day===r&&s.next.route.length===1||
      s.received.includes(packet.key)||packet.route.some(x=>x.id===b.id)||a.age<6||b.age<6||e.since>=r||e.closeness<.20)return;
   const weight=packet.value*(.65+.31*e.closeness)*(e.former?.88:1);
   if(s.weight>=weight||weight<.17)return;
   const threshold=clamp(.38+.54*e.closeness+(a.stats.social-50)*.002-(a.job.late?.21:0)-(b.job.late?.15:0)-(e.former?.13:0),.12,.96);
   if(t>threshold)return;
   s.next={packet,from:a.id,edge:e,via:typeOf(e,a.id)};
   s.weight=weight;return true;
 }
 function hear(w,n,r){
   const s=n.social,mail=s.next;
   if(mail?.packet){
     const old=mail.packet,depth=old.route.length;
     const note={event:old.event,key:old.key,day:r,cue:old.cue,value:s.weight,
       route:old.route.concat({id:n.id,name:n.name,job:n.job.title,at:r,via:mail.via})};
     s.news=note;s.received.push(old.key);s.encounters++;
     if(!s.watched&&!s.firstIndirect)s.firstIndirect=r;
     const log=w.bonds,entry=log.events[old.event];
     entry.depth=Math.max(entry.depth,depth);entry.reached++;if(!s.watched)entry.remote++;
     w.byId.get(mail.from).social.shared++;mail.edge.shared++;mail.edge.closeness=Math.min(.99,mail.edge.closeness+.009);
     log.relayed++;log.maxDepth=Math.max(log.maxDepth,depth);
     if(!log.latest||r>log.latest.day||depth>log.latest.route.length-1)log.latest=note;
     if(!log.longest||depth>log.longest.route.length-1)log.longest=note;
     if(!s.watched&&(!log.recent||r>log.recent.day||depth>log.recent.route.length-1))log.recent=note;
   }else if(mail)s.news=mail;
   const sum=s.seen;
   for(let k=0;k<3;k++){
     // 转述和日常往来各自衰减，不改动已结算的行动或收益。
     s.examples[k]=Math.min(2.4,.74*s.examples[k]+(mail&&s.news.cue===k?s.weight:0));
     s.norm[k]=.76*s.norm[k]+(sum?.24*(s.listening[k]/sum-1/3):0);
     s.listening[k]=0;
   }
   const mean=(s.examples[0]+s.examples[1]+s.examples[2])/3;
   const attention=(.9+n.stats.social*.003)*(n.job.late?.8:1);
   for(let k=0;k<3;k++)s.bias[k]=w.influence?clamp(attention*(1.08*(s.examples[k]-mean)+.8*s.norm[k]),-1.2,1.85):0;
   s.seen=0;s.next=null;s.weight=0;
   if(s.received.length>12)s.received.splice(0,s.received.length-12);
 }
 function update(w,r){
   const edges=w.bonds.edges,npcs=w.npcs;
   // 从同一份旧消息读取。双方都先选择是否听，全部选好再传递。
   for(const e of edges){
     const a=npcs[e.i],b=npcs[e.j],sa=a.social,sb=b.social;
     const u=draw(w.seed+r,a.id,b.id,16);
     if(u<(.24+.5*e.closeness)*(e.former?.55:1)*(a.job.late||b.job.late?.58:1)){
       e.meetings++;e.last=r;
       e.closeness=clamp(e.closeness+.022*((e.former?.42:.67)-e.closeness)+(a.lastMove===0&&b.lastMove===0?.027:a.lastMove===1&&b.lastMove===1?-.023:a.lastMove===b.lastMove?.009:-.001),e.kind==='kin'?.44:.1,.99);
       sa.listening[b.lastMove]+=e.closeness;sa.seen+=e.closeness;
       sb.listening[a.lastMove]+=e.closeness;sb.seen+=e.closeness;
     }else e.closeness=Math.max(e.kind==='kin'?.44:.09,e.closeness-(e.former?.008:.00075));
     // 互相认识仍然要碰得上面。超过时效或没有人听的消息自然结束。
   }
   for(const a of npcs){
     if(!a.social.news||a.social.news.day!==r-1||a.social.news.route.length>4)continue;
     let left=a.job.late?1:a.stats.social>=58?4:3;
     const k=Math.floor(draw(w.seed,r,a.id,47)*a.links.length);
     for(let i=0;i<a.links.length&&left;i++){
       const e=a.links[(k+i)%a.links.length];if(e.last!==r)continue;
       const b=npcs[e.a===a.id?e.j:e.i];
       if(offer(w,a,b,e,r,draw(w.seed+r,a.id,b.id,89)))left--;
     }
   }
   for(const n of npcs)hear(w,n,r);
   // 反复在街坊里遇见、有过互相帮忙的人，也能成为新的朋友。
   for(const n of npcs){
     const s=n.social,move=n.lastTransition,peer=move?.opponents[0];
     if(peer==null||peer<0)continue;
     if(peer===s.mate)s.met++;else{s.mate=peer;s.met=1}
     if(s.met<3||n.lastMove!==0||n.id>=peer)continue;
     const p=w.byId.get(peer);
     if(p?.lastMove===0&&friendOK(n,p)&&n.links.filter(e=>e.kind==='friend').length<5&&p.links.filter(e=>e.kind==='friend').length<5)link(w,n,p,'friend',r);
   }
 }
 function retire(w,r){
   // 换代后移除双方的旧连接。老同学与老同事还会来往，联系强度慢慢减弱。
   let kept=0;
   const graph=w.bonds;
   for(const e of graph.edges){
     const a=w.npcs[e.i],b=w.npcs[e.j];
     if(a.id===e.a&&b.id===e.b){
       if(!e.former&&((e.kind==='colleague'&&(a.job.kind!=='work'||b.job.kind!=='work'||a.job.site!==e.site||b.job.site!==e.site))||
          e.kind==='classmate'&&(a.job.kind!=='student'||b.job.kind!=='student'))){
         e.former=true;e.toA=e.toB=e.kind==='classmate'?'老同学':'老同事';
       }
       if(!(e.former&&e.closeness<=.12)){
         graph.edges[kept++]=e;continue;
       }
     }
     graph.ended++;
     if(a.id===e.a)a.links.splice(a.links.indexOf(e),1);
     if(b.id===e.b)b.links.splice(b.links.indexOf(e),1);
   }
   graph.edges.length=kept;
   for(const n of w.npcs)if(!n.social)allocate(n);
   for(const n of w.npcs){
     if(r>0&&!n.updates&&!n.kin&&n.age<3&&!n.links.length)family(w,n,r);
     if(!n.social.ageBand&&n.age>=6||n.social.working!==(n.job.kind==='work')||n.social.place!==n.job.site)connect(w,n,r);
   }
 }
 function summary(w){
   const b=w.bonds,out={edges:b.edges.length,kin:0,friend:0,classmate:0,colleague:0,formed:b.formed,ended:b.ended,
     heard:0,remote:0,active:0,relayed:b.relayed,maxDepth:b.maxDepth,late:0,workers:0};
   for(const e of b.edges)out[e.kind]++;
   for(const n of w.npcs){
     if(n.social.news){out.heard++;if(!n.social.watched)out.remote++;if(n.social.news.day>=w.round-3)out.active++}
     if(n.job.kind==='work')out.workers++;
     if(n.job.late)out.late++;
   }
   return out;
 }
 function related(w,n){
    return n.links.map(e=>({n:w.byId.get(other(e,n.id)),word:typeOf(e,n.id),edge:e})).filter(a=>a.n).sort((a,b)=>b.edge.closeness-a.edge.closeness||a.n.id-b.n.id);
 }
 function introduce(w,i,j,r){
   const a=w.byId.get(i),b=w.byId.get(j);
   if(!a||!b||a===b)return null;
   const isNew=link(w,a,b,'friend',r);
   const e=a.links.find(e=>other(e,a.id)===b.id);
   e.closeness=Math.min(.99,e.closeness+.15);e.meetings++;e.last=r;
   return {a:i,b:j,first:a.name,second:b.name,isNew};
 }
 globalThis.Bonds=Object.freeze({init,introduce,update,retire,witness,summary,related,types});
})();

;
/* Life 300 society simulation. Local, deterministic and dependency-free. */
(function (root) {
  'use strict';
  const KINDS = ['family', 'school', 'work', 'love', 'home', 'travel', 'community', 'care', 'art', 'nature'];
  const ACTIONS = ['合作', '争取', '守成'];
  const TRAITS = ['重视联结', '追求成就', '珍惜安稳', '乐于探索', '关心他人'];
  const SURNAMES = ['林', '陈', '周', '许', '沈', '江', '叶', '苏', '顾', '温', '赵', '何', '陆', '宋', '杨', '夏', '吴', '郑', '王', '冯', '卫', '蒋', '韩', '冉', '施', '张', '孔', '曹', '严', '华', '金', '魏'];
  const FIRST = ['知', '予', '星', '清', '向', '言', '听', '新', '明', '书', '以', '望', '见', '秋', '春', '子', '嘉', '可', '晓', '景', '若', '思', '雨', '云'];
  const LAST = ['夏', '安', '河', '禾', '晚', '川', '雨', '月', '远', '宁', '南', '舒', '山', '实', '生', '墨', '木', '欣', '晨', '澄', '然', '晴', '岚', '青'];
  const PRIORS = [[0.25, 0.04, 0.1], [0.06, 0.25, 0.1], [0.1, 0.03, 0.25], [0.18, 0.16, 0.1], [0.28, 0.02, 0.08]];
  const FAMILY = [
    { name: '林清禾', role: '妈妈', signal: '听到你的声音，我想先抱抱你，看看你需要什么。' },
    { name: '陈明远', role: '爸爸', signal: '我把手指轻轻放在你手心，等你慢慢握住。' },
    { name: '周兰芝', role: '外婆', signal: '我会哼熟悉的小曲，让你一点点认出家的声音。' }
  ];
  const ROLES = ['幼儿', '学生', '社区居民', '退休邻居'];
  const RULES = ['story','split','stag','chicken','commons','repeat','auction','volunteer'];
  const PROJECTS = ['邻里书屋','照护站','共享工坊'];
  const VENUES=['home','library','gym','school','park','workshop'];
  const STAT_NAMES={mind:'学识',health:'体魄',energy:'精力',social:'人缘',skill:'手艺',nerve:'勇气'};
  const STATE_COUNT = 2304;
  const ALPHA = 0.18;
  const GAMMA = 0.84;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const stageOf = age => age < 4 ? 0 : age < 22 ? 1 : age < 60 ? 2 : 3;
  function ageAtRound(r) {
    return r <= 10 ? (r - 1) * 0.6 : r < 100 ? 6 + (r - 11) * 16 / 89 : r < 200 ? 22 + (r - 100) * 0.38 : 60 + (r - 200) * 0.3;
  }
  function hash(value) {
    const str = String(value);
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function random(w) {
    let t = w.rng = (w.rng + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function initialAbilities(w,id,age,temperament){
    const base={mind:5+Math.min(age,32)*1.35,skill:4+Math.min(age,38)*1.2,
      health:age<6?58+age*4:82-Math.max(0,age-40)*.55,energy:80-Math.max(0,age-45)*.45,
      social:9+Math.min(age,27)*1.55+([0,4].includes(temperament)?8:0),nerve:12+Math.min(age,30)*1.4+(temperament===1?8:0)};
    return Object.fromEntries(Object.keys(STAT_NAMES).map(k=>[k,clamp(base[k]+(hash(w.seed+':'+id+':'+k)%1801)/100-9,0,100)]));
  }
  function grow(n,action,pay,venue,total,elapsed){
    const p=n.stats,dt=1/total,young=n.age<22,old=n.age>=70;
    const study=venue==='library'||venue==='school',exercise=venue==='gym'||venue==='park',craft=venue==='workshop';
    const healthTarget=n.age<6?58+n.age*4:82-Math.max(0,n.age-40)*.6;
    p.mind=clamp(p.mind+dt*(.12+(study?.3:0)+(action===0?.04:0))*(1-p.mind/100)+(young?.5:old?-.12:0)*elapsed,0,100);
    p.skill=clamp(p.skill+dt*(.12+(craft?.36:0))*(1-p.skill/100)+(young?.4:old?-.08:0)*elapsed,0,100);
    p.health=clamp(p.health+dt*(.03*(healthTarget-p.health)+(exercise?.25:0)-(p.energy<20?.25:0)),0,100);
    p.energy=clamp(p.energy+dt*(.04*(65-p.energy)+(action===2?.65:-.35)+(venue==='home'?.5:venue==='park'?.2:0)-(p.health<30?.25:0)),0,100);
    p.social=clamp(p.social+dt*((action===0?.28*(1-p.social/100):action===1&&pay<0?-.16:0)+(venue==='park'?.04:0)-.004*(p.social-50)),0,100);
    p.nerve=clamp(p.nerve+dt*((action===1?.25*(pay>=0?1:-.4):action===2?-.06:.03)+.005*(50-p.nerve)),0,100);
  }
  function makePerson(w, slot, age, kin) {
    const id = w.nextId++;
    const temperament = Math.floor(random(w) * TRAITS.length);
    const nameIndex = (id * 25171 + w.seed) % (SURNAMES.length * FIRST.length * LAST.length);
    const family = kin ? FAMILY[slot] : null;
    let name = SURNAMES[nameIndex % SURNAMES.length] + FIRST[Math.floor(nameIndex / SURNAMES.length) % FIRST.length] + LAST[Math.floor(nameIndex / (SURNAMES.length * FIRST.length)) % LAST.length];
    if (name === '林清禾' || name === '陈明远') name = name[0] + '静' + name[2];
    const n = {
      id, slot, name: family ? family.name : name, kinRole: family ? family.role : '',
      actualAge: age, age: Math.floor(age), stage: stageOf(age), kin,
      trait: TRAITS[temperament], temperament, role: ROLES[stageOf(age)],
      stats:initialAbilities(w,id,age,temperament),interest:VENUES[hash(w.seed+':interest:'+id)%VENUES.length],
      wealth: 30 + random(w) * 40, bond: kin ? 32 : 0, met: kin ? 1 : 0, playerCoop: kin ? 0.7 : 0.5,
      group: Math.floor(slot / 12), guild: 2 + Math.floor(random(w) * 8),
      q: new Float32Array(STATE_COUNT * 3), visits: new Uint16Array(STATE_COUNT),
      updates: 0, memory: null, repeatMemory: null, peerMemory: null, peerRepeatMemory: null, lastRule: 'story', lastMove: 2, lastReward: 0, signal: family ? family.signal : '还在观察身边的人。', lastTransition: null
    };
    for (let i = 0; i < STATE_COUNT; i++) n.q.set(PRIORS[temperament], i * 3);
    return n;
  }
  function create(count = 1200, seed = 20261224, options={}) {
    if (!Number.isInteger(count) || count < 3 || count > 10000) throw new RangeError('社区人数须为 3 至 10000 的整数');
    if (!Number.isFinite(seed)) throw new TypeError('随机种子须为有限数字');
    const w = {
      version: 4, influence:options.influence!==false, count, seed: seed >>> 0, rng: seed >>> 0, nextId: 0, round: 0, games: 0, part: 0, roundTotal: 0,
      npcs: [], byId: new Map(), groups: [], trust: 50,
      rates: [1 / 3, 1 / 3, 1 / 3], updates: 0, generations: 0, departures: [],
      interactionCount: 0, socialVisits:0, totalReward: 0, actionCounts: [0, 0, 0], lifetimeActions: [0,0,0],
      ruleCounts: Object.fromEntries(RULES.map(k=>[k,0]))
    };
    for (let i = 0; i < Math.ceil(count / 12); i++) w.groups.push({ trust: 45 + random(w) * 15, rates: [1 / 3, 1 / 3, 1 / 3], project: newProject(i, Math.min(12,count-12*i)) });
    for (let i = 0; i < count; i++) {
      let age = ((i * 37) % 91) + random(w);
      const kin = i < 3;
      if (kin) age = [29, 32, 59][i];
      const n = makePerson(w, i, age, kin);
      w.npcs.push(n);
      w.byId.set(n.id, n);
    }
    w.trust = w.groups.reduce((a,g,i)=>a+g.trust*Math.min(12,count-12*i),0)/count;
    Careers.init(w);Bonds.init(w);
    return w;
  }
  function newProject(index,size){
    const type=index%3;
    return {cycle:1,type,name:PROJECTS[type],target:size*[1.10,.95,1.20][type],progress:0,carried:0,npcContribution:0,playerContribution:0,opportunities:0,
      completed:0,delayed:0,assets:[0,0,0],last:null,history:[]};
  }
  function contribution(rule,action){
    return rule==='commons'?(action===0?1:action===2?.5:0):rule==='volunteer'&&action===0?1:0;
  }
  function contribute(project,rule,action,work,player=false){
    if(rule!=='commons'&&rule!=='volunteer')return;
    const value=contribution(rule,action)*work;
    project.progress+=value;project[player?'playerContribution':'npcContribution']+=value;project.opportunities+=work;
  }
  function finishProjects(w,round){
    const events=[];
    for(let j=0;j<w.groups.length;j++){
      const group=w.groups[j],p=group.project,success=p.progress+1e-9>=p.target,before=p.assets.slice();
      // Completed facilities need maintenance. The following ten rounds use this stock.
      p.assets=p.assets.map(a=>a*.88);
      if(success){p.assets[p.type]=Math.min(3,p.assets[p.type]+1);p.completed++}else p.delayed++;
      const record={round,cycle:p.cycle,name:p.name,type:p.type,status:success?'completed':'delayed',progress:p.progress,target:p.target,carried:p.carried||0,
        npcContribution:p.npcContribution,playerContribution:p.playerContribution,opportunities:p.opportunities,assetsBefore:before,assetsAfter:p.assets.slice()};
      p.last=record;p.history.push(record);events.push({...record,group:j});
      // Failures retain a quarter of their work, so an unlucky period is not a permanent trap.
      if(round<300){
        const carried=success?0:Math.min(p.progress*.25,p.target*.25);
        p.cycle++;p.type=(j+p.cycle-1)%3;p.name=PROJECTS[p.type];p.target=Math.min(12,w.count-j*12)*[1.10,.95,1.20][p.type];
        p.progress=carried;p.npcContribution=0;p.playerContribution=0;p.opportunities=0;p.carried=carried;
      }
    }
    return events;
  }
  function projects(w){
    const out={completed:0,delayed:0,meanAssets:[0,0,0],active:0,progress:0,target:0,cycle:w.groups[0].project.cycle,npcContribution:0,playerContribution:0};
    for(const {project:p} of w.groups){
      out.completed+=p.completed;out.delayed+=p.delayed;out.progress+=p.progress;out.target+=p.target;
      p.assets.forEach((v,i)=>out.meanAssets[i]+=v/w.groups.length);if(p.assets.some(v=>v>=.25))out.active++;
      for(const entry of p.history){out.npcContribution+=entry.npcContribution;out.playerContribution+=entry.playerContribution}
      if(w.round<300){out.npcContribution+=p.npcContribution;out.playerContribution+=p.playerContribution}
    }
    return out;
  }
  // The state is an observable post-encounter situation in the current game type.
  // 4 ages × 3 resource bands × 3 trust bands × 2 relationship bands × 4 memories × 8 rules.
  function state(w, n, rule, direct=false) {
    const money = n.wealth < 30 ? 0 : n.wealth < 65 ? 1 : 2;
    const trust = w.groups[n.group].trust < 35 ? 0 : w.groups[n.group].trust < 68 ? 1 : 2;
    const relationship = (direct ? n.playerCoop : w.groups[n.group].rates[0]) >= 0.5 ? 1 : 0;
    const memory = direct ? (rule==='repeat'?n.repeatMemory:n.memory) : (rule==='repeat'?n.peerRepeatMemory:n.peerMemory);
    const last = rule==='repeat' && memory?.rule===rule ? memory.player : 3;
    return (((((n.stage * 3 + money) * 3 + trust) * 2 + relationship) * 4 + last) * 8 + RULES.indexOf(rule));
  }
  function maxQ(n, s) { const i = s * 3; return Math.max(n.q[i], n.q[i + 1], n.q[i + 2]); }
  function tendency(n,rule,context={}){
    const p=n.stats;
    const caution=['split','chicken','auction'].includes(rule)?(p.mind-50)/150:0;
    const care=n.age>=18&&context.care;
    return [
      (p.social-50)/45+(p.mind-50)/130+(p.skill-50)/160+(care?.8:0),
      (p.nerve-50)/45+(p.energy-50)/80+(p.health-50)/100+(p.skill-50)/150-caution-(care?1.1:0),
      (50-p.energy)/35+(50-p.health)/70+(50-p.nerve)/85+caution+(n.age<6?.45:0)
    ];
  }
  function probability(w,n,s,rule,context={}){
    const epsilon=Math.max(.06,.28*Math.exp(-n.updates/150)),bias=tendency(n,rule,context);
    const temperature=1.5+.7*(100-n.stats.mind)/100;
    const load=n.job.late?[0,-.16,.37]:[0,0,0];
    const logits=bias.map((x,a)=>x+load[a]+(w.influence?n.social.bias[a]:0)+n.q[s*3+a]/temperature),top=Math.max(...logits);
    const weights=logits.map(x=>Math.exp(x-top)),sum=weights.reduce((a,b)=>a+b,0);
    return weights.map(v=>epsilon/3+(1-epsilon)*v/sum);
  }
  function directContext(w,n,config={}){
    const round=config.round||w.round+1;
    return {care:ageAtRound(round)<6&&n.age>=18,venue:config.venue};
  }
  function odds(w,id,rule='story',config={}){
    const n=w.byId.get(id);if(!n||!RULES.includes(rule))return null;
    return probability(w,n,state(w,n,rule,true),rule,directContext(w,n,config));
  }
  function reason(w,id,rule='story',config={}){
    const n=w.byId.get(id);if(!n||!RULES.includes(rule))return '';
    const p=n.stats,why=[];
    if(n.job.late)why.push('今天要加班，倾向给自己留一点力气');
    if(w.influence&&Math.max(...n.social.bias)>.12)why.push('近来听到的事和熟人的做法，使我更倾向'+ACTIONS[n.social.bias.indexOf(Math.max(...n.social.bias))]);
    if(n.age<6)why.push('年幼，以观察和休息为主');
    if(directContext(w,n,config).care)why.push(n.kin?'面对年幼的家人，倾向照顾和陪伴':'面对年幼的孩子，倾向照顾和陪伴');
    if(p.energy<40||p.health<40)why.push('精力或体力不足，更想留出余地');
    else if(p.nerve>=60&&p.energy>=55)why.push('有精力也有勇气，愿意主动争取');
    if(p.social>=60)why.push('较善于与人相处，更愿意尝试合作');
    if(p.mind>=60)why.push('积累的见识让判断更依靠过往回报');
    if(p.skill>=60)why.push('手艺熟练，参与协作和主动尝试更有底气');
    const memory=rule==='repeat'?n.repeatMemory:null;
    if(memory)why.push(memory.player===1?'记得上次的失约':'记得上次的约定');
    if(!why.length)why.push('正在结合自己的能力和过去经验作判断');
    const names=root.Tables?.rules[rule]?.moves||ACTIONS,prob=odds(w,id,rule,config),best=prob.indexOf(Math.max(...prob));
    return why.slice(0,3).join('。')+'。目前较倾向'+names[best]+'，仍会尝试其他做法。';
  }
  function decide(w, probabilities) {
    // One draw selects from exactly the same distribution exposed by odds().
    const u=random(w);return u<probabilities[0]?0:u<probabilities[0]+probabilities[1]?1:2;
  }
  // 成员只能透露经验倾向。探索与真正亮牌发生在 step 内。
  const remarks = [
    ['如果有人搭把手，我也愿意多做一点。','我们分着做，可能都能轻松些。','我想先听听，大家有没有一样的念头。','上次跟人搭伴，事情顺利了许多。'],
    ['我有自己的主意，想先试一次。','机会难得，我想争取一下。','我想站出来，自己拿个主意。','这次我不想总跟着别人走。'],
    ['我还是先看看，慢一点也好。','我想给自己留些余地。','不一定要抢先，等一会儿也行。','我想先把手里的事安排好。']
  ];
  function signal(w,n,kind,round,rule='story') {
    if(round===1&&n.kin)return n.signal;
    if(n.kin&&round<=10){
      const lines=[
        ['我在呢。想试试的话，我陪你。','让我看看，你又发现了什么？','你慢慢来，不着急。'],
        ['我跟你一起试，好不好？','今天换你来教我吧。','要不要歇一歇，等会儿再来？'],
        ['来，咱们俩想个办法。','外婆小时候也爱这样玩。','我就坐在这儿，等着你。']
      ];
      return lines[n.slot][n.lastMove];
    }
    if(n.bond < -6)return '上次我们没谈拢，这回让我想想。';
    if(n.bond > 8&&n.met>2)return '还记得上次吗？我愿意再搭把手。';
    const values=odds(w,n.id,rule,{round});
    const best=values.indexOf(Math.max(...values));
    return remarks[best][(n.id+round+n.met)%4];
  }
  function publicPerson(n, kind) {
    let role = n.kin ? n.kinRole : ROLES[n.stage];
    if (!n.kin) {
      if (kind === 'school') role = n.age >= 28 ? '导师' : '同学';
      else if (kind === 'work') role = n.age >= 55 ? '资深同事' : '同事';
      else if (kind === 'love') role = n.met ? '再遇的朋友' : '新认识的人';
      else if (kind === 'travel') role = '旅途同行者';
      else if (kind === 'art') role = '创作伙伴';
      else if (kind === 'nature') role = '自然观察者';
      else if (kind === 'home') role = '邻里居民';
      else if (kind === 'care') role = n.age >= 60 ? '年长邻居' : '照护伙伴';
    }
    return {
      id: n.id, group:n.group, name: n.name, job:Careers.profile(n), age: n.age, stage: n.stage, trait: n.trait, role,
      signal: n.signal, bond: Math.round(n.bond * 10) / 10, met: n.met, kin: n.kin,
      lastMeeting:n.lastMeeting?{...n.lastMeeting}:null,updates: n.updates, lastMove: n.lastMove, wealth: Math.round(n.wealth),stats:{...n.stats},interest:n.interest,
      memory: n.memory ? {...n.memory} : null, repeatMemory:n.repeatMemory?{...n.repeatMemory}:null, lastRule:n.lastRule
    };
  }
  function eligible(n,round,kind,config={}){
    const age=ageAtRound(round);
    if(kind==='love'&&(age<18||n.age<18||n.kin))return false;
    if(config.venue==='gym'&&n.age<6)return false;
    if(config.venue==='workshop'&&n.age<6)return false;
    if(config.peerOnly){
      if(n.kin)return false;
      if(age>=18)return n.age>=18;
      return n.age<18&&n.age>=Math.max(6,Math.floor(age)-3)&&n.age<=age+3;
    }
    return kind==='school' ? n.age>=5&&n.age<=70 :
      ['work','home','care'].includes(kind)?n.age>=18 : kind==='family'?n.kin||n.age>=18 :
      kind==='community'&&round<=10?n.age>=3&&n.age<=9 : ['travel','art','nature'].includes(kind)?n.age>=6:true;
  }
  function canMeet(w,id,round,kind,config={}){
    const n=w.byId.get(id);return !!n&&(eligible(n,round,kind,config)||kind!=='love'&&!config.venue&&!config.peerOnly&&!w.npcs.some(p=>eligible(p,round,kind,config)));
  }
  function greet(w,ids,config={}){
    const {round=w.round+1,bond=1}=config;
    if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!w.byId.has(id))||!Number.isFinite(bond)||Math.abs(bond)>10||!Number.isInteger(round)||round<1||round>300)throw new RangeError('日常相遇参数无效');
    return ids.map(id=>{
      const n=w.byId.get(id),prior=n.bond;n.met++;n.bond=clamp(n.bond+bond,-100,100);w.socialVisits++;
      n.lastMeeting={round,bond:n.bond-prior,kind:'social'};
      return {id,bond:n.bond-prior};
    });
  }
  function cast(w, round, kind = 'community', key = kind, config={}) {
    if (!KINDS.includes(kind)) kind = 'community';
    const limit = Math.max(1, Math.min(3, Number.isInteger(config.limit)?config.limit:3));
    const rule = RULES.includes(config.rule)?config.rule:'story';
    const sceneHash = hash(String(w.seed) + ':' + key), playerAge=ageAtRound(round);
    let pool=w.npcs.filter(n=>eligible(n,round,kind,config));
    // Small debugging populations still have encounters with an available carer or neighbour.
    if(!pool.length&&kind!=='love'&&!config.venue&&!config.peerOnly)pool=w.npcs;
    const top=[];
    for(const n of pool){
      let score=(hash(sceneHash+':'+n.id)%10000)/100;
      if(n.kin&&(kind==='family'||config.venue==='home'))score+=300;
      if(config.venue){
        if(n.interest===config.venue)score+=75;
        if(n.job.late&&round>10)score-=18;
        const ability={library:'mind',school:'mind',gym:'health',workshop:'skill',park:'social',home:'energy'}[config.venue];
        if(ability)score+=n.stats[ability]*.45;
        if(config.venue==='school')score+=n.age>=6&&n.age<=22?60:0;
      }
      if(kind==='school')score+=n.age<26?100-Math.abs(n.age-playerAge)*8:0;
      if(kind==='love')score+=Math.max(0,65-Math.abs(n.age-playerAge)*4);
      if(kind==='care'&&n.stage===3)score+=25;
      if(KINDS[n.guild]===kind)score+=15;
      if(rule==='split')score+=n.met===0?200:-Math.min(100,n.met*8);
      else score+=Math.min(15,n.met*1.5);
      if(n.id===config.focus)score+=1000;
      top.push({n,score});top.sort((a,b)=>b.score-a.score||a.n.id-b.n.id);
      if(top.length>limit)top.pop();
    }
    return top.map(({n})=>({...publicPerson(n,kind),memory:rule==='repeat'&&n.repeatMemory?{...n.repeatMemory}:n.memory?{...n.memory}:null,signal:signal(w,n,kind,round,rule)}));
  }
  function validateStep(w,round,kind,ids,action,c){
    if(!Number.isInteger(round)||round<1||round>300||round!==w.round+1)throw new RangeError('回合必须连续推进');
    if(![0,1,2].includes(action))throw new RangeError('行动必须为 0、1 或 2');
    if(!Number.isInteger(c.part)||!Number.isInteger(c.total)||c.total<1||c.total>12||c.part<1||c.part>c.total||c.part!==w.part+1||w.part&&c.total!==w.roundTotal)throw new RangeError('本回合场次必须连续且总场数固定');
    if(!RULES.includes(c.rule)||![1,2,3].includes(c.effort))throw new RangeError('博弈类型或精力投入无效');
    if(!Array.isArray(ids)||ids.length>3||new Set(ids).size!==ids.length)throw new RangeError('出场角色不存在或重复');
    const members=ids.map(id=>w.byId.get(id));
    if(members.some(n=>!n))throw new RangeError('出场角色不存在或重复');
    if(kind==='love'&&members.length&&(ageAtRound(round)<18||members.some(n=>n.kin||n.age<18)))throw new RangeError('婚恋场景只能由非亲属成年人参与');
    if(c.peerOnly&&members.some(n=>!eligible(n,round,kind,c)))throw new RangeError('需要适龄的非亲属伙伴');
    if(!root.Tables?.resolve)throw new Error('需要先载入博弈规则');
    return members;
  }
  function step(w, round, kind = 'community', ids = [], action = 0, config={}) {
    const c={rule:'story',effort:1,part:1,total:1,...config};
    const members=validateStep(w,round,kind,ids,action,c);
    const end=c.part===c.total, last=round===300&&end;
    const elapsedYears=end ? ageAtRound(Math.min(round+1,300))-ageAtRound(round) : 0;
    const direct=new Set(ids),decisions=new Int8Array(w.count),states=new Uint16Array(w.count),probabilities=new Array(w.count),contexts=new Array(w.count);
    const total=[0,0,0],groupMoves=w.groups.map(()=>[0,0,0]);
    // A neighbourhood keeps a game for four encounters, then rotates through all mechanisms.
    const background=w.groups.map((_,i)=>RULES[(Math.floor(w.games/4)+i)%RULES.length]);
    const rules=w.npcs.map(n=>direct.has(n.id)?c.rule:background[n.group]);
    const batches=[];
    for(let j=0;j<w.groups.length;j++){
      const group=w.npcs.slice(j*12,j*12+12).filter(n=>!direct.has(n.id)),rule=background[j];
      const size=['split','stag','chicken','repeat'].includes(rule)?2:4;
      for(let start=0;start<group.length;){
        const left=group.length-start;
        // Three people share a commons game instead of leaving a lone player in a pair game.
        const count=size===2&&left===3?3:size===4&&left===5?3:Math.min(size,left);
        const batch=group.slice(start,start+count),actualRule=size===2&&count===3?'commons':rule;
        start+=count;batches.push({batch,rule:batch.some(n=>n.age<6)?'story':actualRule});
      }
    }
    // For debugging populations with a one-person final district, join a neighbouring game.
    for(let i=batches.length-1;i>=0;i--)if(batches[i].batch.length===1&&batches.length>1){
      const lone=batches.splice(i,1)[0],target=batches[Math.min(i,batches.length-1)];
      target.batch.push(lone.batch[0]);if(target.batch.some(n=>n.age<6))target.rule='story';else if(['split','stag','chicken','repeat'].includes(target.rule))target.rule='commons';
    }
    for(const {batch,rule} of batches)for(let k=0;k<batch.length;k++){
      const n=batch[k],partner=batch[(k+1)%batch.length];rules[n.slot]=rule;
      contexts[n.slot]={care:batch.some(p=>p!==n&&(p.age<6||p.stats.health<25)),venue:n.age<6?'home':n.age<22?'school':((w.games+n.id)%3!==0?n.interest:rule==='commons'?'workshop':'park')};
      if(rule==='repeat'&&n.peerRepeatMemory?.partner!==partner.id)n.peerRepeatMemory=null;
    }
    // All actions and states are frozen before the submitted player action enters any payoff.
    for(let i=0;i<w.count;i++){
      const n=w.npcs[i];states[i]=state(w,n,rules[i],direct.has(n.id));
      if(direct.has(n.id))contexts[i]=directContext(w,n,{round,venue:c.venue||'park'});
      probabilities[i]=probability(w,n,states[i],rules[i],contexts[i]);decisions[i]=decide(w,probabilities[i]);total[decisions[i]]++;groupMoves[n.group][decisions[i]]++;
    }
    const moves=members.map(n=>decisions[n.slot]);
    const outcome=members.length?root.Tables.resolve(c.rule,[action,...moves],c.effort,members.map(n=>c.rule==='repeat'?n.repeatMemory:n.memory),c.training):{pay:[0],bonds:[],note:'小镇里的居民继续各自的生活。'};
    const net=new Float64Array(w.count),peer=new Array(w.count),opponents=new Array(w.count);
    // People with the player are removed before neighbours form their own games.
    for(const {batch,rule} of batches){
      const acts=batch.map(n=>decisions[n.slot]);
      const reward=root.Tables.resolve(rule,acts,1,batch.slice(1).map(n=>rule==='repeat'?n.peerRepeatMemory:n.peerMemory));
      for(let k=0;k<batch.length;k++){
        const n=batch[k];net[n.slot]=reward.pay[k];opponents[n.slot]=batch.filter(other=>other!==n).map(other=>other.id);
        const partner=batch[(k+1)%batch.length];
        peer[n.slot]={player:decisions[partner.slot],move:acts[k],rule,partner:partner.id};
      }
    }
    const bondDelta=[];
    for(let i=0;i<members.length;i++){
      const n=members[i],old=n.bond,delta=outcome.bonds[i]||0;
      n.bond=clamp(old+delta,-100,100);bondDelta.push(Math.round((n.bond-old)*1e6)/1e6);
      n.met++;n.playerCoop=.82*n.playerCoop+.18*(action===0?1:action===2?.5:0);
      n.memory={player:action,move:moves[i],rule:c.rule,round,part:c.part};
      if(c.rule==='repeat')n.repeatMemory={...n.memory};
      net[n.slot]=outcome.pay[i+1];opponents[n.slot]=[-1,...members.filter(other=>other!==n).map(other=>other.id)];
    }
    outcome.bonds=bondDelta;
    if(members.length)Bonds.witness(w,members,round,c.part,action,outcome,c.scene);
    // Engineering work reuses the contribution already paid in the game. One time round
    // has a fixed labour budget, shared between its simultaneous games.
    for(let i=0;i<w.count;i++){
      const n=w.npcs[i];contribute(w.groups[n.group].project,rules[i],decisions[i],(direct.has(n.id)?root.Tables.weight(c.effort):1)/c.total);
    }
    const districts=[...new Set(members.map(n=>n.group))];
    for(const j of districts)contribute(w.groups[j].project,c.rule,action,root.Tables.weight(c.effort)/c.total/districts.length,true);
    for(let j=0;j<w.groups.length;j++){
      const totals=groupMoves[j],size=totals.reduce((a,b)=>a+b,0),rates=totals.map(v=>v/size);
      let payoff=0,harmed=0;
      for(let i=j*12;i<Math.min(w.count,j*12+12);i++){payoff+=net[i];if(net[i]<0)harmed++}
      const service=w.groups[j].project.assets.reduce((a,b)=>a+b,0);
      const target=clamp(40+6*payoff/size+8*rates[0]-3*harmed/size+4*service,15,90);
      w.groups[j].rates=rates;w.groups[j].trust=.92*w.groups[j].trust+.08*target;
    }
    for(let i=0;i<members.length;i++){
      const group=w.groups[members[i].group];group.trust=clamp(group.trust+bondDelta[i]*.12,0,100);
    }
    let rewardSum=0;const departures=[];
    // Settle every agent before anyone learns or leaves. No updated Q table can change this batch.
    for(let i=0;i<w.count;i++){
      const n=w.npcs[i],a=decisions[i],pay=net[i];
      const weights=[[.85,.25,.12],[1.2,.04,.04],[.8,.06,.3],[1,.1,.08],[.8,.3,.1]][n.temperament];
      const satisfaction=a===0?.35:a===1?-.1:.12;
      const assets=w.groups[n.group].project.assets;
      const civic=contribution(rules[i],a);
      const service=.035*assets[1]+.025*assets[2]*Math.max(0,pay);
      const reward=weights[0]*pay*(n.wealth<30?1.15:1)+weights[1]*satisfaction-weights[2]*Math.max(0,-pay)+service+.08*assets[0]*civic;
      // Resource maintenance pulls extreme stocks towards a basic provision level.
      n.wealth=clamp(n.wealth+.28*pay-.02*(n.wealth-40)-.1+service,0,100);
      grow(n,a,pay,contexts[i].venue,c.total,elapsedYears);
      n.actualAge+=elapsedYears;n.age=Math.floor(n.actualAge+1e-8);n.stage=stageOf(n.actualAge+1e-8);n.role=ROLES[n.stage];
      if(peer[i]){n.peerMemory=peer[i];if(rules[i]==='repeat')n.peerRepeatMemory={...peer[i]}}
      const nextState=state(w,n,rules[i],direct.has(n.id));
      const offset=states[i]*3+a,before=n.q[offset],terminal=last||n.actualAge>=96;
      const nextMax=terminal?0:maxQ(n,nextState);
      n.q[offset]=before+ALPHA*(reward+GAMMA*nextMax-before);
      n.visits[states[i]]++;n.updates++;n.lastMove=a;n.lastReward=reward;n.lastRule=rules[i];
      n.lastTransition={influence:n.social.bias.slice(),late:n.job.late,state:states[i],action:a,reward,nextState,before,nextMax,after:n.q[offset],alpha:ALPHA,gamma:GAMMA,rule:rules[i],round,part:c.part,game:w.games+1,terminal,net:pay,service,civic,opponents:opponents[i],odds:probabilities[i],venue:contexts[i].venue,care:!!contexts[i].care};
      n.signal=n.wealth<25?'最近手头紧，需要兼顾回报和风险。':n.bond< -8?'还记得过去的分歧，想先观察你的诚意。':n.bond>12?'记得你们的合作，希望再一起做点事。':['合作的得失正在影响我的判断。','正在衡量争取的收益与代价。','想守住现有生活，也在观察机会。'][a];
      rewardSum+=reward;w.ruleCounts[rules[i]]++;
    }
    const projectEvents=end&&round%10===0?finishProjects(w,round):[];
    if(end)Bonds.update(w,round);
    if(end)for(let i=0;i<w.count;i++){
      const n=w.npcs[i];if(n.actualAge<96)continue;
      const departed={...publicPerson(n),round,departureRound:round,departed:true,reason:'在高龄时离开了社区'};
      departures.push(departed);if(n.met)w.departures.push(departed);
      w.byId.delete(n.id);const newborn=makePerson(w,i,random(w)*2,false);w.npcs[i]=newborn;w.byId.set(newborn.id,newborn);w.generations++;
    }
    if(end){Careers.finish(w,round);Bonds.retire(w,round)}
    w.part=end?0:c.part;w.roundTotal=end?0:c.total;if(end)w.round=round;
    w.games++;w.updates+=w.count;w.interactionCount+=members.length;w.totalReward=rewardSum;w.actionCounts=total;
    w.rates=total.map(v=>v/w.count);w.lifetimeActions=w.lifetimeActions.map((v,i)=>v+total[i]);
    w.trust=w.groups.reduce((a,g,i)=>a+g.trust*Math.min(12,w.count-i*12),0)/w.count;
    return {moves,bondDelta,outcome,trust:w.trust,rates:w.rates.slice(),updates:w.updates,
      meanReward:rewardSum/w.count,departures,encounterCount:members.length,rule:c.rule,part:c.part,total:c.total,projectEvents,
      note:moves.length?'同场角色已同时选择'+moves.map(a=>ACTIONS[a]).join('、')+'。':'小镇里的居民继续各自的生活。'};
  }
  function inspect(w) {
    const counts = [0, 0, 0, 0];
    let wealth = 0;
    let learned = 0;
    for (const n of w.npcs) { counts[n.stage]++; wealth += n.wealth; if (n.updates) learned++; }
    return {
      counts, rates: w.rates.slice(), trust: w.trust, updates: w.updates,
      population: w.count, groups: w.groups.length, meanWealth: wealth / w.count,
      meanReward: w.totalReward / w.count, generations: w.generations,
      learned, interactions: w.interactionCount, socialVisits:w.socialVisits, round: w.round, games:w.games, ruleCounts:{...w.ruleCounts}, lifetimeActions:w.lifetimeActions.slice(),
      epsilon: w.npcs.reduce((s,n)=>s+Math.max(.06,.28*Math.exp(-n.updates/150)),0)/w.count,
      stateCount: STATE_COUNT, projects:projects(w),
      alpha: ALPHA, gamma: GAMMA, algorithm: '个体在线表格 Q-learning'
    };
  }
  function friends(w, limit = 24) {
    const known = w.npcs.filter(n => n.met).map(n => publicPerson(n)).concat(w.departures);
    return known.sort((a, b) => b.bond - a.bond || b.met - a.met || a.id - b.id).slice(0, limit);
  }
    function neighborhood(w,index) {
    return w.npcs.slice(index*12,index*12+12).map(n=>publicPerson(n));
  }
  root.Society = { create, cast, canMeet, greet, odds, reason, step, inspect, projects, friends, neighborhood, ageAtRound, ACTIONS, KINDS, RULES, STATE_COUNT, STAT_NAMES, VENUES };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Society;
})(typeof globalThis !== 'undefined' ? globalThis : this);

;
/* 十幕童年。回忆按已发生的选择续写，陪伴者依据这一轮的家庭班表安排。 */
(() => {
  'use strict';
  const scenes=[];
  const option=(label,result,action,effects,track)=>[label,result,action,effects,track];
  function day(title,subtitle,text,choices,lead,kind='family',source=''){
    const at=scenes.length+1;
    scenes.push({id:'b'+at,at,kind,title,subtitle,text,choices,lead,source,nonGame:true});
  }
  day('第一幕 · 河桥边的家','青溪镇，车站后面的那扇窗','青溪镇的河桥旁，公交车拐过弯，便到了你家楼下的车站。你刚来到这个家。妈妈林清禾，29岁，在镇上邮局投递信件。爸爸陈明远，32岁，开公交车。外婆周兰芝，59岁，从糕点铺退休后搬来一起住。清晨，爸爸收好车钥匙，外婆去厨房看粥。妈妈把你抱近，叫着你的名字。窗外的车声很远，她的声音很近。',[
    option('朝声音动一动','妈妈低下头，让你的小手碰到她的脸。爸爸已经走到门边，又回过头来。你动一下，她就轻轻应一声，外婆也把说话声放低了。',0,{family:2,social:1},'team'),
    option('在怀里睡一会儿','妈妈用手挡住窗边的亮光，仍旧抱着你。外婆替爸爸轻轻关上门。等车开过河桥，你已经睡着，妈妈的胳膊还没挪动。',2,{energy:2,mood:1},'self')
  ],0,'family','缘缘堂随笔·给我的孩子们');
  day('第二幕 · 留一盏小灯','信送完了，才是回家的路','黄昏，邮局的绿色帆布包挂在门后。妈妈通常每周有1晚要加班，外婆便替她哄你睡下，留一盏小灯。今天妈妈按时回来了。她把布兔放在软垫上，兔耳朵一浅一深，是外婆用旧衣料缝的。',[
    option('伸手碰那只耳朵','你伸了几次手，终于捏住那块浅色布。妈妈扶着你的背，让你自己把兔子拉过来。外婆在旁边说，另一块布以前是你妈妈裙子的口袋。',1,{skill:2,nerve:1},'craft'),
    option('看看，再看看妈妈','你看兔子，又看妈妈。她顺着你的目光，把兔子转过脸来。你笑了，她也笑了，刚放下的投递包还倚在门边。',0,{mind:2,family:1},'science')
  ],0,'family','蒙台梭利教育法·独立');
  day('第三幕 · 车钥匙先放下','爸爸的班车，布兔的一小段路','爸爸通常每周有2晚加班，回来时你往往已经睡着。今天他收车早，坐到垫子边，把钥匙放得远远的。布兔从你膝上滑下去，耳朵露在脚边。爸爸伸出胳膊，等着看你要怎么办。',[
    option('扶着爸爸弯腰够','爸爸的胳膊像一道矮栏杆。你扶稳，再往前够，抓住耳朵把兔子抱回来。他没有急着起身，又陪你把它摆在膝上。',1,{health:1,skill:2},'craft'),
    option('指给爸爸看','你着急地指向脚边。爸爸顺着看过去，把布兔放回你怀里，又指指刚才掉下去的地方。下一次你伸手，他已经知道你在找什么。',0,{family:2,social:1},'team'),
    option('坐下来找那只耳朵','你扶着爸爸慢慢坐下，从裤脚旁摸出了兔耳朵。窗外一辆车驶过，你看看爸爸。他还在垫子上，今天先不走。',2,{mind:2,mood:1},'science')
  ],1,'family','缘缘堂随笔·给我的孩子们');
  day('第四幕 · 饭桌多等一会儿','饭桌边留一点时间','晚饭时，爸爸在你旁边放下自己的碗。外婆把粥晾温，拿来一把小勺。你想自己吃，粥却总在半路掉下去，桌沿湿了一小片。爸爸把碗扶稳，外婆转身去拿擦桌布。',[
    option('再舀小小一勺','这回你只舀了一点。爸爸没有抢过勺子，等你慢慢送到嘴边。外婆把桌子擦干，坐回自己的位置，饭还热着。',1,{skill:2,nerve:1},'craft'),
    option('让爸爸扶一下手','爸爸轻轻托住你的手腕，陪你送了几口，再一点点松开。你仍握着勺子。他看看自己凉下来的粥，笑着又吃了一口。',0,{skill:1,family:2},'team'),
    option('先停下来看看','你放下小勺，看爸爸怎么握、怎么舀。他也放慢了一点。等你重新伸手，碗还在原来的地方，没有被收走。',2,{mind:1,energy:2},'self')
  ],1,'family','蒙台梭利教育法·独立');
  day('第五幕 · 门口的小鞋','走到河桥以前，先等这只脚','傍晚，妈妈回到家，答应陪你走到河桥看看。她把外婆的旧布袋放在门口，里面装着水。你的左鞋穿好了，右鞋却一直卡着后跟。妈妈在小凳旁坐下来，桥上的灯还没亮。',[
    option('自己把鞋口拉开','你用两只手拉住鞋口，再把脚往里送。妈妈等你穿好，才替你理了理裤脚。走下楼时，你特意低头看了一眼自己的两只鞋。',1,{skill:2,freedom:1},'craft'),
    option('请妈妈帮这一下','你指指后跟，妈妈只帮你拉开卡住的地方。剩下的由你自己穿好。她拿起布袋，你坚持把小水壶背在自己身上。',0,{social:1,family:2},'team'),
    option('坐一会儿再穿','你靠在妈妈身边，看车站来了一辆车，又走了一辆。过了一会儿，你重新伸出脚。妈妈拿起鞋，没有再问你什么时候才肯走。',2,{energy:2,mood:1},'self')
  ],0,'family','蒙台梭利教育法·独立');
  day('第六幕 · 袋子与饼盒','外婆带来的旧手艺','外婆烤了一盘芝麻饼，等它们凉了，要装进蓝铁饼盒。她退休前就在糕点铺做这个，盒盖内还夹着她手写的旧方子。装饼盒出门的布袋磨了个洞，她把大布片放在桌边，针线留在自己手里。你搬来小凳，挨着她坐。',[
    option('挑那块蓝布','你挑出蓝布，放在洞口比了比。外婆照你选的方向缝好，蓝补丁正挨着蓝饼盒。她把最后一针收起，你才伸手摸那一排细细的线。',1,{art:2,family:1},'arts'),
    option('把布片叠在一起','你把大布片叠成一小摞，外婆挑了浅色的一块补好洞。她起身装饼，你把收好的布片递过去。桌面空下来，刚好能摆下两只小碟。',0,{skill:1,family:2},'team'),
    option('听她讲袋子的来历','外婆说，这袋子以前装过妈妈的本子，后来装过糕点铺的围裙。她边说边补好洞。你把手伸进空袋，外婆笑着问，是不是还想找出一本旧作业。',2,{mind:1,meaning:2},'science')
  ],2,'family','缘缘堂随笔·给我的孩子们');
  day('第七幕 · 雨在往哪里走','从河桥走到花坛边','雨停时，爸爸已经收车回家。他拿上旧布袋，陪你去桥边公园。叶尖还在滴水，一队蚂蚁绕过浅浅的水洼。你蹲下来，他就把袋子搁在长凳上，也跟着蹲了一会儿。',[
    option('看看蚂蚁往哪里去','你看着黑点一个接着一个，绕了好大的弯才钻进草根。爸爸等着你，没有伸手拨它们。回家以后，你想给外婆看看，可草根又带不回去。',1,{mind:2,meaning:1},'science'),
    option('画下那片卷着的叶子','你从布袋里取出纸和蜡笔，画下一个弯。爸爸压住被风吹起的纸，你又在弯里添了一滴雨，准备带回去给外婆看。',2,{art:2,mind:1},'arts'),
    option('问问雨水去了哪里','爸爸陪你沿着小路看水往低处流，在排水口边停住。你听见下面还有水声。回家路上，你一遇到小水洼，就想再看看它往哪边走。',0,{mind:1,family:2},'science')
  ],1,'nature','朝花夕拾·从百草园到三味书屋');
  day('第八幕 · 暂时还舍不得','院子里又来了一个小孩子','妈妈下班回来，陪你到楼下院子坐坐。一个比你小的孩子伸手想拿布兔，你把它往怀里收了收。妈妈蹲到你们旁边，先等你开口。楼上的窗还开着，外婆正给蓝饼盒扣上盖。',[
    option('抱一抱，再借他一会儿','你先抱了布兔一下，才递给他。妈妈在旁边看着，小孩摸过软耳朵，又抱了一小会儿。到你伸手时，妈妈帮小孩把布兔还给你。',0,{social:2,nerve:1},'team'),
    option('邀他一起给布兔搭床','你抱着布兔，指指大积木。小孩推来一块，你又放上一块，妈妈扶住歪倒的那边。床搭好以后，布兔坐在中间，两个人都看得见。',1,{skill:1,social:2},'craft'),
    option('说我现在还想抱着','妈妈听清了你的意思，也陪小孩找到了别的玩具。你还坐在旁边。等他把积木搭歪时，你指了指下面那一块，两个人慢慢说起话来。',2,{freedom:2,nerve:1},'self')
  ],0,'community','缘缘堂随笔·给我的孩子们');
  day('第九幕 · 这一页先不翻','把带回家的发现讲给外婆听','外婆擦净做饼的桌子，摊开图画书。你发现一页画得很像上次去过的公园，指着它讲起来。她把蓝饼盒往里推了推，为你的胳膊腾出地方，书也停在那一页。',[
    option('把想问的事说出来','有的问题外婆知道，有的她也答不准。她拿纸替你写下，末尾画一个问号，夹在书里。你认得那个弯了，等下次拿出来再问。',0,{mind:2,nerve:1},'science'),
    option('添上书里没画的东西','外婆给你一张空白纸。你画得很慢，她忙完手里的事，又坐回来听你讲。最后你把画压在书下，等它平了再收起来。',1,{art:2,freedom:1},'arts'),
    option('把这一页演给她看','你弯腰，又张开胳膊。外婆猜错了，你就重新来一遍。她终于明白，笑着学了你的动作，差点碰到桌边，赶紧扶住椅背。',2,{social:1,art:2},'team')
  ],2,'family','蒙台梭利教育法·如何授课');
  day('第十幕 · 书包留着空处','从河桥走向学校','清晨，爸爸出车前陪你认一遍去学校的路。过了河桥，还要在小店前拐弯。回家时，妈妈正在核对开学那周的班表，外婆说，加班那天由她接。桌上放着蓝饼盒、书包和一本小册子，爸爸搬了把椅子坐到你旁边。',[
    option('把家里的发现放进去','你把自己的记录放进册子。爸爸替你写上日期，你再把它收进书包。蓝饼盒还留在家里，外婆说，放学回来再一起打开。',1,{mind:1,skill:2},'science'),
    option('画一画回家的路','你画河桥、车站和小店，在学校与家之间连了一条弯线。爸爸指给你看该在哪里转弯，妈妈也凑过来看。地图折起来，刚好放进书包的小口袋。',0,{art:1,nerve:2},'arts'),
    option('告诉爸爸我有点担心','爸爸听完，和妈妈一起把接送的人告诉你。你又问了一遍，他们就再说一遍。外婆拍了拍身边的凳子，留了个地方给你坐。',2,{family:2,social:1},'self')
  ],1,'family','朝花夕拾·从百草园到三味书屋');

  const copy=value=>JSON.parse(JSON.stringify(value));
  function history(values){
    if(!Array.isArray(values))throw new TypeError('童年经历需要按回合排列');
    if(values.length>10)throw new RangeError('童年经历最多十回合');
    return values.map((v,i)=>{
      if(!Number.isInteger(v)||v<0||v>=scenes[i].choices.length)throw new RangeError('这一回合没有这种童年回应');
      return v;
    });
  }
  function shift(person,fallback,title){
    const overtime=Number.isInteger(person?.overtime)&&person.overtime>=0&&person.overtime<=7?person.overtime:fallback;
    return {onDuty:person?.onDuty!==false,late:person?.onDuty!==false&&person?.late===true,overtime,title:typeof person?.title==='string'&&person.title.trim()?person.title.trim():title};
  }
  const weekly=n=>n?'通常每周有'+n+'晚加班':'通常每周没有固定加班';
  // 只替换当幕直接陪伴者，已经发生的回忆仍保留原来的那个人。
  function accompany(s,from,id){
    const who=['妈妈','爸爸','外婆'][id];
    const pronoun=from==='爸爸'&&id!==1?['他','她']:from!=='爸爸'&&id===1?['她','他']:null;
    const rewrite=text=>{
      const renamed=text.replaceAll(from,who);
      return pronoun?renamed.replaceAll(pronoun[0],pronoun[1]):renamed;
    };
    s.lead=id;s.text=rewrite(s.text);
    s.choices=s.choices.map(c=>[rewrite(c[0]),rewrite(c[1]),c[2],c[3],c[4]]);
  }
  function scene(round,priorIndexes=[],context={}){
    if(!Number.isInteger(round)||round<1||round>10)throw new RangeError('童年片段为第 1 至 10 回合');
    const h=history(priorIndexes);
    if(h.length>=round)throw new RangeError('请只传入这一回合以前的经历');
    const s=copy(scenes[round-1]);
    const m=shift(context?.mother,1,'邮局投递员'),f=shift(context?.father,2,'公交司机');
    const available=m.late?(f.late?2:1):0;
    s.schedule={motherLate:m.late,fatherLate:f.late,motherOnDuty:m.onDuty,fatherOnDuty:f.onDuty,motherOvertime:m.overtime,fatherOvertime:f.overtime};
    if(round===1){
      s.text='你的家在青溪镇，河桥边的车站后面。妈妈林清禾，29岁，是'+m.title+'。爸爸陈明远，32岁，是'+f.title+'。外婆周兰芝，59岁，是退休的糕点师，搬来一起照料你。你出生后的几个月里，妈妈先休了产假，才恢复投递。';
      s.text+=(m.onDuty?'这天清晨，妈妈出门前把你抱近。':'这天妈妈轮休，清晨便把你抱到窗边。')+(f.onDuty?'爸爸收好车钥匙，外婆去厨房看粥。':'爸爸今天不用出车，便到厨房给外婆搭把手。')+'妈妈叫着你的名字。车声在窗外，她的声音贴着你的脸。';
      if(m.late||f.late)s.text+='晚上'+(m.late&&f.late?'爸妈都要晚归，外婆已接过照料的安排。':m.late?'妈妈晚归，由外婆和爸爸接着陪你。':'爸爸晚归，由妈妈和外婆陪你。');
    }
    if(round===2){
      s.text=s.text.replace('通常每周有1晚要加班',weekly(m.overtime));
      if(!m.overtime)s.text='黄昏，妈妈把邮局的投递包挂在门后。她平时没有固定加班，临时有事晚归时，会先托外婆照料你。今天她按时回来，把布兔放到软垫上。兔耳朵一浅一深，是外婆用旧衣料缝的。';
      if(m.late){
        accompany(s,'妈妈',2);
        s.text='黄昏，妈妈还在邮局忙。她'+weekly(m.overtime)+'，今天也要晚归，便托外婆先哄你。外婆把自己缝的布兔放在软垫上，耳朵一浅一深。门边留着一盏小灯。';
        s.choices[0][1]='你伸了几次手，终于捏住浅色的耳朵。外婆扶着你的背，让你自己把兔子拉过来。另一块布原是妈妈裙子的口袋，晚归的妈妈还不知道你已经抓住了它。';
        s.choices[1][1]='你看兔子，又抬头看外婆。她把兔子转过脸，嘴里应着你。后来妈妈进门，外婆说起刚才的事，妈妈放下投递包，先来看看你。';
      }
      if(!m.onDuty){
        s.text='妈妈今天轮休。她'+weekly(m.overtime)+'，碰到晚班便托外婆照料你，门边的小灯也是那时留下的。此刻她坐在软垫旁，把外婆缝的布兔递近。耳朵一浅一深，你抬起手。';
        s.choices[1][1]='你看兔子，又看妈妈。她顺着你的目光，把兔子转过脸来。你笑了，她也笑了。今天她不用急着背起门后的投递包。';
      }
      if(h[0]===1)s.text+='你刚睡醒，身上还暖着，眼睛跟着那只耳朵转。';
    }
    if(round===3){
      s.text=s.text.replace('通常每周有2晚加班',weekly(f.overtime));
      if(!f.overtime)s.text='爸爸平时没有固定加班。今天收车回来，他把钥匙放得远远的，坐到垫子边陪你。布兔从膝上滑下去，耳朵露在脚边，他伸出胳膊等你。';
      if(f.late)s.text='爸爸'+weekly(f.overtime)+'，今天又要开晚班。清晨出车以前，他先在垫子边陪你，把钥匙放得远远的。布兔从你膝上滑下去，耳朵露在脚边，他伸出胳膊等你。';
      if(!f.onDuty)s.text='爸爸今天轮休。他'+weekly(f.overtime)+'，赶上晚班时，常常回家只看见睡着的你。今天钥匙留在门边，他坐到垫子上陪你。布兔从膝上滑下，耳朵露在脚边。爸爸伸出胳膊等你。';
      if(h.length>=2)s.text+=h[1]===0?'那块浅色布，你已经亲手抓住过了。':'你认出了转过脸的布兔，又抬眼看看爸爸。';
      if(f.late)s.choices[2][1]='你扶着爸爸慢慢坐下，摸到裤脚旁的兔耳朵。窗外响起车声，他看了眼钟，又陪你把兔子抱稳。出门前，他先把你交到外婆怀里。';
    }
    if(round===4){
      if(f.late){
        accompany(s,'爸爸',m.late?2:0);
        if(m.late){
          s.text='晚饭时，妈妈还在邮局，爸爸也要开晚班。外婆先盛出你们两人的粥，再把爸妈的饭留好。粥晾温了，你的小勺却总在半路漏下去。她把碗扶稳，坐在旁边陪你。';
          s.choices[0][1]='你只舀了小小一点，终于送到嘴边。外婆等你咽下，才擦掉桌上的粥。她的那碗也不烫了，便和你一口一口慢慢吃。';
        }else s.text='晚饭时，爸爸还在开晚班，妈妈投完信回来了。她洗好手坐在你旁边，外婆端来晾温的粥。你想自己吃，粥却总在半路掉下去，妈妈把碗扶稳。';
      }
      if(f.late&&!m.onDuty)s.text='爸爸今晚还要开晚班，妈妈今天轮休，在家陪你吃饭。外婆端来晾温的粥。你想自己吃，小勺却总在半路漏掉，妈妈把碗扶稳。';
      if(h[2]===1)s.text+='你像找布兔时那样伸出手，想请人帮这一小下。';
    }
    if(round===5){
      if(m.late){
        accompany(s,'妈妈',available);
        s.text=(f.late?'爸妈今天都要晚归，外婆陪你出门走走。':'妈妈要晚归，爸爸收车以后，接过了陪你出门的事。')+'旧布袋放在小凳边，里面装着水。左鞋穿好了，右鞋还卡着后跟。河桥那边亮起一盏灯，陪你的人在门口坐下来。';
      }
      if(!m.onDuty)s.text='妈妈今天轮休，傍晚陪你到河桥散步。旧布袋里装着水，放在门边的小凳旁。你穿好左鞋，右鞋却卡着后跟。妈妈坐下来，先陪你把鞋穿好。';
      else if(m.late&&!f.onDuty)s.text='妈妈今天要晚归，爸爸轮休在家，便陪你到河桥走走。旧布袋放在小凳旁，里面装着水。你穿好左鞋，右鞋却卡着后跟。爸爸坐到门边，等你慢慢试。';
      if(h.length>=4)s.text+=[
        '上次握小勺时，你也这样试了好几回。',
        ['妈妈','爸爸','外婆'][s.lead]+'先问你，要帮哪一下。',
        ['妈妈','爸爸','外婆'][s.lead]+'先等着，知道你有时想看一看。'
      ][h[3]];
    }
    if(round===6){
      s.text+=(m.late&&f.late?'今天爸妈都加班，外婆把饼留了一份，等他们回家再吃。':m.late?'今天妈妈要加班，外婆留出给她的那份饼，请爸爸别一口气吃完。':f.late?'今天爸爸要开晚班，外婆把给他的饼另放在小碟里。':'今天爸妈都没有晚班，蓝饼盒先放着，等晚饭后大家一起尝。');
    }
    if(round===7){
      if(f.late){
        const id=m.late?2:0;accompany(s,'爸爸',id);
        s.text=(m.late?'雨停时，爸妈都还没收工。外婆拿上布袋，先陪你去桥边公园。':'雨停时，妈妈投完信回到家。爸爸还要开晚班，她拿上布袋，陪你去桥边公园。')+'叶尖在滴水，一队蚂蚁绕过水洼。你蹲下来，陪你的人把布袋放到长凳上。';
        if(id===2){
          s.choices[0][1]='你看着黑点绕过水洼，一个接着一个钻进草根。外婆在旁边等着，问你它们是不是在回家。回去以后，你还想讲给爸妈听。';
          s.choices[1][1]='你取出纸和蜡笔，外婆压住被风吹起的纸。一个卷曲的弯，里面还有一滴雨。你说要留着，等爸爸收车回来给他看。';
        }
      }
      if(!f.onDuty)s.text='爸爸今天轮休，雨一停，就拿上旧布袋陪你去桥边公园。叶尖在滴水，一队蚂蚁绕过浅浅的水洼。你蹲下来，爸爸把袋子放到长凳上，也跟着看。';
      else if(f.late&&!m.onDuty)s.text='妈妈今天轮休，爸爸却要开晚班。雨一停，她就拿上布袋，陪你去桥边公园。你蹲在水洼旁，看蚂蚁从叶尖的水滴下面绕过去，妈妈也跟着看。';
      if(h.length>=6)s.text+=[
        '纸和蜡笔装在旧布袋里，袋角是你挑的蓝补丁。',
        '纸和蜡笔装在旧布袋里，袋角那块浅色补丁是新的。',
        '旧布袋里装着纸和蜡笔，你记得这里以前装过妈妈的本子。'
      ][h[5]];
    }
    if(round===8&&m.late){
      accompany(s,'妈妈',available);
      s.text=(f.late?'爸妈都要晚归，外婆带你在院子里坐坐。':'妈妈要晚归，爸爸收车回家，接过了陪你在院子里玩的事。')+'一个比你小的孩子伸手想拿布兔，你把它往怀里收了收。'+['妈妈','爸爸','外婆'][s.lead]+'在旁边等你开口。蓝饼盒搁在家里的餐桌上，今天的饼已经凉好了。';
    }
    if(round===8&&!m.onDuty)s.text='妈妈今天轮休，下午陪你到院子里玩。一个比你小的孩子伸手要拿布兔，你把它往怀里收了收。妈妈蹲下来等你开口。楼上的窗开着，外婆正把芝麻饼收进蓝盒里。';
    else if(round===8&&m.late&&!f.onDuty)s.text='妈妈今天晚归，爸爸轮休，陪你在院子里玩。一个更小的孩子伸手要拿布兔，你把它往怀里收了收。爸爸在旁边等你开口。家里的蓝饼盒已经收好，窗还开着。';
    if(round===8&&h[2]===1)s.choices[0][1]+='你记得，自己找不到它时，爸爸也曾把它放回你怀里。';
    if(round===9){
      if(h.length>=7){
        const subjects=['蚂蚁爬过草根','叶尖藏着雨滴','小路上的水洼'];
        s.text='外婆擦净桌子，摊开图画书，里面有一页画着'+subjects[h[6]]+'。你说起上回散步的发现，她把蓝饼盒往里挪，为你的胳膊腾出地方，书也停在那一页。';
        if(h[6]===1)s.choices[1][1]='你拿来压在旧布袋里的卷叶子图，又添了一滴雨。外婆把你的画和书并排放好。你指着自己的那张，讲起那天纸被风吹得直抖。';
      }
      s.text+=m.late&&f.late?'今晚爸妈都加班，外婆听完，又请你讲了一遍。':m.late?(f.onDuty?'妈妈还没回来，爸爸收车后也搬了把椅子来听。':'妈妈还没回来，轮休的爸爸也从厨房搬了把椅子来听。'):f.late?(m.onDuty?'爸爸还在路上，妈妈把投递包放好，也坐过来听。':'爸爸还在路上，妈妈今天轮休，收好桌上的碗也坐过来听。'):'爸妈这会儿都在家，听见桌边热闹，一起凑过来看。';
    }
    if(round===10){
      if(f.late)s.text='爸爸今天要开晚班，趁清晨还没出车，先陪你认上学的路。过河桥，在小店前拐弯。回到家，他把小册子放到书包旁，妈妈拿着开学那周的班表，外婆说，加班那天由她来接。蓝饼盒安安稳稳地放在桌上。';
      if(!f.onDuty)s.text='爸爸今天轮休，清晨陪你慢慢认一遍去学校的路。过了河桥，在小店前拐弯。回到家，他拿出小册子，妈妈摊开开学那周的班表，外婆说，加班那天由她来接。蓝饼盒旁留出了放书包的位置。';
      if(h.length>=9){
        s.choices[0][1]=h[8]===2?'你把那天演给外婆看的动作又做了一遍，爸爸照着画进小册子，写上日期。你把它收进书包。蓝饼盒留在家里，等你放学回来。':'你把'+['夹着问号的小纸条','压平的那张画'][h[8]]+'放进小册子，爸爸替你写上日期。你自己收好书包，把蓝饼盒旁的空位留给它。';
        if(h[7]===2)s.choices[2][1]+='你记得，说还想抱着布兔的那次，大人也等你把话说完了。';
      }
    }
    return s;
  }
  function keepsake(priorIndexes=[]){
    const h=history(priorIndexes);
    if(h.length<2)return {title:'河桥边的家',text:h.length?'妈妈抱着你，外婆轻轻合上门。河桥边的车声一阵一阵，你的生活刚从这里开始。':'青溪镇河桥边的一扇窗里，家人正为你的到来忙碌。这段记忆还没有展开。'};
    if(h.length<10)return {title:'河桥边的记忆',text:h.length>=6?'外婆的蓝铁饼盒收进了补好的布袋。车声从河桥那边传来，家里总有人先回来陪你。':'布兔的耳朵一浅一深。门边留着一盏小灯，晚归的人放下钥匙和投递包，先来看看你。'};
    const patch=h[5]===0?'外婆布袋上的蓝补丁':h[5]===1?'外婆布袋上的浅色补丁':'外婆讲过装着妈妈本子的旧布袋';
    if(h[9]===0){
      const page=h[8]===0?'一个等着再问的问号':h[8]===2?'爸爸照着你的表演画下的小人':h[6]===1?'你认真画下的叶子与雨滴':'一张由你自己画完的画';
      return {title:'第一页留给了自己',text:'小册子第一页留着'+page+'。'+patch+'、爸爸写下的日期、餐桌上的蓝铁饼盒，都还记得。那天你自己收好书包，知道放学后还能回到这张桌边。'};
    }
    if(h[9]===1)return {title:'一条回家的线',text:'学校、小店、河桥和车站，被你连成一条弯线。'+patch+'还留在记忆里。爸爸陪你认过转弯，家人按班表轮流接送，蓝铁饼盒一直放在家里等你回来。'};
    return {title:'有人等你说完',text:'开学前，你把担心说给爸爸听。妈妈摊开班表，外婆答应加班那天来接。'+(h[7]===2?'那只暂时不愿借出的布兔，也曾好好地留在你的怀里。':'餐桌还给你的书包留着地方，蓝铁饼盒就在旁边。')};
  }
  globalThis.EARLY=scenes.map((_,i)=>scene(i+1));
  globalThis.Childhood=Object.freeze({scene,keepsake});
  if(typeof module!=='undefined'&&module.exports)module.exports={EARLY:globalThis.EARLY,Childhood:globalThis.Childhood};
})();

;
/* 原创教育期场景。前三项始终可选，第四项由对应方向的积累解锁。 */
(() => {
  'use strict';
  const scenes = [];
  const add = (band, kind, title, text, track, choices, at) => {
    const scene = { id: `s${String(scenes.length + 1).padStart(2, '0')}`, band, kind, title, text, track, choices };
    if (at !== undefined) scene.at = at;
    scenes.push(scene);
  };

  add(0, 'school', '课桌上的名字', '新教室里有粉笔和木头的气味。{n}指着靠窗的空位，问你要不要坐过去。你还不知道，怎样开口才算认识一个人。', 'team', [
    ['先说我的名字', '你把名字说得很轻，对方却认真重复了一遍，午休时有人等你同行。', 0, { social: 2, nerve: 1, energy: -1 }, 'team'],
    ['挑一张新课桌', '你选了能看见树梢的位置，独自收好书包，心里有了自己的角落。', 1, { freedom: 2, mood: 1, social: -1 }, 'self'],
    ['先听大家说话', '你记住了几个人的声音，直到放学才递出第一句话，紧张慢慢落地。', 2, { mind: 2, nerve: -1 }, 'science'],
    ['画一张认识地图', '你用小图画记下名字，几个人围过来补充细节，课间转眼就过去了。', 0, { art: 2, social: 1, energy: -1 }, 'arts']
  ], 11);
  add(0, 'school', '一支短铅笔', '桌上只剩一支削短的铅笔，{n}也忘带了文具。练习纸已经发下，你们都想赶在铃响前画完自己的那一页。', 'team', [
    ['轮着写这一页', '你们约定每人写一行，纸上多了等待的空白，也多了互相提醒的声音。', 0, { social: 2, mind: 1, energy: -1 }, 'team'],
    ['先完成我的画', '你攥着铅笔先画完了轮廓，对方没有催促，只把纸悄悄移远了一点。', 1, { art: 2, nerve: 1, social: -2 }, 'arts'],
    ['用手指记下答案', '你在桌面轻轻划出答案，等铅笔空下来再写，错过了最后一道题。', 2, { mind: 2, mood: -1 }, 'self'],
    ['做一张借用小票', '你写下交换的次序和时间，铅笔在几双手间传递，自己的画慢了一点。', 0, { skill: 2, social: 1, energy: -1 }, 'craft']
  ]);
  add(0, 'nature', '玻璃瓶里的雨', '窗外下起小雨，瓶口接住了细碎的水声。{n}说昨天的雨更大，你望着两只高矮不同的瓶子，忽然不太确定。', 'science', [
    ['一起量一量水位', '你们用纸条标出水线，发现瓶子形状会让眼睛判断失准，午休也过去了。', 0, { mind: 3, social: 1, energy: -2 }, 'science'],
    ['坚持自己的猜测', '你凭记忆选了较满的瓶子，争论让你更敢说话，也留下一个没解开的疑问。', 1, { nerve: 2, mind: 1, social: -1 }, 'self'],
    ['听雨直到铃响', '你没有加入争论，只数着雨点敲玻璃的节奏，纸上的记录空了一小块。', 2, { mood: 2, art: 1, mind: -1 }, 'arts'],
    ['换成同样的杯子', '你找到两个相同的杯子重新接雨，别人认同了你的办法，鞋尖却湿透了。', 0, { mind: 3, skill: 1, health: -1 }, 'science']
  ]);
  add(0, 'family', '晚饭前的积木', '一座积木桥差最后两块就能合拢，饭菜已经端上桌。{n}替你扶着歪斜的桥柱，厨房里又传来一次呼唤。', 'craft', [
    ['请大家再等一下', '桥终于站稳，你兴冲冲地招呼大家来看，碗里的汤已经不那么烫了。', 1, { skill: 2, nerve: 1, family: -1 }, 'craft'],
    ['邀请一起收拾', '你们把桥分成几段放好，饭桌上讲起刚才的险情，成品要等明天了。', 0, { family: 2, social: 1, mood: -1 }, 'team'],
    ['留下图样去吃饭', '你匆匆描了桥的样子，安心坐到桌边，却漏画了最得意的那一层。', 2, { family: 2, art: 1, freedom: -1 }, 'arts']
  ]);
  add(0, 'school', '借书卡的空格', '书架下层有一本恐龙图册，旁边是字很少的故事书。{n}晃了晃借书卡，你发现这一次只剩一个可以盖章的空格。', 'science', [
    ['合借厚厚的图册', '你们轮流翻大书，生僻的名字记了几个，原定的课间游戏没有赶上。', 0, { mind: 3, social: 1, energy: -1 }, 'science'],
    ['选没人拿的故事', '你抱走那本薄书，替结尾想了另一种走法，一时找不到人听你讲。', 1, { art: 2, freedom: 1, social: -1 }, 'arts'],
    ['重读熟悉的一本', '熟悉的句子让你放松下来，归还时你才发现自己又绕过了好奇的那排书。', 2, { mood: 2, mind: -1 }, 'self'],
    ['约好交换阅读日', '你把交换时间写进卡背，两个故事都排进了这一周，自由玩耍少了一晚。', 0, { mind: 2, social: 2, freedom: -1 }, 'team']
  ]);
  add(0, 'school', '操场上的界线', '粉笔画出的球场比昨天窄了一点，靠边的人总被判出界。{n}踢来的球停在你脚下，大家等你说这一球算不算。', 'team', [
    ['请大家重新画线', '你们蹲下重画边界，有人嫌耽误比赛，后来几次争执却变得容易说清。', 0, { social: 2, meaning: 1, energy: -1 }, 'team'],
    ['争取算我方得分', '你的声音压过了犹豫，比分板多了一笔，下一球传来时气氛有点僵。', 1, { nerve: 2, mood: 1, social: -2 }, 'self'],
    ['把球轻轻踢回去', '你提议重来这一球，争执停了，自己好不容易得到的机会也重新开始。', 2, { mood: 1, social: 1, nerve: -1 }, 'self'],
    ['试用两种场地大小', '你请大家各踢一小局再定边界，记录很有说服力，放学的队伍已经走远。', 0, { mind: 2, social: 1, energy: -2 }, 'science']
  ]);
  add(0, 'art', '弄脏的蓝颜料', '清水突然变成灰蓝色，你的天空也多了一团暗斑。{n}把用错的画笔放回桌上，周围几个人同时安静了下来。', 'arts', [
    ['把暗斑画成云', '你顺着污点画出一场将至的雨，对方松了口气，原先的晴天留在想象里。', 0, { art: 3, social: 1, mood: -1 }, 'arts'],
    ['要求换一张新纸', '你认真说出自己的不满，得到一张干净的纸，重新铺色花掉了剩下的时间。', 1, { nerve: 2, freedom: 1, energy: -2 }, 'self'],
    ['停笔等它慢慢干', '你把画放到窗边，颜色晕开后没那么刺眼，最后一片天空没有来得及补。', 2, { mood: 2, art: -1 }, 'self'],
    ['拼贴成夜色窗户', '你剪来废纸遮住暗斑，做了一扇亮着灯的窗，手指沾满了胶水和颜料。', 1, { art: 3, skill: 1, energy: -1 }, 'craft']
  ]);
  add(0, 'school', '第一张错题纸', '练习纸上有三个红圈，其中一个圈着你最有把握的答案。{n}的纸折成很小一块，你也想把自己的藏进口袋。', 'science', [
    ['互相讲一道错题', '你们把答案慢慢说出来，发现各自漏看了一句话，脸上的热意渐渐消退。', 0, { mind: 3, social: 1, energy: -1 }, 'science'],
    ['举手问清那个圈', '你站起来追问理由，弄懂了一条新规则，也发现大家都在听你的错误。', 1, { mind: 2, nerve: 2, mood: -1 }, 'self'],
    ['收好明天再看', '你先让自己喘口气，带着那张纸回家，睡前仍记得没弄懂的那个红圈。', 2, { mood: 2, mind: -1 }, 'self']
  ]);
  add(0, 'community', '楼道里的纸箱', '楼道转角堆起几个空纸箱，{n}想把它们拼成小店。可有人推着车经过，纸箱做的门把通道挤得只剩一条缝。', 'craft', [
    ['换个角落开小店', '你们搬到宽敞的墙边重新搭屋顶，路过的人停下来玩，午后的体力也用光了。', 0, { skill: 2, social: 2, energy: -2 }, 'team'],
    ['争取留下最好的箱子', '你护住那只完整的大箱子，别人搭起了另一座小屋，两间店隔得有些远。', 1, { freedom: 2, skill: 1, social: -1 }, 'craft'],
    ['把箱子叠好归位', '你让出通道，在纸箱侧面留下一张招牌，没开成的店成了一个小小约定。', 2, { meaning: 2, mood: -1 }, 'self'],
    ['做一个能折叠的门', '你试着沿折痕连接纸板，需要通行时一收就好，指尖剪得有些酸。', 0, { skill: 3, mind: 1, energy: -1 }, 'craft']
  ]);
  add(0, 'nature', '花盆边的蜗牛', '雨后花盆边出现一只小蜗牛，{n}说它爬得比昨天快。几个同学也蹲下来。它刚伸出的触角又缩回去了。', 'science', [
    ['一起记录它的路线', '你们用石子标出起点，发现它绕开了干燥的地方，裤脚沾上几块泥。', 0, { mind: 2, social: 1, energy: -1 }, 'science'],
    ['为它画一座花园', '你退到一旁画叶子和小路，才画好半片叶子，蜗牛已经爬出了画纸那么远。', 1, { art: 2, meaning: 1, social: -1 }, 'arts'],
    ['让大家退后一点', '人影散开后它继续向前，你站远些看着，没弄清它究竟去了哪一边。', 2, { meaning: 2, mind: -1 }, 'self'],
    ['比较阴影里的速度', '你只在旁边记时，发现环境也会改变速度，午休时困得打了两个哈欠。', 0, { mind: 3, skill: 1, energy: -2 }, 'science']
  ]);
  add(0, 'family', '硬币买什么', '口袋里的几枚硬币只够买一件小东西。{n}停在摊位前，彩色橡皮、纸风车和热乎的小点心都在朝你招手。', 'self', [
    ['合买一份小点心', '你们掰开点心分着吃，手心留下温热的碎屑，口袋里的硬币少了两枚。', 0, { family: 2, mood: 1, money: -2 }, 'team'],
    ['选最喜欢的风车', '你举着风车一路跑，看着颜色转成圆圈，下一次心动需要再攒一阵。', 1, { freedom: 2, mood: 2, money: -2 }, 'arts'],
    ['把硬币带回家', '你把几样东西又看了一遍，硬币仍叮当作响，脚步比来时慢了一点。', 2, { money: 2, mood: -1 }, 'self'],
    ['买纸自己折风车', '你选了便宜的彩纸，折坏两次才让风车转起来，省下的钱补回了一点耐心。', 1, { skill: 3, freedom: 1, energy: -2 }, 'craft']
  ]);
  add(0, 'school', '午休的悄悄话', '午休时有人在后排讲一个听来的秘密，{n}看了你一眼。故事里那个人正趴着睡觉，大家把声音压得越来越低。', 'team', [
    ['提议聊别的故事', '你讲起早晨路边的猫，话题慢慢转开，有人觉得扫兴，熟睡的人没有醒来。', 0, { meaning: 2, social: 1, nerve: -1 }, 'team'],
    ['问消息从哪里来', '你把问题说清楚，传话的人也开始犹豫，安静下来的角落让你有些不自在。', 1, { nerve: 2, mind: 1, mood: -1 }, 'science'],
    ['离开这张桌子', '你去窗边翻书，耳边终于安静，但下午仍不知道该怎样和那几个人开口。', 2, { freedom: 2, social: -1 }, 'self']
  ]);
  add(0, 'school', '纸飞机的远近', '纸飞机比赛快开始了，{n}折的机翼比你的窄。你们都用同样大小的纸，却谁也猜不准哪一架能越过走廊的阴影。', 'craft', [
    ['交换试飞再修改', '两架飞机各摔了一次，你们找到了折角的差别，比赛前的休息没有赶上。', 0, { skill: 2, mind: 2, energy: -1 }, 'craft'],
    ['藏住自己的折法', '你把翅尖又压了一道，独自试出了更远的路线，别人只看到你捂着飞机。', 1, { skill: 3, social: -1 }, 'self'],
    ['保持现在的样子', '你让熟悉的飞机平稳落地，距离不算最远，却少了一次临时改坏的懊恼。', 2, { mood: 2, skill: -1 }, 'self'],
    ['每次只改一个折角', '你把几次落点记在地砖上，找到了影响方向的折角，最后一投已经没有力气。', 1, { mind: 3, skill: 1, energy: -2 }, 'science']
  ]);
  add(0, 'art', '合唱队的空位', '排练时少了一个人，中间留出明显的空位。{n}朝你招手，可你刚在走廊答应了另一场游戏，现在两边都在等。', 'arts', [
    ['补上合唱的空位', '你跟着旁边的人数拍子，第一段有些跑调，操场上的游戏已经换了队伍。', 0, { art: 2, social: 1, freedom: -1 }, 'team'],
    ['提出唱一小段独白', '你争取到一句单独的旋律，排练时手心出汗，听见自己的声音却很新鲜。', 1, { nerve: 2, art: 2, energy: -1 }, 'arts'],
    ['去赴原来的约定', '你向排练的人说明情况，跑向已经等久的伙伴，也留下了对舞台的一点惦记。', 2, { meaning: 2, social: 1, art: -1 }, 'self'],
    ['帮大家分好声部', '你按熟悉的旋律提示入拍，空位不再那么明显，自己练唱的时间少了一些。', 0, { social: 2, art: 2, freedom: -1 }, 'team']
  ]);
  add(0, 'family', '门后的量身高线', '门框上新添了一道身高线，却只比旧线高一点。{n}翻出你小时候的照片，你忽然想证明自己已经能做更多事情。', 'self', [
    ['一起整理旧照片', '你们按时间摆开照片，找到了许多早已忘掉的小事，想玩的游戏拖到了明天。', 0, { family: 3, meaning: 1, freedom: -1 }, 'team'],
    ['申请独自准备书包', '你争取到自己检查书包的机会，第二天漏了橡皮，也记住了负责是什么感觉。', 1, { freedom: 2, skill: 2, mood: -1 }, 'self'],
    ['先练熟一件小事', '你慢慢学会把衣服叠平，没有马上宣布长大，手指的动作却比昨天利落了。', 2, { skill: 2, nerve: -1 }, 'craft']
  ]);
  add(0, 'school', '走失的值日表', '值日表被水浸花了名字，黑板和地面都还没收拾。{n}记得自己昨天扫过，可每个人都觉得今天该轮到别人。', 'team', [
    ['先分工再补表格', '你们各认领一小块区域，教室很快干净，自己离校的时间也推迟了一点。', 0, { social: 3, meaning: 1, energy: -2 }, 'team'],
    ['翻记录确认轮次', '你找来旧记录逐项核对，轮次终于清楚，有人被你的认真弄得不耐烦。', 1, { mind: 2, nerve: 1, social: -1 }, 'science'],
    ['只收好自己的桌子', '你整理了自己的角落便背起书包，路上轻松了一阵，明天还得面对那张表。', 2, { energy: 2, freedom: 1, social: -2 }, 'self'],
    ['做一张可移动名牌表', '你剪出几张小名牌轮流挂上，大家看懂了新办法，晚饭前却有些犯困。', 0, { skill: 3, social: 1, energy: -2 }, 'craft']
  ]);
  add(0, 'nature', '夜空少了一颗星', '院子里的灯亮起来后，刚才那颗星不见了。{n}仍指着原来的方向，你们仰着头，谁也不肯先承认自己记错了。', 'science', [
    ['走到暗处一起找', '换了一个角落后星星又出现了，你们懂得光也会遮住光，回屋时腿有些酸。', 0, { mind: 3, social: 1, energy: -1 }, 'science'],
    ['给那颗星编名字', '你编了一段躲灯的星星故事，几个人笑起来，却忘了最初要找的是哪一颗。', 1, { art: 3, mood: 1, mind: -1 }, 'arts'],
    ['先回屋画下位置', '你把记得的星点画在纸上，脖子终于松下来，空出的那颗仍没有答案。', 2, { art: 2, energy: 1, mind: -1 }, 'self'],
    ['记录灯亮前后变化', '你请人帮忙看准同一处天空，画出两张星点图，睡觉时间也悄悄晚了一点。', 0, { mind: 3, skill: 1, energy: -2 }, 'science']
  ]);
  add(0, 'school', '被换掉的搭档', '小组作业重新抽签，你没能和熟悉的人坐在一起。{n}把材料推到中间，等你挑一份，你却还在看原来那张桌子。', 'team', [
    ['先问新搭档的想法', '你听见一个自己没想到的办法，材料很快铺满桌面，适应新节奏有些费神。', 0, { social: 3, mind: 1, energy: -1 }, 'team'],
    ['争取负责最想做的部分', '你说明自己想搭模型，拿到了材料，也发现剩下的记录工作没人主动认领。', 1, { skill: 2, freedom: 1, social: -1 }, 'craft'],
    ['选择安静的记录工作', '你把几个人的想法写齐，任务完成得平稳，自己的那个点子留在纸页背面。', 2, { mind: 2, nerve: -1 }, 'self']
  ]);
  add(0, 'travel', '第一次看站牌', '短途出行时，站牌上挤着一长串陌生地名。{n}说下一班也能到，路口却有两辆颜色相近的车同时慢了下来。', 'science', [
    ['一起对照路线图', '你们沿着站名一点点核对，确定了方向，眼前的第一辆车已经开走了。', 0, { mind: 2, skill: 2, energy: -1 }, 'science'],
    ['主动询问候车的人', '你鼓起勇气问清站点，得到一句细致的提醒，轮到说谢谢时仍有点结巴。', 1, { nerve: 3, social: 1, energy: -1 }, 'self'],
    ['留在原地等熟悉的车', '你们多等了一班，熟悉的线路让人安心，原定在目的地散步的时间短了一些。', 2, { mood: 2, freedom: -1 }, 'self'],
    ['画出转车的小地图', '你把路线画成几个转角，同行的人一眼就懂，画图时错过了窗边的好座位。', 0, { art: 2, skill: 2, mood: -1 }, 'arts']
  ]);
  add(0, 'art', '班刊上的小诗', '你写的小诗贴上墙后，有人说最后一句读不顺。{n}停在那行字前没有离开，你既想把纸揭走，又想听听哪里不对。', 'arts', [
    ['请大家各读一遍', '几个不同的停顿让你听出了问题，修改后的句子更顺了，午休却少了一半。', 0, { art: 3, social: 1, energy: -1 }, 'arts'],
    ['解释那句特别的意思', '你说出当时想到的画面，有人点头，有人仍不喜欢，你第一次撑住自己的表达。', 1, { nerve: 2, freedom: 2, mood: -1 }, 'self'],
    ['先收进自己的本子', '你把诗留给暂时的自己，心里的紧绷松了些，也少了一次听见别人理解的机会。', 2, { mood: 2, social: -1 }, 'self'],
    ['画一幅配诗的小画', '你让颜色补上说不清的那部分，更多人停下脚步，准备下一课的时间不够了。', 1, { art: 3, meaning: 1, energy: -2 }, 'arts']
  ]);
  add(0, 'school', '满分之外的题', '测验结束后，讲台上多放了一张没有分数的难题纸。{n}拿起又放下，操场的叫喊声正透过窗户一阵阵传来。', 'science', [
    ['邀人各试一种解法', '你们没有完全解出来，却找到了两条不同的路，球赛结束时才跑到操场。', 0, { mind: 3, social: 1, health: -1 }, 'science'],
    ['独自挑战到铃响', '你在草稿上划满箭头，终于推进了一步，抬头时肩膀已经有点僵。', 1, { mind: 3, nerve: 1, energy: -2 }, 'self'],
    ['把题抄好去踢球', '你留下一个周末可以慢慢想的问题，先让身体跑起来，答案暂时还很远。', 2, { health: 2, mood: 1, mind: -1 }, 'self'],
    ['做个实物帮助推想', '几块橡皮变成了题目里的物件，解法忽然清楚，桌面收拾起来却颇费工夫。', 0, { skill: 2, mind: 2, energy: -1 }, 'craft']
  ]);
  add(0, 'family', '生日可以怎么过', '生日快到了，有人想请一屋子客人，有人说在家吃顿饭就好。{n}递来一张空白请柬，第一次认真问你想怎么安排。', 'self', [
    ['请大家带一道拿手菜', '餐桌上多了各式各样的盘子，你记住每道菜的来处，忙到最后才吹蜡烛。', 0, { family: 2, social: 2, energy: -2 }, 'team'],
    ['说出想独处半天', '你先拥有了安静的一段下午，再回到饭桌，几个人还不太懂你的安排。', 1, { freedom: 3, mood: 1, family: -1 }, 'self'],
    ['接受简单的一顿饭', '熟悉的人围着一锅热饭说笑，你觉得安稳，没办成的游戏会仍有一点遗憾。', 2, { family: 2, money: 1, mood: -1 }, 'self']
  ]);
  add(0, 'nature', '种子迟迟没发芽', '窗台上的几个纸杯已经长出绿芽，只有你的杯子仍旧安静。{n}想再浇一点水，你摸着湿润的泥，拿不准该不该等。', 'science', [
    ['一起查找生长条件', '你们比较了光照和泥土，决定先少浇些水，记录过程让午后变得忙碌。', 0, { mind: 3, skill: 1, energy: -1 }, 'science'],
    ['另种一杯做比较', '你把仅剩的种子分成两份，给自己一个新机会，也花掉了攒下的小材料钱。', 1, { mind: 2, nerve: 1, money: -1 }, 'science'],
    ['给它多留几天时间', '你守住原来的照料节奏，学会带着疑问等待，今天的种植记录依旧没有新高度。', 2, { meaning: 2, mood: -1 }, 'self'],
    ['设计一张生长日历', '你画下每一天的泥土颜色和天气，后来终于能看出变化，手工课少做了一件作品。', 0, { art: 2, mind: 2, skill: -1 }, 'arts']
  ]);
  add(0, 'school', '被选中的小队长', '轮到你组织小队活动，三个人想做三种不同的游戏。{n}把记分的小本子递给你，你忽然发现被选中也会有些沉重。', 'team', [
    ['让每人轮流提议', '你们约好按顺序试游戏，几个人都笑了，真正开始比赛的时间晚了一些。', 0, { social: 3, meaning: 1, energy: -1 }, 'team'],
    ['直接定下自己的方案', '队伍很快动起来，你的办法也确实热闹，只是有人从头到尾没有说话。', 1, { nerve: 3, skill: 1, social: -2 }, 'self'],
    ['把组织机会交给别人', '你坦白今天不想带队，坐到熟悉的位置，轻松了一些也有一点不甘心。', 2, { energy: 2, freedom: 1, nerve: -1 }, 'self'],
    ['用纸签排一次公平轮次', '你把争论变成看得见的安排，大家接受了次序，自己却忙得少玩了一轮。', 0, { skill: 2, social: 2, mood: -1 }, 'craft']
  ]);
  add(0, 'community', '旧物交换摊', '院子里摆起旧物交换摊，你带来的拼图少了一角。{n}看中了它，却只能拿出一本边角磨白的书，旁边还有人在等。', 'self', [
    ['说明缺角再交换', '你们都看清了物件的小缺点，仍然决定交换，心爱的拼图从此换了一个书架。', 0, { social: 2, meaning: 2, mood: -1 }, 'team'],
    ['等一个更合意的交换', '你守着摊位继续问，最后找到喜欢的图册，下午聊天的时间花在了讨价还价上。', 1, { money: 2, nerve: 1, energy: -1 }, 'self'],
    ['把拼图带回去补全', '你决定先照顾好旧玩具，摊位空了下来，没换到新书的失落也跟着你回家。', 2, { skill: 2, mood: -1 }, 'craft'],
    ['制作缺角的小纸片', '你现场描出合适的形状，对方愿意多换一本薄册，指尖也染了一点颜色。', 0, { skill: 3, money: 1, energy: -1 }, 'craft']
  ]);
  add(0, 'school', '运动会的慢跑道', '长跑报名还差一个人，{n}把名单停在你面前。你跑得不快，却很喜欢绕过操场最后一弯时迎面吹来的风。', 'self', [
    ['约好一起练到终点', '你们按能说话的速度练习，最后一圈有人陪着，放学后的空闲少了一点。', 0, { health: 3, social: 1, energy: -1 }, 'team'],
    ['报名挑战自己的纪录', '你把目标写在鞋盒盖上，每次多跑几步，想赢过昨天也让腿有些酸。', 1, { health: 2, nerve: 2, energy: -2 }, 'self'],
    ['负责终点递水', '你站在终点记住每张冲来的脸，比赛照样热闹，自己没有踏上那条跑道。', 2, { social: 2, meaning: 1, nerve: -1 }, 'team']
  ]);
  add(0, 'art', '放映前的幕布', '自编小戏就要开演，幕布的一个角忽然滑落。{n}在台边握着第一句台词，台下已经有人催促，你还拿着备用夹子。', 'craft', [
    ['和大家一起补牢幕布', '几双手把布角固定住，开场迟了半分钟，你们进场时却多了一点默契。', 0, { skill: 2, social: 2, energy: -1 }, 'craft'],
    ['走到前面先讲开场', '你临时讲起这出戏的来历，争取了修补时间，原来背熟的句子忘掉一半。', 1, { nerve: 3, art: 1, mood: -1 }, 'arts'],
    ['守住自己的道具位置', '你把需要的物件一件件摆稳，后面的场次顺利衔接，却没能帮上眼前那阵忙。', 2, { skill: 2, social: -1 }, 'self'],
    ['把落下的幕角写进戏', '你临时把幕布当成风里的船帆，几个搭档接住了新台词，演完后累得直笑。', 0, { art: 3, social: 1, energy: -2 }, 'arts']
  ]);
  add(0, 'family', '一次没有兑现的约定', '你等了很久的周末出游临时取消了，餐桌上只剩摊开的地图。{n}想说些安慰的话，你却一点也不想听天气的解释。', 'self', [
    ['一起挑一个补约的日子', '你把失落认真说完，又在日历上圈了一天，等待没有消失，却有了可以商量的形状。', 0, { family: 2, meaning: 1, energy: -1 }, 'team'],
    ['要求今天换个安排', '你争取到一次近处的小出行，心情亮了一些，原本用来买玩具的零钱也花了。', 1, { nerve: 2, mood: 2, money: -1 }, 'self'],
    ['独自把地图折起来', '你给自己留了一段安静的时间，委屈渐渐缓下来，晚饭时的话仍然比平时少。', 2, { mood: 2, family: -1 }, 'self']
  ]);
  add(0, 'school', '兴趣课的两扇门', '同一个下午，实验室和手工教室都开放。{n}站在走廊中间等你，里面一边是冒泡的杯子，一边是散着木香的材料。', 'science', [
    ['约好分头体验再分享', '你们各带回一个新发现，交换起来格外起劲，自己仍错过了另一间教室的现场。', 0, { mind: 2, social: 2, freedom: -1 }, 'team'],
    ['走进最想去的实验室', '你看着气泡一点点升起，问出了积攒的问题，手工作品要留到下次才有。', 1, { mind: 3, nerve: 1, skill: -1 }, 'science'],
    ['留在熟悉的手工桌', '你把木片磨成圆润的形状，熟悉的手感让人踏实，对新实验的疑问还在。', 2, { skill: 3, mood: 1, mind: -1 }, 'craft'],
    ['设计会活动的纸模型', '你把两间教室看到的点子合起来试做，模型摇晃着动了，回家时精力所剩无几。', 1, { skill: 3, art: 2, energy: -2 }, 'craft']
  ]);
  add(0, 'school', '匿名意见的小盒子', '班里放了一个可以匿名投纸条的小盒子。{n}说想提午休太吵的事，你也攥着一张纸，担心有人认出自己的字。', 'team', [
    ['和大家写共同的建议', '你们把具体时间和可行办法写清，纸条被认真读出来，你们也承担起轮流提醒。', 0, { social: 2, meaning: 2, energy: -1 }, 'team'],
    ['署名写下真实感受', '你把名字写在末尾，第一次听见自己的意见被讨论，赞同和反对都让人心跳。', 1, { nerve: 3, freedom: 1, mood: -1 }, 'self'],
    ['先读已有的反馈', '你等了一轮再决定开口，知道了更多人的难处，自己的那张纸仍留在口袋里。', 2, { mind: 2, nerve: -1 }, 'science'],
    ['画出安静角的安排', '你用图示划出午休和交谈的位置，建议更容易理解，画画的自由时间也用掉了。', 0, { art: 2, social: 2, freedom: -1 }, 'arts']
  ]);
  add(0, 'community', '给陌生人的指路图', '社区活动请大家画一张给第一次来访者看的地图。{n}画出了大路，你记得的小路和树荫却都没有出现在纸上。', 'arts', [
    ['补上大家常走的细节', '你们一边回忆一边添画，地图变得像共同住过的地方，手边的点心早已凉了。', 0, { social: 2, art: 2, energy: -1 }, 'team'],
    ['做一张自己的秘密地图', '你标出喜欢的树和转角，展示时有人很惊喜，也有人找不到最直接的入口。', 1, { art: 3, freedom: 1, social: -1 }, 'arts'],
    ['按清楚的大路重新描线', '你把字写大、路线画直，地图很好辨认，那些只属于你的弯路暂时被省略。', 2, { skill: 2, art: -1 }, 'craft']
  ]);
  add(0, 'school', '给未来的自己写信', '毕业活动要把信封存几年，{n}已经写了满满一页。你望着空白纸，突然发现未来可以是很多样子，任何一句都像承诺。', 'self', [
    ['和朋友互写一句祝愿', '信里多了一句来自别人的期待，你觉得未来有人同行，也开始在意能否兑现。', 0, { social: 2, meaning: 2, freedom: -1 }, 'team'],
    ['写下最大胆的愿望', '你把心里那个大愿望落在纸上，折起时有些兴奋，也有一点怕自己会改变。', 1, { nerve: 2, meaning: 2, mood: -1 }, 'self'],
    ['只记录此刻喜欢的事', '你写下今天的天气和常走的小路，信很轻，关于下一步的问题仍然留白。', 2, { mood: 2, art: 1, nerve: -1 }, 'arts'],
    ['为愿望画几条不同的路', '你把可能的转弯也画进信里，未来显得宽了一点，写完时手腕已经发酸。', 1, { mind: 2, freedom: 2, energy: -1 }, 'science']
  ]);
  add(0, 'school', '最后一次整理抽屉', '旧教室的抽屉里翻出纸条、断尺和一枚干叶子。{n}把空盒推到你面前，走廊上已经有人抱着新书向下一层楼走去。', 'self', [
    ['一起分送留下的材料', '能用的东西找到了新主人，你们边整理边讲旧事，放学路上的夕阳已经很低。', 0, { social: 2, meaning: 2, energy: -1 }, 'team'],
    ['挑几件做成长纪念册', '你把小物件贴进本子，它们连成了自己的故事，书包也比预想中沉了一些。', 1, { art: 2, meaning: 2, energy: -1 }, 'arts'],
    ['轻装离开旧教室', '你只带走必需的书，步子一下轻了，走到门口又回头看了一眼空下来的座位。', 2, { freedom: 2, energy: 1, mood: -1 }, 'self']
  ]);

  add(1, 'school', '课表突然变厚', '新课表挤满了陌生科目，原来能一口气写完的作业变成了几摞。{n}邀请你参加午间活动，你还没找到属于自己的节奏。', 'self', [
    ['和伙伴安排互助时间', '你们各自认领擅长的科目，作业有了可以求助的人，午间的自由也少了一块。', 0, { mind: 2, social: 2, freedom: -1 }, 'team'],
    ['优先投入最感兴趣的课', '你把精力放到最想追问的内容里，眼前亮了起来，另一些练习开始有些吃力。', 1, { mind: 3, meaning: 1, energy: -2 }, 'science'],
    ['先守住固定的作息', '你按时停笔和休息，白天慢慢稳住了精神，积下的疑问需要以后再补。', 2, { health: 2, energy: 2, mind: -1 }, 'self'],
    ['画出一周的精力地图', '你找到最清醒和最疲惫的时段，重新安排了任务，试行的几天却格外费神。', 1, { skill: 2, freedom: 2, energy: -1 }, 'science']
  ], 44);
  add(1, 'school', '社团招新的桌子', '走廊两侧摆满招新海报，{n}朝你举起一张报名表。机器人、剧场和社区服务都很有意思，可活动时间偏偏撞在一起。', 'self', [
    ['跟伙伴做一次社区项目', '你们一起认领了小任务，第一次听到课堂外的需要，另一场招新已经收起桌子。', 0, { social: 2, meaning: 2, freedom: -1 }, 'team'],
    ['报名最陌生的社团', '你把名字写进新名单，走进一群还不熟悉的人，兴奋里也掺着一点孤单。', 1, { nerve: 3, skill: 1, mood: -1 }, 'self'],
    ['给自己留一个空下午', '你收好几张传单暂不报名，多了一段能够发呆的时间，聊天时少了共同的话题。', 2, { energy: 2, freedom: 2, social: -1 }, 'self'],
    ['提议两个社团合作展演', '你为技术和舞台找到一个共同题目，几个人愿意试试，接下来的周末也排满了。', 0, { art: 2, social: 2, energy: -2 }, 'arts']
  ]);
  add(1, 'school', '排名贴出以后', '成绩榜前围了一圈人，你在中间找到自己的名字。{n}问你考得怎么样，身后有人已经开始比较下一次谁会超过谁。', 'self', [
    ['聊聊各自卡住的地方', '你们把分数换成具体的问题，找到了能互相帮忙的部分，也花掉一段休息时间。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['设定一个追赶目标', '你把目标写进练习本，做题时多了冲劲，看到别人放松又有些坐不住。', 1, { mind: 3, nerve: 1, mood: -2 }, 'self'],
    ['离开榜单去散步', '操场上的风让数字变得远了一点，你想起最近的其他收获，今天少做了一组练习。', 2, { mood: 2, health: 1, mind: -1 }, 'self'],
    ['按知识点重画进度', '你发现总分遮住了几处真正的进步，下一步清楚了，整理到晚饭时才放下笔。', 1, { mind: 3, meaning: 1, energy: -1 }, 'science']
  ]);
  add(1, 'school', '没有冒泡的实验', '实验预期应该出现气泡，桌上的杯子却始终安静。{n}翻着参考答案，其他小组已经开始清洗器材，记录表只剩最后一栏。', 'science', [
    ['如实记录共同找原因', '你们写下没有发生的现象，发现一个操作差别，补做的过程占去了午休。', 0, { mind: 3, meaning: 1, energy: -2 }, 'science'],
    ['争取一次重新实验', '你说明重做的理由，终于看见变化出现，也承担了重新整理整张实验台的工作。', 1, { nerve: 2, skill: 2, energy: -2 }, 'craft'],
    ['先保留疑问交上记录', '你交出了真实但不完整的结果，心里还惦记着原因，至少今天能按时回家。', 2, { meaning: 2, energy: 1, mood: -1 }, 'self'],
    ['逐项检查变化的条件', '你设计了几个小对照，找到关键差别的瞬间很开心，原定的社团活动错过了。', 0, { mind: 3, skill: 2, social: -1 }, 'science']
  ]);
  add(1, 'community', '群聊里的一张截图', '群聊里传来一张截掉上下文的聊天图片，有人开始取笑图片里的人。{n}私信问你怎么看，你还没见过完整的对话。', 'science', [
    ['邀请大家先补齐上下文', '你把疑问发出来，几个人停下转发，聊天突然慢了下来，也有人觉得你扫兴。', 0, { meaning: 2, mind: 2, social: -1 }, 'science'],
    ['直接表达自己的不认同', '你说出不愿参与取笑的理由，私信里有人支持，公开讨论却让你有些疲惫。', 1, { nerve: 3, meaning: 1, energy: -2 }, 'self'],
    ['关闭通知离开一会儿', '你给自己留出安静的空间，情绪慢慢平稳，稍后需要重新了解大家说到了哪里。', 2, { mood: 2, energy: 1, social: -1 }, 'self']
  ]);
  add(1, 'school', '午餐预算的小账', '午餐窗口新添了很受欢迎的一份套餐，价格也高了一点。{n}已经排进队尾，你摸摸口袋，想起周末还想买一本书。', 'self', [
    ['和伙伴商量便宜的搭配', '你们试出一份同样吃得饱的组合，还交换了几口新口味，只是排队多花了时间。', 0, { money: 2, social: 1, energy: -1 }, 'team'],
    ['这次满足自己的好奇', '你端着新套餐坐下，认真尝了每一种味道，周末买书的计划得往后挪一点。', 1, { mood: 3, freedom: 1, money: -2 }, 'self'],
    ['照旧点熟悉的饭菜', '你稳稳留住了买书的钱，闻着旁边的香味仍有一点遗憾，饭也还是吃得很饱。', 2, { money: 2, mood: -1 }, 'self'],
    ['做一次轻量的周预算', '你把弹性花费也留了空格，计划不再那么紧绷，记账占掉了一点聊天时间。', 1, { skill: 2, money: 2, social: -1 }, 'craft']
  ]);
  add(1, 'school', '小组作业的最后一页', '离展示只剩一天，小组作业最后一页仍是空白。{n}说今晚可能赶不来，几个人的完成程度不同，消息框里一时没有回复。', 'team', [
    ['重新商量能完成的范围', '你们删去一部分内容，把已有的部分接好，展示变得连贯，宏大的设想暂时缩小。', 0, { social: 3, skill: 1, art: -1 }, 'team'],
    ['要求明确各自署名贡献', '你列出已经完成的工作，分工终于说清，气氛也比刚开始时生硬了一点。', 1, { nerve: 2, meaning: 2, social: -1 }, 'self'],
    ['守住自己负责的部分', '你按时交出自己的页面，保住了休息，展示中的断口需要全组一起面对。', 2, { energy: 2, freedom: 1, social: -1 }, 'self'],
    ['搭一个可并行补充的框架', '你把空缺拆成几项小任务，迟到的贡献也能接进来，自己忙到了最后一刻。', 0, { skill: 3, social: 2, energy: -2 }, 'craft']
  ]);
  add(1, 'family', '饭桌上的未来', '饭桌上有人谈起哪条路更稳妥，也有人替你想好了擅长的方向。{n}把话题递给你，你发现自己的想法还没有完整成形。', 'self', [
    ['先听清彼此担心什么', '你们把期待拆成具体顾虑，分歧还在，饭桌上的声音却慢慢低了下来。', 0, { family: 3, mind: 1, energy: -1 }, 'team'],
    ['说出仍在试探的兴趣', '你承认自己的方向尚未确定，也认真讲了喜欢的事情，有人点头，有人继续追问。', 1, { freedom: 3, nerve: 1, family: -1 }, 'self'],
    ['约好以后再谈决定', '你为自己争取了一段思考时间，今晚终于轻松一些，未回答的问题仍等在前面。', 2, { mood: 2, freedom: 1, nerve: -1 }, 'self'],
    ['带着作品说明自己的兴趣', '具体的作品让讨论落到了实处，你被理解了一些，准备材料也耗去一个晚上。', 1, { meaning: 2, family: 2, energy: -1 }, 'craft']
  ]);
  add(1, 'school', '沉默的座位', '最近几次活动，{n}总坐在边缘的位置，没有像以前那样接话。你们并不算最亲近的人，但你留意到对方又收起了一张画。', 'team', [
    ['留出能轻松加入的位置', '你把话题停在大家都能接住的地方，对方终于说了几句，自己的表现少了一点。', 0, { social: 3, meaning: 1, freedom: -1 }, 'team'],
    ['直接问愿不愿聊一聊', '你小心地问了一句，对方说出了愿意分享的部分，你们没有急着找一个结论。', 1, { nerve: 2, social: 2, energy: -1 }, 'self'],
    ['尊重安静并留下邀请', '你没有追问，只说下次仍欢迎一起参加，距离保持着，也多了一条可以回来的路。', 2, { meaning: 2, social: 1, nerve: -1 }, 'self']
  ]);
  add(1, 'school', '辩论里的反方', '抽签让你站到并不赞同的一方，{n}已经开始收集材料。你既想说服别人，也担心一场争论最后只剩声音的大小。', 'science', [
    ['一起找最难回答的反例', '你们把自己的论点反复拆开，理解比立场更复杂，准备到很晚才合上资料。', 0, { mind: 3, social: 1, energy: -2 }, 'science'],
    ['争取最关键的发言位', '你练了几次简短有力的开场，站上台时气势足了，留给搭档的时间却有些紧。', 1, { nerve: 3, skill: 1, social: -1 }, 'self'],
    ['担任安静的资料核对员', '你把几个容易误用的例子删去，论证更稳了一点，自己少了一次公开表达的机会。', 2, { mind: 2, meaning: 1, nerve: -1 }, 'science'],
    ['把分歧画成条件清单', '你让双方看见各自成立的前提，讨论少了空转，台下仍有人更喜欢响亮的口号。', 0, { mind: 3, meaning: 1, mood: -1 }, 'science']
  ]);
  add(1, 'school', '唯一的练习场地', '球场维修后只剩半片可以使用，{n}所在的小队也想练习。两份时间表叠在一起，你们准备了很久的活动都不愿延期。', 'team', [
    ['协商交替使用的时段', '你们把练习切成两段，各自让出一点时间，等候时有了意外的交流。', 0, { social: 3, health: 1, energy: -1 }, 'team'],
    ['争取保留原定时段', '你拿出预约记录说明理由，守住了完整练习，另一队离开时脸色不太轻松。', 1, { nerve: 2, health: 2, social: -1 }, 'self'],
    ['换成附近的体能训练', '你带着自己的计划绕到跑道，照样出了汗，原来想练的配合只能等下次。', 2, { health: 2, freedom: 1, skill: -1 }, 'self'],
    ['设计双方都能参加的练习', '你找到了可以共用场地的环节，大家边练边认识，组织细节让你有些疲惫。', 0, { social: 3, skill: 1, energy: -2 }, 'team']
  ]);
  add(1, 'art', '海报上的署名', '活动海报用了你画的小图，却把名字写漏了。{n}发现后问你要不要提出，打印好的海报已经贴上楼梯转角的墙。', 'arts', [
    ['请大家一起补上贡献名单', '你把每个人的工作也列进去，名单终于完整，修改和重贴花掉了一个课间。', 0, { meaning: 2, social: 2, energy: -1 }, 'team'],
    ['清楚提出补上自己的名字', '你说明自己希望被署名，对方接受了，第一次争取创作认可仍让你手心发热。', 1, { nerve: 3, freedom: 1, mood: -1 }, 'self'],
    ['保存原稿以后再沟通', '你把过程稿好好收起，今天的气氛保持平稳，经过海报时仍会停顿一下。', 2, { skill: 2, mood: -1 }, 'arts'],
    ['给海报加一页制作故事', '你用小漫画讲了作品的来历，贡献被更多人看见，自己的下一幅画却延后了。', 0, { art: 3, meaning: 1, freedom: -1 }, 'arts']
  ]);
  add(1, 'family', '抽屉需要一把钥匙', '你的日记被随手翻开了，里面夹着还没准备给别人看的想法。{n}想缓和气氛，你却第一次认真考虑房间里的界限。', 'self', [
    ['约定互相尊重的边界', '你说明哪些内容想自己保留，也听见对方的担心，谈话很长，关系却清楚了一些。', 0, { family: 2, freedom: 2, energy: -1 }, 'team'],
    ['明确要求今后先询问', '你把请求说得坚定，得到了一个答复，接下来几顿饭还有一点不自然的安静。', 1, { freedom: 3, nerve: 1, family: -1 }, 'self'],
    ['先换个地方保存日记', '你暂时守住了私密空间，心里松了一些，原来那场没说开的谈话仍在等待。', 2, { freedom: 2, mood: 1, family: -1 }, 'self']
  ]);
  add(1, 'community', '职业体验的一下午', '社区请来不同职业的人讲一段普通工作日。{n}拿着提问卡，你发现最想知道的并不是职位名字，而是他们一天怎么度过。', 'science', [
    ['和伙伴分头采访再交流', '你们拼出几种截然不同的日常，未来的图景丰富了，休息时间也在整理中溜走。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['追问工作里最难的一刻', '你得到一个没写在宣传页上的回答，许多想象变得具体，也少了一点轻松的憧憬。', 1, { mind: 3, nerve: 1, mood: -1 }, 'science'],
    ['安静旁听自己喜欢的一场', '你记下几件有趣的小事，没有急着选方向，提问卡到最后仍留着空白。', 2, { meaning: 2, energy: 1, nerve: -1 }, 'self'],
    ['把访谈做成声音小作品', '你整理出几个真实的工作片段，听众开始认真讨论，剪辑占用了周末的一下午。', 0, { art: 3, skill: 1, freedom: -1 }, 'arts']
  ]);
  add(1, 'school', '夹在书中的便笺', '借来的旧书里夹着一张推导到一半的便笺，最后写着一个问号。{n}认出那是很久以前的借阅者留下的笔迹，你很想接着算。', 'science', [
    ['邀人一起续上未完的问题', '你们沿着纸上的线索推想，没找到主人，却找到新的讨论伙伴，夜色也深了一点。', 0, { mind: 3, social: 1, energy: -1 }, 'science'],
    ['写一份属于自己的解法', '你绕开原来的思路试了另一条路，算到关键处很兴奋，手头的例行任务积下一点。', 1, { mind: 3, freedom: 1, skill: -1 }, 'self'],
    ['把便笺原样交给管理员', '纸条有了妥善的去处，你少了一段追问，心里却留下一个值得再借书的理由。', 2, { meaning: 2, mind: -1 }, 'self']
  ]);
  add(1, 'nature', '河边的观察记录', '实践课让大家记录河岸变化，{n}拍到一处颜色异常的水面。你们想做一张醒目的海报，但现有记录还解释不了原因。', 'science', [
    ['分工补拍不同时间的河岸', '你们发现光线会改变照片颜色，报告多了限定说明，来回走动也耗费不少体力。', 0, { mind: 3, meaning: 1, energy: -2 }, 'science'],
    ['争取增加一次实地观察', '你提出重返河边的计划，队伍看见了更多细节，原来准备海报的时间更紧了。', 1, { nerve: 2, mind: 2, art: -1 }, 'self'],
    ['只展示已经确认的部分', '你们保留疑问，把能看见的变化写清，海报不那么惊人，却可以放心回答提问。', 2, { meaning: 3, art: -1 }, 'self'],
    ['画出观察和猜测的两层图', '你把事实与待解的问题排在一起，观众愿意补充线索，制图让你少休息了一晚。', 0, { art: 2, mind: 2, energy: -1 }, 'arts']
  ]);
  add(1, 'school', '突然换来的座位', '重新排座位后，你与熟悉的伙伴隔开了几排。{n}整理着旁边的书本，旧位置那边的笑声传来，你还不习惯现在的视角。', 'team', [
    ['和新邻座交换学习习惯', '你们发现各自喜欢不同的安静方式，桌面慢慢变得顺手，也花了些精力磨合。', 0, { social: 3, skill: 1, energy: -1 }, 'team'],
    ['争取适合自己的座位条件', '你认真说明看黑板和听课的需要，安排得到调整，也承担了把理由公开讲清的紧张。', 1, { nerve: 2, mind: 2, mood: -1 }, 'self'],
    ['先给自己一周适应时间', '你不急着评价新位置，慢慢认出窗外的景色，和老伙伴的闲聊暂时变少了。', 2, { mood: 2, social: -1 }, 'self']
  ]);
  add(1, 'school', '板书上的一个疑点', '你发现板书推到最后一步时似乎少了一个条件，{n}也在皱眉。课快结束了，举手可能让全班再多听一遍这个问题。', 'science', [
    ['先与身边的人核对思路', '你们确认疑问后一起提出，课堂补上了关键条件，也挤掉了原本的整理时间。', 0, { mind: 3, social: 1, energy: -1 }, 'team'],
    ['举手说明发现的缺口', '你把疑点讲得很具体，得到一次认真回应，站起来的那几秒依然让心跳加快。', 1, { mind: 2, nerve: 3, mood: -1 }, 'science'],
    ['记下问题留到课后询问', '你避开了全班的视线，也等到更细致的解释，课间能自由走动的时间少了一段。', 2, { mind: 2, energy: -1 }, 'self'],
    ['用一个小反例检验结论', '你找到能说明缺失条件的例子，讨论一下清楚了，准备下一课的书还摊在桌底。', 1, { mind: 3, skill: 1, energy: -1 }, 'science']
  ]);
  add(1, 'community', '刷不完的小屏幕', '原本只想看一段短片，抬头时窗外已经暗了。{n}发来的活动邀请还没回复，屏幕却又推荐了一条刚好戳中兴趣的内容。', 'self', [
    ['和朋友约定线下见面', '你们在附近走了一圈，聊起屏幕外的新鲜事，没看完的内容也渐渐不急着看了。', 0, { health: 2, social: 2, energy: -1 }, 'team'],
    ['把兴趣变成自己的作品', '你关掉推荐页开始动手，做出的东西还很粗糙，却终于留下了属于自己的痕迹。', 1, { art: 3, skill: 1, energy: -2 }, 'arts'],
    ['设好时间先休息眼睛', '你把手机放远，房间忽然安静下来，一些即时回复因此晚了半拍。', 2, { energy: 3, mood: 1, social: -1 }, 'self']
  ]);
  add(1, 'school', '比赛报名的费用', '你感兴趣的比赛需要一笔材料费，{n}已经找好组员。手边的钱只能支持一个方案，而报名表上明天就要填下决定。', 'craft', [
    ['合用材料参加团队项目', '你们把成本分摊到能承担的范围，方案比原来朴素，准备过程却多了很多交流。', 0, { skill: 2, social: 2, money: -1 }, 'team'],
    ['投入积蓄做个人作品', '你获得了完整的创作空间，终于能试自己的想法，钱袋也明显轻了下来。', 1, { art: 3, freedom: 1, money: -3 }, 'arts'],
    ['这次做观众记录经验', '你保住了积蓄，认真看完别人怎样展示，也得消化错过这次尝试的小小遗憾。', 2, { money: 2, mind: 1, mood: -1 }, 'self'],
    ['用回收材料改造原方案', '你找到更便宜的结构，作品还保留核心功能，多出来的制作时间让人有些疲惫。', 1, { skill: 3, money: 1, energy: -2 }, 'craft']
  ]);
  add(1, 'school', '选课表上的斜线', '选课表里两门喜欢的课不能同时勾选，{n}说大家都在选更容易得分的一门。你拿着笔，想起自己曾为另一个问题着迷。', 'self', [
    ['找不同选择的人聊一轮', '你听见几种真实的课堂体验，决定更清楚了一点，填表前的休息也用完了。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['选择最想追问的方向', '你把勾画在真正好奇的那一格，未来的课表令人期待，也意味着离开熟悉的伙伴。', 1, { meaning: 3, freedom: 1, social: -1 }, 'self'],
    ['选择能稳住节奏的一门', '你给当前的生活留下一点余量，那门更陌生的课则变成以后可以再看的书单。', 2, { energy: 2, mood: 1, nerve: -1 }, 'self'],
    ['为另一门建立自学小组', '你让未选的兴趣也有了固定位置，几个人愿意加入，原本空白的周末又满起来。', 0, { mind: 3, social: 1, freedom: -2 }, 'science']
  ]);
  add(1, 'family', '家里需要一双手', '家里临时有事，你被拜托分担几天日常杂务。{n}还在等你确认周末活动，书桌上的练习册也刚翻到最难的一章。', 'team', [
    ['把家务和学习一起排好', '你与家人重新分配时段，事情终于有条理，留给自己随意安排的时间还是少了。', 0, { family: 3, skill: 1, freedom: -1 }, 'team'],
    ['提出自己能承担的上限', '你说清必须保留的学习时间，得到了部分理解，刚开始的谈话仍有些磕绊。', 1, { freedom: 2, nerve: 2, family: -1 }, 'self'],
    ['先接下最熟悉的家务', '你从会做的事情开始，把一天安稳接过去，练习册后面的疑问暂时没有推进。', 2, { family: 2, skill: 1, mind: -1 }, 'craft']
  ]);
  add(1, 'school', '模拟考前的夜晚', '书页越翻越多，你却开始看不进同一行字。{n}发来一份整理好的提纲，附上一句也有点紧张，窗外已经很安静了。', 'self', [
    ['互讲三个最不确定的问题', '你们各自补上几个漏洞，也听见彼此的紧张，通话结束时比计划晚了一点。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['集中突破一处关键难点', '你把目标缩成一个明确问题，终于想通时很有成就感，睡前的余裕也用尽了。', 1, { mind: 3, nerve: 1, energy: -2 }, 'science'],
    ['合上书为明天留精力', '你整理好文具按时休息，醒来时头脑清楚一些，仍有一道题没有来得及弄懂。', 2, { energy: 3, health: 1, mind: -1 }, 'self'],
    ['用一张图连接知识点', '散乱的提纲在纸上连成几条线，复习方向清晰了，绘图让手腕有些酸。', 1, { mind: 3, art: 1, energy: -1 }, 'arts']
  ]);
  add(1, 'travel', '营地里的分工', '实践营地要在天黑前搭好公共休息区，{n}正在清点材料。有人喜欢指挥，有人只想赶快休息，风把桌上的图纸吹乱了。', 'craft', [
    ['组织大家认领明确任务', '你们把大工程拆成几件小事，休息区按时成形，自己的背包却最后才安顿好。', 0, { skill: 2, social: 3, energy: -2 }, 'team'],
    ['承担最想尝试的结构搭建', '你第一次把图纸变成能站稳的东西，肩膀累得发酸，也需要别人补上收尾。', 1, { skill: 3, nerve: 1, social: -1 }, 'craft'],
    ['负责物料与休息时段', '你守好那些容易被漏掉的小事，营地运转更顺了，却没参与最显眼的搭建。', 2, { meaning: 2, skill: 1, nerve: -1 }, 'self'],
    ['先做一个小模型试承重', '你及时发现连接处的弱点，大家少返了一次工，模型试验也耗掉不少精力。', 0, { mind: 2, skill: 3, energy: -2 }, 'science']
  ]);
  add(1, 'school', '迟到的朋友', '约好的合作练习已经开始，{n}却迟迟没来。你收到一句简短的抱歉，没有原因，其他人开始问是不是还要继续等。', 'team', [
    ['先留一个能接上的任务', '你让现有的人先动起来，也给迟到的人留了入口，协调让自己的进度慢了一点。', 0, { social: 3, skill: 1, energy: -1 }, 'team'],
    ['提出今后明确迟到规则', '你说清等待带来的影响，大家定下新的安排，当事人回来时仍需要一次单独谈话。', 1, { nerve: 2, meaning: 2, social: -1 }, 'self'],
    ['按原计划完成自己的部分', '你没有继续停在等待里，练习顺利做完，对方的原因还需要另找时间了解。', 2, { skill: 2, freedom: 1, social: -1 }, 'self']
  ]);
  add(1, 'art', '与众不同的毕业照', '毕业照拍摄前，大家想统一一个姿势，{n}却提议让每个人带一件自己的物品。你看着手中的旧本子，觉得这个想法有些动人。', 'arts', [
    ['帮大家商量共同的画面', '你们让不同物品出现在同一张照片里，画面有些拥挤，回看时却认得每个人。', 0, { social: 2, art: 2, energy: -1 }, 'team'],
    ['坚持留下自己的小物件', '你把旧本子带进镜头，照片里多了一点自己的故事，也承受了几句不解的打趣。', 1, { freedom: 3, meaning: 1, mood: -1 }, 'self'],
    ['先拍统一版本再留个人照', '你照顾了集体安排，也保留一张安静的个人纪念，拍摄时间比想象中长了不少。', 2, { meaning: 2, art: 1, energy: -1 }, 'arts'],
    ['设计一面物件拼成的背景', '你把每个人的小物件画成共同背景，镜头里的记忆更完整，准备工作累坏了手。', 0, { art: 3, social: 1, energy: -2 }, 'arts']
  ]);
  add(1, 'school', '答案来得太容易', '有人发来一份看起来能直接交的作业答案，{n}说今晚的任务实在太多。你翻了一遍，发现其中有几步自己还没理解。', 'science', [
    ['提议只交换思路与提示', '你们把现成答案改成几个问题，进度慢了一些，最后却能说清楚自己写的每一步。', 0, { mind: 3, social: 1, energy: -2 }, 'team'],
    ['独立做完再核对差异', '你花时间走了一遍自己的路线，发现答案也有疏漏，剩下的娱乐时间几乎用光。', 1, { mind: 3, meaning: 1, energy: -2 }, 'science'],
    ['按能理解的范围完成', '你交出较少但确实理解的内容，给今天留了一点余地，也需要补上未完成的部分。', 2, { meaning: 2, energy: 1, mood: -1 }, 'self']
  ]);
  add(1, 'community', '活动后的空椅子', '组织了几周的分享会，实际到场的人不到预想的一半。{n}默默收起多出的杯子，你望着空椅子，怀疑准备是否值得。', 'team', [
    ['认真听完到场者的反馈', '几个人说出了真正记住的片段，空椅子没那么刺眼，收场之后仍聊了很久。', 0, { meaning: 3, social: 1, energy: -1 }, 'team'],
    ['争取下一次换一种宣传', '你把失落转成新的尝试，列出能改进的地方，也给未来添了一份额外任务。', 1, { nerve: 2, skill: 2, freedom: -1 }, 'self'],
    ['先休息再评价这次经历', '你承认自己需要缓一缓，疲惫慢慢散开，许多现场感受也没能立即记下。', 2, { energy: 3, mood: 1, skill: -1 }, 'self'],
    ['把小规模交流保留成形式', '你发现少人数更适合深入交谈，下一次目标改变了，原来的热闹想象也得放下。', 0, { mind: 2, meaning: 2, mood: -1 }, 'science']
  ]);
  add(1, 'school', '最后一场班会', '最后一场班会没有指定发言顺序，{n}把话筒放在桌子中央。几个人已经说完感谢，你心里却既有感激，也有未解的小疙瘩。', 'self', [
    ['讲一个一起走过的具体瞬间', '你说起那件很小的往事，几个人同时笑了，原本想解释的复杂情绪暂时没说完。', 0, { social: 2, meaning: 2, freedom: -1 }, 'team'],
    ['诚实表达不完美的感受', '你把感激和遗憾都说了一点，话筒递出后心里轻了，也不知道每个人会怎样理解。', 1, { nerve: 3, freedom: 1, mood: -1 }, 'self'],
    ['留到散场单独道别', '你找到了适合小声说话的时刻，几句告别很真切，没能与每个人都好好聊上。', 2, { meaning: 2, family: 1, social: -1 }, 'self']
  ]);
  add(1, 'school', '离开熟悉的走廊', '书箱装满了，走廊尽头的铃声仍照常响起。{n}问你下一步打算去哪里，你发现有些方向已经清楚，有些还需要边走边看。', 'self', [
    ['和伙伴交换各自的路线', '你们约好继续分享新的见闻，分别多了一份期待，也少不了维系联系的心力。', 0, { social: 2, meaning: 2, energy: -1 }, 'team'],
    ['给自己选一项主动尝试', '你把下一步写成能开始的小行动，未知仍在，却不再只是等着别人安排的事情。', 1, { nerve: 2, freedom: 2, mood: -1 }, 'self'],
    ['留一个空白的过渡假期', '你让自己从密集的日程里慢慢退出来，有时间休息，也暂缓了追赶新机会的脚步。', 2, { energy: 3, mood: 1, skill: -1 }, 'self'],
    ['整理一份自己的学习档案', '你看见知识和兴趣如何长到今天，下一步多了依据，整理过程也挤掉几次聚会。', 1, { mind: 2, meaning: 2, social: -1 }, 'science']
  ]);

  add(2, 'school', '不止一条成长路', '新的阶段不再由同一张课表安排，课程、实作与工作体验都向你开放。{n}递来几份介绍，你需要决定先把时间放在哪里。', 'self', [
    ['加入互相支持的学习小组', '你们约好分享每周的探索，迷茫有了可以讨论的地方，独自安排时间的空间也小了。', 0, { social: 2, mind: 2, freedom: -1 }, 'team'],
    ['选择最想深入的专业问题', '你为一个真正好奇的问题留出长时间，眼前的方向清楚了，短期收入还没有着落。', 1, { mind: 3, meaning: 1, money: -1 }, 'science'],
    ['先积累能独立生活的技能', '你从做饭、出行和实用技能开始，日常更能自己掌握，一些抽象问题暂时放下。', 2, { skill: 3, freedom: 1, mind: -1 }, 'craft'],
    ['提出跨方向的试做计划', '你用一件小作品连接几种兴趣，得到尝试的机会，也为自己添了一段紧凑的日程。', 1, { art: 3, skill: 1, energy: -2 }, 'arts']
  ], 74);
  add(2, 'work', '第一次跟着做事', '实际工作台比示范时凌乱得多，{n}只演示了一次就去忙别的。你面对剩下的材料，既想证明自己，也不愿把不懂的地方藏起来。', 'craft', [
    ['找同伴核对关键步骤', '你们互相指出几个容易漏掉的细节，成品稳妥了，完成时间却比原定稍晚。', 0, { skill: 3, social: 1, energy: -1 }, 'team'],
    ['主动争取一次完整操作', '你把流程亲手走了一遍，动作很快熟悉起来，返工也消耗了几份练习材料。', 1, { skill: 3, nerve: 1, money: -1 }, 'craft'],
    ['先把基本动作练到熟悉', '你把速度放慢，稳稳做好最基础的部分，暂时没有参与更显眼的那道工序。', 2, { skill: 2, energy: 1, nerve: -1 }, 'self'],
    ['把流程画成检查小卡', '你发现画出步骤后更容易定位问题，旁人也借去参考，制作卡片占用了午间休息。', 0, { skill: 3, mind: 1, energy: -1 }, 'science']
  ]);
  add(2, 'travel', '陌生街区的早晨', '你要独自到一个新地点报到，地图上的路口在现实里比想象复杂。{n}发来同行邀请，但绕路汇合可能会多花二十分钟。', 'self', [
    ['汇合后一起寻找入口', '你们边走边核对地标，陌生街区不再让人紧绷，早起的那一点余裕也用掉了。', 0, { social: 2, mood: 1, energy: -1 }, 'team'],
    ['独立走一遍新路线', '你记住了几个关键转角，自己抵达时很有成就感，中途问路也让心跳快了一阵。', 1, { skill: 2, freedom: 2, energy: -1 }, 'self'],
    ['选择熟悉但较慢的路线', '你沿着容易辨认的大路走稳了每一步，安全感多一些，能休息的时间少了一截。', 2, { mood: 2, energy: -1 }, 'self']
  ]);
  add(2, 'community', '共用空间的账本', '学习小组租用的小空间开始收取材料费，{n}把账本摊开。有人使用得多，有人来得少，简单平摊让几个人皱起眉头。', 'team', [
    ['一起商量基础费与使用费', '你们找到一个愿意先试行的办法，账目更透明，讨论过程却占去了一次活动。', 0, { social: 3, meaning: 1, freedom: -1 }, 'team'],
    ['争取按自己的使用量付费', '你说明实际需求，负担降到可接受的范围，也得回应别人关于维护成本的疑问。', 1, { money: 2, nerve: 2, social: -1 }, 'self'],
    ['减少使用另找免费空间', '你保住了手头的预算，活动地点变得分散，与熟面孔碰面的机会也少了些。', 2, { money: 2, freedom: 1, social: -1 }, 'self'],
    ['做一张人人能读懂的账表', '你把固定和变动花费列清，几处误会自然解开，自己的作品进度却缓了一天。', 0, { skill: 3, social: 1, energy: -1 }, 'craft']
  ]);
  add(2, 'school', '一个开放的小项目', '有人邀请你参与公开分享的小项目，{n}说欢迎任何程度的贡献。任务清单很长，你既想学到东西，也担心自己的成果太微小。', 'craft', [
    ['认领别人急需的一小块', '你的小贡献被顺利接进项目，学会了怎样与陌生人协作，自己的想法暂时排在后面。', 0, { skill: 2, social: 2, freedom: -1 }, 'team'],
    ['提出一个独立的新方向', '你为想法做出简短演示，争取到几位支持者，后续实现也需要更多自己的时间。', 1, { nerve: 2, art: 2, energy: -2 }, 'arts'],
    ['先旁观一轮完整协作', '你看懂了任务如何被拆开和接回，少了起初的迷茫，这一轮却没有留下自己的作品。', 2, { mind: 2, nerve: -1 }, 'science'],
    ['修复反复卡住的小流程', '你发现一个细小但常见的困难，改进后大家轻松了，排查却耗去几个安静的晚上。', 0, { skill: 3, meaning: 1, energy: -2 }, 'craft']
  ]);
  add(2, 'school', '迟迟没有来的回复', '你认真写出的求教邮件几天没有回复，{n}说对方可能只是忙。草稿箱里还有一段补充，你不知道该坚持追问还是换条路。', 'self', [
    ['先与同伴讨论手头的问题', '你得到一些可马上尝试的思路，问题没有完全解决，等待却不再占满整个下午。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['发一封简短明确的跟进', '你把请求缩小到容易回答的一点，终于得到了方向性的回复，也再次面对被忽略的忐忑。', 1, { nerve: 2, mind: 2, mood: -1 }, 'self'],
    ['另找资料继续自己摸索', '你沿着已有线索多走了几步，不必时时查看收件箱，绕过的弯路也花费不少精力。', 2, { freedom: 2, mind: 2, energy: -1 }, 'science'],
    ['先做一个能展示问题的样例', '你把抽象困惑变成具体的演示，求教时更容易说清，制作样例占了整个周末上午。', 1, { skill: 3, mind: 1, freedom: -1 }, 'craft']
  ]);
  add(2, 'work', '临时多出的一班', '短期工作临时需要有人补一个班，{n}来问你能否帮忙。那段时间正好留给自己的学习计划，额外报酬却也很有吸引力。', 'self', [
    ['与大家协商分担时段', '你们各自接下一小段，事情有人照看，学习计划仍要重新安排一遍。', 0, { money: 2, social: 2, energy: -2 }, 'team'],
    ['接下完整时段积累收入', '你拿到一笔额外报酬，处理事务也熟练了一点，原定的学习进度明显落后。', 1, { money: 3, skill: 1, mind: -2 }, 'self'],
    ['守住已经安排好的时间', '你说明这次无法接班，按计划完成了学习，也放过了一次能立刻增加收入的机会。', 2, { mind: 2, freedom: 2, money: -1 }, 'self']
  ]);
  add(2, 'art', '没有被采用的方案', '你花了很多心思的方案最终没有被采用，{n}转述了几条反馈。草图仍铺满桌子，你一时分不清是作品不合适，还是自己不够好。', 'arts', [
    ['邀请团队具体复盘取舍', '你看清几处与需求不合的地方，也保住了值得继续的点子，复盘仍让人疲惫。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['把方案发展成个人作品', '你决定让想法继续长下去，创作重新有了动力，材料与时间需要自己承担。', 1, { art: 3, freedom: 2, money: -2 }, 'arts'],
    ['整理归档后给自己休息', '你为这次尝试写下一段说明，然后合上文件夹，情绪缓过来了，修改暂时停住。', 2, { energy: 2, mood: 2, skill: -1 }, 'self'],
    ['做两个小版本验证反馈', '你用较低成本试出两种变化，发现反馈有适用条件，几个晚上的休息也被占去了。', 1, { mind: 3, skill: 1, energy: -2 }, 'science']
  ]);
  add(2, 'work', '实习机会的两种样子', '两个实践机会同时向你开放，一个能接触新技能，一个交通近且有补贴。{n}问你更在意什么，你发现答案并不只有一项。', 'self', [
    ['先向经历过的人询问日常', '你得到更具体的时间与工作内容，选择终于可比较，申请材料也因此晚了一点完成。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['选择能接触新技能的机会', '你把自己放进更陌生的环境，每天都有新东西要学，通勤和准备消耗了更多精力。', 1, { skill: 3, nerve: 1, energy: -2 }, 'craft'],
    ['选择方便且有补贴的一份', '你保留了稳定的日常和一点积蓄，心里仍会惦记另一个更具挑战的场景。', 2, { money: 3, energy: 1, mood: -1 }, 'self'],
    ['提出带着具体问题去实践', '你把学习目标变成几项可观察的任务，普通工作也有了研究意味，整理记录颇费心力。', 1, { mind: 3, skill: 2, energy: -2 }, 'science']
  ]);
  add(2, 'school', '自己命题的研究', '这次没有标准题目，你要自己决定研究什么。{n}列出三个宏大的方向，你却总想起生活里一个很小、一直解释不通的现象。', 'science', [
    ['找一个大家都能参与的问题', '你们把范围缩到能够分工的大小，项目有了起点，你最私人的兴趣只保留了一部分。', 0, { mind: 2, social: 2, freedom: -1 }, 'team'],
    ['追问那个小小的生活疑惑', '你从熟悉的地方收集线索，第一次觉得题目真正属于自己，也需要独自面对许多空白。', 1, { mind: 3, meaning: 2, energy: -2 }, 'science'],
    ['先复现一个已有的小例子', '你把基础过程走扎实，知道了测量为何不容易，最初的新点子暂时没有展开。', 2, { skill: 3, art: -1 }, 'craft'],
    ['把问题画成可检验的关系图', '你区分了能观察和只能猜测的部分，设计更清楚了，前期准备却拉长了一些。', 0, { mind: 3, art: 1, energy: -1 }, 'science']
  ]);
  add(2, 'work', '第一笔自己的收入', '报酬到账时，你反复看了两遍数字。{n}提议庆祝一下，收藏夹里的工具也等了很久，你第一次感觉这些钱和自己的时间相连。', 'self', [
    ['请身边人吃顿简单的饭', '你们为这件小事认真碰了杯，收入变成一段共同记忆，余额也少了一些。', 0, { social: 2, family: 2, money: -2 }, 'team'],
    ['买一件能继续练习的工具', '你拆开工具时格外珍惜，新的尝试有了趁手的帮手，随意支配的钱却所剩不多。', 1, { skill: 3, meaning: 1, money: -2 }, 'craft'],
    ['把大部分先存起来', '你给未来留下一点缓冲，心里踏实了一些，庆祝暂时只是给自己的一个微笑。', 2, { money: 3, mood: -1 }, 'self']
  ]);
  add(2, 'community', '朋友走向不同的路', '聚会时，熟悉的人开始谈不同的课程、工作和城市。{n}讲得很兴奋，你也想分享自己的进展，却担心听起来还不够亮眼。', 'team', [
    ['认真问彼此普通的一天', '谈话从头衔落到具体生活，你们又找回能理解的部分，也承认联系需要新的方式。', 0, { social: 3, meaning: 1, energy: -1 }, 'team'],
    ['坦然讲正在尝试的事情', '你把未完成的过程也分享出来，得到意外的共鸣，几处不确定仍让你有些脸热。', 1, { nerve: 3, social: 1, mood: -1 }, 'self'],
    ['少做比较保留自己的节奏', '你把注意力收回今天能做的事情，回家路上更轻松，桌边的谈话却参与得少了一些。', 2, { mood: 2, freedom: 2, social: -1 }, 'self'],
    ['发起持续交换小作品的约定', '你们决定不只分享结果，也分享正在做的东西，新的联系让每个月多了一项安排。', 0, { art: 2, social: 2, freedom: -1 }, 'arts']
  ]);
  add(2, 'travel', '一张便宜的远行票', '你找到一张价格合适的车票，能去一直好奇的城市。{n}愿意同行，但出行会占掉一次重要的练习，你也需要留出旅途预算。', 'self', [
    ['商量一段短而共同的行程', '你们压缩计划保留最想看的部分，旅途多了陪伴，积蓄也换成了窗外的风景。', 0, { social: 2, mood: 2, money: -2 }, 'team'],
    ['独自去看最想看的地方', '你第一次完全按自己的步调走陌生街道，见闻很鲜活，也花掉了相当一部分储蓄。', 1, { freedom: 3, meaning: 2, money: -3 }, 'self'],
    ['先把练习做完再计划出发', '你守住了已经投入的事情，车票优惠过去了，想去的地方仍留在地图上。', 2, { skill: 2, money: 1, mood: -1 }, 'self'],
    ['把旅途做成一次观察创作', '你带着具体问题记录街道和人群，回来时满本都是素材，休息却比预想少了许多。', 1, { art: 3, mind: 1, energy: -2 }, 'arts']
  ]);
  add(2, 'school', '证书与真本事', '一次技能测评临近，{n}分享了很有效的题型训练。你发现自己会做纸上的题，却还不太能顺手完成真实场景里的整套操作。', 'craft', [
    ['组队模拟真实任务', '你们轮换角色找出操作中的断点，理解变得扎实，刷题数量却明显少了一些。', 0, { skill: 3, social: 1, energy: -1 }, 'team'],
    ['集中训练测评中的弱项', '你对评分标准越来越熟悉，答题也更有把握，手边的真实小项目暂时搁置了。', 1, { mind: 3, nerve: 1, skill: -1 }, 'science'],
    ['按能消化的速度继续练', '你把基本动作一点点做稳，焦虑减轻了，拿到证书的时间可能比同伴晚一些。', 2, { skill: 2, mood: 1, nerve: -1 }, 'self'],
    ['给自己安排完整的实作检验', '你从开始到收尾独立做了一遍，清楚看见真正的进步，结束后只想好好睡一觉。', 1, { skill: 3, meaning: 1, energy: -2 }, 'craft']
  ]);
  add(2, 'family', '自己做的一顿晚饭', '忙完一天，你第一次要自己从买菜开始准备晚饭。{n}发来几条熟悉的做法，冰箱里的食材却与记忆中的饭桌有些不同。', 'craft', [
    ['邀请人一起边做边学', '一顿饭变成了交换经验的晚上，锅里偶尔有些忙乱，吃饭时也比平常热闹。', 0, { skill: 2, social: 2, energy: -1 }, 'team'],
    ['按自己的口味试个新搭配', '你做出一份不太标准却很喜欢的晚饭，厨房也多了几样需要自己收拾的工具。', 1, { skill: 2, freedom: 2, energy: -1 }, 'craft'],
    ['选择简单省力的一餐', '你把自己照顾到吃饱和休息，今天没有展开厨艺实验，明天仍能从这里继续。', 2, { energy: 2, health: 1, art: -1 }, 'self']
  ]);
  add(2, 'art', '开放麦前的一分钟', '小型分享活动允许任何人上台讲三分钟，{n}问你要不要试试。你带着一段写了很久的文字，听众并不知道你准备过多少次。', 'arts', [
    ['和伙伴合作一段短分享', '有人替你接住开头，紧张慢慢化成节奏，原本属于自己的内容也需要留出一半。', 0, { art: 2, social: 2, freedom: -1 }, 'team'],
    ['独自讲完最想说的那一段', '你听见自己的声音传到房间另一头，停顿也成为内容的一部分，走下台后才感到疲惫。', 1, { nerve: 3, art: 2, energy: -2 }, 'arts'],
    ['先做一位认真提问的听众', '你从别人的表达里学到新的节奏，也建立了一点联系，自己的文字仍留在口袋里。', 2, { mind: 2, social: 1, nerve: -1 }, 'self'],
    ['用声音和小画共同表达', '你把难说清的段落变成一张画，听众更容易进入故事，准备材料也多花了几晚。', 1, { art: 3, skill: 1, energy: -2 }, 'arts']
  ]);
  add(2, 'community', '共享设备的预约', '几个人都需要同一台设备完成作品，{n}的截止日与你很接近。预约表上只剩两个晚间时段，一次失败就可能打乱全部安排。', 'team', [
    ['协商共同预留返工时间', '你们把缓冲留给真正需要的人，安排更可靠，每个人的首次使用都短了一点。', 0, { social: 3, skill: 1, freedom: -1 }, 'team'],
    ['争取与期限匹配的时段', '你说明完成任务所需的时间，争取到一个关键晚间，也要回应别人对分配的疑虑。', 1, { nerve: 2, skill: 2, social: -1 }, 'self'],
    ['改用熟悉的低技术方案', '你绕过预约瓶颈完成了可用的版本，心里轻松一些，理想中的细节暂时达不到。', 2, { freedom: 2, energy: 1, art: -1 }, 'craft'],
    ['先用小样检查最容易出错处', '你用很少的设备时间排除了一个风险，正式制作更顺利，前期准备却占了整晚。', 0, { mind: 2, skill: 3, energy: -2 }, 'science']
  ]);
  add(2, 'school', '没有支持猜想的数据', '记录整理完后，结果没有支持最初的猜想。{n}看着空白的结论页，你们已经投入许多时间，展示日期却不会因此推迟。', 'science', [
    ['一起说明观察到的限制', '你们写清样本和过程能回答什么，报告不如预想热闹，却经得起具体追问。', 0, { mind: 2, meaning: 3, mood: -1 }, 'science'],
    ['争取一次有针对性的补测', '你为最关键的疑点补了记录，结论范围更清楚，最后几天的时间也变得紧张。', 1, { mind: 3, nerve: 1, energy: -2 }, 'science'],
    ['接受这次问题暂时开放', '你把未解之处留给后续，终于能恢复一点休息，心里的那条线仍没有完全闭合。', 2, { energy: 2, meaning: 2, mood: -1 }, 'self'],
    ['把过程做成可复查材料', '你整理了别人能沿着走一遍的记录，项目有了新的价值，格式与说明花了不少功夫。', 0, { skill: 3, meaning: 2, energy: -2 }, 'craft']
  ]);
  add(2, 'work', '掌声只给了台前', '项目汇报结束，掌声落在负责发言的人身上。{n}知道你做了很多幕后工作，却也不知道该怎样在热闹散去前把这件事说清。', 'self', [
    ['邀请大家补全贡献记录', '你让许多幕后细节也被看见，团队的记忆更准确，散会后又花了一段时间核对。', 0, { social: 2, meaning: 2, energy: -1 }, 'team'],
    ['主动介绍自己完成的部分', '你用具体结果说明贡献，得到了应有的回应，也跨过一次让人脸热的自我表达。', 1, { nerve: 3, freedom: 1, mood: -1 }, 'self'],
    ['先为自己的经历留下记录', '你把材料收进作品档案，未来有了能说明的证据，当下没被看见的感觉还需要消化。', 2, { skill: 2, meaning: 1, mood: -1 }, 'self']
  ]);
  add(2, 'community', '圈子里的邀请', '一个相熟的小圈子邀请你长期参与，{n}说固定出现的人会获得更多机会。活动内容不错，但每周同一个晚上也意味着别的安排要让步。', 'team', [
    ['加入并说明可投入的范围', '你开始在熟悉的关系里积累信任，也让大家知道自己的边界，自由夜晚少了一段。', 0, { social: 3, meaning: 1, freedom: -1 }, 'team'],
    ['争取一个自己能贡献的角色', '你把兴趣变成具体职责，机会更容易找到你，连续承担的事情也让肩上重了一点。', 1, { nerve: 2, skill: 2, energy: -2 }, 'self'],
    ['保持松散参与的方式', '你留下随时探索新地方的空间，偶尔仍能见到熟人，也错过一些只有常客知道的消息。', 2, { freedom: 3, social: -1 }, 'self'],
    ['提议向新来者开放轮值', '你为圈子增加新的入口，几张陌生面孔出现了，协调轮值的工作暂时由你多做一点。', 0, { social: 3, meaning: 1, energy: -2 }, 'team']
  ]);
  add(2, 'community', '舍不得丢的小物件', '常用的小物件出了故障，替换并不复杂，修理却可能花很久。{n}记得你曾经很喜欢它，你把螺丝和旧照片一起放在桌上。', 'craft', [
    ['找会修的人一起检查', '你们发现一个可以解决的小问题，旧物又能继续使用，晚上的其他安排只好推迟。', 0, { skill: 3, social: 1, energy: -1 }, 'team'],
    ['独立尝试理解内部结构', '你第一次看懂它怎样工作，修好的瞬间格外满足，工具和配件也花了一点钱。', 1, { skill: 3, mind: 1, money: -1 }, 'craft'],
    ['保留纪念并选实用替代品', '你让旧物停在值得记住的位置，日常使用恢复顺手，购买仍减少了手头的积蓄。', 2, { mood: 2, energy: 1, money: -2 }, 'self'],
    ['把拆解过程做成图解', '你把每一步都画清楚，后来有人按图解决类似问题，自己的休息时间又少了一晚。', 0, { art: 2, skill: 3, energy: -2 }, 'arts']
  ]);
  add(2, 'work', '两封同时到来的邀请', '两封邀请几乎同时到来，一封给你熟悉的任务，一封需要学很多新东西。{n}提醒你别忘了眼下的精力，你却不想轻易错过。', 'self', [
    ['询问是否能分阶段参与', '你把时间限制说清，争取到更小的起点，两边的沟通也占用了额外精力。', 0, { social: 2, freedom: 2, energy: -1 }, 'team'],
    ['选择更有挑战的一封', '你为新方向腾出位置，每天都能看见学习的缺口，熟悉任务带来的收入暂时放下。', 1, { skill: 3, nerve: 2, money: -2 }, 'self'],
    ['选择熟悉且能完成的一封', '你在已经掌握的事情上继续积累，生活节奏更稳，新方向的好奇仍在身后招手。', 2, { money: 2, energy: 2, mood: -1 }, 'self']
  ]);
  add(2, 'school', '跨过去的那道边界', '做了一阵以后，你发现最有兴趣的问题恰好跨过原先的方向。{n}也在考虑改变，旧积累会不会浪费成了你们反复谈起的话题。', 'self', [
    ['和不同方向的人合做小尝试', '你们发现彼此的知识能接上，旧经验没有消失，协调不同说法却需要耐心。', 0, { mind: 2, social: 2, energy: -1 }, 'team'],
    ['为新方向安排一次认真试行', '你允许自己换一条路看风景，学习重新变得鲜活，原先擅长的部分暂时练得少了。', 1, { freedom: 3, mind: 2, skill: -1 }, 'science'],
    ['先保留旧方向继续观察', '你没有急着把自己重新命名，手里的基础更牢了一些，新兴趣的进展则慢了下来。', 2, { skill: 2, mood: 1, nerve: -1 }, 'self'],
    ['制作连接两种经验的作品', '你把旧技能搬进新问题，做出一件难以归类的小作品，投入的时间也超过预期。', 1, { art: 3, skill: 2, energy: -2 }, 'arts']
  ]);
  add(2, 'travel', '短假里的去留', '一个短假终于空出来，{n}提出去附近走走。你也想回家看看，或者什么都不安排，三种愿望都真实地占着一部分心。', 'self', [
    ['回去与家人过普通的一天', '你们没有安排特别的节目，只一起吃饭散步，熟悉感回来了，路费也花掉了一些。', 0, { family: 3, mood: 1, money: -1 }, 'team'],
    ['去附近走一条新的路线', '你在陌生的小街停停走走，重新感到世界很宽，回程的脚步有些疲惫。', 1, { freedom: 3, mood: 1, energy: -1 }, 'self'],
    ['把假期留给彻底的休息', '你关掉闹钟，让房间安静一个上午，精力慢慢回来，也少了一次见面的机会。', 2, { energy: 3, health: 1, social: -1 }, 'self']
  ]);
  add(2, 'art', '整理自己的作品集', '桌面堆着成品、草稿和几次没做完的尝试，{n}问你最愿意让人先看到哪一件。你忽然发现，排序也是在讲自己的故事。', 'arts', [
    ['请伙伴讲讲记住了什么', '你听见自己忽略的长处，把几件作品重新连起来，讨论也挤占了最后的排版时间。', 0, { social: 2, meaning: 2, energy: -1 }, 'team'],
    ['用最有个人表达的一件开篇', '你让自己的偏爱清楚地出现，作品集更有声音，也放下了讨好所有人的打算。', 1, { art: 3, freedom: 2, social: -1 }, 'arts'],
    ['先展示最成熟可靠的部分', '你用完成度说明目前能做的事情，介绍变得稳妥，那些还在萌芽的想法先留给自己。', 2, { skill: 2, energy: 1, art: -1 }, 'self'],
    ['把失败与修正也编进过程', '你让别人看见作品怎样长出来，经历比成品更完整，补写说明耗去了几个晚上。', 0, { mind: 2, meaning: 3, energy: -2 }, 'science']
  ]);
  add(2, 'school', '走向生活的门口', '这一段学习将告一段落，接下来不会再有人替你排好所有节点。{n}问你最想带走什么，你想起一路积累的本领，也想起仍在改变的自己。', 'self', [
    ['约定继续互相分享近况', '你们把联系写进可以兑现的小约定，未来多了几条相互照看的线，也需要持续经营。', 0, { social: 2, meaning: 2, freedom: -1 }, 'team'],
    ['为下个阶段选一个主动目标', '你把模糊的期待缩成一件能够行动的事，往前走的劲头有了，未知仍让人微微紧张。', 1, { nerve: 3, freedom: 2, mood: -1 }, 'self'],
    ['先照顾好日常再慢慢展开', '你决定从睡眠、吃饭和手头事务开始，脚下稳了一些，更远的计划仍然留有空白。', 2, { health: 2, energy: 2, nerve: -1 }, 'self'],
    ['把收获写成自己的生活手册', '你为自己留下可回看的经验，也诚实标注仍不懂的地方，写完时窗外已经很晚。', 1, { mind: 2, meaning: 3, energy: -2 }, 'science']
  ], 99);

  // 临近毕业的叙事固定在各阶段末尾，其余场景可以在对应年龄段内抽取。
  for (const [id, round] of [['s32', 42], ['s33', 43], ['s59', 70], ['s62', 72], ['s63', 73], ['s88', 98]]) {
    scenes.find(scene => scene.id === id).at = round;
  }
  globalThis.SCHOOL = scenes;
})();

;
/* Original adult-life stories. The engine supplies {n} from the current cast. */
globalThis.ADULT = [
  {
    id: 'a01', at: 100, kind: 'work', title: '第一张工牌',
    text: '毕业后的第一场招聘会散场了。{n}递来几份招聘简章，薪水、空间和陪伴家人的时间，恰好无法同时占全。',
    choices: [
      ['进入稳定团队', '你签下合同，在午休的饭桌上记住了几位同事的名字。', 0, {money: 3, social: 2, freedom: -2}, 'team'],
      ['争取陌生岗位', '你投出那封反复修改的信，接下来需要边工作边补课。', 1, {skill: 3, nerve: 2, energy: -3}, 'craft'],
      ['留出试错时间', '你接了短期工作，把下午留给尚未成形的个人计划。', 2, {freedom: 3, art: 2, money: -2}, 'self']
    ]
  },
  {
    id: 'a02', at: 110, kind: 'love', title: '两个人的可能',
    text: '朋友组织的小聚快结束了，{n}问你愿不愿意再见一面。你开始认真想，亲密关系要在目前的生活里占多少位置。',
    choices: [
      ['慢慢认识彼此', '你们约好下次散步，先看看日常的话能不能自在地说。', 0, {social: 3, mood: 2, energy: -2}, 'team', 'date'],
      ['主动安排约会', '你发出一份小小的周末邀请，也接受对方可能另有安排。', 1, {nerve: 3, mood: 2, money: -2}, 'self', 'date'],
      ['选择独处生活', '你坦诚说出自己的节奏，把空下来的周末留给喜欢的事。', 2, {freedom: 3, meaning: 1, social: -1}, 'self', 'solo']
    ]
  },
  {
    id: 'a03', at: 125, kind: 'home', title: '一把自己的钥匙',
    text: '看房回来时天已经黑了，{n}陪你坐在公交站。定居的安心、长期的开销，以及随时换座城市的可能，都摆在眼前。',
    choices: [
      ['买下小一些的家', '你选了能容纳日常的小房子，接下来的花销需要更有计划。', 0, {family: 4, meaning: 3, money: -9, freedom: -3}, 'team', 'own'],
      ['继续租住近处', '你续租了熟悉的房间，上班路上的那家早餐店依旧顺路。', 2, {freedom: 3, energy: 2, money: -3}, 'self', 'rent'],
      ['合买改造旧房', '你们把共同出资和使用约定写清楚，开始一间间修补旧屋。', 1, {skill: 4, social: 2, money: -8, energy: -3}, 'craft', 'own']
    ]
  },
  {
    id: 'a04', at: 140, kind: 'travel', title: '地图上的空白',
    text: '一段难得的假期终于批下来了。{n}摊开地图，你也看见窗台上很久没翻完的书，这些日子都值得认真安排。',
    choices: [
      ['结伴去远方', '你们分工订车票和住处，出发前互相说好了各自的期待。', 0, {mood: 4, social: 2, money: -4, energy: -2}, 'team', 'away'],
      ['独自走一段路', '你只确定第一晚住在哪里，把后面的几天交给沿途发现。', 1, {freedom: 4, nerve: 2, money: -4, energy: -2}, 'self', 'away'],
      ['在熟悉的城休息', '你关掉工作提醒，决定用游客的眼光重新看看住着的城市。', 2, {energy: 4, mood: 2, social: -1}, 'self', 'stay']
    ]
  },
  {
    id: 'a05', need: 'date', after: 114, kind: 'love', title: '迟到的那顿饭',
    text: '约好吃饭的晚上，对方临时有事晚到了很久。{n}发来询问，你发现自己既在意这顿饭，也在意以后怎样对待约定。',
    choices: [
      ['听完再谈感受', '你先听事情的来龙去脉，再把等待时的失落清楚说出来。', 0, {social: 3, meaning: 1, energy: -2}, 'team'],
      ['提出新的约定', '你们约定无法准时就提前说明，这次的不快有了具体出口。', 1, {nerve: 2, freedom: 2, mood: -1}, 'self'],
      ['给彼此一点空间', '你打包自己的晚饭先回家，约好心平气和时再继续谈。', 2, {energy: 2, freedom: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a06', need: 'date', after: 118, kind: 'love', title: '周末如何分配',
    text: '越来越熟悉之后，空闲时间反而成了难题。{n}想安排一次共同出游，你也答应过老朋友，准备独处的那天只剩半页。',
    choices: [
      ['一起商量日历', '你们在日历上给相处、朋友和独处各留了一块空白。', 0, {social: 3, freedom: 1, energy: -1}, 'team'],
      ['坚持自己的安排', '你认真说明早先的承诺，也提出另一个可以相处的晚上。', 1, {freedom: 3, nerve: 1, mood: -1}, 'self'],
      ['这次多陪伴一些', '你把个人计划往后挪了挪，记下这份调整也有自己的成本。', 2, {family: 3, mood: 1, freedom: -2}, 'team']
    ]
  },
  {
    id: 'a07', need: 'solo', after: 114, kind: 'love', title: '一人份的晚餐',
    text: '亲友又问起你的感情近况，{n}顺势介绍起熟人。你知道他们有好意，也想让自己的生活方式得到平常的看待。',
    choices: [
      ['说说最近的快乐', '你讲起新学的菜和周末的朋友，把谈话带回正在过的生活。', 0, {family: 2, mood: 2, energy: -1}, 'team'],
      ['说明自己的边界', '你感谢对方的惦记，同时明确表示目前不需要安排见面。', 1, {freedom: 3, nerve: 2, social: -1}, 'self'],
      ['早点结束话题', '你轻轻带过这次询问，回家后给自己认真做了一顿饭。', 2, {energy: 2, skill: 1, family: -1}, 'craft']
    ]
  },
  {
    id: 'a08', need: 'solo', after: 118, kind: 'community', title: '朋友也是港湾',
    text: '一位独居朋友临时需要帮忙，{n}在群里问谁能搭把手。你想到自己偶尔也会需要照应，一张互助名单渐渐有了轮廓。',
    choices: [
      ['发起小型互助组', '你们交换方便联系的时间，约好只在各自能承受的范围内帮忙。', 0, {social: 4, meaning: 2, energy: -2}, 'team'],
      ['负责这一次安排', '你把接送与跑腿分成小任务，让想帮忙的人都能找到位置。', 1, {skill: 2, nerve: 2, energy: -2}, 'craft'],
      ['留一份稳定支持', '你没有接下全部事务，答应每周抽一个晚上保持联系。', 2, {social: 2, freedom: 1, energy: -1}, 'self']
    ]
  },
  {
    id: 'a09', need: 'own', after: 129, kind: 'home', title: '漏水的雨夜',
    text: '新家第一次遭遇连夜大雨，窗边出现一小摊水。{n}带着工具来帮忙，检查、维修和预算突然成了生活的共同课题。',
    choices: [
      ['请人检查再修缮', '你记下问题位置，请师傅说明方案，屋里终于安稳下来。', 0, {family: 3, energy: 1, money: -4}, 'team'],
      ['学着处理小问题', '你只动手处理力所能及的部分，也多认识了几样日常工具。', 1, {skill: 3, nerve: 1, energy: -3}, 'craft'],
      ['先把损失控制住', '你挪开物品并联系维修，把这笔意外支出排进下月计划。', 2, {skill: 1, meaning: 1, money: -2}, 'self']
    ]
  },
  {
    id: 'a10', need: 'own', after: 133, kind: 'home', title: '餐桌终于坐满',
    text: '朋友们第一次来你的新家，{n}提议把闲置角落改成常聚的地方。你一边切水果，一边盘算热闹和私人空间的分寸。',
    choices: [
      ['约定每月聚一次', '餐桌有了固定的相聚日，散场时大家一起把碗盘收拾好。', 0, {social: 3, family: 2, energy: -2}, 'team'],
      ['把角落做成工作台', '你保留了创作的小天地，邀请朋友在周末带着作品来交换。', 1, {art: 3, skill: 2, money: -2}, 'arts'],
      ['让家保持安静', '你欢迎偶尔来访，也坦诚说起自己需要慢慢充电的日常。', 2, {energy: 3, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a11', need: 'rent', after: 129, kind: 'home', title: '下一份租约',
    text: '租约快到期了，附近出现一套更便宜却更远的房子。{n}帮你量了通勤时间，你发现每天少走一点路也是实在的拥有。',
    choices: [
      ['和邻居商量合租', '你们把公共空间与安静时段说清楚，新的住处多了些照应。', 0, {money: 3, social: 2, freedom: -2}, 'team'],
      ['搬近自己的工作', '你选择把路途缩短，付出的租金换回每天一段可支配的时间。', 1, {energy: 3, freedom: 2, money: -3}, 'self'],
      ['继续熟悉的住处', '你和房东确认续租细节，留下附近积累起来的小小关系。', 2, {social: 2, mood: 2, money: -2}, 'team']
    ]
  },
  {
    id: 'a12', need: 'rent', after: 133, kind: 'home', title: '能带走的花园',
    text: '窗台只有两步宽，{n}送来的薄荷却长得很好。你想让临时住处更像家，又不愿让下一次搬迁变成沉重的负担。',
    choices: [
      ['和邻居交换枝条', '你用小盆栽换来几次敲门问候，狭窄的窗台也有了季节。', 0, {social: 2, mood: 2, energy: -1}, 'team'],
      ['制作可拆的花架', '你量好每一寸空间，做出了一件搬家时也能带走的家具。', 1, {skill: 3, art: 2, money: -2}, 'craft'],
      ['只照顾眼前这盆', '你留下最喜欢的一盆植物，让简单的照料成为日常的锚点。', 2, {energy: 2, meaning: 2, art: -1}, 'self']
    ]
  },
  {
    id: 'a13', need: 'away', after: 144, kind: 'travel', title: '计划外的一站',
    text: '途中一班车临时改变行程，{n}找来几种替代方案。原定景点和路边陌生小镇各有吸引力，你们需要重新决定这一天。',
    choices: [
      ['听听大家的偏好', '你们找出都愿意接受的路线，途中多出了一段随意的聊天。', 0, {social: 3, mood: 2, energy: -2}, 'team'],
      ['探访陌生的小镇', '你走进原本不会抵达的街巷，带回一页没有标准答案的游记。', 1, {nerve: 3, art: 2, money: -2}, 'science'],
      ['留在近处休整', '你取消一段奔波，在车站旁吃到了一顿慢慢享用的午饭。', 2, {energy: 3, mood: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a14', need: 'away', after: 148, kind: 'art', title: '归来的行李',
    text: '旅行带回的票根和照片铺了一桌，{n}问你有没有最想讲的一段。你发现记得最清楚的，往往是计划之外的人和细节。',
    choices: [
      ['办一次小小分享', '你邀请朋友带来各自的见闻，晚上的故事远比照片热闹。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['整理成一本手册', '你把路线和感受分开记录，让这次出发留下可以重看的东西。', 1, {art: 3, mind: 2, energy: -2}, 'arts'],
      ['保留几件就够了', '你挑出最珍惜的三件纪念物，其余记忆留在日常谈起时。', 2, {freedom: 2, mood: 2, art: -1}, 'self']
    ]
  },
  {
    id: 'a15', need: 'stay', after: 144, kind: 'travel', title: '另一条回家路',
    text: '休假的下午，你故意绕开最熟悉的大路。{n}在旧街的一家小店向你招手，原来没有远行，身边也还有许多没见过的生活。',
    choices: [
      ['和街坊聊一下午', '你听到这条街几次变迁的故事，路过的店铺从此有了名字。', 0, {social: 3, mind: 2, energy: -1}, 'team'],
      ['画一张私人地图', '你把树荫、长椅和好吃的面标在纸上，发现自己的城市。', 1, {art: 3, meaning: 2, energy: -2}, 'arts'],
      ['坐下来什么都不赶', '你点一杯喜欢的饮料，终于读完那本带出门很久的书。', 2, {energy: 3, mind: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a16', need: 'stay', after: 148, kind: 'home', title: '空白日的回声',
    text: '假期快结束了，{n}问你是否觉得没出门有些可惜。你看着整理过的房间和渐渐恢复的作息，开始给休息寻找自己的尺度。',
    choices: [
      ['请朋友吃顿家常饭', '你用冰箱里的食材做了一桌简单的菜，假期在笑声中收尾。', 0, {social: 3, skill: 1, energy: -2}, 'team'],
      ['完成一个小作品', '你把一直拖着的想法做成可以展示的东西，留下一点纪念。', 1, {art: 3, meaning: 2, energy: -2}, 'arts'],
      ['继续保留空白', '你没有给最后一天补上任务，安安静静走进了下一个早晨。', 2, {energy: 3, freedom: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a17', kind: 'work', title: '功劳写在谁名下',
    text: '项目终于完成，汇报里却漏了你做的部分。{n}提醒你，明早就要提交名单，你需要在关系和自己的劳动之间找到说法。',
    choices: [
      ['补齐每个人的贡献', '你整理了整个团队的分工，让自己的名字也自然出现在其中。', 0, {social: 2, meaning: 2, energy: -2}, 'team'],
      ['直接说明我的部分', '你带着工作记录找到负责人，清楚提出这次希望得到的认可。', 1, {nerve: 3, money: 2, social: -1}, 'self'],
      ['这次先保留记录', '你保存好完成的内容，准备在下一次分工开始前明确约定。', 2, {skill: 2, energy: 1, mood: -2}, 'craft']
    ]
  },
  {
    id: 'a18', kind: 'work', title: '新同事的第一周',
    text: '新同事在一张表格前坐了半天，{n}也忙得分不开身。你手上有自己的截止日期，但还记得刚入职时有人指过的那条路。',
    choices: [
      ['一起梳理关键步骤', '你花一段时间解释缘由，对方随后补上了几处你没留意的细节。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['写一份入门说明', '你把重复的问题整理成文档，这一晚的忙碌留下了可复用的经验。', 1, {skill: 3, mind: 1, energy: -3}, 'craft'],
      ['约个空闲时段再帮', '你先完成眼前任务，再把能够提供帮助的时间告诉对方。', 2, {energy: 2, freedom: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a19', kind: 'work', title: '奖金怎么分',
    text: '一笔团队奖金到了，{n}提议大家自己商量分法。工时、难度与那些难以计数的照应，都在同一张小小的会议桌上。',
    choices: [
      ['先听所有人的说明', '你们把看得见和看不见的贡献都列出来，讨论比预计长了一些。', 0, {social: 3, meaning: 1, energy: -2}, 'team'],
      ['为额外付出争取', '你说明加班解决的难题，也愿意让其他人检视这份计算。', 1, {money: 3, nerve: 2, social: -2}, 'self'],
      ['接受平均分配', '你收下平分的那一份，把省下的争论时间留给接下来的安排。', 2, {energy: 2, social: 1, money: -1}, 'team']
    ]
  },
  {
    id: 'a20', kind: 'work', title: '下班后的消息',
    text: '晚饭刚端上桌，工作群亮了起来。{n}正在等待一份资料，你知道事情有分量，也知道自己的每个晚上并不都能随时交出去。',
    choices: [
      ['只解决眼前的急事', '你说明今晚能做的范围，交出必要资料后回到已经温凉的饭桌。', 0, {social: 2, money: 1, energy: -3}, 'team'],
      ['协商清楚响应时间', '你提出区分紧急与日常事项，让下一次晚间联系有了边界。', 1, {freedom: 3, nerve: 2, social: -1}, 'self'],
      ['明早按顺序处理', '你把任务记进明天的清单，今晚继续与身边的人好好吃饭。', 2, {family: 2, energy: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a21', kind: 'work', title: '换个方向试试',
    text: '熟悉的工作越来越顺手，也越来越少让你兴奋。{n}带来一个跨领域的机会，你要衡量重新当学徒的时间和未知。',
    choices: [
      ['找伙伴做小型尝试', '你们从一个周末项目开始，先确认彼此是否喜欢这种日常。', 0, {skill: 2, social: 2, energy: -2}, 'team'],
      ['报名系统学习', '你把一部分积蓄换成学习时间，重新习惯听不懂时举手。', 1, {mind: 4, nerve: 2, money: -3}, 'science'],
      ['把现有工作做深', '你选择研究手头最难的一环，在熟悉的岗位上发现新的问题。', 2, {skill: 3, money: 1, freedom: -2}, 'craft']
    ]
  },
  {
    id: 'a22', kind: 'love', title: '借来的耳朵',
    text: '朋友为一段关系烦恼，{n}也想给出自己的判断。消息越聊越长，你发现对方此刻想要的，也许只是有人认真听完。',
    choices: [
      ['先问需要怎样的陪伴', '你收起急着给答案的冲动，让对方自己把感受慢慢说清楚。', 0, {social: 3, meaning: 1, energy: -2}, 'team'],
      ['坦诚说出我的观察', '你说明自己的了解有限，仍把看见的反复矛盾讲给朋友听。', 1, {nerve: 2, mind: 2, mood: -1}, 'science'],
      ['陪一会儿再休息', '你约好明天继续聊，提醒自己帮助别人也需要保留精力。', 2, {energy: 2, freedom: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a23', kind: 'love', title: '相处的距离',
    text: '一位亲近的人希望每天都能联系，{n}却觉得各自忙碌也很自然。你开始留意，同样的安静在不同人心里有不同含义。',
    choices: [
      ['约定舒服的联系节奏', '你们找到了彼此愿意保留的一小段时间，也允许偶尔的沉默。', 0, {social: 3, mood: 1, energy: -1}, 'team'],
      ['说清我需要的独处', '你主动解释沉默的含义，让边界少一些猜测，多一些具体。', 1, {freedom: 3, nerve: 2, social: -1}, 'self'],
      ['暂时观察彼此习惯', '你先记住对方忙碌的时段，给这段关系一点自行磨合的时间。', 2, {mind: 2, energy: 1, mood: -1}, 'science']
    ]
  },
  {
    id: 'a24', kind: 'love', title: '记错的纪念日',
    text: '你记得一个重要的日子，对方却像往常一样度过。{n}问起时，你才发现自己已经为这件小事默默想了一个下午。',
    choices: [
      ['解释这个日子的意义', '你说出那段记忆为何重要，也听到对方记得的另一些瞬间。', 0, {social: 3, meaning: 2, energy: -1}, 'team'],
      ['邀请对方一起补过', '你提出一个具体的小安排，把期待从猜测变成可以回应的邀请。', 1, {nerve: 2, mood: 3, money: -2}, 'arts'],
      ['给自己留个纪念', '你买一朵花写下当年的事，承认自己的珍惜本身也有重量。', 2, {meaning: 3, freedom: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a25', kind: 'love', title: '难开口的歉意',
    text: '一次急躁的回答让谈话停在了半路，{n}后来也沉默了。你翻着聊天记录，知道自己想把关系接回来，却不知怎样开头。',
    choices: [
      ['为那句话认真道歉', '你说清自己做错的部分，给对方留下回应或暂时沉默的空间。', 0, {social: 3, meaning: 2, nerve: -1}, 'team'],
      ['约一次当面的谈话', '你提议把那天没说完的事重新谈一遍，也承担可能的尴尬。', 1, {nerve: 3, social: 2, energy: -2}, 'self'],
      ['先把想法写下来', '你整理情绪后写成短信，让歉意少了辩解，也少了一点仓促。', 2, {mind: 2, meaning: 2, energy: -1}, 'arts']
    ]
  },
  {
    id: 'a26', kind: 'love', title: '各自的愿望',
    text: '亲近的人忽然谈起一个与你不同的未来计划。{n}问你怎么看，你想支持这份期待，也不愿把自己的愿望轻轻略过。',
    choices: [
      ['找找能重合的部分', '你们把愿望拆成几件具体的事，发现有些路可以暂时一起走。', 0, {social: 3, meaning: 1, energy: -2}, 'team'],
      ['把我的愿望也说出来', '你认真描述自己想过的日子，让讨论终于有了两个完整的人。', 1, {freedom: 3, nerve: 2, mood: -1}, 'self'],
      ['留出重新考虑的时间', '你们约好过些日子再谈，先各自试着接近真正想做的事。', 2, {energy: 2, mind: 2, social: -1}, 'science']
    ]
  },
  {
    id: 'a27', kind: 'home', title: '墙后的练琴声',
    text: '隔壁练琴的时间正好撞上你的休息。{n}说最近也听见了，你们站在楼道里，发现谁都有把日子过好的理由。',
    choices: [
      ['一起商量合适时段', '你敲门说明困扰，大家在作息表上找到了相对安静的空隙。', 0, {social: 3, energy: 2, nerve: -1}, 'team'],
      ['明确提出安静需求', '你把影响和希望调整的时间讲清楚，第一次认真维护自己的空间。', 1, {nerve: 3, freedom: 2, social: -1}, 'self'],
      ['先调整自己的房间', '你挪了桌椅与床的位置，花一点功夫换来较安稳的夜晚。', 2, {energy: 2, skill: 2, money: -2}, 'craft']
    ]
  },
  {
    id: 'a28', kind: 'home', title: '舍不得的旧物',
    text: '柜子终于关不上了，{n}帮忙时翻出一些很久没用的东西。每件都有故事，可眼前能够自由走动的空间也越来越少。',
    choices: [
      ['把还能用的送给需要者', '你给旧物找到新的去处，也在送别时重新讲了一遍它们的故事。', 0, {social: 2, freedom: 2, energy: -2}, 'team'],
      ['改造成新的用品', '你拆下零件重新组合，让一件遗忘多年的东西又参与日常。', 1, {skill: 3, art: 2, energy: -3}, 'craft'],
      ['只整理一个抽屉', '你保留几件最珍惜的东西，没有逼自己在一天里告别所有过去。', 2, {energy: 2, meaning: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a29', kind: 'home', title: '谁来收拾厨房',
    text: '一顿热闹的聚餐后，水池里堆满碗盘。{n}说今天已经很累，其他人也各有理由，你望着厨房想起以往默默收尾的夜晚。',
    choices: [
      ['把收尾分成小任务', '有人洗碗有人擦桌，最后关灯的人终于不用总是同一个。', 0, {social: 3, family: 2, energy: -1}, 'team'],
      ['说出长期的不平衡', '你把几次累积的感受讲清楚，下一次聚餐也开始提前分工。', 1, {freedom: 3, nerve: 2, mood: -1}, 'self'],
      ['今天先做到够用', '你只清理明早要用的部分，允许大家和厨房一起缓一口气。', 2, {energy: 3, mood: 1, skill: -1}, 'self']
    ]
  },
  {
    id: 'a30', kind: 'home', title: '社区的小书架',
    text: '楼下空出一面墙，{n}提议摆个公共书架。谁来整理、借走的书还不还、雨天怎么办，几个简单问题很快变得具体。',
    choices: [
      ['约好轮流照料', '你们排出轻量的值日表，让愿意参与的人都能分担一点。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['动手做防雨书柜', '你试着把想法变成结实的家具，路过的邻居也开始停下来看。', 1, {skill: 3, art: 2, money: -3}, 'craft'],
      ['先捐几本喜欢的书', '你从自己能做的部分开始，在扉页写下一句轻松的推荐。', 2, {meaning: 2, social: 1, money: -1}, 'arts']
    ]
  },
  {
    id: 'a31', kind: 'home', title: '账本上的小洞',
    text: '月底整理账单时，你发现许多小额花销加起来相当可观。{n}想办一个低成本聚会，你也想重新安排生活里真正喜欢的部分。',
    choices: [
      ['和朋友交换省心办法', '你们分享各自用得上的经验，保留社交也减少了几笔无意识花销。', 0, {money: 3, social: 2, energy: -1}, 'team'],
      ['给喜欢的事单独留钱', '你删去不在意的订阅，把节省下来的预算留给一个明确的愿望。', 1, {money: 3, meaning: 2, freedom: -1}, 'self'],
      ['暂时放慢消费节奏', '你让购物清单隔夜再决定，日常也多了一点不急着拥有的余地。', 2, {money: 2, energy: 1, mood: -1}, 'self']
    ]
  },
  {
    id: 'a32', kind: 'travel', title: '错过的末班车',
    text: '散场时末班车已经走了，{n}站在站牌下查看路线。拼车、绕路和等候都有代价，这个普通的夜晚忽然需要一起做决定。',
    choices: [
      ['结伴分担回程', '你们确认各自路线后一起返程，漫长的路上多了一次认真聊天。', 0, {social: 3, energy: 1, money: -2}, 'team'],
      ['重新规划便捷路线', '你找到还能衔接的交通方式，第一次把这座城的夜间路线记住。', 1, {mind: 2, nerve: 2, energy: -2}, 'science'],
      ['多花一点少折腾', '你选了直接回家的方式，及时结束了这一天累积的奔波。', 2, {energy: 3, mood: 1, money: -3}, 'self']
    ]
  },
  {
    id: 'a33', kind: 'travel', title: '行程里的一天空白',
    text: '大家的出行清单排得满满当当，{n}还想再加一个地点。你看着每日的路线，担心回来后只剩赶路的疲惫和模糊的照片。',
    choices: [
      ['一起删去几个地点', '你们各保留一个最想去的地方，剩下的时间终于可以慢慢走。', 0, {social: 2, energy: 3, art: -1}, 'team'],
      ['提出分开行动半天', '你们互相尊重不同兴趣，晚餐时反而多了几段交换的见闻。', 1, {freedom: 3, nerve: 2, social: -1}, 'self'],
      ['守住一天的休息', '你把一整天留给近处的街道与长椅，不再逐项核对地图。', 2, {energy: 3, mood: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a34', kind: 'travel', title: '故乡的新路',
    text: '久违地回到熟悉的地方，旧巷已经多了几条岔路。{n}带你去看新开的店，你一边认路，一边发现记忆和眼前可以并存。',
    choices: [
      ['请熟人带路聊变化', '你听见离开之后发生的许多日常，故乡又多了一层新鲜的面貌。', 0, {family: 3, social: 2, energy: -2}, 'team'],
      ['记录新旧街景', '你找到旧照片的位置再拍一次，把变化留给以后回来看。', 1, {art: 3, mind: 2, energy: -2}, 'arts'],
      ['只探望最挂念的人', '你没有把时间填满景点，把难得的相聚留给几顿慢慢吃的饭。', 2, {family: 3, mood: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a35', kind: 'travel', title: '雨里的露营计划',
    text: '天气变化让户外计划没法照常进行，{n}有些失望。准备了很久的物品堆在门口，你们需要给这个周末找一个新的去处。',
    choices: [
      ['把聚会搬到室内', '你们铺开野餐布分享各自带的食物，计划的变化也成了笑谈。', 0, {social: 3, mood: 2, money: -1}, 'team'],
      ['重新安排下一次路线', '你研究地形和交通，把这次没成行的期待整理得更周到。', 1, {mind: 3, skill: 1, energy: -2}, 'science'],
      ['把周末还给休息', '你收好装备并取消多余安排，让窗外的雨陪自己安静一会儿。', 2, {energy: 3, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a36', kind: 'travel', title: '旅行的共同账本',
    text: '短途出游结束后，几笔共同支出说不清了。{n}翻出支付记录，有人觉得小钱不必计较，也有人正为最近的预算发愁。',
    choices: [
      ['按大家接受的规则整理', '你们先商量分担方式，再一起补齐账目，让关系少一点猜测。', 0, {social: 3, skill: 1, energy: -2}, 'team'],
      ['把我的记录完整列出', '你说明哪些是个人选择，哪些属于共同开支，账单慢慢清楚起来。', 1, {money: 2, nerve: 2, social: -1}, 'craft'],
      ['承担一笔小额差额', '你在自己能接受的范围内结束争论，也记下下次提前约定的必要。', 2, {energy: 2, social: 1, money: -2}, 'self']
    ]
  },
  {
    id: 'a37', kind: 'community', title: '广场的一半',
    text: '傍晚的小广场上，运动、聊天和练习的人挤在一起。{n}希望留下安静的角落，几种需要争着同一片有限的空间。',
    choices: [
      ['邀请大家划分时段', '你们在纸上画出简单安排，让不同年龄的人都能找到合适的时间。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['替安静需求发言', '你把容易被忽略的使用者也放进讨论，谈话因此多了一点耐心。', 1, {nerve: 3, meaning: 2, mood: -1}, 'self'],
      ['选择错开的时间来', '你调整了自己的路线，暂时绕开争执，也保留一小段散步。', 2, {health: 2, energy: 1, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a38', kind: 'community', title: '旧摊位的新招牌',
    text: '熟悉的小摊准备换个经营方式，{n}想请常客提点意见。有人怀念旧味道，有人希望多些选择，你也有自己的小小主意。',
    choices: [
      ['帮忙收集常客意见', '你把各人的建议分开记下，让摊主看见习惯之外的真实需求。', 0, {social: 3, mind: 1, energy: -2}, 'team'],
      ['设计一个试卖活动', '你帮忙把新点子缩成一天的小尝试，让讨论有了可以观察的结果。', 1, {art: 2, skill: 3, energy: -2}, 'craft'],
      ['继续支持喜欢的那份', '你买下熟悉的早餐，用日常的一次光顾表达自己的偏好。', 2, {mood: 2, social: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a39', kind: 'community', title: '轮不到的发言',
    text: '一次居民讨论里，几位声音大的人占满了时间。{n}几次想说话又停下，你也注意到许多坐在后排的人还没有被听见。',
    choices: [
      ['提议轮流说完意见', '你们尝试给每个人同样的时间，会议里出现了此前没有听到的细节。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['主动提出被忽略的问题', '你举手把后排的顾虑带进讨论，也准备接受别人对方案的质疑。', 1, {nerve: 3, mind: 2, mood: -1}, 'science'],
      ['会后留下书面建议', '你把最重要的一点写清楚，选择用自己更从容的方式参与。', 2, {meaning: 2, energy: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a40', kind: 'community', title: '无人认领的任务',
    text: '活动结束后，清点物品的任务一直空着。{n}已经承担了好几项工作，你看着群里短暂的沉默，开始思考怎样让分担持续。',
    choices: [
      ['找两个人一起完成', '你把任务拆成短短的几段，原本不敢接手的人也加入进来。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['制作下次可用的清单', '你多花一点时间整理流程，让下一位接手的人不必从头摸索。', 1, {skill: 3, mind: 1, energy: -3}, 'craft'],
      ['只接下明确的一部分', '你说清自己能投入的时间，完成那一部分后安心离开。', 2, {meaning: 2, freedom: 2, energy: -1}, 'self']
    ]
  },
  {
    id: 'a41', kind: 'community', title: '陌生人的好意',
    text: '搬重物时，一位路过的人主动伸手。{n}正赶来帮忙，你突然想到自己平日经过同样的楼道，常常低头走得很快。',
    choices: [
      ['记住名字也记住这份情', '你认真道谢，并在下次碰面时停下来问候，楼道熟悉了一些。', 0, {social: 3, mood: 2, energy: -1}, 'team'],
      ['把帮助传给另一个人', '你主动留意身边的小需要，用一次具体行动回应收到的善意。', 1, {meaning: 3, nerve: 1, energy: -2}, 'self'],
      ['送一份小小的谢意', '你留下感谢的便条和一份点心，让这次相遇有了轻巧的收尾。', 2, {social: 2, mood: 1, money: -1}, 'arts']
    ]
  },
  {
    id: 'a42', kind: 'care', title: '家里的新手机',
    text: '家人换了手机，常用的功能忽然找不到了。{n}已经解释过两遍，你看见对方反复点错，也看见那一点不愿承认的着急。',
    choices: [
      ['让对方自己慢慢试', '你坐在旁边只提示关键一步，几次尝试后对方终于能独立完成。', 0, {family: 3, meaning: 2, energy: -2}, 'team'],
      ['画一份简单操作卡', '你把常用步骤画成几张图，留下比一次讲解更耐久的帮助。', 1, {skill: 3, family: 2, energy: -2}, 'craft'],
      ['今天先学最需要的一项', '你把复杂的问题分开，约好过几天再一起试下一件事。', 2, {family: 2, energy: 1, mind: -1}, 'self']
    ]
  },
  {
    id: 'a43', kind: 'care', title: '陪伴也要排班',
    text: '家里最近有一段需要更多照料的日子，{n}发来大家的空闲表。每个人都愿意做些什么，也都有不能轻易挪开的工作。',
    choices: [
      ['共同安排轮流陪伴', '你们把各自能承担的部分列清楚，照料终于不再全靠临时应付。', 0, {family: 3, social: 2, energy: -2}, 'team'],
      ['协调外部的支持', '你收集可用服务与时间信息，让家人多出几种可以商量的选择。', 1, {skill: 2, family: 3, money: -3}, 'craft'],
      ['守住一个固定时段', '你没有答应所有请求，却把自己承诺的那个下午认真留了下来。', 2, {family: 3, meaning: 1, freedom: -2}, 'self']
    ]
  },
  {
    id: 'a44', kind: 'care', title: '疲惫终于有名字',
    text: '最近你总在一天结束时觉得空空的，{n}问是不是承担了太多事情。翻开日历才发现，留给自己的空格已经很久没有出现。',
    choices: [
      ['请身边的人分担一点', '你把最费力的几件事说出来，也允许别人用他们的方式帮忙。', 0, {social: 2, energy: 3, nerve: -1}, 'team'],
      ['取消一个非必要承诺', '你诚恳说明调整原因，给接下来的日子腾出一段真实的余裕。', 1, {freedom: 3, energy: 2, social: -1}, 'self'],
      ['今晚早点结束', '你合上未完成的清单，给自己准备了一个安静而没有任务的夜晚。', 2, {energy: 4, mood: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a45', kind: 'care', title: '听一遍旧故事',
    text: '饭桌上的长辈又讲起年轻时的往事，{n}笑着说已经听过。你这次却注意到一个从前没问过的细节，故事还有另一扇门。',
    choices: [
      ['问问当时的心情', '你顺着故事慢慢追问，听见了照片和日期之外更鲜活的一面。', 0, {family: 3, mind: 2, energy: -1}, 'team'],
      ['征得同意录下故事', '你和家人一起整理了一小段记录，让这些声音有了可以重听的地方。', 1, {art: 3, meaning: 2, energy: -2}, 'arts'],
      ['陪着慢慢吃完饭', '你放下手里的其他事，让重复的故事陪着这顿饭安稳结束。', 2, {family: 2, mood: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a46', kind: 'care', title: '不擅长接受帮助',
    text: '有件小事你一个人忙了很久，{n}提出帮忙。你下意识想说不用，却也知道对方以前常常接受你的照应，关系可以有来有往。',
    choices: [
      ['说出具体需要的部分', '你第一次把求助说得清楚，对方也更容易找到能够帮上的位置。', 0, {social: 3, energy: 2, nerve: -1}, 'team'],
      ['边合作边学新方法', '你们一起试出更省力的办法，下一次遇到同样的事也多了一份经验。', 1, {skill: 3, mind: 1, energy: -1}, 'craft'],
      ['收下一个小小的帮助', '你先把最简单的一步交出去，慢慢习惯自己也可以被照顾。', 2, {mood: 2, energy: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a47', kind: 'art', title: '作品第一次见人',
    text: '做了很久的小作品终于收尾，{n}建议你在社区活动里展示。想到别人会停下来看，你既期待，也舍不得让它接受评价。',
    choices: [
      ['邀请几位朋友先看', '你在熟悉的人面前讲起创作过程，收到几条具体而温柔的反馈。', 0, {social: 2, art: 3, energy: -1}, 'team'],
      ['报名公开展示', '你把作品摆在灯下，第一次听见陌生人用自己的经验回应它。', 1, {nerve: 3, art: 3, mood: -1}, 'arts'],
      ['再留一阵慢慢修改', '你记下最想调整的一处，允许作品按照自己的速度长成。', 2, {skill: 2, art: 2, social: -1}, 'craft']
    ]
  },
  {
    id: 'a48', kind: 'art', title: '合唱里的不同拍',
    text: '业余排练总有几个地方合不上，{n}想加练，有人已经准备回家。大家都喜欢这件事，却拥有不同的时间和期待。',
    choices: [
      ['商量能持续的练习量', '你们把目标调到大家愿意长期投入的程度，排练的笑声回来了。', 0, {social: 3, art: 2, energy: -1}, 'team'],
      ['自愿练好最难的一段', '你接下一个具体的小难题，慢慢把原来总卡住的地方理顺。', 1, {skill: 3, art: 2, energy: -3}, 'craft'],
      ['保留轻松参与的方式', '你说明自己的时间边界，继续享受每周能够到场的那一晚。', 2, {mood: 2, freedom: 2, art: -1}, 'self']
    ]
  },
  {
    id: 'a49', kind: 'art', title: '一张不满意的画',
    text: '你在纸上反复涂改，越改越不像最初的想法。{n}觉得已经很好，你却想知道自己究竟在追求什么，以及何时可以停笔。',
    choices: [
      ['请人说说看到的东西', '你暂时放下原定的解释，发现作品在别人眼里也有意外的生命。', 0, {social: 2, art: 2, energy: -1}, 'team'],
      ['另起一张大胆试验', '你给自己一次彻底失败的自由，试出了之前不敢使用的颜色。', 1, {art: 4, nerve: 2, money: -2}, 'arts'],
      ['停笔等明天再看', '你把画转向墙面，留一点距离，今晚终于不用继续和纸较劲。', 2, {energy: 3, freedom: 1, art: -1}, 'self']
    ]
  },
  {
    id: 'a50', kind: 'art', title: '被借走的点子',
    text: '你随口讲过的创意出现在另一份方案里，{n}也认出了相似处。也许是巧合，也许需要说明，你想清楚这次真正想争取什么。',
    choices: [
      ['先沟通各自的来源', '你们对照过程，把相互启发的部分说清楚，留下继续合作的余地。', 0, {social: 2, meaning: 2, energy: -2}, 'team'],
      ['提出标明自己的贡献', '你拿出早先的草稿，希望作品的来路能被认真写在旁边。', 1, {nerve: 3, meaning: 2, social: -1}, 'self'],
      ['把精力留给下个作品', '你保存创作记录，决定让新的尝试占据接下来的时间。', 2, {art: 3, energy: 1, mood: -1}, 'arts']
    ]
  },
  {
    id: 'a51', kind: 'art', title: '生活里的小展览',
    text: '咖啡店愿意借出一面墙，{n}邀请你们一起办展。每个人都想展示不同的东西，有限的墙面需要长出一条能让人走进去的线索。',
    choices: [
      ['一起找到共同主题', '你们围着作品聊到很晚，一面杂乱的墙渐渐连起了几段生活。', 0, {social: 3, art: 2, energy: -2}, 'team'],
      ['负责展陈和说明', '你反复调整顺序与灯光，第一次意识到观看本身也需要设计。', 1, {skill: 3, art: 3, money: -2}, 'craft'],
      ['只拿出最有把握的一件', '你保留恰好的参与份量，也腾出时间欣赏其他人的认真。', 2, {mood: 2, meaning: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a52', kind: 'nature', title: '清晨的河边',
    text: '你比平常早出门，河边已经有慢跑和散步的人。{n}喊你加入一段，你看着水面，觉得一天的开始也可以有几种不同节奏。',
    choices: [
      ['和大家走完一小段', '你边走边聊，记住了几个常在这个时间出现的人。', 0, {health: 2, social: 2, energy: -1}, 'team'],
      ['试一条新的步行路线', '你绕到之前没走过的岸边，把城市清晨的声音收进记忆里。', 1, {health: 3, nerve: 1, energy: -2}, 'science'],
      ['坐一会儿再出发', '你让风吹过脸，等心里的匆忙安静一点，再开始今天的安排。', 2, {mood: 3, energy: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a53', kind: 'nature', title: '共享菜地的一角',
    text: '社区菜地空出一小块，{n}问你要不要一起种点东西。浇水、轮值和最后的收成看似简单，却需要几个人一起度过许多普通日子。',
    choices: [
      ['和伙伴轮流照料', '你们约好分工，也分享第一片长出来的新叶，日子多了一点盼头。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['试着记录生长过程', '你量下每天的变化，慢慢分辨出哪些尝试真正适合这块土地。', 1, {mind: 3, skill: 2, energy: -2}, 'science'],
      ['先认养一小盆植物', '你从能稳定照顾的份量开始，让这份新责任和自己的节奏相合。', 2, {mood: 2, meaning: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a54', kind: 'nature', title: '落叶没有标准色',
    text: '路边的树正在换颜色，{n}捡起两片完全不同的叶子。你忽然发现同一条上班路，每周都悄悄变了一点，只是自己很少抬头。',
    choices: [
      ['约朋友一起慢慢看', '你们沿路寻找不同的叶形，一次普通的散步变得比预计更长。', 0, {social: 2, mood: 3, energy: -1}, 'team'],
      ['做一册季节观察', '你把颜色与日期记下来，几页纸让时间的变化有了可以触摸的形状。', 1, {mind: 2, art: 3, energy: -2}, 'arts'],
      ['把绕路留成小习惯', '你给每天增加五分钟的慢行，让自己有机会看见树影的变化。', 2, {health: 2, mood: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a55', kind: 'nature', title: '星星出现以前',
    text: '一群人约好去郊外看夜空，{n}担心等待太久。天边的光迟迟没有褪尽，你们坐在一起，需要决定如何度过这段空闲。',
    choices: [
      ['轮流讲一个小故事', '星星还没出现，大家已经听见彼此一些平常不会说起的往事。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['学着辨认天上的方向', '你拿着图一点点对应，把看不懂的亮点慢慢连成新的知识。', 1, {mind: 3, nerve: 1, energy: -2}, 'science'],
      ['按自己的时间回程', '你留下看见的那一小片天空，结束等待，也照顾了明天的安排。', 2, {energy: 2, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a56', kind: 'nature', title: '一条路走得更慢',
    text: '周末同行的人体力各不相同，{n}走在队伍后面。前方还有想去的地方，你开始衡量这一趟最重要的是抵达，还是一起经过。',
    choices: [
      ['放慢到大家舒服的速度', '你们缩短路线，多出几次停下来聊天的机会，回程时依旧有人说笑。', 0, {social: 3, health: 2, freedom: -1}, 'team'],
      ['商量分组再汇合', '你们确认各自的安排与会合地点，让不同的步伐都有一段合适的路。', 1, {nerve: 2, health: 3, energy: -2}, 'self'],
      ['在近处歇脚等候', '你找了一个舒服的停留点，听着风声，把这一段风景看得更仔细。', 2, {energy: 3, mood: 2, social: -1}, 'self']
    ]
  }
];

globalThis.ADULT.push(
  {
    id: 'a57', kind: 'work', title: '午休的去向',
    text: '同事们打算利用午休开个短会，{n}问你是否参加。你已经连续忙了几天，桌上的饭还热着，窗外难得出了太阳。',
    choices: [
      ['边吃边交换必要信息', '你们只讨论最急的一件事，把剩下的半小时完整还给各自。', 0, {social: 2, skill: 1, energy: -1}, 'team'],
      ['建议移到工作时间', '你提出几个可用时段，让这次讨论和大家的休息都得到安排。', 1, {freedom: 3, nerve: 1, social: -1}, 'self'],
      ['出去安静走一圈', '你暂时离开屏幕，在树荫下吃完午饭，下午回来时轻松了一些。', 2, {energy: 4, health: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a58', kind: 'work', title: '差一点就能交差',
    text: '报告快到提交时间，你发现一处不起眼的错误。{n}觉得影响有限，但修正它需要重新检查几页内容，今晚的安排可能得推迟。',
    choices: [
      ['请伙伴一起复查', '你说明问题并分好检查范围，几个人很快找到了完整的修改位置。', 0, {social: 2, skill: 2, energy: -2}, 'team'],
      ['申请延后并修正', '你清楚交代需要补充的部分，把报告和自己的责任一起接住。', 1, {meaning: 3, nerve: 2, mood: -1}, 'craft'],
      ['先标明疑点再休息', '你在交接里写清待核实事项，让接下来的处理有据可循。', 2, {energy: 2, mind: 1, money: -1}, 'science']
    ]
  },
  {
    id: 'a59', kind: 'work', title: '会议室的白板',
    text: '讨论卡在两个都不完美的方案之间，{n}在白板上画满箭头。你看出大家越来越疲惫，真正的分歧却还没有被说清楚。',
    choices: [
      ['先写下共同的目标', '你们把想达到的结果放在一起，几处争论终于有了可以比较的依据。', 0, {social: 2, mind: 3, energy: -2}, 'team'],
      ['提议做一个小试验', '你给争执找了一个可观察的出口，让下一次讨论能带着结果开始。', 1, {skill: 3, mind: 2, energy: -2}, 'science'],
      ['暂停十分钟再谈', '大家离开座位喝水透气，回来时终于能听完彼此的话。', 2, {energy: 3, mood: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a60', kind: 'work', title: '桌上的离职信',
    text: '熟悉的同事准备离开，{n}悄悄告诉你还没想好如何告别。你想起一起熬过的几个忙季，也意识到这间办公室即将换一种节奏。',
    choices: [
      ['认真做一次交接', '你们把工作经验和零碎提醒一起整理好，分别时少了一点仓促。', 0, {skill: 3, social: 2, energy: -2}, 'team'],
      ['主动接一个新职责', '你选了最想学的一部分接手，也和团队说明需要怎样的支持。', 1, {nerve: 3, money: 2, energy: -3}, 'craft'],
      ['留一顿轻松的告别饭', '你没有把离别变成任务，只约好今后偶尔还能坐下来聊天。', 2, {mood: 3, social: 1, money: -2}, 'self']
    ]
  },
  {
    id: 'a61', kind: 'work', title: '新的工作工具',
    text: '团队换了一套陌生工具，{n}想照着教程从头学习。旧办法暂时仍能完成任务，你需要决定把多少时间放进这次改变。',
    choices: [
      ['结伴各学一部分', '你们分头摸索再互相演示，新工具很快多了一份贴近日常的说明。', 0, {social: 2, skill: 3, energy: -2}, 'team'],
      ['挑真实任务试一次', '你拿一件小工作练手，把教程里抽象的步骤变成自己的经验。', 1, {skill: 3, mind: 2, energy: -2}, 'science'],
      ['只掌握眼下需要的功能', '你学会最常用的几步就停下来，让其他变化慢慢进入日常。', 2, {energy: 2, skill: 1, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a62', kind: 'work', title: '想留下的客户',
    text: '一个合作很久的客户临时提出额外要求，{n}担心拒绝会失去机会。你看着已经排满的日程，知道承诺最后都要有人完成。',
    choices: [
      ['一起缩小这次的范围', '你们重新确认最需要解决的问题，把愿望整理成可以完成的几项。', 0, {social: 2, money: 2, energy: -2}, 'team'],
      ['清楚提出新的条件', '你把追加投入和相应安排说透，让合作双方都能认真衡量。', 1, {money: 3, nerve: 2, social: -1}, 'self'],
      ['保留原先答应的部分', '你按约完成已有工作，允许自己把额外的时间留给其他事情。', 2, {energy: 3, freedom: 2, money: -2}, 'self']
    ]
  },
  {
    id: 'a63', kind: 'work', title: '等一个准确的回答',
    text: '刚接到的问题超出了你的经验，{n}也在等你拿主意。会议很安静，你发现承认还不知道，需要的勇气有时比给出答案更多。',
    choices: [
      ['找懂的人一起讨论', '你把现有信息整理好再求助，让不同经验的人能够迅速接上。', 0, {social: 2, mind: 3, energy: -1}, 'team'],
      ['约定核实后的回复时间', '你说清需要验证的环节，用一次认真查证支撑后续的判断。', 1, {mind: 3, nerve: 2, energy: -2}, 'science'],
      ['先处理已确认的部分', '你把未知事项暂时搁开，完成能够确定的工作后按时离开。', 2, {energy: 2, skill: 1, money: -1}, 'craft']
    ]
  },
  {
    id: 'a64', kind: 'love', title: '迟迟没有回的消息',
    text: '发给亲近朋友的消息很久没有回复，{n}劝你别急着猜。你知道对方最近很忙，却仍会不由自主地看一眼安静的屏幕。',
    choices: [
      ['发一句无需急着回应', '你说明自己的关心，也给对方留出处理眼前生活的空间。', 0, {social: 2, meaning: 1, energy: -1}, 'team'],
      ['说出我期待的联系', '你坦诚描述等待时的感受，邀请对方一起找舒服的交流方式。', 1, {nerve: 3, social: 2, mood: -1}, 'self'],
      ['放下手机做自己的事', '你把注意力带回正在煮的汤和没读完的书，夜晚重新宽了起来。', 2, {energy: 3, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a65', kind: 'love', title: '送什么才合适',
    text: '一位重要的人快过生日了，{n}提议买一份体面的礼物。你想起对方最近随口提过的小愿望，预算却无法把所有心意都装下。',
    choices: [
      ['一起准备一份需要的礼物', '你们凑齐各自听到的小线索，挑出对方日常真正能用到的东西。', 0, {social: 3, mood: 1, money: -2}, 'team'],
      ['亲手做一份特别的', '你花时间练习并完成小礼物，留下了一点只有你们明白的细节。', 1, {art: 3, meaning: 2, energy: -3}, 'arts'],
      ['约一段认真陪伴的时间', '你没有买下昂贵的东西，留出一个不被其他安排打断的下午。', 2, {social: 2, energy: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a66', kind: 'love', title: '重逢以后聊什么',
    text: '久未见面的朋友坐在你对面，{n}已经讲起从前的趣事。你们依旧熟悉，却也隔着许多彼此错过的年份和新长出的习惯。',
    choices: [
      ['问问如今的普通一天', '你们从早餐和下班路线聊起，重新认识对方正在过的生活。', 0, {social: 3, mind: 1, energy: -1}, 'team'],
      ['坦诚讲自己的变化', '你说起这些年换过的想法，让重逢也能容纳各自新的模样。', 1, {nerve: 2, meaning: 3, mood: -1}, 'self'],
      ['散步时不急着填满沉默', '你们沿街慢慢走，发现不必每一刻都有话，也能自在地相处。', 2, {energy: 3, mood: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a67', kind: 'love', title: '一张合照的分寸',
    text: '聚会的合照拍得很好，{n}想马上发给更多朋友。你注意到有人不太愿意出现在公开页面，这份开心需要怎样分享才舒服。',
    choices: [
      ['先问过每个人的意愿', '你们给愿意分享的人选好照片，也照顾了希望保留私人空间的人。', 0, {social: 3, meaning: 1, energy: -1}, 'team'],
      ['提出只发局部的画面', '你把桌上的点心与窗边的光重新取景，留下气氛也留下分寸。', 1, {art: 3, nerve: 1, energy: -1}, 'arts'],
      ['把照片留在私人相册', '你收起分享的冲动，让这次相聚先完整地属于在场的人。', 2, {energy: 2, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a68', kind: 'love', title: '喜好不同的一晚',
    text: '朋友想看热闹的电影，你更想去听一场安静的演出。{n}说随便哪一个都行，但你知道敷衍的决定也可能留下小小的不满。',
    choices: [
      ['这次各选一个轮流来', '你们约定两次不同的安排，欣赏对方的喜欢也成了一种相处。', 0, {social: 3, art: 1, money: -2}, 'team'],
      ['说清我更想去的地方', '你说明这场演出特别在哪里，也听取朋友愿不愿意尝试。', 1, {nerve: 2, art: 3, social: -1}, 'arts'],
      ['今晚各自尽兴再分享', '你们保留不同的节目，散场后用几条语音交换各自的快乐。', 2, {freedom: 3, mood: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a69', kind: 'love', title: '无法兑现的小约定',
    text: '你答应过陪朋友办一件事，临近时却发现自己忙不过来。{n}问起安排，你开始犹豫，是硬撑过去，还是认真说明改变。',
    choices: [
      ['提前沟通替代的安排', '你诚恳说明难处，和对方一起找到另一个不会临时落空的办法。', 0, {social: 2, meaning: 2, energy: -1}, 'team'],
      ['调整其他安排兑现这次', '你把这份约定放回优先的位置，也记下以后应留出的余量。', 1, {meaning: 3, nerve: 1, energy: -3}, 'self'],
      ['道歉并收回额外承诺', '你接受对方可能失望，给自己的日程留下终于可以呼吸的空隙。', 2, {energy: 4, freedom: 2, social: -2}, 'self']
    ]
  },
  {
    id: 'a70', kind: 'home', title: '灯换到了另一边',
    text: '晚上看书时总觉得灯光不顺手，{n}建议重新摆放家具。房间不大，却装着工作、休息和许多早已习惯的生活动作。',
    choices: [
      ['和同住的人一起试摆', '你们把各自常用的路线走一遍，让房间更贴近日常需要。', 0, {family: 2, energy: 2, social: -1}, 'team'],
      ['自己改造一个阅读角', '你量好位置重新安置灯具，给每天留下一处真正想坐下的地方。', 1, {skill: 3, art: 2, money: -2}, 'craft'],
      ['先移动最碍事的那件', '你只做了一个小调整，房间便多出一点余地，今晚也轻松许多。', 2, {energy: 3, mood: 1, art: -1}, 'self']
    ]
  },
  {
    id: 'a71', kind: 'home', title: '冰箱里的第二顿饭',
    text: '昨天的食材还剩一些，{n}提议干脆叫外卖。你打开冰箱盘算组合，既想省一点，也想给已经疲惫的晚上留些余裕。',
    choices: [
      ['一起把剩菜换个做法', '你们分头备料，很快做出一顿与昨天不同的晚饭。', 0, {skill: 2, money: 2, energy: -1}, 'team'],
      ['试做一份新的食谱', '你把几样不起眼的材料重新搭配，记下这次偶然成功的比例。', 1, {skill: 3, art: 1, energy: -2}, 'craft'],
      ['做最简单的一餐就休息', '你留下适量的食材给明天，今晚用一锅简单的饭结束忙碌。', 2, {energy: 3, money: 1, art: -1}, 'self']
    ]
  },
  {
    id: 'a72', kind: 'home', title: '阳台上的晾衣绳',
    text: '公共晾衣区总在你需要时被占满，{n}也为此等了几次。大家的习惯撞在一块小地方，一次普通家务逐渐多了些情绪。',
    choices: [
      ['商量轮流使用的办法', '你们约好收取时间并给急用的人留位置，日常碰面轻松了一些。', 0, {social: 3, energy: 1, nerve: -1}, 'team'],
      ['做一张醒目的提醒牌', '你把建议写得具体友好，让后来使用这里的人也能看见约定。', 1, {skill: 2, nerve: 2, energy: -1}, 'craft'],
      ['错开自己洗衣的时段', '你调整到更合适的时间处理家务，少了等待，也少了一次争论。', 2, {energy: 3, mood: 1, freedom: -2}, 'self']
    ]
  },
  {
    id: 'a73', kind: 'home', title: '远方来住的朋友',
    text: '朋友准备来城里办事，{n}问能不能在你这里住几晚。你高兴于久别重逢，也想到狭小房间里自己的作息和正在忙的工作。',
    choices: [
      ['欢迎来住并说清安排', '你们提前商量钥匙、作息和能陪伴的时间，见面少了许多猜测。', 0, {social: 3, mood: 2, energy: -2}, 'team'],
      ['协助找到附近的住处', '你认真查好位置并约下碰面的时间，用另一种方式接住这次重逢。', 1, {social: 2, freedom: 2, money: -1}, 'self'],
      ['只接待一个方便的晚上', '你保留能真心享受的相处份量，也给彼此留下独立的时间。', 2, {energy: 2, mood: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a74', kind: 'home', title: '坏掉的老水壶',
    text: '用了多年的水壶终于不再工作，{n}说换一个很方便。你想起家里那些修好后又用了很久的东西，也盘算自己的时间。',
    choices: [
      ['请懂的人判断能否修理', '你先听清问题和代价，再和朋友一起决定这件旧物的去处。', 0, {social: 2, mind: 1, money: -1}, 'team'],
      ['拆看报废零件作学习', '你将无法再用的旧物交给合适的回收处理，并记录它的构造。', 1, {mind: 3, skill: 2, energy: -2}, 'science'],
      ['选个合用的简单替代品', '你结束反复比较，把选择留在够用的范围，腾出一个轻松的晚上。', 2, {energy: 3, freedom: 1, money: -2}, 'self']
    ]
  },
  {
    id: 'a75', kind: 'home', title: '门口的小板凳',
    text: '门厅一直空着，{n}提议放把小板凳方便换鞋。有人想要整洁的外观，有人更在意实用，你开始想家究竟服务着哪些细节。',
    choices: [
      ['听听大家最需要的用法', '你们把容易忽略的动作列出来，挑到了一件彼此都方便的家具。', 0, {family: 3, social: 1, energy: -1}, 'team'],
      ['改造一把闲置旧凳', '你重新打磨和上色，让家里的旧物多承担了一个恰好的用途。', 1, {skill: 3, art: 2, energy: -2}, 'craft'],
      ['腾出位置暂时不添东西', '你先清掉挡路的杂物，发现清爽的空间已经解决了一半问题。', 2, {energy: 2, freedom: 2, art: -1}, 'self']
    ]
  },
  {
    id: 'a76', kind: 'travel', title: '车窗边的座位',
    text: '短途列车上，{n}想和同行人坐到一起，需要和你交换位置。你也特意选了这扇窗，打算在一路风景里安静度过几小时。',
    choices: [
      ['商量一个都能接受的换法', '你们一起问过附近的乘客，重新排出几个相邻而舒服的位置。', 0, {social: 3, mood: 1, energy: -1}, 'team'],
      ['坦诚保留自己的座位', '你礼貌说明这扇窗对自己的意义，让一个小小的偏好得到尊重。', 1, {freedom: 3, nerve: 2, social: -1}, 'self'],
      ['换过去安静休息', '你把原先看风景的计划改成小睡，醒来时窗外已经是新的城市。', 2, {energy: 4, mood: 1, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a77', kind: 'travel', title: '想尝的那家小店',
    text: '慕名而来的小店门前排着长队，{n}已经有些饿了。你们只有半天游览时间，等待一个期待已久的味道也在消耗别的可能。',
    choices: [
      ['一起决定愿意等多久', '你们给等待留出一个共同接受的界限，也准备好附近的备选去处。', 0, {social: 2, mood: 2, energy: -1}, 'team'],
      ['去寻找当地人的日常店', '你沿着街口问了问，吃到一顿没有事先列在清单上的饭。', 1, {nerve: 2, mind: 2, money: -1}, 'science'],
      ['在近处吃好就休息', '你放下这次必须吃到的念头，让饱足和轻松先来到眼前。', 2, {energy: 3, mood: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a78', kind: 'travel', title: '忘带的充电线',
    text: '到了住处才发现手机快没电，{n}也没带相同接口的线。路线和预订都存在屏幕里，一次小疏忽让你重新整理旅行的方法。',
    choices: [
      ['向前台说明需要', '你借到合用的设备，也把明天的重要信息另外记在纸上。', 0, {social: 2, skill: 2, energy: -1}, 'team'],
      ['熟悉附近再补齐用品', '你顺路认清街区和车站的位置，临时找线也成了一次小小探索。', 1, {mind: 2, nerve: 2, money: -2}, 'science'],
      ['安排一段离开屏幕的时间', '确认必要安排后，你把手机放下，在住处安心读完几页书。', 2, {energy: 3, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a79', kind: 'travel', title: '旧车票的新约定',
    text: '整理抽屉时找到一张没成行的车票，{n}还记得当时的邀约。如今时间和心境都变了，你们却仍对那个地方存着一点好奇。',
    choices: [
      ['重新商量适合现在的行程', '你们把当年的长清单缩成一次短行，让旧约定有了新的样子。', 0, {social: 3, mood: 2, money: -2}, 'team'],
      ['自己先做一份新计划', '你按如今的兴趣重新选择路线，发现这几年已经改变了许多偏好。', 1, {mind: 2, meaning: 2, energy: -2}, 'science'],
      ['收藏车票并允许暂时不去', '你把那段期待夹回相册，认可它曾陪伴过自己，也放下赶赴的压力。', 2, {energy: 3, freedom: 2, nerve: -1}, 'self']
    ]
  },
  {
    id: 'a80', kind: 'travel', title: '旅途中的陌生语言',
    text: '路标上的话你读得不太熟，{n}也只懂几个词。要找的地方其实并不远，你们在街角停下来，尝试让彼此的意思被理解。',
    choices: [
      ['合力整理清楚问题', '你们先指认地图上的位置，再用简单的话向路人说明需要。', 0, {social: 2, mind: 2, energy: -1}, 'team'],
      ['试着开口问路', '你鼓起勇气说出几个不熟练的词，得到回答时突然轻松了很多。', 1, {nerve: 3, mind: 2, mood: -1}, 'science'],
      ['改走已经熟悉的路线', '你选择多走一小段确定的路，把这次的不熟悉留待以后慢慢学。', 2, {energy: 2, health: 1, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a81', kind: 'travel', title: '周日晚上回到家',
    text: '短暂出行结束，行李箱还摊在门口，{n}问你有没有开始想下一趟。明天就要恢复工作，你却想先让自己从路上慢慢回来。',
    choices: [
      ['和同行者分好最后的小事', '你们互相确认借物和账目，整理完这些细节后各自安心休息。', 0, {social: 2, skill: 1, energy: -1}, 'team'],
      ['记下旅途里最想保留的事', '你写了短短几行便停笔，让那些发现有机会进入以后的日常。', 1, {meaning: 3, art: 1, energy: -1}, 'arts'],
      ['只做明早必要的准备', '你把衣服和早餐安排好，其他行李留给有空的时候再慢慢整理。', 2, {energy: 4, mood: 1, skill: -1}, 'self']
    ]
  },
  {
    id: 'a82', kind: 'community', title: '失而复得的小包',
    text: '公共座椅上落着一个小包，{n}说刚才有人匆匆离开。你原本正赶着回家，眼前却多了一件需要找到合适处理办法的小事。',
    choices: [
      ['请附近工作人员一起处理', '你说明拾到的位置和时间，把物品交到能够继续寻找失主的人手上。', 0, {social: 2, meaning: 2, energy: -1}, 'team'],
      ['主动确认刚才离开的方向', '你向在场的人询问线索，帮忙把遗失的时间与地点串了起来。', 1, {nerve: 2, meaning: 3, energy: -2}, 'science'],
      ['完成交接后照常回家', '你留下必要信息后结束停留，让这份帮助稳妥地停在自己能做的地方。', 2, {energy: 2, meaning: 1, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a83', kind: 'community', title: '过期的活动海报',
    text: '公告栏贴满了已经结束的活动，{n}想发布新消息却找不到地方。几个人围着旧纸张翻看，发现有些社群早已悄悄散去。',
    choices: [
      ['一起整理仍然有效的信息', '你们联系组织者确认近况，让小小的公告栏重新能找到有用的去处。', 0, {social: 3, skill: 1, energy: -2}, 'team'],
      ['设计清楚的日期标记', '你做出容易替换的版式，让以后路过的人一眼就能看明白。', 1, {art: 2, skill: 3, energy: -2}, 'craft'],
      ['只腾出眼下需要的一角', '你处理好已确认过期的部分，给新活动留出位置后便去休息。', 2, {energy: 2, meaning: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a84', kind: 'community', title: '修理铺的下午',
    text: '邻里临时办起维修小摊，{n}带来一把松动的椅子。有人擅长动手，有人只想学习，你也在那堆旧物旁找自己的位置。',
    choices: [
      ['帮忙登记和传递工具', '你让需要修理的人依次说清问题，忙碌的小摊很快顺畅了许多。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['学会处理一种常见小问题', '你在有经验的人旁边看清步骤，终于理解椅子为何总在同一处晃动。', 1, {skill: 3, mind: 2, energy: -2}, 'craft'],
      ['带些茶点陪大家坐一会儿', '你没有接下整场活动，却用一段轻松的陪伴参与了这个下午。', 2, {mood: 3, social: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a85', kind: 'community', title: '群里的小小误会',
    text: '一句没写清楚的话在群里引起争论，{n}也被卷了进去。你了解一点前因后果，看着越来越快的回复，想让大家先慢下来。',
    choices: [
      ['分别确认大家的意思', '你把误解的几处整理出来，原本对立的说法终于能放在一起读。', 0, {social: 3, mind: 2, energy: -2}, 'team'],
      ['用清楚的话补上事实', '你只说明自己确实知道的部分，让后面的讨论多了一块可靠的依据。', 1, {nerve: 2, meaning: 2, mood: -1}, 'science'],
      ['暂时离开快速滚动的群聊', '你把必要的信息留好，再去完成自己的晚饭，让情绪有时间落下来。', 2, {energy: 3, freedom: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a86', kind: 'community', title: '节日里的一把椅子',
    text: '社区想在节日办个小聚，{n}留意到几位新邻居还没找到熟人。筹备的人忙着节目和装饰，你却想到一把空椅子也能发出邀请。',
    choices: [
      ['给新面孔介绍彼此', '你从几句轻松的日常聊起，让原本分散站着的人围成了一小圈。', 0, {social: 3, meaning: 2, energy: -2}, 'team'],
      ['设计一个容易参加的小游戏', '你把规则压到几句话，每个人都能在笑声里自然说出自己的名字。', 1, {art: 3, nerve: 2, energy: -2}, 'arts'],
      ['陪一个安静的人坐坐', '你没有走遍全场，只和旁边的人聊完一杯茶，给热闹留了另一种入口。', 2, {mood: 2, social: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a87', kind: 'community', title: '借工具的约定',
    text: '家里常用的工具被几位邻居轮流借走，{n}也想用一回。你愿意分享，却开始分不清哪些已经归还，哪些还在别人手里。',
    choices: [
      ['一起做个简单借用记录', '你们把时间和物品记清楚，分享多了一点秩序，彼此也更好开口。', 0, {social: 3, skill: 1, energy: -1}, 'team'],
      ['提出明确的归还时间', '你说明自己接下来也要使用，让借用从默契变成可兑现的约定。', 1, {freedom: 2, nerve: 3, social: -1}, 'self'],
      ['只保留一套方便出借的', '你把经常要用的物品收回，继续分享其余部分，日常因此省心许多。', 2, {energy: 3, freedom: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a88', kind: 'community', title: '熟悉小店的告别',
    text: '街角的小店准备歇业，{n}约大家最后再去一次。你想起老板记得自己常买什么，也发现平凡的来往原来积攒了那么多时间。',
    choices: [
      ['和常客们留一张合照', '征得店主同意后，大家写下几句小事，把这些年放进一张薄薄的卡片。', 0, {social: 3, meaning: 2, energy: -1}, 'team'],
      ['帮忙记录这间店的故事', '你询问开店的来由与难忘的客人，为街道留下一个具体的记忆。', 1, {art: 3, mind: 2, energy: -2}, 'arts'],
      ['照常买一次喜欢的东西', '你认真道别后慢慢走回家，允许一段日常就在熟悉的味道里结束。', 2, {mood: 2, meaning: 2, money: -1}, 'self']
    ]
  },
  {
    id: 'a89', kind: 'care', title: '今天由谁来决定',
    text: '家人需要一点生活上的帮助，{n}已经替对方安排好了好几件事。你留意到被照顾的人一直没说话，原来便利也可能挤走选择。',
    choices: [
      ['先听听本人想怎么做', '你们把可行的办法摆出来，让需要帮助的人亲自决定日常的节奏。', 0, {family: 3, meaning: 2, energy: -1}, 'team'],
      ['调整一项过多的代劳', '你提出把能自己完成的部分交回去，照料也因此多了一点信任。', 1, {nerve: 2, family: 2, social: -1}, 'self'],
      ['只协助明确提出的需要', '你收起替人包办的冲动，等对方说出今天真正想获得的帮助。', 2, {energy: 3, family: 1, meaning: -1}, 'self']
    ]
  },
  {
    id: 'a90', kind: 'care', title: '给照料者留一晚',
    text: '长期承担家务的亲人最近话少了很多，{n}也察觉到了变化。你问起才知道，对方已经好久没有完整地看完一部喜欢的电影。',
    choices: [
      ['接过今晚的几件日常事', '你们分好洗碗和收拾，把一个不必随时起身的晚上留给对方。', 0, {family: 3, meaning: 2, energy: -2}, 'team'],
      ['重新讨论长期的家务分工', '你把重复劳动列成清单，让一直藏在日常里的付出被清楚看见。', 1, {nerve: 2, family: 3, mood: -1}, 'craft'],
      ['一起减少今天的家务量', '你们决定简简单单吃一顿，把并不急的事情留给明天再做。', 2, {energy: 3, family: 2, skill: -1}, 'self']
    ]
  },
  {
    id: 'a91', kind: 'care', title: '孩子问的那句话',
    text: '亲友家的孩子突然问了一个你答不上来的问题，{n}笑着等你回应。你翻着脑海里模糊的知识，也想起小时候那些被敷衍的好奇。',
    choices: [
      ['陪着一起查找线索', '你们各自提出猜想再寻找材料，问题还没结束，好奇已经长出下一枝。', 0, {family: 2, mind: 3, energy: -2}, 'team'],
      ['做个小观察来验证', '你把抽象的问题缩成眼前能看见的变化，自己也重新学到一点东西。', 1, {mind: 3, skill: 2, energy: -2}, 'science'],
      ['承认不知道并记下它', '你认真把问题写进小本子，约好有空时再继续，也让未知可以被接纳。', 2, {energy: 2, meaning: 2, nerve: -1}, 'self']
    ]
  },
  {
    id: 'a92', kind: 'care', title: '谁也不想打扰谁',
    text: '家人说一切都好，几天后你才知道他们独自忙了一件难事。{n}觉得是不想打扰，你却希望关系里也能容得下及时的求助。',
    choices: [
      ['一起说说哪些忙可以帮', '你们把能开口的小事具体列出来，关心终于有了日常能够使用的形状。', 0, {family: 3, social: 2, energy: -1}, 'team'],
      ['约定重要事情及时告诉我', '你说明自己愿意参与的范围，也认真听对方担心增添负担的理由。', 1, {nerve: 2, family: 3, freedom: -1}, 'self'],
      ['保留一个固定聊天时段', '你让联系变成轻松而稳定的小习惯，彼此不用等到出事才想到开口。', 2, {energy: 2, family: 2, freedom: -1}, 'team']
    ]
  },
  {
    id: 'a93', kind: 'care', title: '不必解释的低落',
    text: '一位朋友说今天没有精神，{n}试图想办法让气氛热闹起来。你也想让对方舒服一点，却开始意识到低落未必需要马上变成笑脸。',
    choices: [
      ['问对方想怎样度过这会儿', '你把选择交还给朋友，最后一起安静坐着，也成了一种合适的陪伴。', 0, {social: 3, meaning: 2, energy: -1}, 'team'],
      ['帮忙减少一件眼前的麻烦', '你接手对方愿意交出的琐事，让这一天稍微容易走过去一些。', 1, {meaning: 3, social: 1, energy: -2}, 'craft'],
      ['留一句随时可以联系', '你给对方空间，也让自己继续休息，关心没有因此消失。', 2, {energy: 3, mood: 1, social: -1}, 'self']
    ]
  },
  {
    id: 'a94', kind: 'care', title: '那盘熟悉的菜',
    text: '家人做了一盘你小时候爱吃的菜，{n}看见你有些迟疑。口味已经变了，藏在这道菜里的记忆却让你很难随口说出不同。',
    choices: [
      ['先聊聊这道菜的往事', '你认真说起记得的味道，也让家人听见这些年自己渐渐变化的喜好。', 0, {family: 3, mood: 2, energy: -1}, 'team'],
      ['邀请一起试新的做法', '你们保留熟悉的材料稍作调整，让旧记忆能够装进现在的日常。', 1, {skill: 3, family: 2, energy: -2}, 'craft'],
      ['留下一小份慢慢品尝', '你没有勉强自己吃完全部，用恰好的份量接住这顿饭里的心意。', 2, {energy: 2, family: 2, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a95', kind: 'art', title: '一段还没完成的旋律',
    text: '你反复哼着一小段旋律，后半段却怎么也接不上。{n}听见后有了不同想法，你犹豫要把它交给别人一起长大，还是继续独自琢磨。',
    choices: [
      ['邀请对方接着试一试', '你们轮流添进几个音，原来熟悉的旋律生出了意想不到的转折。', 0, {social: 2, art: 3, energy: -1}, 'team'],
      ['尝试完全不同的节奏', '你把原有的轻重重新打散，终于听到一种接近自己想法的声音。', 1, {art: 4, skill: 1, energy: -2}, 'arts'],
      ['录下来以后再继续', '你把这点灵感留住就停下来，让脑海安静，也给旋律一点时间。', 2, {energy: 3, freedom: 2, art: -1}, 'self']
    ]
  },
  {
    id: 'a96', kind: 'art', title: '故事里的另一种声音',
    text: '你写的小故事被几位朋友读到了，{n}说其中一个角色让人难以理解。你熟悉自己的用意，却还没想过读者看见的是怎样的空白。',
    choices: [
      ['请大家说说具体哪一段', '你把反馈落到句子和情节上，发现原本脑中清楚的部分确实没有写出。', 0, {social: 2, art: 3, energy: -2}, 'team'],
      ['换个角色的视角重写', '你沿着另一个人的处境重新走一遍，故事渐渐长出更丰富的声音。', 1, {art: 4, mind: 2, energy: -3}, 'arts'],
      ['暂存建议隔几天再读', '你把意见整理好后合上文档，允许自己先恢复创作时的轻松。', 2, {energy: 3, mood: 2, skill: -1}, 'self']
    ]
  },
  {
    id: 'a97', kind: 'art', title: '旧衣服上的补丁',
    text: '常穿的衣服磨出一个小洞，{n}想起手边有几块漂亮的碎布。修补可以只求看不出来，也可以顺势让它成为一件新的衣服。',
    choices: [
      ['和朋友交换修补办法', '你们各拿一件旧衣一起尝试，桌上的碎布很快找到了合适的去处。', 0, {social: 2, skill: 3, energy: -1}, 'team'],
      ['做一个醒目的图案', '你让补丁成为衣服的一部分，穿出门时也愿意讲起这次小小改造。', 1, {art: 3, nerve: 2, energy: -2}, 'arts'],
      ['补好能穿就收针', '你做了最简单的一处缝补，把剩下的晚上留给散步和休息。', 2, {energy: 3, money: 1, art: -1}, 'self']
    ]
  },
  {
    id: 'a98', kind: 'art', title: '没有人点赞的作品',
    text: '你把认真完成的作品发出去，回应比想象中少。{n}问你还准备不准备继续，屏幕上的数字让你短暂忘了最初为何喜欢这件事。',
    choices: [
      ['找熟悉的人聊聊作品本身', '你从具体的感受里重新得到回应，作品也回到真实的交流中。', 0, {social: 2, meaning: 2, energy: -1}, 'team'],
      ['为自己定一个新的创作题目', '你把期待转成下一次尝试，决定看看这个题目还能带自己走多远。', 1, {art: 3, nerve: 2, energy: -2}, 'arts'],
      ['暂时不看反馈去做别的事', '你关掉提醒出去走走，回来时仍喜欢那处自己认真处理过的细节。', 2, {energy: 3, mood: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a99', kind: 'art', title: '听不懂也可以喜欢',
    text: '一场展览让你有些摸不着头脑，{n}却兴致勃勃地讲解。你想听听别人的理解，也想保留自己面对作品时最直接的感受。',
    choices: [
      ['各自选一件讲讲理由', '你们交换喜欢与困惑的地方，让参观成为两种目光之间的对话。', 0, {social: 2, art: 2, energy: -1}, 'team'],
      ['主动找一段创作背景', '你读完材料再回到作品前，发现其中几处细节终于和经验接上。', 1, {mind: 3, art: 2, energy: -2}, 'science'],
      ['在喜欢的一件前坐一会儿', '你停止追求看完全部，让一个画面陪自己度过安静的几分钟。', 2, {energy: 3, mood: 2, mind: -1}, 'self']
    ]
  },
  {
    id: 'a100', kind: 'art', title: '手写字里的温度',
    text: '很久没有提笔写长信了，{n}寄来的卡片却让你读了好几遍。桌边躺着一支旧笔，你想给远方的人留下怎样的一段近况。',
    choices: [
      ['约朋友互寄一张明信片', '你们把平常不大会说的小事写在纸上，让等待也成了联系的一部分。', 0, {social: 3, meaning: 2, money: -1}, 'team'],
      ['认真画写一封长信', '你慢慢整理最近的变化，字迹里留下了屏幕上少见的停顿与修改。', 1, {art: 3, meaning: 2, energy: -2}, 'arts'],
      ['先写给自己几句话', '你把暂时说不清的心情放进抽屉，给这个晚上一个安静的收尾。', 2, {energy: 2, mood: 2, social: -1}, 'self']
    ]
  },
  {
    id: 'a101', kind: 'nature', title: '认出一种鸟的声音',
    text: '窗外每天都有一段清脆的鸣叫，{n}说可能是常见的鸟。你忽然想知道这个反复出现的邻居叫什么，以及它总停在哪一枝。',
    choices: [
      ['和朋友一起观察几天', '你们互相分享时间与位置，慢慢找到那个藏在枝叶间的小身影。', 0, {social: 2, mind: 2, energy: -1}, 'team'],
      ['查找图鉴核对特征', '你记下声音与外形再逐一比较，熟悉的清晨从此多了一个名字。', 1, {mind: 3, skill: 1, energy: -2}, 'science'],
      ['先享受听见它的时刻', '你打开窗安静待了一会儿，允许喜欢先于知道，早晨也不再那么匆忙。', 2, {energy: 3, mood: 2, nerve: -1}, 'self']
    ]
  },
  {
    id: 'a102', kind: 'nature', title: '阴影最长的下午',
    text: '天气渐渐转暖，广场上的椅子大多晒着太阳。{n}站在树下等人，你跟着影子移动，发现人们都在寻找一小片舒服的停留处。',
    choices: [
      ['把有阴凉的位置让一让', '你和等候的人挪了挪座位，让更多人能在树下坐稳休息。', 0, {social: 2, meaning: 2, freedom: -1}, 'team'],
      ['记录适合歇脚的小地点', '你在附近走了一圈，把有树荫和长椅的位置整理给常来的人。', 1, {mind: 2, meaning: 2, energy: -2}, 'science'],
      ['给自己一个缓慢的下午', '你在阴凉里喝水读书，不再催促这个时段必须带来什么成果。', 2, {energy: 4, mood: 1, money: -1}, 'self']
    ]
  },
  {
    id: 'a103', kind: 'nature', title: '种子没有准时发芽',
    text: '你种下的小盆栽一直没有动静，{n}的那盆已经冒出新芽。照料明明差不多，等待却不同，你开始想要怎样面对这点迟迟不来的回应。',
    choices: [
      ['一起比较各自的照料记录', '你们从光照和浇水聊起，把着急变成几件可以慢慢观察的小事。', 0, {social: 2, mind: 2, energy: -1}, 'team'],
      ['改变一个条件继续记录', '你只调整了一处安排，想看看接下来的变化究竟从哪里发生。', 1, {mind: 3, skill: 2, energy: -2}, 'science'],
      ['照常照料并放宽期待', '你让种子保留自己的时间，也把注意力重新分给窗台外的生活。', 2, {energy: 2, mood: 3, nerve: -1}, 'self']
    ]
  },
  {
    id: 'a104', kind: 'nature', title: '风筝线的那一头',
    text: '草地上有人放风筝，{n}也想试试。风时大时小，线一会儿绷紧一会儿松下来，你们站在同一片天空下学着等一个合适的时机。',
    choices: [
      ['和伙伴轮流牵线', '你们一人观察一人尝试，在几次跌落之后终于看见风筝慢慢升高。', 0, {social: 2, health: 2, energy: -1}, 'team'],
      ['研究让它稳定的方法', '你试着调整放线的节奏，把几次偶然的成功变成能再次做到的经验。', 1, {skill: 3, mind: 1, energy: -2}, 'craft'],
      ['坐在旁边看一会儿', '你把线交还给想继续的人，躺进草地的风声里，享受一个无须掌控的下午。', 2, {energy: 3, mood: 2, nerve: -1}, 'self']
    ]
  },
  {
    id: 'a105', kind: 'nature', title: '雨停后的那条小路',
    text: '雨刚停，熟悉的小路留着浅浅水洼，{n}指给你看云朵的倒影。原本急着完成的散步忽然慢了下来，脚边也有值得看的天空。',
    choices: [
      ['陪同行的人慢慢找倒影', '你们绕开积水边走边看，一条短路多出了许多可以共同记住的画面。', 0, {social: 2, mood: 3, energy: -1}, 'team'],
      ['用照片记录不同的角度', '你试着把地面的微小变化放进画面，发现熟悉的城市也有陌生的面容。', 1, {art: 3, mind: 1, energy: -2}, 'arts'],
      ['走到舒服就原路回去', '你没有再给步数加码，带着一点湿润的空气回家准备晚饭。', 2, {energy: 3, health: 1, freedom: -1}, 'self']
    ]
  },
  {
    id: 'a106', kind: 'nature', title: '把季节放进日历',
    text: '你突然发现上次见过的花已经谢了，{n}说今年开得比记忆中短。忙碌让季节常常只剩温度的变化，你想留下些更具体的刻度。',
    choices: [
      ['约好每月同一天散步', '你们选定一条普通路线，让相聚和季节的变化都慢慢积累起来。', 0, {social: 2, health: 2, freedom: -1}, 'team'],
      ['画一张自己的季节表', '你把花开、落叶和第一次穿外套的日子记下，时间从此有了生活的纹理。', 1, {art: 3, meaning: 2, energy: -2}, 'arts'],
      ['每天留一点抬头的时间', '你不再追赶错过的花期，只在今天的路上认真看见一枝新叶。', 2, {energy: 2, mood: 3, money: -1}, 'self']
    ]
  }
);

;
/* Original Chinese life scenes. Choices remain meaningful when the last option is hidden. */
globalThis.ELDER = (() => {
  const c = (label, after, move, effects, track) => [label, after, move, effects, track];
  const s = (id, band, kind, title, text, choices, extra = {}) => ({ id, band, kind, title, text, choices, ...extra });
  return [
    s('e01', 0, 'work', '空下来的星期一', '闹钟照常响了，你却不必赶去上班。{n}发来一个新项目，也有人邀你喝早茶。往后的日程，第一次留出这么大一片空白。', [
      c('和老友慢慢吃早茶', '你们坐到茶水转淡，发现不谈工作也有说不完的话。', 0, {social: 2, freedom: 2, money: -1}, 'team'),
      c('接一个小项目试试', '你只答应清楚的一小段工作，重新找到了动手做事的兴致。', 1, {skill: 2, meaning: 2, energy: -2}, 'craft'),
      c('把这一天留给自己', '你撤掉了日历上的几项安排，下午的阳光足够慢慢消磨。', 2, {energy: 2, freedom: 3, social: -1}, 'self')
    ], {at: 200}),
    s('e02', 0, 'nature', '走得快与看得细', '河边新来的晨步小队总爱比谁先走到桥头。{n}停下指给你看，一只小鸟正在芦苇间衔草，队伍已经走远。', [
      c('留下看它把巢补好', '你们猜了半天鸟巢的入口，回程才发现一路都在聊天。', 0, {mind: 2, social: 1, energy: -1}, 'science'),
      c('和队伍约个折返点', '你把各自的步速说清楚，大家终于能在桥下汇合。', 1, {health: 2, nerve: 1, energy: -2}, 'self'),
      c('按自己的路线散步', '你绕开了比赛似的脚步声，给自己留了一个安静的早晨。', 2, {mood: 2, freedom: 1, social: -1}, 'self')
    ]),
    s('e03', 0, 'community', '工具箱的第二份工作', '社区想开一个修理角，{n}来借你那箱用了多年的工具。年轻志愿者想扫码登记，几位老邻居嫌这一步麻烦。', [
      c('陪大家试修一下午', '纸本和扫码登记都留了下来，第一盏台灯重新亮起时大家都笑了。', 0, {skill: 2, social: 2, energy: -2}, 'craft'),
      c('把借还规则先讲明白', '你争取到固定保管人，工具箱总算不用在几户人家之间失踪。', 1, {nerve: 2, meaning: 1, mood: -1}, 'team'),
      c('只借出不常用的几件', '你留下了最顺手的钳子，修理角仍收到了够用的一小套工具。', 2, {freedom: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e04', 0, 'work', '晚辈问起捷径', '一位刚入行的人托{n}找到你，想问怎样最快做出成绩。你记得自己踩过的坑，也发现如今的行当已经变了许多。', [
      c('一起拆解眼前的难题', '你说起一次失败，对方则教你一个新工具，谈话成了双向请教。', 0, {mind: 2, meaning: 2, energy: -2}, 'science'),
      c('约定做一份付费辅导', '你给经验划出了时间和价格，也给下次见面留下明确的目标。', 1, {money: 2, skill: 1, social: -1}, 'craft'),
      c('分享旧笔记后婉拒', '你把能用的几页圈出来，承认有些新问题需要他们自己作答。', 2, {freedom: 2, meaning: 1, social: -1}, 'self')
    ]),
    s('e05', 0, 'art', '合唱团的空位', '合唱团要参加街区演出，{n}说前排还空着一个位置。你唱得熟，站到人前却会紧张；排练也正好撞上惯常的休息日。', [
      c('和搭档互相练习', '两个人一遍遍对气口，演出前的紧张慢慢变成了共同期待。', 0, {art: 2, social: 2, energy: -2}, 'arts'),
      c('争取一次独唱试音', '你把最喜欢的一句唱给大家听，嗓子发紧也没有停下来。', 1, {nerve: 3, art: 1, mood: -1}, 'arts'),
      c('坐在后排安心合唱', '你的声音融进了熟悉的和声，散场后仍有力气绕路买花。', 2, {mood: 2, energy: 1, nerve: -1}, 'self')
    ]),
    s('e06', 0, 'art', '展签上的陌生词', '小展馆的年轻策展人用了许多新词，同行的{n}看得皱眉。你认得展品里的旧物，却说不准这些解释究竟在讲什么。', [
      c('和策展人交换记忆', '你讲出物件当年的用法，对方把你的故事记在了展签补页上。', 0, {mind: 2, meaning: 2, energy: -1}, 'science'),
      c('提议重写一张展签', '你试着把难懂的词改成一段日常话，也接受了对方的一处修改。', 1, {art: 2, nerve: 2, energy: -2}, 'arts'),
      c('挑自己喜欢的慢慢看', '你在一盏旧灯前站了很久，没有弄懂全部，也带走了一点光。', 2, {mood: 2, freedom: 1, mind: -1}, 'self')
    ]),
    s('e07', 0, 'home', '夏天还没报废', '用了好多年的电扇开始发出杂音，{n}提议直接换一台。附近修理店愿意看看，但也说明不一定能修好。', [
      c('请人修好再用一阵', '修理师傅换下一个小零件，你听着恢复平稳的风声松了口气。', 0, {meaning: 2, mood: 1, money: -2}, 'craft'),
      c('比较几种替换方案', '你把噪声、重量和费用写在纸上，选了一台自己搬得动的。', 1, {mind: 2, freedom: 1, money: -3}, 'science'),
      c('先借用闲置的小风扇', '邻居腾出一台备用机，你暂时不用在这个下午作出决定。', 2, {energy: 2, social: 1, freedom: -1}, 'team')
    ]),
    s('e08', 0, 'family', '群聊里的一排红包', '家人群里正为一次聚会凑钱，有人习惯发大红包，也有人只发了表情。{n}问你要不要照着最阔绰的那份来。', [
      c('带一道拿手菜赴约', '你把那盘菜摆上桌，话题从红包转到了大家各自的近况。', 0, {family: 2, meaning: 1, energy: -2}, 'team'),
      c('说好每个人量力而行', '你先写下自己的预算，群里几个沉默的人也终于开了口。', 1, {freedom: 2, nerve: 2, social: -1}, 'self'),
      c('送一份小而用心的礼物', '礼物没占多大地方，却让收礼的人想起你们共有的一件旧事。', 2, {family: 2, mood: 1, money: -1}, 'arts')
    ]),
    s('e09', 0, 'travel', '淡季的小城', '你和{n}看中了同一座小城。旅行团的行程排得很满，自由行又要自己做功课，车票旁边空着的日期格外诱人。', [
      c('一起做一份慢行计划', '你们删掉了一半景点，给临时看见的小巷和长椅留出位置。', 0, {social: 2, freedom: 2, energy: -2}, 'team'),
      c('独自订一条新路线', '你第一次亲手串起几段交通，出发前的忐忑也带着期待。', 1, {nerve: 2, mind: 2, money: -3}, 'science'),
      c('先去城边住上一晚', '短短一晚已经足够换一片窗外的树影，回家时没有太疲倦。', 2, {mood: 2, energy: 1, money: -1}, 'self')
    ]),
    s('e10', 0, 'work', '熟悉的临时邀约', '原来的团队突然缺人，{n}问你能否回去帮一个月。你很熟悉那些流程，却已经答应自己不再让工作占满生活。', [
      c('帮他们把新人带上手', '你把常遇到的问题讲给接手的人，最后一天终于不用再留电话守夜。', 0, {meaning: 2, social: 2, energy: -3}, 'team'),
      c('约定固定时段再答应', '你把可用时间写进安排，拿到了报酬，也保住了自己的星期天。', 1, {money: 3, freedom: 1, energy: -2}, 'self'),
      c('介绍合适的人接手', '你帮双方牵了线，熟悉的办公室此后有了与你无关的新节奏。', 2, {freedom: 2, energy: 1, meaning: -1}, 'team')
    ]),
    s('e11', 0, 'nature', '阳台分给谁', '阳台只够摆四个花盆。你想种花，{n}偏爱能吃的菜，楼下的小孩又送来一粒不知道会长成什么的种子。', [
      c('每个人认领一只花盆', '花、菜和小小的未知并排晒太阳，浇水成了大家共同惦记的事。', 0, {social: 2, mood: 2, energy: -1}, 'team'),
      c('留一盆做生长记录', '你画下叶子的变化，旁边的人也开始问今天又长高了多少。', 1, {mind: 3, art: 1, energy: -2}, 'science'),
      c('只养最容易照料的一盆', '你腾出一张小椅子，阳台除了长东西，也能坐着发一会儿呆。', 2, {energy: 2, freedom: 2, art: -1}, 'self')
    ]),
    s('e12', 0, 'community', '一笔公共经费', '活动室有一笔小预算。有人要买音响，有人想添棋桌，{n}则希望为行动不便的邻居留几把靠背椅，谁也说服不了谁。', [
      c('一起试出最常用的组合', '大家搬动旧家具试坐一遍，终于把钱花在了每天都有人用的地方。', 0, {social: 2, meaning: 2, energy: -2}, 'team'),
      c('为靠背椅认真发言', '你说起几位常站着旁听的人，这个小需求在讨论里有了分量。', 1, {nerve: 2, meaning: 2, mood: -1}, 'self'),
      c('把意见写下交给负责人', '你没有留下争论到最后，纸上清楚的建议仍被贴进了会议记录。', 2, {energy: 2, freedom: 1, social: -1}, 'self')
    ]),
    s('e13', 0, 'family', '差一点的老味道', '年轻亲友照着你的菜谱做了一桌饭，却说怎么也做不出记忆里的味道。{n}笑着问，是哪一步你舍不得写出来。', [
      c('一起边做边重新量一遍', '那些凭手感的动作变成了能说清的步骤，厨房里多了几阵笑声。', 0, {family: 3, skill: 1, energy: -2}, 'craft'),
      c('鼓励他们改出自己的版本', '对方加了一样你没试过的配料，你认真尝过后又夹了一筷子。', 1, {art: 2, freedom: 1, family: -1}, 'arts'),
      c('约好下次只做一道菜', '你们把大餐缩成一小锅，少了忙乱，也留出坐下来聊天的时间。', 2, {energy: 2, family: 1, skill: -1}, 'self')
    ]),
    s('e14', 0, 'community', '屏幕前的两种队伍', '小剧场只剩线上余票，{n}正在帮几位邻居操作。后面的年轻人赶时间，售票口的人也被不同的问题喊得团团转。', [
      c('把常用步骤画给大家', '你和年轻观众各帮一位，排队的人终于开始慢慢往前移动。', 0, {social: 2, skill: 2, energy: -2}, 'team'),
      c('请工作人员保留人工入口', '你把问题讲得具体，售票口腾出了一个专门解答的时段。', 1, {nerve: 2, meaning: 1, mood: -1}, 'self'),
      c('换一场人少的日场', '你放下了这次抢票，选了一个能从容走进剧场的下午。', 2, {energy: 2, mood: 1, freedom: -1}, 'self')
    ]),
    s('e15', 0, 'home', '空房间的来客', '一位正在换工作的亲友想借住几周，{n}也觉得可以互相照应。那间空房平时放着你的书和半成品，一切都要重新安排。', [
      c('一起定好居住的小约定', '你们讲清做饭和安静时段，搬开的书也在客厅找到新位置。', 0, {family: 2, social: 1, freedom: -2}, 'team'),
      c('只答应一个明确的期限', '你把结束日期写进日历，对方知道这份帮助也有需要尊重的边界。', 1, {freedom: 2, nerve: 1, mood: -1}, 'self'),
      c('帮忙找附近的落脚处', '你陪对方看了一间合适的小屋，回家后仍能摊开自己的半成品。', 2, {freedom: 2, family: 1, energy: -1}, 'team')
    ]),
    s('e16', 0, 'home', '衣柜里的旧工装', '换季时翻出一件旧工装，袖口已经磨白。{n}说社区正收集旧行业物件，你想起当年穿着它回家的许多个傍晚。', [
      c('连同一段故事捐给展览', '你在卡片上写下它的来历，布料上的磨痕第一次被人仔细看见。', 0, {meaning: 3, social: 1, mood: -1}, 'team'),
      c('把它改成日常用的包', '旧口袋换了位置，熟悉的颜色又跟着你走进了新的日子。', 1, {skill: 2, art: 2, energy: -2}, 'craft'),
      c('折好放进记忆箱', '你只留下最想留的一件，关上箱子时衣柜已经宽敞了不少。', 2, {mood: 2, energy: 1, meaning: -1}, 'self')
    ]),
    s('e17', 0, 'art', '夜色里的第一次长曝', '摄影小组约在桥边拍灯影，{n}带来一个你没用过的三脚架。天渐渐黑了，手机屏幕上的按钮却越看越陌生。', [
      c('和年轻组员互相取景', '对方帮你调好按钮，你替对方发现了水面上最有意思的一道光。', 0, {art: 2, social: 2, energy: -2}, 'arts'),
      c('试着拍出自己的版本', '你删了几张模糊照片，最后留下的那张仍有抖动，却很像此刻。', 1, {skill: 2, nerve: 2, energy: -2}, 'craft'),
      c('坐下欣赏大家拍摄', '你没带回满意的照片，倒记住了桥灯亮起时河水的颜色。', 2, {mood: 2, energy: 1, art: -1}, 'self')
    ]),
    s('e18', 0, 'family', '临时取消的约定', '盼了好几天的见面被临时取消，对方要处理家里的急事。{n}说下次再约就好，你还是对着已经买好的点心发了会儿呆。', [
      c('问一句有没有需要帮忙的', '简短的通话让你知道了更多缘由，点心也有了另一次送出的机会。', 0, {family: 2, social: 1, energy: -1}, 'team'),
      c('坦诚说出自己的失落', '你没有责怪，只说准备这次见面花了心思，对方认真约了新日期。', 1, {nerve: 2, freedom: 1, mood: -1}, 'self'),
      c('给自己安排一个小下午', '你泡了茶，把最喜欢的那块点心留给自己，日子也缓缓接上了。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e19', 0, 'family', '三个周末凑不到一起', '一家人的日程总对不上，有人只有周六早晨空闲，有人要轮班。{n}提议你来迁就所有时间，可你也刚报名了一门课。', [
      c('把聚餐拆成两次短相聚', '一顿饭变成一碗面和一次散步，每个人都多了开口聊天的机会。', 0, {family: 3, social: 1, energy: -2}, 'team'),
      c('保留上课的那个下午', '你认真守住了课程，大家开始把你的安排也当成需要尊重的事。', 1, {freedom: 2, nerve: 2, family: -1}, 'self'),
      c('这次先寄出一封小信', '你写下最近学会的新东西，没能见面的一周仍有了彼此的消息。', 2, {family: 1, energy: 2, social: -1}, 'arts')
    ]),
    s('e20', 0, 'art', '录音里有停顿', '地方档案馆想录下普通人的工作经历。{n}替你打开录音笔，你说到一段旧事时停了下来，忽然不想把一切讲得那么完整。', [
      c('说一段愿意分享的往事', '你保留了几处沉默，采访的人也学会等你自己把话接下去。', 0, {meaning: 3, social: 1, energy: -2}, 'team'),
      c('先约定哪些内容不公开', '确认过能删去的部分，你终于可以按照自己的方式讲述。', 1, {freedom: 2, nerve: 2, mood: -1}, 'self'),
      c('改成写一页私人的笔记', '录音笔关了，你在纸上留下了一个只需要自己知道的细节。', 2, {art: 2, mood: 1, social: -1}, 'arts')
    ]),
    s('e21', 0, 'community', '泡茶也分门派', '活动室的茶桌忽然热闹起来，每个人都说自己的泡法最好。{n}把茶壶递给你，等着你替某一边说句话。', [
      c('各泡一杯让大家慢慢尝', '争论变成了几杯不同的香气，有人承认自己原来喜欢另一种。', 0, {social: 2, mood: 2, energy: -1}, 'team'),
      c('认真示范自己的做法', '你讲出水量和等待的习惯，也发现解释经验比熟练操作更费心。', 1, {skill: 2, nerve: 1, energy: -1}, 'craft'),
      c('端杯白水坐在旁边听', '你没加入输赢的讨论，倒听见了几段大家学泡茶时的趣事。', 2, {energy: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e22', 0, 'community', '桌游里的新规则', '年轻人带来一盒合作桌游，{n}读了三遍说明还是弄不懂。轮到你们的第一回合，有人已经急着替大家作决定。', [
      c('请大家演示一轮再开局', '失败了一次之后，桌边每个人终于都能说出自己的打算。', 0, {mind: 2, social: 2, energy: -2}, 'science'),
      c('坚持自己试着走这一步', '你的选择让局面变得复杂，也换来了第一次真正参与的兴奋。', 1, {nerve: 2, mind: 1, mood: -1}, 'self'),
      c('这一局先当记录员', '你记下每一步变化，下局开始时已经能看懂几种常用配合。', 2, {mind: 2, energy: 1, social: -1}, 'science')
    ]),
    s('e23', 0, 'work', '徒弟改了你的方法', '跟你学手艺的人用新工具做出了成品，和你坚持多年的步骤很不一样。{n}夸它利落，你一时说不清心里是骄傲还是失落。', [
      c('请对方把新方法教给你', '你们并排做了两个版本，老经验和新工具各有派上用场的时候。', 0, {mind: 2, skill: 2, energy: -2}, 'science'),
      c('办一次公开的工艺对照', '你把自己的细节展示得更清楚，也承认有一项结果出乎意料。', 1, {nerve: 2, skill: 2, mood: -1}, 'craft'),
      c('留下旧法供愿意的人学', '你给旧步骤画了图，把余下的选择交还给来学的人。', 2, {meaning: 2, freedom: 1, social: -1}, 'arts')
    ]),
    s('e24', 0, 'community', '又路过那间咖啡馆', '你曾在这里认真想过与人相识。咖啡馆换了招牌，{n}问你，过了这些年，对亲近一个人的期待有没有变化。', [
      c('聊聊如今想要的陪伴', '你说起从前没有注意的小事，谈话让彼此的距离近了一点。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('给未来再留一张空椅子', '你报名了一次兴趣聚会，准备重新认识别人，也重新介绍自己。', 1, {nerve: 2, freedom: 2, energy: -2}, 'self'),
      c('把当年的心情写下来', '你没有急着为往事下结论，只记住那时愿意尝试的自己。', 2, {art: 2, mood: 1, social: -1}, 'arts')
    ], {need: 'date'}),
    s('e25', 0, 'home', '为自己留的一张桌', '多年前你决定暂不进入婚恋市场，此后也经营了自己的日常。{n}来看你，发现那张一个人用的小桌如今摆满了书和手作。', [
      c('邀请朋友各带一道菜', '桌子临时拼大了一点，你熟悉的日常容下了几种新的声音。', 0, {social: 3, mood: 1, energy: -2}, 'team'),
      c('给自己添一件喜欢的器物', '你认真挑了一只杯子，承认自己的喜好值得占据一点空间。', 1, {freedom: 2, mood: 2, money: -2}, 'self'),
      c('照旧安静地吃一顿饭', '窗外的灯一盏盏亮起，你把今天过得从容，也给明天留了余地。', 2, {energy: 2, freedom: 2, social: -1}, 'self')
    ], {need: 'solo'}),
    s('e26', 1, 'care', '重新量一量日子', '一天里的几件事排在一起，开始让你觉得有些吃力。{n}问你最舍不得放下哪一件，你看着日程表，决定重新安排节奏。', [
      c('请熟人一起分担琐事', '你把具体需要说出来，别人帮得轻松，你也留下了喜欢的活动。', 0, {energy: 3, social: 2, freedom: -1}, 'team'),
      c('只为最在意的事留时间', '你划掉了几项惯例，空出来的时段终于能用在真正惦记的事情上。', 1, {meaning: 2, freedom: 2, social: -1}, 'self'),
      c('先给本周多留些空白', '你让日程松了下来，发现慢一点之后，几件小事又有了滋味。', 2, {energy: 3, mood: 1, skill: -1}, 'self')
    ], {at: 235}),
    s('e27', 1, 'nature', '长椅正好晒到太阳', '小公园的长椅换了位置，下午正好能晒到太阳。{n}想把这里变成聊天的固定集合点，旁边有人却更喜欢独自安静坐着。', [
      c('一起约好热闹的时段', '聊天和安静都有了各自的时间，熟悉的长椅开始迎来不同的人。', 0, {social: 2, meaning: 1, energy: -1}, 'team'),
      c('为安静的半边争取空间', '你把椅子稍稍挪开，想独处的人不用再为离席解释那么多。', 1, {freedom: 2, nerve: 1, social: -1}, 'self'),
      c('带一本书随遇而坐', '你读了几页，也听了一阵树叶声，这个下午没有必须完成的谈话。', 2, {mood: 2, energy: 2, social: -1}, 'self')
    ]),
    s('e28', 1, 'community', '购物袋有点沉', '市场回来时，你发现今天买得比预计多。{n}恰好路过，问要不要搭把手；你不想麻烦人，又不愿一路停停走走。', [
      c('请对方帮提最沉的一袋', '你们一路聊到门口，对方也坦白说有件小事想向你请教。', 0, {energy: 3, social: 2, freedom: -1}, 'team'),
      c('回摊位商量分次取货', '摊主答应替你留一部分，你为以后买菜找到了更轻松的办法。', 1, {freedom: 2, skill: 1, energy: -1}, 'craft'),
      c('找个座位休息再慢慢走', '你把回家的时间放宽，坐着看完了市场里最后一阵热闹。', 2, {energy: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e29', 1, 'art', '街坊记得另一种版本', '社区征集老街故事，你讲的那家面馆，{n}却记得是另一位老板。几个人越说越热闹，谁都拿不出当年的照片。', [
      c('把不同记忆一起留下', '故事旁边多了几条注记，老街在众人的讲述里变得更宽了一点。', 0, {mind: 2, social: 2, energy: -2}, 'science'),
      c('约人去找当年的店牌', '你们问了几家老店，找到一点新线索，也保留了仍说不准的地方。', 1, {mind: 3, nerve: 1, energy: -2}, 'science'),
      c('只写自己确实经历的一餐', '你收起了对整条街的断言，热汤端上桌的那个细节却十分清楚。', 2, {art: 2, meaning: 2, social: -1}, 'arts')
    ]),
    s('e30', 1, 'community', '把钥匙交给后来的人', '你保管活动室的钥匙已经很久。{n}提议让年轻志愿者轮值，对方带来许多新点子，也似乎不太在意你熟悉的规矩。', [
      c('陪新负责人值守一次', '你讲明几条旧规矩的缘由，也让新点子在一个下午里试着落地。', 0, {social: 2, meaning: 2, energy: -2}, 'team'),
      c('只保留真正必要的交接项', '长长的清单缩成一页，钥匙终于可以交出去，你也腾出了手。', 1, {freedom: 3, skill: 1, mood: -1}, 'craft'),
      c('交接后给自己放个假', '你第一次以普通来客的身份推门进去，坐在哪儿都不用先想着安排。', 2, {energy: 3, freedom: 1, meaning: -1}, 'self')
    ]),
    s('e31', 1, 'community', '大字也要好看', '年轻人请你试用社区的新页面。{n}点着屏幕问哪里不顺手，你发现字虽然放大了，常用的按钮却被挤到了看不见的地方。', [
      c('和测试者走完一次操作', '你们找出了几个绊脚的地方，年轻人认真记下了你停顿的每一步。', 0, {mind: 2, meaning: 2, energy: -2}, 'science'),
      c('画出自己希望的排布', '你用几张纸摆出理想的页面，对方发现这个方案意外地清楚。', 1, {art: 2, nerve: 2, energy: -2}, 'arts'),
      c('只反馈最影响使用的一项', '你把那个难找的按钮圈了出来，留下一条具体意见就去休息。', 2, {energy: 2, meaning: 1, social: -1}, 'self')
    ]),
    s('e32', 1, 'community', '被围起来的近路', '常走的小路正在施工，绕行要多过一处路口。{n}说年轻人都走得很快，你却发现几位熟面孔最近不来活动室了。', [
      c('约大家结伴走一回', '你们慢慢试出能歇脚的路线，缺席的熟面孔又重新坐到桌边。', 0, {social: 3, meaning: 1, energy: -2}, 'team'),
      c('把绕行困难反馈给社区', '你标明了休息点和路口，一份具体的地图比笼统抱怨更容易被听见。', 1, {nerve: 2, meaning: 2, energy: -2}, 'craft'),
      c('暂时改约在楼下见面', '你们换了一个近些的地方，活动缩小了一点，聊天却没有断。', 2, {energy: 2, social: 1, freedom: -1}, 'self')
    ]),
    s('e33', 1, 'care', '陪同也是一份安排', '一次例行预约需要有人陪同，家里几个人的时间刚好冲突。{n}愿意帮你问问，你却也想自己参与决定怎么安排这一天。', [
      c('把需要的帮助逐项讲清', '大家各接一小段任务，你保留了自己能处理的部分，事情顺利接上。', 0, {family: 2, energy: 2, freedom: -1}, 'team'),
      c('挑一个对自己更合适的时段', '你主动协调了时间，日历上的安排终于也照顾到你自己的节奏。', 1, {freedom: 2, nerve: 2, energy: -2}, 'self'),
      c('先写好想问的问题', '几行清楚的记录替你省下临场的忙乱，也让陪同的人知道如何帮忙。', 2, {mind: 2, energy: 1, mood: -1}, 'science')
    ]),
    s('e34', 1, 'family', '旧地址来的一封信', '一封迟到的信辗转到了你手里，信封上还写着早已搬离的地址。{n}帮你认出寄信人的名字，你想起许久没有联系的一段关系。', [
      c('写一封不赶时间的回信', '你从最近的小事写起，旧日的距离在一页纸上慢慢缩短。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('主动约一次电话重逢', '接通前你想了许多开场白，最后还是从一句好久不见说起。', 1, {nerve: 2, mood: 2, energy: -1}, 'self'),
      c('把信夹进最喜欢的书', '你暂时没有回复，先允许那段旧时光在书页之间安稳地待一会儿。', 2, {mood: 2, art: 1, social: -1}, 'arts')
    ]),
    s('e35', 1, 'family', '一桌饭里的不同口味', '你想照老习惯准备一桌饭，来客却各有吃不惯的东西。{n}愿意掌勺一半，你开始担心最后谁也尝不到自己喜欢的味道。', [
      c('把几道菜分成小份来做', '大家各自调味又互相尝了一口，饭桌上的不同反而成了话题。', 0, {family: 2, skill: 2, energy: -2}, 'craft'),
      c('保留一道自己的招牌菜', '你把最拿手的味道端出来，也认真尝了别人带来的新做法。', 1, {freedom: 2, mood: 1, energy: -1}, 'self'),
      c('这次让年轻人安排菜单', '你少操心了几件事，坐下吃饭时终于能把别人的近况听完整。', 2, {energy: 3, family: 1, skill: -1}, 'team')
    ]),
    s('e36', 1, 'art', '听不懂的歌也有故事', '邻家的年轻人分享了一首节奏很快的歌，{n}说听两句就头疼。对方却认真说，这首歌陪自己熬过了很难的一段时间。', [
      c('请对方讲讲最喜欢的一句', '你未必喜欢这种唱法，却听明白了年轻人把什么心事放在里面。', 0, {social: 2, mind: 2, energy: -1}, 'team'),
      c('交换一首自己的旧歌', '两种旋律轮流响起，你们发现某些难说的话并不只属于一个年纪。', 1, {art: 2, nerve: 1, mood: -1}, 'arts'),
      c('记下歌名以后慢慢听', '你没有勉强自己立刻喜欢，仍给这段分享留了一个认真回应的位置。', 2, {energy: 2, mind: 1, social: -1}, 'self')
    ]),
    s('e37', 1, 'community', '孩子问起从前的游戏', '楼下几个孩子觉得旧式游戏很奇怪，问没有手机的下午究竟怎么过。{n}递给你几颗石子，等着看你能不能玩出花样。', [
      c('蹲下来教一轮简单玩法', '孩子们很快加了新规则，熟悉的游戏在笑声里长出了不同的样子。', 0, {social: 2, meaning: 2, energy: -2}, 'team'),
      c('把旧规则画成一张小卡', '你边画边补上忘记的细节，卡片被带走时还留着新涂的颜色。', 1, {art: 2, skill: 2, energy: -2}, 'craft'),
      c('坐在一旁讲讲当年的趣事', '你没有亲自上场，几个孩子却一边试一边追问那时候的朋友。', 2, {meaning: 2, energy: 1, health: -1}, 'arts')
    ]),
    s('e38', 1, 'community', '牌桌旁的一张空椅子', '一位常来的老友搬走了，固定的牌局少了一个人。{n}提议邀请新住户加入，有人仍想把那张椅子空着，等一个不确定的重逢。', [
      c('请新人来试一局', '你们讲起老友的趣事，也为新来的人慢慢腾出了一个真实的位置。', 0, {social: 3, mood: 1, energy: -1}, 'team'),
      c('把牌局换成一次远程聊天', '屏幕里的老友带大家看了新窗外的景色，这次聚会有了不同的玩法。', 1, {skill: 2, social: 2, energy: -2}, 'craft'),
      c('这周先去旁边散散步', '你们绕着小公园走了一圈，怀念没有消失，日常也继续往前。', 2, {health: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e39', 1, 'nature', '望远镜换了一双眼睛', '你在河边看鸟时遇到一个初学者，对方急着记下所有名字。{n}把望远镜递来，一只不起眼的小鸟却让你们争论了半天。', [
      c('一起记录能看清的特征', '你们暂时留下了问号，观察本身反而比争出名字更让人投入。', 0, {mind: 3, social: 1, energy: -1}, 'science'),
      c('回去查证后再告诉对方', '你翻到一张相似的图，也发现还缺一处关键特征需要下次再看。', 1, {mind: 2, skill: 1, energy: -2}, 'science'),
      c('把望远镜交给对方多看会儿', '你坐在一旁听惊喜的低声描述，想起自己第一次看见它们的下午。', 2, {meaning: 2, energy: 1, freedom: -1}, 'team')
    ]),
    s('e40', 1, 'travel', '车站里换一个节奏', '短途出行的换乘时间比想象中紧，{n}已经拉着箱子往前赶。你看了一眼下一班的时刻，开始重新估量这趟路该怎么走。', [
      c('请同行人一起放慢脚步', '你们接受了稍晚的抵达时间，路上的谈话终于不用追着脚步跑。', 0, {energy: 2, social: 2, money: -1}, 'team'),
      c('重新安排更从容的路线', '多花的一点费用换来少一次折返，你把行程改得更合自己的节奏。', 1, {freedom: 2, skill: 1, money: -2}, 'craft'),
      c('在候车厅休息后再出发', '你喝完一杯温水，看着窗外的列车来去，承认今天也可以慢慢到达。', 2, {energy: 3, mood: 1, freedom: -1}, 'self')
    ]),
    s('e41', 1, 'art', '作品旁边的年龄标签', '社区准备展示你的手作，标题里却只写了年纪。{n}觉得这样更吸引人，你看着作品，想让大家也看看那些认真打磨过的细节。', [
      c('补上一段制作的故事', '参观的人开始问材料和步骤，你终于能聊起真正投入心思的部分。', 0, {meaning: 2, social: 2, energy: -1}, 'team'),
      c('请他们按作品来命名', '你把想法说清楚，新的标题留下了年龄，也给作品本身留足了位置。', 1, {nerve: 2, freedom: 2, mood: -1}, 'self'),
      c('只展出最想分享的一件', '小小的一角安静了下来，你不用解释全部，也能把喜欢的部分留下。', 2, {energy: 2, art: 1, social: -1}, 'arts')
    ]),
    s('e42', 1, 'community', '图书馆的轻一点计划', '你借的几本大书每次带回家都很沉，{n}提起社区想试办送书服务。年轻志愿者问，除了搬运，你们还希望他们帮什么。', [
      c('和大家一起整理借阅需求', '书单旁边多了几条真实的生活习惯，服务的第一趟少走了许多弯路。', 0, {social: 2, meaning: 2, energy: -2}, 'team'),
      c('试一试新的阅读方式', '你挑了一本容易上手的电子书，摸索过后仍给纸书留着位置。', 1, {skill: 2, mind: 2, mood: -1}, 'science'),
      c('每次只借一本慢慢读', '书包轻了下来，一本书也因为反复翻看留下了更多自己的笔记。', 2, {energy: 2, mind: 1, freedom: -1}, 'self')
    ]),
    s('e43', 1, 'community', '一小时也算一份力', '街区市集缺志愿者，完整班次要忙一整天。{n}问你愿不愿意来，你很想参与，却不确定自己能不能一直站着。', [
      c('约好坐着值守一个时段', '一小时里你帮许多人找到摊位，交班时还留着继续逛一逛的力气。', 0, {meaning: 2, social: 2, energy: -1}, 'team'),
      c('提议把岗位拆得更灵活', '几个原本犹豫的人也报了名，小小的改动让市集多了几张熟面孔。', 1, {nerve: 2, meaning: 2, energy: -2}, 'self'),
      c('作为来客认真支持一摊', '你坐着听完摊主的介绍，把参与的方式缩小到自己舒服的分量。', 2, {mood: 2, energy: 1, money: -1}, 'self')
    ]),
    s('e44', 1, 'family', '照片背面的名字', '整理相册时，你和{n}都没能认出角落里的一个人。照片背面只有半个名字，家人却希望你能把每一张都讲清楚。', [
      c('邀请大家补上各自记得的事', '相册旁多了几种笔迹，空白仍在，却不再只由你一个人承担。', 0, {family: 3, social: 1, energy: -2}, 'team'),
      c('认真标出确定和不确定之处', '你用两种颜色做了注记，也给后来翻相册的人留下继续寻找的余地。', 1, {mind: 2, meaning: 2, energy: -2}, 'science'),
      c('先挑三张最想讲的照片', '你把故事缩到一个轻松的下午，最清楚的笑声和天气都留了下来。', 2, {energy: 2, family: 1, skill: -1}, 'arts')
    ]),
    s('e45', 1, 'community', '忘年之交的新忙碌', '最近常聊天的年轻朋友忙起了新工作，消息隔很久才回。{n}说这很正常，你仍有点想念那些一起争论电影的晚上。', [
      c('约一个双方都轻松的频率', '你们把每天闲聊改成偶尔长谈，联系少了一点，话题仍接得上。', 0, {social: 2, mood: 1, freedom: -1}, 'team'),
      c('主动认识新的同好', '你走进另一场放映，熟悉的电影话题帮你和陌生人打开了话匣。', 1, {social: 2, nerve: 2, energy: -2}, 'self'),
      c('把想说的话写成观影札记', '你不急着等一个回复，那些看完就想说的句子有了自己的去处。', 2, {art: 2, freedom: 2, social: -1}, 'arts')
    ]),
    s('e46', 1, 'home', '停电后的楼道', '晚饭后整栋楼忽然停电，走廊里响起找手电筒的声音。{n}正在确认恢复时间，几个平时不见面的邻居靠着窗聊了起来。', [
      c('和邻居互通需要的消息', '你们记下谁需要照应，暗下来的楼道因为几声应答没有那么陌生。', 0, {social: 3, meaning: 1, energy: -1}, 'team'),
      c('整理一份共用的联系表', '大家同意留下常用联系方式，这次短暂的不便变成了以后的照应。', 1, {skill: 2, meaning: 2, energy: -2}, 'craft'),
      c('安顿好自己等灯再亮', '你把手边的东西摆妥，靠窗听了一阵夜声，没让自己忙得太累。', 2, {energy: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e47', 1, 'nature', '树下又长出了新芽', '花园里一棵老树被移走了，原来的阴影换成一片亮地。{n}准备种新的植物，几个常在树下坐的人都觉得心里空了一块。', [
      c('一起挑一株愿意照料的苗', '大家把旧树的故事讲给新来的孩子，泥土里也多了一点新期待。', 0, {meaning: 2, social: 2, energy: -2}, 'team'),
      c('为旧树做一块小小记忆牌', '你画出了熟悉的树冠，把原来那片阴影留在了另一种地方。', 1, {art: 2, meaning: 2, energy: -2}, 'arts'),
      c('选个新的位置晒太阳', '你仍会望向树原来的方向，也慢慢习惯了另一张长椅的风景。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e48', 1, 'family', '手机里塞满的日常', '手机提醒照片空间不够了，{n}帮你翻看，一连几十张都是同一盆花。别人觉得重复，你却记得每次按下快门时细微的变化。', [
      c('一起选出有故事的一小册', '你说出照片之间的差别，对方第一次发现那盆花陪你过了多少天。', 0, {family: 2, meaning: 2, energy: -2}, 'team'),
      c('学习把原图分批归档', '你给照片按季节取了名字，下次想找时不用再从头滑到尾。', 1, {skill: 3, freedom: 1, energy: -2}, 'craft'),
      c('只打印最喜欢的几张', '几张小照片摆到了桌面，最常惦记的日子不用打开屏幕也能看见。', 2, {mood: 2, art: 1, money: -1}, 'arts')
    ]),
    s('e49', 1, 'home', '住久之后的修缮单', '当年决定买房，给你留下了熟悉的住处，也留下需要维护的角落。{n}拿来一份修缮安排，你开始考虑怎样让日常更省力。', [
      c('和熟人梳理常用的地方', '你们从每天的动线出发，只改了几处，却让拿取和通行顺手不少。', 0, {energy: 2, social: 1, money: -2}, 'team'),
      c('为自己的偏好争取一处改动', '你留下那张熟悉的桌子，把周围重新安排，老住处仍看得出你的习惯。', 1, {freedom: 2, mood: 2, money: -3}, 'self'),
      c('先处理一项最迫切的小事', '你没有一次摊开所有工程，完成的小修补已经替日常省下一些力气。', 2, {energy: 2, skill: 1, money: -1}, 'craft')
    ], {need: 'own'}),
    s('e50', 1, 'home', '熟悉街区的新选择', '当年选择租住，生活的落点后来有过几次变化。眼下租约又到商量的时候，{n}带来另一处房源，你舍不得这里常去的小店。', [
      c('和相关的人认真谈谈续住', '你把最在意的条件说明白，也听清了对方的打算，再作下一步安排。', 0, {social: 2, freedom: 1, energy: -2}, 'team'),
      c('去新地方走一遍日常路线', '你从门口走到市场和长椅，亲自比较了以后可能怎样度过一天。', 1, {mind: 2, nerve: 2, energy: -2}, 'science'),
      c('先整理一份生活必需清单', '你把方便、熟悉与费用写下来，复杂的选择暂时变得有迹可循。', 2, {skill: 2, energy: 1, mood: -1}, 'craft')
    ], {need: 'rent'}),
    s('e51', 2, 'home', '把日子搬到窗边', '你把常用的椅子挪到窗边，街道每天都有新的人经过。{n}问以后最想保留什么安排，你想了想，心里浮出几件很小的事。', [
      c('约熟人偶尔来坐一坐', '不用准备丰盛招待，一壶茶已经能让许多话慢慢落在窗边。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('为喜欢的事情留一小段时间', '你把常用的东西放到手边，想做的时候就做一点，没有赶工的日期。', 1, {freedom: 2, mood: 2, energy: -1}, 'self'),
      c('先听听今天街上的声音', '你没有急着安排明天，一阵叫卖声和自行车铃已经装满了这个上午。', 2, {energy: 3, mood: 1, meaning: -1}, 'self')
    ], {at: 270}),
    s('e52', 2, 'home', '收音机的声音', '你喜欢听的广播节目调了时间，{n}帮你找到回放。新的设备操作起来有些陌生，旧收音机却仍摆在最顺手的地方。', [
      c('请对方陪你试一遍回放', '你亲手按下了几次按钮，熟悉的声音终于能在合适的时刻响起。', 0, {skill: 2, social: 1, energy: -1}, 'craft'),
      c('挑几期最想听的存起来', '你把喜欢的节目排成一张短清单，不必每次都在陌生页面里寻找。', 1, {freedom: 2, mind: 1, energy: -1}, 'science'),
      c('按旧时间听一会儿别的节目', '意外听到的故事让你记住一个新名字，熟悉的机器也有了新的用处。', 2, {mood: 2, energy: 1, skill: -1}, 'self')
    ]),
    s('e53', 2, 'community', '这一局不用让', '陪你下棋的年轻人总把好走的棋留给你，{n}在旁边笑而不语。你看得出这份好意，却也有点想认真试一试自己的棋路。', [
      c('约好一起讨论每一步', '棋局慢了下来，双方都说出打算，输掉的一步也能变成有意思的谈话。', 0, {mind: 2, social: 2, energy: -1}, 'science'),
      c('请对方认真下一盘', '你们重新摆好棋子，几次漂亮的应对让你忘了刚才那点别扭。', 1, {nerve: 2, mood: 2, energy: -2}, 'self'),
      c('改玩一盘短一点的残局', '棋子少了，琢磨的趣味还在，你也能在觉得累之前从容收局。', 2, {mind: 2, energy: 1, freedom: -1}, 'self')
    ]),
    s('e54', 2, 'art', '换一支宽一点的笔', '画细线变得比以前费力，{n}带来一支宽头画笔。你习惯了原来的手法，看着纸上晕开的颜色，一时不知道该从哪里开始。', [
      c('和对方各画半张纸', '两种笔触在中间相遇，一幅没有预想过的画慢慢出现在桌上。', 0, {art: 2, social: 2, energy: -1}, 'arts'),
      c('试着画一整片颜色', '你放下了对细节的要求，大片树影里也有自己熟悉的节奏。', 1, {art: 3, nerve: 1, energy: -1}, 'arts'),
      c('先整理喜欢的旧作品', '你挑出几幅仍想再看的画，发现每一种笔触都留着当时的心情。', 2, {mood: 2, energy: 1, skill: -1}, 'self')
    ]),
    s('e55', 2, 'family', '一小锅汤的来往', '隔壁送来一小锅汤，{n}说大家只是顺手多做了一点。你想回一份像样的礼物，又知道忙一整桌饭会让自己很累。', [
      c('请对方留下来一起喝', '汤分进两个碗，送来的心意变成了一段坐着也能分享的时光。', 0, {social: 2, mood: 2, energy: -1}, 'team'),
      c('写张卡片认真说声谢谢', '你写到汤里那一点熟悉的味道，对方读完后把卡片仔细收了起来。', 1, {meaning: 2, art: 1, energy: -1}, 'arts'),
      c('收下心意不急着回礼', '你允许自己安心接受这份照顾，也记下了下次见面想聊的话。', 2, {energy: 2, mood: 1, freedom: -1}, 'self')
    ]),
    s('e56', 2, 'care', '谁来改日历', '几位关心你的人替你排满了这一周，连休息时段都写得清清楚楚。{n}拿着日历来核对，你却发现最想做的一件事不在上面。', [
      c('一起删掉几项不必要的安排', '你说出真正需要的帮助，日历上的空白终于也得到了大家的同意。', 0, {energy: 2, family: 2, freedom: -1}, 'team'),
      c('把自己的愿望加在最前面', '你认真说明那件小事为何重要，其他安排开始围着你的选择调整。', 1, {freedom: 3, nerve: 1, mood: -1}, 'self'),
      c('先约定一天不作额外安排', '你们给这一周留下一天缓冲，窗边的下午不再被新的提醒切碎。', 2, {energy: 3, mood: 1, social: -1}, 'self')
    ]),
    s('e57', 2, 'community', '名字后面的一个记号', '社区活动来了许多新面孔，你总把两个人的名字弄混。{n}提议做姓名牌，几个年轻人也坦白自己记人时常会犯难。', [
      c('一起画有特点的姓名牌', '名字旁多了猫、花和小工具，互相介绍忽然变成了一件轻松的事。', 0, {social: 2, art: 2, energy: -1}, 'arts'),
      c('坦率请对方再介绍一次', '你放下了怕出错的顾虑，对方也放慢语速，讲出更多让人记住的细节。', 1, {nerve: 2, social: 1, energy: -1}, 'self'),
      c('先和身边的一位慢慢聊', '你没有认识全场的人，却清楚记住了一个新朋友喜欢的东西。', 2, {energy: 2, meaning: 1, social: -1}, 'self')
    ]),
    s('e58', 2, 'nature', '天台上的几颗星', '天气晴好的晚上，{n}说从天台能看见几颗亮星。你曾经认得一些星座，如今城市的灯更亮了，夜风也比屋里凉。', [
      c('结伴去看一小会儿', '你们只待到觉得舒服的时候，仍一起找到了那颗最容易认出的星。', 0, {mood: 2, social: 1, energy: -1}, 'team'),
      c('把以前记得的星图画出来', '几条线连接起熟悉的名字，也引来身边的人讲述他们看过的夜空。', 1, {art: 2, mind: 1, energy: -1}, 'science'),
      c('在窗边等月亮经过', '你留在温暖的屋里，月光慢慢移过窗框，也给了这个夜晚一个记号。', 2, {energy: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e59', 2, 'art', '演出留一张近座', '熟悉的合唱团又要演出了，排练已经不适合你参加。{n}把一张靠近出口的票递来，说这次编曲里还留着你教过的一个转音。', [
      c('去听他们把歌唱完', '那个熟悉的转音响起来时，你发现自己的参与仍在别人的声音里。', 0, {meaning: 3, social: 1, energy: -2}, 'team'),
      c('录一段祝福送到后台', '你唱了短短一句，后台回来的语音里挤满了听得出笑意的回应。', 1, {art: 2, nerve: 1, energy: -1}, 'arts'),
      c('请人带回一段演出录音', '你在舒服的时段听完了它，熟悉的旋律让普通的一天变得有些特别。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e60', 2, 'community', '写给陌生学生的一页', '学校想请街坊写一页给未来学生的信，{n}问你愿不愿意参与。你想到许多道理，却觉得他们也许更想知道普通日子是什么样。', [
      c('讲一件曾经犹豫的小事', '你留下当时的困惑和后来的一点发现，信里终于有了一个真实的人。', 0, {meaning: 3, art: 1, energy: -1}, 'arts'),
      c('向年轻人留一个好奇的问题', '你没有替未来作答，反而期待他们会怎样看待你一直想不通的事。', 1, {mind: 2, nerve: 1, energy: -1}, 'science'),
      c('只写一段最喜欢的日常', '窗边的茶、街上的树和饭香留在纸上，这一页不需要再装下全部。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e61', 2, 'home', '桌布上的一个小洞', '用旧的桌布磨出一个小洞，{n}拿来新的一块。你喜欢新布的颜色，也舍不得旧布上几处只有自己知道来历的痕迹。', [
      c('请人陪着补一朵小花', '补丁盖住小洞，也把这一回一起动手的下午缝进了旧桌布。', 0, {art: 2, social: 1, energy: -1}, 'craft'),
      c('把旧布的一角做成杯垫', '熟悉的图案留了下来，新桌布也能铺开，不必一次舍下全部。', 1, {skill: 2, freedom: 1, energy: -1}, 'craft'),
      c('先换新布把旧的收好', '桌面亮了一点，你允许自己以后再决定那些痕迹该放在哪里。', 2, {energy: 2, mood: 1, art: -1}, 'self')
    ]),
    s('e62', 2, 'community', '送书人停留的五分钟', '上门送书的年轻人手里还有一长串地址，{n}替你签收时，你想起刚读到一段很想分享的话，不知道该不该多留对方一会儿。', [
      c('问一句方便聊几分钟吗', '对方说可以坐一小会儿，你们把最想说的话放进了短短的一段时间。', 0, {social: 2, mood: 1, energy: -1}, 'team'),
      c('写张书签留给下次来客', '那句话和你的感想一起夹进书里，等着下一个愿意停下来的人。', 1, {art: 2, meaning: 1, energy: -1}, 'arts'),
      c('收好新书让对方继续赶路', '你道了谢，把想分享的部分记在页边，安静的下午也有了期待。', 2, {energy: 2, mind: 1, social: -1}, 'self')
    ]),
    s('e63', 2, 'nature', '从走遍到看见', '以前常绕整片湖走一圈，如今走到半途就想找地方歇脚。{n}提议换条短些的路，你望着远处的桥，心里仍有一点舍不得。', [
      c('一起找一条有长椅的新路线', '你们慢慢记下哪里能坐，新的短路也有了从前没有注意的风景。', 0, {health: 2, social: 1, energy: -1}, 'team'),
      c('把桥边的景色请人拍回来', '照片里多了对方发现的角度，你在分享中又看了一遍熟悉的地方。', 1, {art: 2, meaning: 1, freedom: -1}, 'arts'),
      c('今天就在湖边坐一会儿', '你没有走完原来的路线，却看清了水面上一阵风怎样慢慢经过。', 2, {energy: 2, mood: 2, health: -1}, 'self')
    ]),
    s('e64', 2, 'community', '新楼挡住的旧天际', '窗外新楼渐渐升高，遮住了你熟悉的一段天际。{n}说楼里会有新的住户，你一边好奇，一边想把从前的景色再记清楚一点。', [
      c('邀请邻居交换旧照片', '不同年份的照片铺满小桌，大家也开始猜测新住户会带来怎样的故事。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('画一幅自己记得的天际', '你没有画准每一栋楼，却留下了那片天空在自己心里的形状。', 1, {art: 3, mood: 1, energy: -1}, 'arts'),
      c('在新景色里找一个小角落', '你发现黄昏会照亮一面新的墙，窗外的日子慢慢又有了可看的地方。', 2, {mood: 2, energy: 1, meaning: -1}, 'self')
    ]),
    s('e65', 2, 'family', '书页上留下的话', '你想给几本喜欢的书找新的读者，{n}帮着问了一圈。每个人想要的理由都不同，有人爱故事，有人只是喜欢你写在页边的字。', [
      c('按各自的兴趣送出去', '书从你手里走向不同的人，几句题赠把相识的缘由也留在了里面。', 0, {meaning: 3, social: 1, energy: -1}, 'team'),
      c('先挑出仍想留在手边的几本', '你没有把整架书都送走，自己的日常仍留着随手翻阅的熟悉部分。', 1, {freedom: 2, mood: 1, social: -1}, 'self'),
      c('给每本书添一张读后小卡', '你用很短的话说明喜欢它的原因，等以后再决定它们各自去哪里。', 2, {art: 2, meaning: 1, energy: -1}, 'arts')
    ]),
    s('e66', 2, 'community', '寄给十年后的小盒子', '街区准备埋一只时间盒，十年后再打开。{n}问你想放什么进去，别人带来了流行物件，你却看中了抽屉里一张普通的购物单。', [
      c('写清购物单背后的这一天', '你把饭菜和街边的价格写成故事，普通的一页也成了时代的小切片。', 0, {meaning: 3, art: 1, energy: -1}, 'arts'),
      c('向未来的人认真提一个问题', '你写下对后来生活的好奇，把答案留给会打开盒子的人去想。', 1, {mind: 2, nerve: 1, energy: -1}, 'science'),
      c('放一片今天落下的叶子', '你没有写长长的话，只标了日期，留下这一季确实经过的颜色。', 2, {mood: 2, meaning: 1, social: -1}, 'self')
    ]),
    s('e67', 2, 'care', '帮忙之前问一句', '最近有人常来帮你准备饭菜，却总按自己的喜好选菜单。{n}看出你吃得不太开心，问要不要把意见直接说给大家听。', [
      c('一起列一份双方省心的菜单', '你说清几样真正喜欢的菜，也听明白帮忙的人有哪些时间上的难处。', 0, {family: 2, mood: 2, energy: -1}, 'team'),
      c('为自己保留一道菜的决定', '你郑重选了今天最想吃的味道，照顾里的小决定重新回到你手里。', 1, {freedom: 3, nerve: 1, mood: -1}, 'self'),
      c('这次先换一份简单的饭', '你们把要求缩到容易完成的程度，饭桌安静下来，也少了几分忙乱。', 2, {energy: 2, mood: 1, freedom: -1}, 'self')
    ]),
    s('e68', 2, 'community', '地图上少画的一道坡', '社区的新地图标着一条很近的路，实际却有一道不好走的坡。{n}请你帮忙看看，年轻绘图者此前从没注意过这个细节。', [
      c('把自己的日常路线讲给他们', '地图上添了休息点和坡度提醒，后来使用的人也能作出更适合的选择。', 0, {meaning: 3, social: 1, energy: -1}, 'team'),
      c('提出一次专门的路线试走', '你负责标出要核对的地方，其他人带回记录，这张图终于多了一层经验。', 1, {skill: 2, nerve: 1, energy: -1}, 'craft'),
      c('只圈出最常遇到的那一处', '一个清楚的小标记让人看见了问题，你也没有把任务接得过满。', 2, {energy: 2, meaning: 1, social: -1}, 'self')
    ]),
    s('e69', 2, 'family', '一句迟了很久的谢谢', '你忽然想起多年前一次得到的帮助，当时忙着往前走，连谢谢都说得匆匆。{n}问起那段往事，你发现自己仍记得许多细节。', [
      c('把这份感谢认真转达出去', '你说清那次帮助怎样改变了一个下午，对方也讲起自己记得的版本。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('为别人做件力所能及的小事', '你把得到过的耐心用在另一个人身上，旧日的善意有了新的去处。', 1, {meaning: 3, nerve: 1, energy: -1}, 'self'),
      c('先把那一天写进自己的笔记', '你不再把这段感谢当作理所当然，纸上的细节让往事重新清晰起来。', 2, {mood: 2, art: 1, social: -1}, 'arts')
    ]),
    s('e70', 2, 'home', '热闹也需要留白', '几位来客约在同一天探望你，屋里很快热闹起来。{n}看着钟问你累不累，你很高兴见到大家，也开始想念一点安静。', [
      c('请大家改成轮流短坐一会儿', '聊天不再挤在一起，每个人都能听到你的回应，你也留得下休息的间隙。', 0, {social: 2, energy: 2, freedom: -1}, 'team'),
      c('坦率说今天先到这里', '你把送客的话说得温和而清楚，来客知道下次怎样陪伴会更舒服。', 1, {freedom: 3, nerve: 1, mood: -1}, 'self'),
      c('留一位熟人陪着安静坐坐', '热闹散去以后，两个人各自做着手边的小事，屋里仍有安心的陪伴。', 2, {energy: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e71', 2, 'family', '没说出口的歉意', '一段旧日争执被偶然提起，{n}说对方未必还放在心上。你知道当年的事情很复杂，也知道自己确实有一句话说得重了。', [
      c('只为自己说重的那句话道歉', '你没有重辩整件旧事，把能承担的一部分说清楚，心里松动了一小块。', 0, {meaning: 2, family: 2, mood: -1}, 'team'),
      c('写一封暂时不寄出的信', '你把委屈和歉意都写完整，第一次允许两种感受在同一页上存在。', 1, {art: 2, freedom: 1, energy: -1}, 'arts'),
      c('承认遗憾再把目光放回今天', '你不再要求记忆立刻圆满，仍认真对待眼前能够温和说出的话。', 2, {energy: 2, mood: 1, meaning: -1}, 'self')
    ]),
    s('e72', 2, 'family', '蜡烛不用插满', '大家想把你的生日办得热闹，{n}拿来一张很长的准备清单。你看着上面的节目，最期待的其实是和几个人好好说会儿话。', [
      c('请每个人带来一个小故事', '生日桌上少了几道程序，多了许多你不知道自己曾留下的细小影响。', 0, {family: 3, meaning: 2, energy: -2}, 'team'),
      c('把庆祝改成自己喜欢的样子', '你删去几项热闹安排，留下喜欢的食物和音乐，这一天终于更像你。', 1, {freedom: 3, mood: 2, social: -1}, 'self'),
      c('分几天慢慢见完想见的人', '短短的相聚散落在平常日子里，每一次点心和问候都有了自己的位置。', 2, {energy: 2, family: 1, freedom: -1}, 'self')
    ]),
    s('e73', 2, 'travel', '旧车票又翻到这一张', '当年决定出门旅行后，你曾留下几张票和随手写的地址。{n}指着其中一张问那边是什么样，你先想起的却是一顿很普通的早饭。', [
      c('把旅途里遇见的人讲出来', '远方在叙述里有了具体的面孔，听故事的人也想起自己的某一次相遇。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('试着在家重做那顿早饭', '味道未必完全一样，熟悉的香气还是把你带回了当时的一小段清晨。', 1, {skill: 2, mood: 2, energy: -1}, 'craft'),
      c('挑一张车票留在书页里', '你不急着把旅程讲完整，某一天翻书时，它还会安静地出现。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ], {need: 'away'}),
    s('e74', 2, 'nature', '没有远行的地图', '当年你决定先留在熟悉的地方，后来许多日子也围着这些街道展开。{n}带来一张空白地图，你发现自己能写出好多旁人不知道的小角落。', [
      c('画出值得慢慢看的街边', '一口老井、一株树和一家小店连成线路，你的日常成了别人的新发现。', 0, {meaning: 3, social: 1, energy: -1}, 'team'),
      c('请人带来一处附近的新风景', '你选择了还没看过的小园子，对方用照片和几片落叶把它带到窗前。', 1, {mind: 2, mood: 2, freedom: -1}, 'science'),
      c('只标上自己最喜欢的一扇窗', '地图上留下一个很小的圆点，你知道从那里曾看见多少个不同的季节。', 2, {mood: 2, art: 1, social: -1}, 'arts')
    ], {need: 'stay'}),
    s('e75', 2, 'home', '这一页写到这里', '第三百回合的光落在窗台上。{n}陪你翻过那些做过选择的日子，热闹、安静、勇敢和犹豫都在其中。这本记录，轮到你写下最后一句。', [
      c('记下那些与我相遇的人', '你写下几个名字，也给没能写完的名字留白。彼此留下的影响，还在日常里继续。', 0, {meaning: 3, social: 2, energy: -1}, 'team'),
      c('给一路走来的自己留句话', '你承认收获，也容纳遗憾。合上这本记录，窗外仍是一个可以慢慢看下去的下午。', 2, {freedom: 2, mood: 3, social: -1}, 'self')
    ], {at: 300}),
    s('e76', 2, 'art', '唱错也能唱完的歌', '你哼起一支旧歌，有一句总想不起词。{n}跟着接了半句，旋律倒是对的，歌词却和你记得的完全不一样。', [
      c('一起把记得的部分唱完', '两种版本碰在一起惹得你们发笑，缺掉的词反而成了这次合唱的记号。', 0, {mood: 2, social: 2, energy: -1}, 'team'),
      c('为忘记的一句写上新词', '新句子带着今天的天气，你听见旧旋律里长出了自己此刻的声音。', 1, {art: 3, nerve: 1, energy: -1}, 'arts'),
      c('听一遍熟悉的老录音', '声音从设备里缓缓流出，你不再急着跟上，只让那段旋律经过。', 2, {energy: 2, mood: 2, social: -1}, 'self')
    ]),
    s('e77', 2, 'family', '菜谱旁的新字迹', '熟悉的菜谱被不同的人翻看过，纸边添了许多改动。{n}问要不要抄一本干净的，你却发现每一种字迹都能让自己想起一个人。', [
      c('请大家把改动的缘由写上', '菜谱不再只有做法，还收进了一家人各自忙碌、想念和尝试的日子。', 0, {family: 3, meaning: 1, energy: -1}, 'team'),
      c('选几页做成自己的小册子', '你把最喜欢的版本排在一起，封面上写了一个只有熟人能懂的名字。', 1, {art: 2, freedom: 2, energy: -1}, 'arts'),
      c('保留原样放在常用的地方', '那些折痕和油渍也留了下来，翻到哪一页，就能讲起哪一段小事。', 2, {mood: 2, energy: 1, skill: -1}, 'self')
    ]),
    s('e78', 2, 'home', '裂了一道缝的小杯子', '喜欢的杯子磕出一道缝，已经不适合继续盛热水。{n}问要不要扔掉，你捧着它想起许多普通早晨，又看向窗台上的小花。', [
      c('请人帮着改作小小花器', '杯子换了用途，花枝从旧杯口探出来，桌面添了一点不同的生气。', 0, {art: 2, social: 1, energy: -1}, 'craft'),
      c('为新的日常挑一只新杯', '你认真试了试重量和手感，允许喜欢的东西在以后换一种样子。', 1, {freedom: 2, mood: 2, money: -1}, 'self'),
      c('先给旧杯拍一张照片', '你记录下光落在裂纹上的样子，不必一直使用，也能记住它曾在这里。', 2, {art: 2, energy: 1, meaning: -1}, 'arts')
    ]),
    s('e79', 2, 'home', '雨把约定留在屋里', '连日的雨让一次期待的出门计划取消了。{n}带着原本准备路上吃的点心来到门口，你听着雨声，想给这一天换个过法。', [
      c('在屋里摆一次小小野餐', '点心摊在桌布上，你们一边听雨，一边谈起本来打算走到的地方。', 0, {mood: 2, social: 2, energy: -1}, 'team'),
      c('请对方讲一件最近的新鲜事', '屋外没去成，别人的一天却慢慢走进来，带着你还没见过的变化。', 1, {mind: 2, meaning: 1, energy: -1}, 'science'),
      c('把点心留到安静的午后', '你们约好改天再见，雨中的半天留给自己，遗憾也慢慢淡了下来。', 2, {energy: 2, mood: 1, social: -1}, 'self')
    ]),
    s('e80', 2, 'community', '落到窗边的纸飞机', '一架纸飞机落在窗台上，楼下孩子正抬头寻找。{n}说飞机上画了一只歪歪扭扭的鸟，你想起自己也曾认真折过这样的东西。', [
      c('请人送回去并附一句夸奖', '孩子又送来一张自己的新画，窗边从此多了一次小小的认识。', 0, {social: 2, mood: 2, energy: -1}, 'team'),
      c('折一个自己记得的式样', '你慢慢压好纸痕，把旧手法托人带下去，等着听它究竟飞得多远。', 1, {skill: 2, meaning: 2, energy: -1}, 'craft'),
      c('招招手请人来取回', '你把飞机好好放在门边，听见楼下道谢的声音，也觉得这个上午轻快起来。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e81', 2, 'community', '长椅不必刻上名字', '街坊想为常聚的小角落起个名字，{n}提议用你的名字，说你为这里做过不少事。你有些不好意思，也想起许多同样忙碌过的人。', [
      c('提议把所有参与者写进故事', '一张小卡收下了不同人的名字，也让后来坐下的人知道这里怎样热闹起来。', 0, {meaning: 3, social: 1, energy: -1}, 'team'),
      c('选一个自己真心喜欢的名字', '你说起某个平常下午的光，大家试着念了几遍，觉得确实很适合这里。', 1, {art: 2, nerve: 1, energy: -1}, 'arts'),
      c('笑着把起名的事交给年轻人', '你留下一条小小建议，然后坐回熟悉的位置，看他们认真商量。', 2, {energy: 2, freedom: 1, meaning: -1}, 'self')
    ]),
    s('e82', 2, 'home', '口袋本还有几页空白', '随身的小本子快写完了，里面有地址、饭菜和偶尔冒出的句子。{n}送来一本新的，你翻着最后几页，想到它们还可以用来记些什么。', [
      c('请身边的人各留一句话', '不同的笔迹填进最后几页，小本子多出了一段由别人陪你写完的结尾。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('记下仍然好奇的几件事', '你写下几个没有答案的问题，合上本子时，明天仍有一点值得期待。', 1, {mind: 2, freedom: 2, energy: -1}, 'science'),
      c('把空白留给以后随手一记', '你不急着填满它，一页没写过的纸，也能安安静静地待在口袋里。', 2, {energy: 2, mood: 1, meaning: -1}, 'self')
    ]),
    s('e83', 0, 'community', '把第一句念出声', '夜校的入门语言课里，年轻学生念得很快，你总把一个音发错。{n}在课后问要不要一起练习，你有些想继续，也有些怕拖慢别人。', [
      c('找个同伴每天练两句', '你们轮流犯错又轮流提醒，原来难以出口的第一句渐渐变得自然。', 0, {mind: 2, social: 2, energy: -2}, 'team'),
      c('报名做一次简短课堂展示', '你只准备了几句，却认真讲完了它们，掌声让陌生的教室亲近了一点。', 1, {nerve: 3, skill: 1, energy: -2}, 'self'),
      c('换成自己喜欢的听读节奏', '你把课程放慢，先从歌里认出几个词，学习重新变成一件舒服的事。', 2, {mind: 2, freedom: 2, social: -1}, 'self')
    ]),
    s('e84', 0, 'community', '邻居出门的那一周', '楼里有人要离开几天，请你帮忙照看家里的猫。{n}觉得每天过去一趟就好，你看了照看清单，发现这份托付比想象中具体。', [
      c('和另一位邻居分好时段', '你们按约定互通情况，猫渐渐认得脚步声，帮忙也没有占满你的日子。', 0, {social: 3, meaning: 1, energy: -2}, 'team'),
      c('只接下自己有把握的部分', '你把能做的事情说清，对方补齐了其余安排，这份信任有了稳妥的边界。', 1, {freedom: 2, nerve: 1, mood: -1}, 'self'),
      c('帮忙联系更合适的照看者', '你替双方介绍了情况，仍能偶尔问候小猫，也保住了自己的原定安排。', 2, {energy: 2, social: 1, meaning: -1}, 'team')
    ]),
    s('e85', 0, 'art', '剧本里写着老街坊', '社区小剧场邀请你演一个老街坊，台词却把上了年纪的人写得只会唠叨。{n}觉得观众图个热闹，你仍想让角色多一点自己的样子。', [
      c('和编剧一起加一段真实细节', '角色多了一个小爱好和一次犹豫，排练时大家也更容易把他当成一个人。', 0, {art: 2, social: 2, energy: -2}, 'arts'),
      c('提出试演一个不同的角色', '你把另一个角色的台词读出来，台下的人发现熟悉面孔也能带来新鲜感。', 1, {nerve: 3, art: 1, energy: -2}, 'self'),
      c('改为帮忙整理舞台道具', '你找到几件很合适的旧物，坐在幕后也能让这场戏有一点自己的印记。', 2, {skill: 2, energy: 1, social: -1}, 'craft')
    ]),
    s('e86', 0, 'community', '市集里的一只手作杯', '小市集上，一只杯子的釉色正好合你的心意，价格却超过预想。{n}想替你讲价，年轻摊主正解释制作时几次失败的经过。', [
      c('听完故事再商量合适的买法', '你们谈清预算和不同作品的差别，最后选了一件双方都能接受的小物。', 0, {social: 2, mind: 1, money: -2}, 'team'),
      c('为真正喜欢的作品留笔预算', '你减少了几样临时想买的东西，把这只杯子认真带回了家。', 1, {freedom: 2, mood: 2, money: -3}, 'self'),
      c('记下摊位以后有余裕再来', '你没有急着把喜欢的东西买走，逛市集的兴致仍留在了接下来的路上。', 2, {money: 1, energy: 1, mood: -1}, 'self')
    ]),
    s('e87', 0, 'work', '重新做一个学徒', '你想学着做一只木盒，老师的年纪比你小不少。{n}夸你以前手巧，你却发现旧经验在新的工具面前并不总能派上用场。', [
      c('请老师从基本步骤示范', '你耐心把第一道工序做了一遍，终于明白那处看似简单的手势为何重要。', 0, {skill: 3, mind: 1, energy: -2}, 'craft'),
      c('给木盒设计一个自己的用途', '你量好准备放进去的小物尺寸，练习开始和自己的日常连在一起。', 1, {art: 2, meaning: 2, energy: -2}, 'arts'),
      c('从工具更少的小作品练起', '你暂时收起复杂的图纸，完成的第一件小东西仍让人想继续做下去。', 2, {skill: 2, energy: 1, nerve: -1}, 'self')
    ]),
    s('e88', 0, 'nature', '共用菜地的水桶', '共享菜地的水桶总在你来时见底，{n}说大家都以为会有人补满。天气越来越热，每个人都想先照顾自己那一小块。', [
      c('约好轮流补水和记号', '一个简单的轮值办法让水桶不再总是空着，菜地边也多了几句招呼。', 0, {social: 2, meaning: 2, energy: -2}, 'team'),
      c('为用水次序提出明确约定', '你把自己的困难摆到桌面，大家开始承认方便不能总靠同一个人承担。', 1, {nerve: 2, freedom: 1, mood: -1}, 'self'),
      c('缩小种植范围照看得从容些', '你留下最喜欢的两种菜，多出的时间终于够坐下看看它们怎样长大。', 2, {energy: 2, freedom: 2, meaning: -1}, 'self')
    ]),
    s('e89', 0, 'family', '同学会的话题转弯', '多年后的同学会，大家轮番谈起房子、职位和年轻亲友的成绩。{n}问你近况，你忽然很想讲上周第一次做成功的一道点心。', [
      c('把最近的小快乐讲给大家', '有人接着说起养花和散步，桌上的谈话终于容得下不一样的日常。', 0, {social: 2, mood: 2, energy: -1}, 'team'),
      c('坦然说出自己重视的生活', '你没有追着别人的尺度解释，几句平实的话反而引来一位老友的认真回应。', 1, {freedom: 3, nerve: 1, mood: -1}, 'self'),
      c('和熟悉的一两位单独叙旧', '你们聊起一段许久没人提的课堂往事，热闹之外也有值得留下的相逢。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e90', 0, 'community', '书摊前的年轻读者', '你把闲置的书摆到交换摊上，一个年轻人拿起其中一本，说封面很旧却很漂亮。{n}问要不要多讲几句，你正想起书里的一个转折。', [
      c('先听听对方想读什么', '你没有把自己的读法塞给别人，只在他好奇的地方补上一点线索。', 0, {social: 2, meaning: 2, energy: -1}, 'team'),
      c('拿一本自己从未读过的交换', '你把熟悉的书递出去，带回一份新好奇，回家的路都像短了一点。', 1, {mind: 2, nerve: 1, energy: -1}, 'science'),
      c('留一张自己的读后小卡', '你把想说的话写得很短，书离开摊位时，也带走了一个普通读者的声音。', 2, {art: 2, energy: 1, social: -1}, 'arts')
    ]),
    s('e91', 0, 'community', '合影要发到哪里', '街区活动结束时，大家拍了一张大合影。{n}准备发到公开页面，几位参与者笑得很开心，也有人悄悄说不想把自己的照片放出去。', [
      c('先询问每个人愿意的范围', '合影被分成几种分享方式，热闹留下来了，犹豫的人也安心了一些。', 0, {social: 2, meaning: 1, energy: -1}, 'team'),
      c('说明自己希望怎样被分享', '你清楚讲了偏好，其他人也开始觉得自己的意见可以被认真听见。', 1, {freedom: 2, nerve: 2, mood: -1}, 'self'),
      c('只留一张自己的纪念照', '你把照片存在日常相册里，这次相聚的好心情不必再配上一段公开说明。', 2, {mood: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e92', 0, 'art', '兴趣课也能请假', '报了好几门课之后，你发现每周都像在赶考勤。{n}提醒下午还有练习，你却想用这一天把刚买的小说读完。', [
      c('和同伴商量轮流分享笔记', '偶尔缺席不再等于落下全部，你们也多了一种互相支持的方式。', 0, {social: 2, freedom: 1, energy: -1}, 'team'),
      c('只留最想持续学的一门', '你认真比较了每次上课的感受，兴趣重新有了愿意靠近的分量。', 1, {freedom: 3, mood: 1, skill: -1}, 'self'),
      c('给今天请一个自己的假', '你读完了书里最喜欢的一章，明天的安排也因此没有那么让人紧绷。', 2, {energy: 3, mood: 1, social: -1}, 'self')
    ]),
    s('e93', 0, 'community', '称呼里的小小距离', '新来的年轻人总用很郑重的辈分称呼你，{n}觉得这很有礼貌。你却希望在一起做事时，别人也能记住你的名字和主意。', [
      c('笑着介绍名字和最近的兴趣', '对方顺着爱好问了几个问题，称呼之外终于多了一点真正的认识。', 0, {social: 2, mood: 1, energy: -1}, 'team'),
      c('直接说出自己喜欢的叫法', '你把偏好讲得轻松，对方试着叫了一声，合作时也没那么拘谨了。', 1, {freedom: 2, nerve: 2, mood: -1}, 'self'),
      c('先把注意力放在共同的事上', '事情做顺之后，彼此的印象渐渐多了起来，你暂时不急着改变称呼。', 2, {skill: 2, energy: 1, meaning: -1}, 'craft')
    ]),
    s('e94', 1, 'art', '乡音藏在半句话里', '年轻人想录一段地方话，却把几个音说得像从字典里拼出来。{n}请你示范，你发现最顺口的几句总和某个人、某条巷子连在一起。', [
      c('用一个日常故事慢慢示范', '语音跟着故事活了起来，录音里也留下了你说到熟人时自然的笑声。', 0, {meaning: 2, social: 2, energy: -1}, 'team'),
      c('把最容易弄错的几个词写清', '你补上用法和语气，年轻人终于明白同一个词何时亲切、何时生硬。', 1, {mind: 2, skill: 2, energy: -2}, 'science'),
      c('先留下一段短短的问候', '录音很短，却有完整的节奏，你让余下的故事留到下次想说的时候。', 2, {energy: 2, art: 1, social: -1}, 'arts')
    ]),
    s('e95', 1, 'work', '助教席上的新难题', '社区课程请你帮忙看学员作品，有人的做法很整齐，有人的想法大胆却还很粗糙。{n}等着你挑出最好的一件，你忽然不想只排一个名次。', [
      c('给每个人一条具体反馈', '整齐和大胆都得到认真回应，学员们带着各自下一步想试的方向离开。', 0, {meaning: 2, social: 2, energy: -2}, 'team'),
      c('提议展示几种不同的长处', '作品被放到不同的小主题里，大家第一次仔细看起原来被忽略的细节。', 1, {art: 2, nerve: 2, energy: -2}, 'arts'),
      c('只评自己最熟悉的那部分', '你承认有些想法需要另请人看，留下的意见反而更清楚地帮到了学生。', 2, {skill: 2, energy: 1, social: -1}, 'self')
    ]),
    s('e96', 1, 'community', '搬家车停在楼下', '住了多年的邻居准备搬走，楼下停着满满一车纸箱。{n}忙着帮人贴标签，你想搭把手，也意识到以后走廊里会少一种熟悉的脚步声。', [
      c('坐着帮他们核对小物件', '几只容易忘记的小盒子找到了位置，你也听完了他们对新住处的期待。', 0, {social: 2, meaning: 1, energy: -1}, 'team'),
      c('约好搬家后的第一次联系', '你们记下具体的日期，告别之后仍留着一个可以继续说话的入口。', 1, {nerve: 2, social: 2, mood: -1}, 'self'),
      c('送一张自己写的小卡片', '你写了几件共同经历的琐事，让对方在忙乱的搬迁中带走一点熟悉。', 2, {art: 2, mood: 1, energy: -1}, 'arts')
    ]),
    s('e97', 1, 'home', '拿错的那一件包裹', '门边多了一件不是你的包裹，名字只差一个字。{n}认出是新搬来的住户，你正想归还，又觉得自己这两天已经跑了太多趟。', [
      c('联系对方约个方便的交接点', '你们在楼下碰面，新邻居顺便介绍了自己，误会变成了一次普通的相识。', 0, {social: 2, mood: 1, energy: -1}, 'team'),
      c('请配送方按约处理好', '你把信息说清并保留了休息时间，这件小麻烦没有继续占据一整天。', 1, {freedom: 2, nerve: 1, mood: -1}, 'self'),
      c('托顺路的熟人带回去', '你说明了来由，包裹顺利回到主人手里，也记下一次需要道谢的小帮忙。', 2, {energy: 2, social: 1, freedom: -1}, 'team')
    ]),
    s('e98', 1, 'nature', '剪下来的枝条', '一盆养了许久的植物长得太密，{n}想学着分出几株。你知道怎样下剪，却也担心交给新手后，枝条未必能像自己照看时那样顺利。', [
      c('一起动手并讲清照看的习惯', '几只新花盆摆好了，你让对方亲手完成最后一步，也接受它们以后会长得不同。', 0, {skill: 2, social: 2, energy: -2}, 'craft'),
      c('留下一株做不同条件的观察', '你把位置和浇水日期记下来，新旧经验又多了一次可以比较的机会。', 1, {mind: 3, meaning: 1, energy: -2}, 'science'),
      c('只分出一小枝先试试', '你们把尝试缩到容易照料的程度，阳台上仍多了一点等待生根的期待。', 2, {mood: 2, energy: 1, freedom: -1}, 'self')
    ]),
    s('e99', 1, 'family', '同龄人的不同日程', '有人还在远行，有人已把日子过得很安静，聚会时大家互相打听近况。{n}问你是不是也想多安排些活动，你却有自己的分寸。', [
      c('交换各自过得舒服的办法', '你们听见了不同选择背后的缘由，谈话少了比较，多了能借鉴的小经验。', 0, {social: 2, mind: 1, energy: -1}, 'team'),
      c('坦然讲出自己的生活节奏', '你把想做和暂时不想做的事分清，别人也更知道该怎样与你相约。', 1, {freedom: 3, nerve: 1, mood: -1}, 'self'),
      c('留下一个适合自己的小愿望', '你没有照抄谁的日程，只为这周挑了一件想到就会微笑的事。', 2, {mood: 2, energy: 2, social: -1}, 'self')
    ]),
    s('e100', 1, 'home', '外套少了一粒扣子', '常穿的外套掉了一粒扣子，原样的已经配不到。{n}拿来几种不同的颜色，你想保持旧模样，也觉得换一种搭配或许有趣。', [
      c('和对方选一粒特别的来补', '不一样的扣子成了整件衣服最醒目的细节，也留住了这次一起挑选的下午。', 0, {art: 2, social: 1, energy: -1}, 'arts'),
      c('为整排扣子换个新配色', '旧衣服忽然有了不同的神气，你发现改变也可以从很小的地方开始。', 1, {art: 2, freedom: 2, money: -1}, 'self'),
      c('先改穿另一件舒服的外套', '你把修补留到有精神的时候，今天不必为一粒扣子打乱原本的安排。', 2, {energy: 2, freedom: 1, skill: -1}, 'self')
    ]),
    s('e101', 1, 'travel', '不赶着完成的心愿', '你曾答应自己再去一次远处的老街，准备时却发现路程比预想繁琐。{n}说现在安排也来得及，你开始想清楚究竟惦记那里什么。', [
      c('和同伴把行程拆得轻松一些', '你们减少了途中的停留点，只保留最想看的地方，准备也慢慢从容起来。', 0, {social: 2, freedom: 1, money: -2}, 'team'),
      c('认真选一次自己愿意的出发', '你把时间和力气留给这件真正在意的事，别的安排终于可以暂时放下。', 1, {meaning: 2, nerve: 2, energy: -2}, 'self'),
      c('先联系老街上的一位熟人', '一通电话带来许多变化，远处的牵挂有了回应，是否出发也能慢慢决定。', 2, {mood: 2, energy: 1, freedom: -1}, 'team')
    ]),
    s('e102', 1, 'community', '棋谱借出去以后', '你珍藏的棋谱被一位新朋友借走，约定归还的日子已经过去。{n}说对方最近事情很多，你想体谅，也确实正好要用到它。', [
      c('问清情况再约一个归还时间', '你们把误会说开，对方也知道这本书对你并非随手可有可无。', 0, {social: 2, mood: 1, energy: -1}, 'team'),
      c('清楚说明这次需要按时归还', '你没有绕着自己的需要打转，约定落实之后，心里反而安稳了一些。', 1, {freedom: 2, nerve: 2, mood: -1}, 'self'),
      c('先换一份材料整理手边棋局', '你暂时不让等待占满下午，也记下之后仍要确认的归还日期。', 2, {mind: 2, energy: 1, social: -1}, 'science')
    ]),
    s('e103', 1, 'community', '投票前的小小意见', '社区要在几项活动中选一个继续办，{n}请你替熟悉的小组拉票。你也想保留大家的相聚，又知道另一些人的需要平常很少被听见。', [
      c('先听各组怎么使用公共时间', '你们找到一项可以共用的安排，有限的时段终于能容下更多真实需求。', 0, {social: 2, meaning: 2, energy: -2}, 'team'),
      c('说出支持某项活动的理由', '你把意见放进讨论，也接受最后的决定需要照顾比自己更多的人。', 1, {nerve: 2, freedom: 1, mood: -1}, 'self'),
      c('保留意见并完成自己的投票', '你没有把全部精力投入争论，仍为关心的事情留下了一份清楚的选择。', 2, {energy: 2, meaning: 1, social: -1}, 'self')
    ]),
    s('e104', 1, 'home', '奖状背后的另一页', '抽屉里翻出几张旧奖状，{n}想帮你重新装裱。你看着那些郑重的标题，却还记得许多从没被写在纸上、对自己同样重要的日子。', [
      c('给奖状补上一段当年的故事', '你把共同做事的人写在旁边，那些名字让一张纸重新有了生活的温度。', 0, {meaning: 3, social: 1, energy: -1}, 'team'),
      c('为平凡的一天另写张记录', '一顿饭、一次守约也有了自己的位置，你给记忆换了一种更宽的尺度。', 1, {art: 2, freedom: 2, energy: -1}, 'arts'),
      c('挑一张留下其余仔细收好', '你不再要求墙面说明全部经历，空出来的地方也让屋子轻松了一点。', 2, {energy: 2, mood: 1, meaning: -1}, 'self')
    ])
  ];
})();

;
/* Main-story effects. Values describe fictional life indices, before fatigue and interaction. */
(() => {
  'use strict';
  const keys = ['health','energy','mood','family','mind','skill','art','nerve','social','money','freedom','meaning'];
  const primary = {science:['mind','meaning'],craft:['skill','mind'],arts:['art','meaning'],team:['social','family'],self:['freedom','energy','nerve']};
  // Hand-edited commitments retain their larger, different costs and longer consequences.
  const edits = {
    b1: {'再睡一会儿':[{energy:2,mood:1},'初生休息与观察均保留三点收益']},
    b3: {'递给爸爸':[{family:2,mood:1},'与独自探索保持相近收益']},
    b10: {'把口袋空出来':[{freedom:2,mood:1},'留白仍有价值，收窄无成本收益']},
    s14: {
      '补上合唱的空位':[{art:2,social:1,energy:-1},'临时参唱需要体力，分配声部需要调整日程'],
      '帮大家分好声部':[{social:2,art:1,freedom:-1},'组织与参唱各自侧重，解锁项没有全面数值优势']
    },
    s51: {
      '记下问题留到课后询问':[{mind:2,freedom:1,energy:-1},'暂不占用课堂讨论，保留安排课后时间的余地'],
      '先与身边的人核对思路':[{mind:2,social:1,energy:-1},'同伴核对侧重联结'],
      '用一个小反例检验结论':[{mind:2,skill:1,energy:-1},'反例检验侧重实践']
    },
    a01: {
      '进入稳定团队':[{money:3,social:2,freedom:-3},'团队收入与日程约束共同发生'],
      '争取陌生岗位':[{skill:3,nerve:2,energy:-3},'学习机会保留较大的适应成本'],
      '留出试错时间':[{freedom:3,art:2,money:-3},'试错空间由短期收入承担成本'],
      '进观测站做助理':[{mind:3,money:1,energy:-2},'专业入口突出学识，仍需承担值夜成本'],
      '接下修复学徒的工作':[{skill:3,money:1,freedom:-2},'专业入口突出实践，仍受排班约束'],
      '带作品去插画社':[{art:3,freedom:1,money:-2},'专业入口突出创造，仍需承担筹备成本'],
      '加入社区服务站':[{social:3,meaning:1,energy:-2},'专业入口突出联结，仍需投入服务精力'],
      '开一家自己的小店':[{freedom:3,skill:2,money:-3},'自营入口保留投入与自主安排的取舍']
    },
    a02: {
      '慢慢认识彼此':[{social:3,mood:1,energy:-2},'约会以时间换相处经验'],
      '主动安排约会':[{nerve:3,mood:1,money:-2},'主动安排以开销换尝试经验'],
      '选择独处生活':[{freedom:2,meaning:1,social:-1},'独处保留自我安排，减少相处机会']
    },
    a03: {
      '买下小一些的家':[{family:4,meaning:3,money:-6,freedom:-2},'住房是长期承诺，首付与流动性代价高于日常活动'],
      '继续租住近处':[{freedom:3,energy:2,money:-3},'租住保留灵活和通勤便利，仍需支付租金'],
      '合买改造旧房':[{skill:4,social:3,money:-5,energy:-3},'共建分摊首付，以修缮劳动和协商补足']
    },
    a04: {
      '结伴去远方':[{mood:3,social:2,money:-2,energy:-1},'远行仍有花费，降低一次性支出对后续剧情的挤压'],
      '独自走一段路':[{freedom:3,nerve:2,money:-2,energy:-1},'独行侧重自主与探索，预算与结伴相当'],
      '在熟悉的城休息':[{energy:3,mood:1,social:-2},'在地休息恢复体力，同时减少相聚机会']
    },
    e01: {
      '和老友慢慢吃早茶':[{social:2,freedom:1,money:-1},'退休过渡保留社交与生活开销'],
      '接一个小项目试试':[{skill:2,meaning:2,energy:-2},'有限承诺仍需实际投入'],
      '把这一天留给自己':[{energy:2,freedom:1,social:-1},'休息与社交各有所得']
    },
    e26: {
      '请熟人一起分担琐事':[{energy:2,social:1,freedom:-1},'分担节省精力，同时要配合别人的时段'],
      '只为最在意的事留时间':[{meaning:2,freedom:1,social:-1},'重新排序突出充实感'],
      '先给本周多留些空白':[{energy:2,mood:1,social:-1},'减少活动恢复状态，不直接扣除已有手艺']
    },
    e51: {
      '约熟人偶尔来坐一坐':[{social:2,meaning:1,energy:-1},'低强度相聚保留联结'],
      '为喜欢的事情留一小段时间':[{freedom:2,mood:1,energy:-1},'低强度爱好保留自我安排'],
      '先听听今天街上的声音':[{energy:2,mood:1,meaning:-1},'休息有恢复，也有推迟主动安排的取舍']
    },
    e75: {
      '记下那些与我相遇的人':[{meaning:2,social:1,energy:-1},'结尾回望联结，避免一次结尾覆盖既有人生'],
      '给一路走来的自己留句话':[{freedom:1,mood:2,social:-1},'结尾接纳自身，保留与前项不同的侧重']
    }
  };
  function clean(d) { return Object.fromEntries(keys.filter(k=>d[k]).map(k=>[k,d[k]])); }
  function analyse(r, scene, choice) {
    if (!Number.isInteger(r) || r<1 || r>300 || !scene || !Array.isArray(choice) || !choice[3]) throw new RangeError('主线平衡需要有效回合、场景和选项');
    for(const [k,v] of Object.entries(choice[3]))if(!keys.includes(k)||!Number.isInteger(v))throw new TypeError('无效的人生指标');
    const patch=edits[scene.id]?.[choice[0]];
    if(patch)return {effects:{...patch[0]},notes:[patch[1]],handEdited:true};
    const d={...choice[3]}, notes=[];
    const early=r<=10, elder=r>=200;
    // Benefits retain the original attributes. The phase and the option's own cost set its budget.
    const cap=early?3:elder?3:r<44?3:4;
    const maxOne=elder? (d.energy>=3?3:2):3;
    for(const k in d){
      if(d[k]>maxOne){d[k]=maxOne;notes.push('收窄单项即时收益');}
      if(d[k]<-2){d[k]=-2;notes.push('限制日常选择的单项损失');}
    }
    const priorities=primary[choice[4]]||[];
    const emphasis=Object.keys(d).filter(k=>d[k]>0).sort((a,b)=>d[b]-d[a]||(priorities.includes(b)?1:0)-(priorities.includes(a)?1:0));
    const most=emphasis[0];
    const positives=()=>Object.values(d).reduce((s,v)=>s+Math.max(v,0),0);
    const negatives=()=>Object.values(d).reduce((s,v)=>s+Math.min(v,0),0);
    const budget=early?cap:Math.min(cap,2-negatives());
    while(positives()>budget){
      // Keep every original positive attribute meaningful and preserve the defining benefit.
      const available=Object.keys(d).filter(k=>d[k]>1).sort((a,b)=>d[b]-d[a]||(a===most?1:0)-(b===most?1:0));
      if(!available.length)break;
      d[available[0]]--;
    }
    if(positives()<Object.values(choice[3]).reduce((s,v)=>s+Math.max(v,0),0)) notes.push(early?'初生发现收益上限三点':elder?'晚年日常收获放缓，保留恢复精力的方式':'保留原有方向，将日常净收益控制在两点以内');
    if(!early && !Object.values(d).some(v=>v<0)) {
      const cost=d.energy>0?'freedom':'energy';
      d[cost]=(d[cost]||0)-1;
      notes.push(d.energy>0?'休整占用可另行安排的时间':'实践需要实际精力');
    }
    return {effects:clean(d),notes:notes.length?[...new Set(notes)]:['保留原有收益与代价'],handEdited:false};
  }
  const Balance={main:(r,s,c)=>analyse(r,s,c).effects,explain:analyse,keys,version:2};
  globalThis.Balance=Balance;
  if(typeof module!=='undefined'&&module.exports)module.exports=Balance;
})();

;
/* 附加博弈的生活情境。收益与对手的实际行动由同步结算器决定。 */
(() => {
  'use strict';
  const rules = ['split', 'stag', 'chicken', 'commons', 'repeat', 'auction', 'volunteer'];
  const starts = [5, 11, 44, 74, 100, 200];
  const tracks = ['science', 'craft', 'team', 'arts', 'self'];
  const bank = Object.fromEntries(rules.map(rule => [rule, starts.map(() => [])]));
  const add = (band, rule, title, kind, text, a, b, c, track, again='') => {
    bank[rule][band].push({title, kind, text, labels:[a, b, c], track, again});
  };

  // 5–10。共同完成一件小事，或等别人先伸出手。
  add(0, 'stag', '纸箱隧道', 'family', '几只纸箱可以连成一条长隧道，连接处却总翘起来。{n}拿着另一头，你得决定一起扶稳它，还是先搭一间自己能钻的小屋。', '一起接成长隧道', '先搭自己的小屋', '留着纸箱慢慢试', 'craft');
  add(0, 'stag', '风吹来的布', 'family', '一块花布盖住两把椅子，就能成为一座帐篷。你刚松手，布角又滑下来。{n}还站在椅子旁边，各自的小披风也很诱人。', '一起撑起帐篷', '拿一角做披风', '先在椅子边坐好', 'arts');
  add(0, 'stag', '沙地里的河', 'community', '你在沙地挖了半条河，{n}的沟就在旁边。两边都肯接着挖，水才可能流过去。你也可以先挖一个小水坑，自己玩一会儿。', '接通两条小河', '先挖自己的水坑', '守着已经挖好的沟', 'science');
  add(0, 'volunteer', '滚到桌下的球', 'family', '小球滚到了桌子底下，大家蹲着看了一会儿。{n}还没伸手。有人弯腰去捡就能继续玩，你也可以等着，或者拿另一件玩具。', '弯腰把球捡回来', '等别人把球捡来', '换一件玩具自己玩', 'team');
  add(0, 'volunteer', '挡在门口的积木', 'family', '去阳台的路被积木堵住了。{n}站在门边，外面有一小片阳光。收拾的人会少玩一会儿，清出的路却谁都能走。', '把积木收到筐里', '等路清出来再走', '留在屋里翻图画书', 'team');
  add(0, 'volunteer', '歪掉的小标牌', 'community', '花坛边的小标牌歪了，散步的人看不清哪边可以走。{n}在你身边停下。扶它需要绕过去，你也能等别人动手，或沿熟悉的路回去。', '绕过去扶正标牌', '等别人把标牌扶好', '走自己认得的小路', 'science');

  // 11–43。低年级的资源、比赛与共同劳动。
  add(1, 'split', '交换台的贴纸', 'school', '活动结束，交换台给临时配对的人留下一包贴纸。你和{n}各自在纸背写领取方式，再一起翻过来。名字不登记，多拿一些的念头很容易冒出来。', '申请平分贴纸', '申请拿走整包', '只领保底的小贴纸', 'arts');
  add(1, 'split', '散场后的彩纸', 'community', '手工集市留下几张完整的彩纸。你和{n}被临时排到一组，要背对背填领取卡，填完就各自离开。你已经想到整张纸能折出什么。', '各领一半彩纸', '把完整彩纸都领走', '领一小包边角纸', 'craft');
  add(1, 'stag', '两岸的积木桥', 'school', '课堂要搭一座跨过两张桌子的桥。{n}把桥墩摆在另一边，单靠你这边还撑不住。旁边的小桥容易完成，也能得到一份认可。', '合搭跨桌大桥', '先完成自己的小桥', '稳住现有的桥墩', 'craft');
  add(1, 'stag', '长长的观察表', 'nature', '你和{n}想记下整片花圃的花期。两个人都持续记录，才能拼出完整的表。独自盯一盆容易得多，也不会留下对方缺的那一页。', '一起记录整片花圃', '先完成一盆的记录', '只记今天看见的花', 'science');
  add(1, 'chicken', '独木桥的两头', 'school', '操场上的平衡木一次只能走一人。你和{n}同时踏上两端，都想赶在铃响前过去。硬往前会撞上，绕路却要多走一段。', '商量谁先通过', '坚持这次我先过', '从旁边绕过去', 'team');
  add(1, 'chicken', '窗边的画板', 'art', '窗边只放得下一块大画板，你和{n}都带来了没画完的天空。谁也不挪，画板就会挤在一起。走廊也能画，只是光线暗些。', '提议轮换窗边位置', '把画板留在正中', '去走廊找个位置', 'arts');
  add(1, 'commons', '班里的工具盒', 'school', '班里的剪刀、胶带和尺子缺了几样。{n}把空工具盒摆到桌上。大家投入得越多，做手工越方便，没出东西的人也能来借。', '交出完整的一套材料', '留着材料照样借用', '只捐一小份材料', 'craft');
  add(1, 'commons', '花坛的浇水壶', 'nature', '花坛旁的水壶漏了，大家想添置结实的新壶。{n}拿出收集袋，愿意出的零用资源由各人决定。新壶到了以后，所有人都能用。', '投入足额的零用资源', '先不出资等待使用', '拿出少量零用资源', 'science');
  add(1, 'repeat', '轮流带橡皮', 'school', '你与{n}约好轮流带大橡皮，放在两张桌子中间。今天又轮到你，书包还有空位。省下这一回很容易，明天仍会在同一排坐下。', '照约定带来橡皮', '空着手继续借用', '暂停轮换自己准备', 'team');
  add(1, 'repeat', '交换小书签', 'art', '你和{n}说好，每次各做一张书签再交换。今天对方也带着书来，纸和绳子就在你手边。只收不做的轻松，也会被记住。', '做好约定的书签', '不做却照收书签', '说好这次先不交换', 'arts');
  add(1, 'auction', '活动章换什么', 'school', '展示台只有一个亲手操作模型的名额。你、{n}和另一位报名者各自交上活动章，章多的人先用，落选者交出的章也不退。你看不见其他人交了多少。', '交少量章试一试', '押上较多的章', '退出这次争取', 'science');
  add(1, 'auction', '故事里的主角', 'school', '阅读节给一个人留了领读的名额。报名要先交排练券，投入多的人优先，所有券都用于安排场地。{n}也拿着报名纸，决定尚未揭晓。', '投入一份排练券', '投入多份排练券', '不参加这次争取', 'arts');
  add(1, 'volunteer', '谁擦黑板', 'school', '课间只剩几分钟，黑板上的粉笔字还没擦。有人去擦，下一节课大家都能看清题目。{n}看了看板擦，又看了看窗外的操场。', '拿起板擦擦干净', '等别人擦好再抄题', '提前找书自学这一页', 'team');
  add(1, 'volunteer', '操场上的水洼', 'school', '一场小雨在游戏区留下水洼。{n}站在边上，扫水的工具并不远。清出来大家都能玩，绕到别处则只能玩安静的小活动。', '去拿工具把水扫开', '等别人扫好再进去', '到干燥的角落活动', 'team');

  // 44–73。开始在声誉、个人目标和公共事务间取舍。
  add(2, 'split', '匿名的奖券袋', 'school', '联校活动临时拼了一组人，剩余奖券由各人密封申请。你与{n}的这次分配单独结清，散场后不公布领取者姓名。一整袋奖券够换你盯了很久的东西。', '写下平分奖券', '写下领取全部', '拿固定的小份额离开', 'self');
  add(2, 'split', '车站的纪念包', 'travel', '短途研学到了终点，临时同组的你和{n}面前还有一包纪念卡。领取卡同时翻开，之后各自上车。多拿一套与平分之间，只隔着落笔的一刻。', '各取一半纪念卡', '申请独占纪念包', '只取保底单卡', 'arts');
  add(2, 'stag', '一整版校刊', 'art', '校刊要留一版给完整的校园地图，你与{n}各负责一半采访。两边缺一都难成稿。交一篇个人短文则容易收尾，也能写上自己的名字。', '一起完成地图专版', '先交自己的短文', '只整理已有的笔记', 'arts');
  add(2, 'stag', '双人的实验', 'school', '实验需要一人计时、一人调装置，{n}的实验册还摊在桌上。完整结果要两边都认真投入，个人基础练习则可以很快完成。', '共同完成整组实验', '先做自己的基础练习', '只检查已有的步骤', 'science');
  add(2, 'chicken', '排练室的时段', 'art', '两个节目把同一时段写进了排练表。你和{n}各拿一份名单，谁也不想让出最后一次合排。继续争下去，这段时间也会被耗掉。', '商量分用排练时间', '坚持原定的时段', '到空地另排一次', 'team');
  add(2, 'chicken', '球场最后一局', 'school', '灯熄之前只够再打一局，你和{n}带的两队都到了。硬占球场可能换来一晚争执，去隔壁场则只来得及练几个动作。', '谈好轮换或缩短赛程', '坚持我们先打一整局', '带队去旁边练习', 'team');
  add(2, 'commons', '社团的资料柜', 'school', '社团想把大家的资料整理成一柜索引。{n}已经留出一个抽屉，贡献多少整理时间由各人决定。整理完成后，没参与的人也能查阅。', '投入完整的整理时间', '留出时间直接用资料', '只整理一小部分', 'science');
  add(2, 'commons', '演出的布景', 'art', '舞台需要新的布景，{n}把颜料清单放在桌上。大家都能从漂亮的舞台受益，布景却要有人拿出材料和工夫，捐多少并不强制。', '交足材料并参加制作', '留着材料照常登台', '交一小份材料', 'arts');
  add(2, 'repeat', '互改作文的晚上', 'school', '你与{n}约好互改作文，每次都留出一晚。今天自己的稿子很想早点拿到反馈，但对方的稿纸也摆在眼前。下周还有同样的约定。', '认真改完对方的稿子', '只拿反馈不替对方改', '这次各自检查', 'arts');
  add(2, 'repeat', '轮班守小摊', 'community', '你和{n}合办的小摊又到了换班时刻。按约定留下可以让对方休息，临时走开则省下你自己的时间。以后几次活动仍要面对这件事。', '按约定接下这一班', '让对方继续守我先走', '暂停合作各顾一边', 'team');
  add(2, 'auction', '有限的实验预约', 'school', '实验室剩下一个加开时段，申请者交出项目积分，多投者优先。{n}的申请还没公开，投入的积分即使落选也会扣掉。', '投入适量项目积分', '投入较多积分争取', '保留积分退出', 'science');
  add(2, 'auction', '海报中央的位置', 'art', '社团海报只剩一个正中的展位，想要的人先交制作工时券。{n}也在填申请，券最多者获得位置，所有申请者的券都用于布展。', '交一份工时券', '多交工时券争位置', '退出中央展位的争取', 'arts');
  add(2, 'volunteer', '走廊里的碎纸', 'school', '布置完展板，碎纸铺了半条走廊。{n}把剪刀放好，大家都想赶去下一场活动。有人留下扫完，所有人回来都能顺畅经过。', '留下来把碎纸扫净', '先走等别人收拾', '收好自己的东西绕路', 'team');
  add(2, 'volunteer', '漏掉的通知', 'school', '一份集合通知漏传了，{n}和几位同学还在等消息。有人挨个核实就能避免白跑，你也可以等别人去问，或为自己另作安排。', '负责核实并通知大家', '等别人带回消息', '只核实自己的安排', 'team');

  // 74–99。深造期的合作、投入与责任。
  add(3, 'split', '临时项目的尾款', 'work', '一次短期协作结束，临时小组还有一笔可分配的补贴。你和{n}分别密封提交领取方案，这次分配没有后续交换的承诺。个人多留一些的诱惑就在表格上。', '申请平均分配', '申请全部补贴', '领固定保底份额', 'self');
  add(3, 'split', '展会剩下的材料', 'art', '临时展会撤场，最后一箱材料按匿名领取单分配。{n}也在另一张桌子上填写，你们不会看到彼此的申请过程。完整材料足够开始一个新作品。', '申请平分材料', '申请独领整箱', '只领固定的小包', 'arts');
  add(3, 'stag', '共同署名的方案', 'school', '你与{n}各有一半数据，合起来才够做完整方案。截止时间临近，双方都要继续投入。交各自已有的小成果，回报较少却更容易做到。', '投入完整的共同方案', '先交个人的小成果', '留下数据暂缓投入', 'science');
  add(3, 'stag', '校外的修复计划', 'work', '旧工坊愿意提供一次完整修复机会，你和{n}分别熟悉不同工具。两边都认真做，才有机会交付成品。各接一件简单小修则省事许多。', '合力承担整件修复', '先接自己的简单小修', '只保养手上的工具', 'craft');
  add(3, 'chicken', '共用工作台', 'work', '你和{n}都把截止前的最后一晚留给这张工作台。两套设备同时铺开就会互相挡住，协商要花时间，换地方也会损失一部分效率。', '商量错开工作时间', '坚持占用整张台面', '换个地方完成小部分', 'craft');
  add(3, 'chicken', '小组报告的顺序', 'school', '答辩的好时段只剩一段，你与{n}都希望先讲。继续相持可能压缩双方的展示时间。另换时段仍能讲，只是准备要重新安排。', '商量先后和各自时长', '坚持我先完整展示', '改约另一段时间', 'science');
  add(3, 'commons', '开放的题库', 'school', '几个人想整理一份开放题库，{n}发来了空白模板。投入更多时间会让内容更完整，使用权限却向所有人开放，也包括完全没有整理的人。', '完成整份整理任务', '不整理直接用题库', '只整理少量题目', 'science');
  add(3, 'commons', '共用工具的维护', 'work', '工坊的公用工具需要保养，{n}列出耗材和工时。所有参与者以后都能借用，今天承担多少却由各人决定，维护不足就只能将就。', '承担足额维护份额', '留着资源等工具修好', '只承担少量维护', 'craft');
  add(3, 'repeat', '固定的读稿搭档', 'art', '你与{n}约好互读新稿，认真写下修改意见。今天自己的稿子急着用，对方的新稿也到了。往后是否还能合作，会带着今天的记忆。', '完成约定的互读', '只收意见不读对方稿', '明确暂停这一周', 'arts');
  add(3, 'repeat', '轮流值夜', 'school', '你和{n}轮流照看试验记录，今天该你留下。走之前只要合上门，就能把这一晚的负担留给对方。之后的记录仍需要有人接班。', '按约定留下值夜', '提前离开把班留下', '暂停轮值各管自己的', 'science');
  add(3, 'auction', '培训的最后一席', 'work', '一次实践培训只剩一个名额，报名者投入积攒的培训点，多投者优先。{n}也在申请，结果公布后，投出的点无论入选与否都不退回。', '投入少量培训点', '投入较多培训点', '退出保留培训点', 'craft');
  add(3, 'auction', '毕业展的正厅', 'art', '毕业展正厅只容得下一件大作品。你、{n}和另一位报名者先投入布展券竞逐位置，投入最多者使用，其他人的券也会被用于布展。决定要同时交出。', '投入一份布展券', '投入多份布展券', '放弃这次位置争取', 'arts');
  add(3, 'volunteer', '失效的预约表', 'school', '共用预约表出了差错，{n}和几个人都不知道明天能否进实验室。有人花时间联络、重排，大家才好继续，也可以各自找别的安排。', '负责核对并重排', '等别人恢复预约', '只另找自己的时段', 'team');
  add(3, 'volunteer', '展览开门之前', 'art', '展厅门口少了一张指引图，{n}也刚赶到。补一张就能让所有参观者少绕路，但留下制作的人会错过一段交流时间。', '留下制作完整指引', '先去交流等人补上', '只给自己的展位做标记', 'arts');

  // 100–199。成年后的资源分配、契约和公共生活。
  add(4, 'split', '临时协作的奖金', 'work', '临时项目结束后留下一份奖金，你和{n}分别填写匿名申请。领取后小组就解散，彼此只看到结算结果。把整份写给自己，眼前的收益确实更诱人。', '申请平分奖金', '申请领取整份奖金', '领取固定保底补贴', 'self');
  add(4, 'split', '散团前的余款', 'travel', '一次临时同行结束，公共袋里还剩一些旅费。你和{n}各自密封写下领取方式，离站后便各奔东西。手头紧的时候，平分也要认真想一想。', '申请平均分回余款', '申请拿走全部余款', '拿固定的小额返还', 'self');
  add(4, 'split', '清仓的一箱器材', 'community', '短期义卖撤场，剩余器材给临时合组的人匿名认领。你和{n}分坐两边填表，交表后就散场。完整的一箱能省下下一次置办的开销。', '申请平分剩余器材', '申请独领整箱器材', '只领保底小份', 'craft');
  add(4, 'stag', '联合接下的订单', 'work', '你和{n}各掌握一部分工序，大订单只有两边都按时投入才接得住。手边还有独立小单，收益少些，却不会等另一边的进度。', '全力完成联合订单', '优先接自己的小单', '留住现有业务慢慢做', 'craft');
  add(4, 'stag', '院子里的修缮', 'home', '住处的院门与围栏都需要整修，{n}能处理另一半。一起投入才有机会彻底修好，你也可以只修自己常走的那一小段。', '一起完成整片修缮', '先修自己常走的部分', '先维持现在的通行', 'craft');
  add(4, 'stag', '一条完整的步道', 'nature', '两段旧步道在溪边断开，你和{n}各熟悉一边。共同勘察才能提出完整方案，只整理自己熟悉的短线更容易拿出成果。', '共同勘察完整步道', '先整理自己的短线', '保留现有的路线记录', 'science');
  add(4, 'chicken', '装卸区的黄线', 'work', '你和{n}的货都到了，共用装卸区只容一批。双方都有截止时间，谁也不退就要互相堵住。另一处入口更远，但还能完成部分工作。', '协商轮换装卸', '坚持我的货先装', '绕到另一处入口', 'team');
  add(4, 'chicken', '周末的会议室', 'community', '两个活动同时预约了会议室，你与{n}都已经通知参加者。继续坚持可能让双方都赶不及布置，协商或换地方各有成本。', '商量分用会议室', '坚持保留整段时间', '改到较远的活动点', 'team');
  add(4, 'chicken', '两家的装修时间', 'home', '住处的公共通道正在修整，你与{n}各有一批材料要运进去。两边一起进就会堵在门口，绕后门也能运，只是要多费力气。', '商量两边交替搬运', '要求自己这批先过', '改从后门绕进去', 'self');
  add(4, 'commons', '社区的公共厨房', 'community', '公共厨房需要添置耐用的器具，{n}把清单贴在门口。出资多少由各家自定，厨房建好后都能使用，投入不足也会影响以后的便利。', '投入完整份额', '不出资但照常使用', '只投入小份资源', 'team');
  add(4, 'commons', '街角的雨棚', 'home', '住处附近的公共雨棚漏了，{n}正在收集修缮资源。修好后路过的人都能避雨，谁付出了多少并不决定谁可以站进去。', '承担足额修缮份额', '保留资源等待修好', '只出一小份修缮资源', 'craft');
  add(4, 'commons', '开放的地方档案', 'art', '街坊准备整理一份开放的地方档案，{n}捧来旧照片。投入越多，整理出的资料越丰富，无论参与多少，以后都能自由查阅。', '投入完整的整理份额', '留出时间直接查阅', '只整理手头的一小份', 'arts');
  add(4, 'repeat', '熟客之间的交付', 'work', '你与{n}约好互相提供一部分服务，也给继续来往留了余地。今天轮到你交付，缩减自己的工作仍可能拿到对方那一份，往后的往来也会受影响。', '按约定完整交付', '少做自己的仍收对方的', '暂停这次互换', 'craft');
  add(4, 'repeat', '轮流照看花园', 'home', '你和{n}轮流照看住处旁的花园，今天到了交班的时候。照约定留下要占用空闲，悄悄走开很省事，只是下次相见仍有这件事。', '接好这次照看的班', '把活留下自己先走', '暂停轮班各管一块', 'team');
  add(4, 'repeat', '长期的同行约定', 'travel', '你和{n}约好每次出行各准备一半资料，今天又到了核对路线的时候。自己不查也能照着对方的资料走，下一次是否还能同行则更难说。', '交出准备好的那一半', '不准备只用对方的资料', '这次各自安排行程', 'science');
  add(4, 'auction', '集市的好位置', 'work', '集市入口剩一个摊位，申请者交推广券，多交者拿到位置。{n}也在申请，所有交出的券都用于宣传，没拿到摊位也无法退回。', '投入少量推广券', '投入较多推广券', '退出入口摊位的争取', 'self');
  add(4, 'auction', '短期项目的名额', 'work', '一个限额项目接受申请，投入项目点最多的人获得名额。你、{n}和另一位报名者都还没交申请，提交的点无论结果如何都会扣除。', '投入适量项目点', '投入较多点数争取', '退出保留点数', 'science');
  add(4, 'auction', '展厅里的橱窗', 'art', '临街橱窗只有一个展示时段，{n}也想让作品被更多人看见。报名者先交宣传券，多交者获得时段，其他人的券也会用于这次展览。', '投入一份宣传券', '投入多份宣传券', '放弃这个展示时段', 'arts');
  add(4, 'volunteer', '楼道的报修单', 'home', '住处楼道的灯坏了，{n}也摸着墙走了一段。有人核实型号、联系并等待维修，大家就能方便些，承担这件事的人会少掉一段自己的时间。', '接下联络和等待维修', '等别人完成报修', '准备自己的便携灯', 'team');
  add(4, 'volunteer', '被打乱的排班', 'work', '共用排班表突然多出一个空缺，{n}与你都能看见。有人接手协调，大家的计划就能继续，否则每个人都得临时绕开这段工作。', '承担一次完整协调', '等待别人协调好', '只为自己准备替代安排', 'team');
  add(4, 'volunteer', '活动结束以后', 'community', '活动场地的桌椅还没归位，{n}收好了自己的包。有人留下处理就能正常开门，早走的人也会享受下一次整洁的场地。', '留下完成收场', '先走等待别人收好', '只清自己的地方再离开', 'team');

  // 200–300。有限精力下的互助、传承和保留余地。
  add(5, 'split', '讲习班的余料', 'art', '临时讲习班散场，最后一份材料由你和{n}匿名填写领取方式。这次结清后没有互换承诺，多留些能省一次采购，也意味着别人可能空手回去。', '申请平分余料', '申请领取整份材料', '只取保底的小包', 'arts');
  add(5, 'split', '一日游的返还', 'travel', '短途一日游结束，临时同组的人收到一份剩余旅费返还单。你与{n}各自填写，再同时交给服务台，今天的分配就此结清。', '申请均分返还', '申请全部返还', '领取固定小额返还', 'self');
  add(5, 'split', '换物会的最后一箱', 'community', '换物会收摊前，工作人员把最后一箱物件留给临时配对的人。你和{n}各填匿名认领卡，一整箱也许能用很久，平分则要放下几件喜欢的东西。', '申请平分这一箱', '申请独领这一箱', '只取保底的一件', 'craft');
  add(5, 'stag', '一起修好的长椅', 'community', '街角长椅缺了几块木条，你和{n}各会一部分手艺。两边都投入才能修成可坐的长椅，独自修自己的小凳子则容易收尾。', '合力修复整张长椅', '先修好自己的小凳', '先保养手头的工具', 'craft');
  add(5, 'stag', '街坊记忆册', 'art', '你与{n}的旧照片刚好补上不同年代。两边都整理，才有机会做成完整的街坊记忆册。单做自己的薄相册，省力也更容易完成。', '一起整理完整记忆册', '先完成自己的薄相册', '收好旧照片暂缓整理', 'arts');
  add(5, 'stag', '两端的种植带', 'nature', '院里的种植带分成两端，你和{n}分别熟悉不同植物。共同安排才可能让花期接续，自己照看一盆花则稳当些，也更容易掌握时间。', '共同照看整条种植带', '先照看自己的一盆', '维持眼下的种植安排', 'science');
  add(5, 'chicken', '活动室的上午', 'community', '两个兴趣小组都想用活动室最安静的上午。你和{n}各有同伴等着，谁也不让就会把时间耗在门口。去别处仍能活动，只是路远一些。', '商量错开活动时间', '坚持我们先用整段', '带小组去另一处', 'team');
  add(5, 'chicken', '树荫下的空位', 'nature', '夏日花园里，两个小组同时看中一片树荫。你和{n}已经摆好一部分东西，硬往里挤会让谁都不舒服，旁边的位置则要多走几步。', '商量分用这片树荫', '坚持占下主要位置', '换到旁边的休息点', 'self');
  add(5, 'chicken', '展板的最后一格', 'art', '街坊展板只剩一格，你和{n}都带来了作品。谁也不收，布展就停在这里。另一面墙也能展示，只是不在最醒目的地方。', '商量轮换展示', '坚持先挂自己的作品', '换到另一面墙', 'arts');
  add(5, 'commons', '共用的小书屋', 'community', '小书屋想添几张稳当的椅子，{n}把清单拿来问大家。各人决定投入多少，椅子添好了，每位读者都可以坐下，不问捐过没有。', '投入足额资源', '留下资源照常使用', '投入少量资源', 'team');
  add(5, 'commons', '院中的遮阳帘', 'home', '住处的公共休息处缺一片遮阳帘，{n}带来几块布样。投入足够才能让大家坐得舒服，任何人都能坐在帘下，也有人打算不出力。', '承担完整的一份', '等帘子装好直接使用', '只承担小份资源', 'craft');
  add(5, 'commons', '开放的口述档案', 'art', '大家想把旧街巷的记忆整理成开放档案，{n}已经带来录好的谈话。整理需要时间，做得越多资料越完整，后来的人都能查阅。', '投入完整整理时间', '不整理直接使用档案', '只整理短短的一段', 'arts');
  add(5, 'repeat', '换着送来的便饭', 'home', '你与{n}约好轮流多做一份便饭，给彼此省一点工夫。今天轮到你，临时省下自己的那一份很容易，日后再遇见时也会带着这段记忆。', '按约定备好便饭', '不准备仍收对方的饭', '说清楚这次各自做饭', 'team');
  add(5, 'repeat', '轮流看顾书屋', 'community', '你和{n}轮流看顾小书屋，今天到了约好的换班时间。留下需要占用一段休息，提前走开则会把负担留给熟悉的人。', '按约定接班', '不接班让对方继续', '暂停轮换各作安排', 'team');
  add(5, 'repeat', '旧照片的交换日', 'art', '你与{n}约定互相整理一部分旧照片，再交换注记。自己的资料已经很想收回来，对方的那一叠也在桌上。以后还有更多故事需要慢慢核对。', '完成答应的整理', '只收注记不替对方整理', '这次暂停互换', 'arts');
  add(5, 'auction', '手艺课的名额', 'community', '手艺课剩一个小班名额，申请者投入活动点，多投者先参加。{n}还在填表，点数提交后都会扣除，落选也不退还。', '投入少量活动点', '投入较多活动点', '退出保留活动点', 'craft');
  add(5, 'auction', '短途活动的席位', 'travel', '一次短途活动只剩一个席位，服务站用活动券安排优先次序。你、{n}和另一位报名者都看不见彼此投入，投得最多者获得席位，其余的券也不会退回。', '投入少量活动券', '投入较多活动券', '不争取这次席位', 'self');
  add(5, 'auction', '回忆展的橱窗', 'art', '回忆展临街橱窗只剩一个位置，报名者各交布展券。你、{n}和另一位报名者都希望作品被看见，投入最多者使用橱窗，所有券都用于这次布展。', '交一份布展券', '多交布展券争位置', '退出橱窗位置的争取', 'arts');
  add(5, 'volunteer', '共读会的联络', 'community', '共读会要改一次时间，{n}拿着一张还没核对的名单。有人挨个联系，大家才不会白跑，但这件事也会占去一段自己的午后。', '负责联系完整名单', '等别人联系好', '只核实自己的安排', 'team');
  add(5, 'volunteer', '雨后的门廊', 'home', '住处门廊积着湿叶，{n}从旁边小心走过。有人清理，大家进出都会方便些，你也可以等别人动手，或者为自己选择另一条路。', '清理整片门廊', '等别人清理好再走', '沿另一条路出入', 'team');
  add(5, 'volunteer', '散场后的茶桌', 'community', '大家聊完天准备回家，茶桌和杯子还没有收好。{n}已经拿起外套，有人留下处理就能让下次聚会顺利开始，其他人也会享受这份便利。', '留下完成茶桌收拾', '先走等别人收好', '只收自己的杯子', 'team');

  // 更多独立情境。再次遇到同题时使用各自的后续背景，不假定上次成功或失败。
  add(3, 'split', '退回的样本券', 'school', '联合调研提前收尾，剩下一份样本处理券。你和{n}各填密封领取单，结算只看这一次的申请，也没有下一次交换的承诺。', '申请各分一半券', '申请领取全部券', '只取保底的少量券', 'science', '新的调研已经换了题目，未用的样本券又被送回服务台。这次依然单独结清，旧日的人情不能写进领取单。');
  add(3, 'split', '短训营的备用包', 'work', '短训营结束，服务台还有一份未拆的备用工具包。你和{n}各自填领取卡，谁也看不到对方的申请，领完后无需继续合作。', '申请拆包平分', '申请领走完整工具包', '只领固定的备用件', 'craft', '新一期短训营使用了另一批工具，备用包里也换了零件。你熟悉领取的流程，仍不知道今天别人会写什么。');
  add(3, 'stag', '两门课程的连接', 'school', '你与{n}发现两门课的资料可以接成一个完整案例，但各自都要补齐一段。只交自己那门课的小报告很省事，合做则需要两边一起认真投入。', '共同补齐完整案例', '先交自己的一门报告', '保留笔记暂缓合并', 'science', '老师发来一个不同的案例，旧的思路只能用一部分。哪些资料可以沿用、哪些需要补齐，要重新一起判断。');
  add(3, 'stag', '两种工艺的灯罩', 'work', '一件灯罩需要木架和纸面配合，你与{n}恰好各会一边。两边都投入才有机会做出成品，各自交一个小练习也有收获，事情却到此为止。', '一起做成完整灯罩', '先交自己的工艺练习', '先留好材料和图样', 'craft', '工作台上来了一个新的尺寸要求，旧的灯罩图不能原样照搬。纸面和木架又一次需要彼此留出位置。');
  add(3, 'chicken', '打印室的截止时刻', 'school', '交稿前打印室只剩一台机器，你和{n}都带着厚厚的文件。两人各自坚持整批先印，会把剩余时间磨掉，另一处机器还能用但要走得更远。', '商量交替打印几页', '坚持先印完我的整份', '换到另一处打印', 'self', '新一轮交稿时，文件变薄了，等待的人却更多。你仍要判断眼前的方便，值不值得和别人一直相持。');
  add(3, 'chicken', '答辩前的安静角落', 'school', '你和{n}都在这处角落准备口头报告，双方读出声就会互相干扰。商量各用一段需要让出时间，换到楼下则要重新找位置。', '商量轮流练一遍', '坚持我先完整练完', '带着稿子换到楼下', 'team', '另一场展示临近，你们带来的稿子也换了。这处角落仍只能容一人清楚地练习，过去的安排没有自动延续。');
  add(3, 'commons', '公开的田野索引', 'school', '几组人把田野笔记存进公开资料库，{n}正在做索引。谁都能查询，整理一整份、只补几条，或等别人做好，都会影响这份资料库最后的样子。', '完整整理自己的一份', '留着时间直接查询', '只补少量索引', 'science', '资料库又收进一批没有编号的笔记。旧索引还在，但新增内容需要重新整理，继续使用的人仍不会被问贡献了多少。');
  add(3, 'commons', '毕业生的工具架', 'work', '毕业生准备留下一架可借用的工具，{n}把待添置的清单拿来。所有人都可以借，大家今天投入的资源决定这座工具架能有多齐全。', '投入完整的一份资源', '不添置以后照常借', '只添置小份资源', 'craft', '工具架移到了新的工作间，几样耗材用完了。留下的公共便利需要继续有人补充，谁来使用依旧不设门槛。');
  add(3, 'repeat', '共同整理的字幕', 'art', '你与{n}约好互校一段字幕，各自交出纠错记录。只收对方的记录能省一晚，但自己的那部分若空着，下一次协作会带着这个记忆。', '交出答应的纠错记录', '只收记录不替对方校', '这次各自检查字幕', 'arts', '又一段访谈需要字幕，口音与句子都换了。旧的纠错本放在旁边，这次是否仍愿意互校，要靠当下的选择。');
  add(3, 'repeat', '固定的器材交接', 'work', '你与{n}约好轮流检查共用器材再交接。今天轮到你，把检查省掉仍可收取对方整理好的那部分，只是下一次交接还会相见。', '完成约定的检查', '省去检查照收器材', '暂停互换各管自己的', 'craft', '工作间换了几样器材，交接本也添了新页。你能看见过去留下的记录，但今天是否履约仍由你们各自决定。');
  add(3, 'auction', '工作坊的示范机会', 'work', '工作坊只留一个上台示范的机会，{n}和另一位报名者也在等着交申请。每人都投入练习券，券最多者得到机会，未选中的券同样用掉。', '投入少量练习券', '投入较多练习券', '退出这次示范竞逐', 'craft', '工作坊新开了一节课，这次换了示范主题。三张申请依然同时交出，上次的投入不能带到这一场里。');
  add(3, 'auction', '野外课程的席位', 'nature', '一门野外课程只剩一个席位，{n}与另一位报名者也拿着申请表。大家用课程点争取优先权，投入最多者获得席位，未入选的投入也不会退回。', '投入适量课程点', '投入较多课程点', '保留点数退出', 'science', '课程换了新的观察地点，报名表再次摆出来。你知道一席之争要付出什么，也得重新衡量这次的兴趣。');
  add(3, 'volunteer', '无人归档的样片', 'art', '公共素材盘里多了许多没有归档的样片，{n}也查找得很慢。有人完整整理，大家都能省时，不承担的人仍可以照常使用。', '接下完整归档工作', '等别人归档后使用', '只另存自己的素材', 'arts', '新的素材盘送来，旧的目录只能作参考。这次最需要的是有人重新对齐文件名，使用者依然可以等整理完成。');
  add(3, 'volunteer', '调研后的回访电话', 'school', '公共调研需要有人核对一轮回访时间，{n}把名单放在桌边。有人承担，所有人都能继续安排工作，自己单独改计划也能留下退路。', '接下完整的联络', '等别人核对好时间', '只重排自己的部分', 'team', '这次回访换了一批联系人，旧名单只剩格式有用。把整轮时间核对好的那个人，仍要交出自己的空闲。');

  add(4, 'split', '临时仓库的尾货', 'work', '临时仓库腾空，最后一份可用尾货让你和{n}密封认领。每人都能申请全部，也能提出平分或领取保底，这场结算不附带后续合作。', '申请平分尾货', '申请独领全部尾货', '只领保底份额', 'craft', '另一批货物需要腾出地方，盒上的标签与从前不同。你再次坐到领取桌前，这一份仍单独结清。');
  add(4, 'split', '场地退回的押券', 'community', '一次短期活动归还场地后，退回一份公共押券。你和{n}各自密封提交领取方式，结算完成后没有下次互换的安排。', '申请均分押券', '申请领走所有押券', '只取固定保底券', 'team', '另一场活动刚刚撤下海报，场地又退回一份押券。谁记得旧事并不改变这次的领取规则。');
  add(4, 'split', '试吃摊的最后一包', 'community', '集市给临时配组的人留了一包未拆的试制点心，你与{n}分别填领取卡。想把整包带回家很自然，申请要同时揭晓，也不约定下次回报。', '申请拆开平分', '申请领走整包点心', '只取保底小份', 'self', '集市换了一个口味，摊主重新拿出一包完整点心。你又面临同样的选择，惦记的却是今天这一份。');
  add(4, 'split', '借展结束的纪念品', 'art', '短期借展结束，一份纪念品留给你与{n}密封认领。这回的领用没有后续承诺，平分、全部申请或固定保底都可写在表上。', '申请平分纪念品', '申请领走整份纪念品', '只取固定保底品', 'arts', '新的借展撤下了展签，纪念品也换了样子。你熟悉折起认领单的动作，这回的内容仍由自己写。');
  add(4, 'split', '体验课的返还券', 'work', '一次短期体验课结算后多出一份返还券，你与{n}各自填写申请。服务台按这次的选择结清，领券后不附带互相回报的承诺。', '申请各领一半券', '申请领取全部券', '只领固定保底券', 'science', '另一门体验课结束了，返还券的用途已经改变。你需要衡量的是这次眼前的份额，旧账不会替你落笔。');
  add(4, 'stag', '两间店的联合活动', 'work', '你与{n}各能准备半场活动，两边都投入才足够吸引人走完一整条小街。各做一场更小的活动也能完成，只是少了彼此带来的客流。', '一起办完整的联合活动', '先办自己的小活动', '保留现有安排', 'team', '小街到了新的节令，联合活动也要换内容。旧海报不能直接再贴一次，两边都得重新拿出准备。');
  add(4, 'stag', '一份双语说明', 'work', '你和{n}各熟悉一部分用语，合作才能做好完整的说明书。两边都得核查细节，自己先交一份简短说明则容易完成，也只解决一半问题。', '共同完成双语说明', '先交自己的简短说明', '保留草稿继续准备', 'science', '物件换了新的型号，说明书也需要重新核对。旧稿留下了格式，关键内容仍要靠两边重新补齐。');
  add(4, 'stag', '一起完成的展架', 'art', '你与{n}各会一部分制作方法，整面展架要两边都做完才能立起来。自己先做一个小展台更轻松，完整展示却要等待彼此。', '共同搭好整面展架', '先做自己的小展台', '先保管已有的材料', 'craft', '展览移到了不同大小的房间，展架要重新设计。过去留下的零件还有用，新的连接处却不能省略。');
  add(4, 'stag', '沿河的完整地图', 'nature', '你与{n}分别熟悉河道两岸，合起来才能做成完整步行地图。双方都需要补走一段路，各自画一条熟悉短线也能有一份小成果。', '一起补齐两岸地图', '先画自己的熟悉短线', '保留现有路线笔记', 'science', '沿河多了新的岔路，旧地图已不完全够用。你们各自熟悉的部分仍在，缺口却又落到了两边之间。');
  add(4, 'stag', '两地的旧物修补', 'community', '你和{n}各收来一部分零件，凑齐才能修成一件可供大家使用的大物件。各自修一件小东西更快，合作则需要双方继续投入。', '合起来修好完整物件', '先修自己的小物件', '把零件整理好暂缓', 'craft', '这次要修的物件换了，缺少的零件也不同。旧的工具还能用，共同完成一件事依然需要两边都留下来。');
  add(4, 'chicken', '摊位前的卸货时间', 'work', '你与{n}预约的卸货时间重了，入口又只能停一辆推车。各自硬挤就会互相阻挡，协商要让出一点时间，走远门则更费工夫。', '商量分段卸货', '坚持我的推车先停', '从远门分批搬入', 'self', '新一批货到了，入口前摆放的东西更多。你们仍可以协商或坚持，上一回的顺序不会自动替这回做决定。');
  add(4, 'chicken', '共同院落的晒架', 'home', '住处院子里只剩一段合适的晒架，你与{n}都搬来了需要晾的东西。两边一起挤上去会互相遮挡，换个角落虽可行却不那么方便。', '商量轮流用晒架', '坚持先占整段晒架', '搬到另一处晾晒', 'team', '院子刚下过雨，能晾晒的地方又紧了起来。这回各自带来的东西不同，仍得重新商量空间。');
  add(4, 'chicken', '活动宣传的头一页', 'community', '街坊通讯只剩一个首页位置，你和{n}各有活动要介绍。谁都不肯缩短就赶不上这一期，另排内页仍能刊登却没那么醒目。', '商量分用首页版面', '坚持首页只放我的介绍', '转到内页安排', 'arts', '新一期通讯开始排版，这次来的是另一份介绍。首页的位置仍然有限，过去的排序也需要重新谈。');
  add(4, 'chicken', '录制室的预约', 'art', '你和{n}都约了安静的录制室，留下的时间只够一场。双方硬要继续会互相干扰，交替使用需要改稿，换地方则要重新布置。', '商量交替录制', '坚持先完成我的一场', '换到备用房间', 'arts', '录制室换了一套设备，你们带来的内容也不同。适应设备已占掉一些时间，接下来怎样分用更需要决定。');
  add(4, 'chicken', '周末的公共炉台', 'home', '住处的公共炉台只剩一片空位，你与{n}都带来了准备好的食材。硬抢同一片会妨碍彼此，商量先后或另起小灶各有不便。', '商量轮流使用炉台', '坚持我的食材先做', '到旁边另作安排', 'self', '新一次聚餐来了不同的食材，公共炉台仍然有限。上次怎样收尾留在记忆里，今天却还得重新选择。');
  add(4, 'commons', '小街的饮水点', 'community', '小街想添一处公共饮水点，{n}拿着材料清单。来往的人都能使用，谁都可以决定全额投入、少出一点或等别人做好。', '投入完整建设份额', '留下资源等建好使用', '只投入少量份额', 'team', '饮水点需要更换耗材，原来的便利还要有人维持。所有人仍能取水，今天怎样分担也依然由各人选择。');
  add(4, 'commons', '共用的修理凳', 'work', '工坊准备添一张结实的公用修理凳，{n}已经量好尺寸。出资多少不决定使用权限，大家投入的总量才决定能准备得多充分。', '出足完整的一份', '不出资照常使用', '只出少量资源', 'craft', '工作间新来了几件要修的东西，公用凳也需要保养。准备好的便利会被反复使用，维护却仍需要新的投入。');
  add(4, 'commons', '社区的借物清单', 'home', '住处附近想做一份公开借物清单，{n}带来空白卡片。整理和添置需要资源，清单完成后谁都可以查，不要求先贡献。', '投入完整整理份额', '不整理以后直接查', '只整理少量物品', 'team', '邻居们又添了新物件，清单里的几项也已经借出。维持一份可靠的公共记录，需要大家重新付出。');
  add(4, 'commons', '夜行路上的反光牌', 'nature', '沿河步道想增设一批反光牌，{n}把候选位置指给大家看。投入越充分，标记越完整，夜间经过的人都能享用这些提示。', '承担足额的设置份额', '不投入等待标记做好', '只投入一小份', 'science', '步道改变了一处走向，一批旧标记也磨损了。谁都希望路清楚一些，这回的补充仍等着各自决定。');
  add(4, 'commons', '开放的制作教程', 'art', '大家要把制作方法整理成公开教程，{n}拿出第一张步骤图。花时间的人承担整理，没参加的人以后也能直接阅读完整教程。', '承担完整的整理份额', '省下时间以后直接读', '只补一小段说明', 'arts', '读者提出了新的疑问，教程还要补上几个步骤。原有内容能继续使用，改进也要有人再次投入。');
  add(4, 'repeat', '固定的取件帮忙', 'home', '你与{n}约好轮流替对方顺路取一份物件，今天轮到你。省掉自己的那一趟仍能收对方的帮助，以后的往来却会带着今天的记忆。', '完成答应的取件', '不取件仍收对方帮助', '这次各自去取', 'team', '取件点搬到了街的另一头，你们再次核对互相帮忙的安排。这次是否履约仍要由各自决定。');
  add(4, 'repeat', '订单前的互相校对', 'work', '你与{n}有一份互查订单的约定，双方各替对方找错。自己的那一份很想早点拿回来，对方的表格也在桌上，下一笔订单还会再来。', '完成约定的校对', '只收检查结果不替对方查', '暂停互查各自完成', 'science', '新订单的格式变了，过去常见的错误也换了位置。熟悉的合作不能代替这一次认真看完。');
  add(4, 'repeat', '轮换的小院值守', 'community', '你和{n}约好轮流照看开放的小院，每次各承担一段。今天轮到你，提前离开可以留住自己的空闲，另一段的帮助却仍想收下。', '完成约定的值守', '不接班仍收对方的照看', '暂停互助另作安排', 'team', '院子新增了一处开放区域，值守本也多了一页。你们能记得过去怎样交班，这回还需要一次新的选择。');
  add(4, 'repeat', '整理路线的搭档', 'travel', '你与{n}约好各查一半路线再交换。{journey}自己的那份查清楚需要时间，只拿对方的资料则会把负担留在另一边。', '查好答应的那一半', '不查路线只收对方的', '暂停互换自己安排', 'science', '路线边上多了一个新的岔口，旧资料需要更新。上次核对过的内容可以参照，这一次的承诺仍要兑现。');
  add(4, 'repeat', '约好的展示反馈', 'art', '你与{n}约好每次各看一份作品，写下具体反馈。{connection}自己的作品急着收意见，对方的那一份也已经放在桌上。', '写完约定的反馈', '只收意见不替对方看', '这次暂停互看', 'arts', '这回拿来的是新的作品，旧意见未必适用。你们可以记住过去的认真，也仍有机会在这一回作不同决定。');
  add(4, 'auction', '共享设备的试用期', 'work', '一台共享设备只空出一个试用期，{n}与另一位申请者都在提交使用点。点数最多者获得名额，每个人提交的点数都会扣除。', '投入适量使用点', '投入较多点数争取', '退出保留使用点', 'craft', '设备换了一组配件，新试用期重新开放。三张申请各自写下投入，没有谁能沿用上一场的位置。');
  add(4, 'auction', '地方刊物的展示页', 'art', '地方刊物留一个展示页给申请者，{n}和另一位居民也想使用。每人投入宣传券，券最多者获得版面，所有申请的投入都不退回。', '投入少量宣传券', '投入较多宣传券', '退出展示页争取', 'arts', '刊物换了下一期主题，页面也重新空出来。你要重新判断，今天这份作品值得投入多少。');
  add(4, 'auction', '公共空间的短租位', 'work', '公共空间只剩一个短期使用位，{n}与另一位申请者也在等候。大家用活动点争取优先次序，只有最高投入者得到位置，所有投入都将消耗。', '投入少量活动点', '投入较多活动点', '退出这次位置争取', 'self', '新的使用期开始了，空间用途也有了不同设想。此前的申请不能累积到这轮，投入需要重新衡量。');
  add(4, 'auction', '工艺课的展示台', 'community', '工艺课要选一位展示制作过程，你、{n}和另一位报名者各自交练习券。投入最多者获得展示台，落选的券同样被用于课程安排。', '投入一份练习券', '投入多份练习券', '退出展示机会竞逐', 'craft', '课程开始了新的单元，这次要展示另一种做法。熟悉规则之后，你仍要判断这一场值得怎样投入。');
  add(4, 'auction', '导览活动的首席位', 'travel', '一次限额导览空出最后一个席位，{n}和另一位报名者也在申请。每人交出活动券，多投者取得席位，没拿到的人也付出所投的券。', '投入适量活动券', '投入较多活动券', '保留券退出', 'science', '导览换了一条路线，报名也重新开始。你已经知道竞逐会付出成本，这回更在意路线里的哪些部分。');
  add(4, 'volunteer', '共用储物柜的清点', 'home', '住处的公共储物柜塞满了没登记的东西，{n}找了好一阵。有人完整清点，大家都会方便，另为自己留个小箱子也可以避开眼前的杂乱。', '接下完整清点工作', '等别人清点好再用', '只准备自己的收纳箱', 'craft', '柜子里又换进一批物件，旧清单与实物对不上了。谁来重新核对，仍会决定大家接下来怎样使用。');
  add(4, 'volunteer', '一次临时的签到', 'community', '活动开始前少了一个负责签到的人，{n}也在门边等着。有人接下这段工作，大家就能按时入场，离开去做自己的安排也留得下退路。', '承担完整签到工作', '等别人接手后进场', '另作自己的活动安排', 'team', '这次来了不少新面孔，签到表也换了。门口仍需要有人先留下来，公共便利不会自己出现。');
  add(4, 'volunteer', '共用样本的归还', 'work', '一批共用样本用完了，需要有人核对并送回。{n}手头也有自己的工作，有人完整处理，大家下一次才容易继续借用。', '负责核对并归还整批', '等别人处理好再借', '只改用自己的样本', 'science', '下一批样本换了编号，借用记录又需要对齐。旧的流程仍能用，今天却还是要有人花时间完成。');
  add(4, 'volunteer', '远行资料的核实', 'travel', '几个人想整理一份可靠的路线资料，{n}找到的几个地点还没核实。{journey}有人查完整份就能给大家用，否则各人只能另作准备。', '核实整份公共资料', '等别人核实后使用', '只准备自己的路线', 'science', '资料里的几个地点变了用途，熟悉的路线出现了新空白。需要再次核实的部分，不能靠旧记忆代替。');
  add(4, 'volunteer', '聚会结束的联络', 'community', '一场小聚结束，后续的公共安排需要有人统一核对，{n}把名单放在桌边。{connection}承担联络会占去空闲，等别人做好也仍能收到消息。', '接下完整的联络', '等别人整理好消息', '只确认自己的安排', 'team', '下一次小聚换了几个参加者，名单需要重新核对。大家仍会收到同一份安排，负责联络的人却得再次付出。');

  add(5, 'split', '花种会的余包', 'nature', '交流花种后剩下一份完整种子包，你与{n}分别密封填写领取方式。这一次领用就此结清，可以平分，也可以申请全部或固定保底。', '申请平分种子包', '申请领走全部种子', '只取固定保底小包', 'science', '新的季节换了一批花种，桌上的种子包也不同了。这一次想种什么，又让相同的取舍有了不同分量。');
  add(5, 'split', '体验活动的余券', 'community', '临时体验活动结束，工作人员把一份剩余活动券交给你与{n}密封认领。这场分配没有下一次互换的承诺，领多少取决于共同揭开的申请。', '申请各取一半券', '申请领取所有券', '只取固定保底券', 'self', '活动换了新的项目，剩余券也对应不同用途。你再次面临平分与多取之间的取舍，这次单独结清。');
  add(5, 'split', '旧书整理的纪念包', 'art', '一次临时旧书整理结束，留下一个纪念包给你和{n}认领。两张卡同时提交，平分、独取或保底都能申请，没有后续交换的条件。', '申请平分纪念包', '申请独领完整纪念包', '只取保底的一份', 'arts', '新一批旧书分好了类，纪念包里换了新的书签和纸品。你记得过去的选择，这一回仍需自己填写。');
  add(5, 'stag', '一套完整的手艺记录', 'work', '你和{n}各熟悉不同工序，合在一起才能留下一套完整手艺记录。双方都要慢慢整理，自己先记一段熟悉的步骤也有意义，只是难以接成全貌。', '合写完整的手艺记录', '先写自己熟悉的一段', '收好现有笔记慢慢看', 'craft', '这次想记录的工序换了，旧册子只能提供格式。两段经验怎样接起来，又需要彼此认真准备。');
  add(5, 'stag', '连起来的小花园', 'nature', '两片花圃之间还空着一小段，你与{n}各照看一边。都愿意继续投入，才有机会把小花园连起来，单独种好自己的一盆则省力些。', '一起补齐整片花园', '先种好自己的一盆', '维持已有的花圃', 'science', '花期过去又到了新一轮种植，地面需要重新整理。过去的花圃留下了位置，新的衔接仍要双方投入。');
  add(5, 'stag', '两段故事的长卷', 'art', '你与{n}记得同一条街的不同年代，两边都整理，才有机会接成完整长卷。各自做一张短页也能留下故事，只是缺了中间的连接。', '共同整理完整长卷', '先做自己的故事短页', '先保存手边的资料', 'arts', '新的听众提出了从前没想过的问题，两段故事之间又出现空白。旧资料还在，重新连接仍要一起花工夫。');
  add(5, 'chicken', '书屋安静的时段', 'community', '书屋的小房间只剩一个安静时段，你和{n}都约了人来。双方坚持原安排就会互相打扰，商量轮换或改到别处各有不便。', '商量分用安静时段', '坚持先用完整时段', '改到别处碰面', 'team', '书屋调整了开放时间，两份安排再次碰在一起。你们记得过去的商量方式，仍要为今天重新决定。');
  add(5, 'chicken', '茶桌边的展示位', 'art', '茶桌边最醒目的展示位只够放一件作品，你与{n}都带来了东西。谁也不挪，茶桌也会被堵住，换到另一边则少了一些注意。', '商量轮换展示', '坚持先摆自己的作品', '换到另一侧展示', 'arts', '这次茶会带来了不同的作品，展示位却没有变大。双方熟悉彼此，也可能各有新的坚持。');
  add(5, 'chicken', '门廊下的空地', 'home', '住处门廊下只剩一片干燥空地，你和{n}都想在这里整理东西。两边同时铺开就难以通行，协商或换地方都需要一点让步。', '商量交替整理', '坚持先铺开自己的东西', '换个地方慢慢整理', 'self', '门廊前又落了雨，这回要整理的东西也换了。有限的空地仍让你们需要重新谈一次先后。');
  add(5, 'commons', '社区里的慢行图', 'nature', '大家想制作一份清楚的慢行地图，{n}拿来旧底图。投入越充分，休息点与路线标记越完整，不参与的人也能带着成图散步。', '投入完整整理份额', '不整理直接取用成图', '只补一小段标记', 'science', '慢行路线上增加了新的休息点，旧图需要更新。共享的方便仍在，更新却要大家再次投入。');
  add(5, 'commons', '公共茶桌的添置', 'community', '聚会的公共茶桌缺了些耐用器具，{n}把清单摆出来。任何来聊天的人都能使用，出多少由自己决定，总投入则影响准备是否齐全。', '承担足额添置份额', '不添置照常使用', '只出一小份资源', 'team', '茶桌又添了新的常客，几样器具也需要更换。参与使用的人越来越熟，公共投入仍要一次次商量。');
  add(5, 'commons', '共用的修补篮', 'home', '住处旁想放一只公共修补篮，{n}带来了针线清单。篮里的东西谁都能用，愿意出完整一份、少出一些或先不出都由各人选择。', '投入完整的修补资源', '留着资源以后照用', '只补少量修补资源', 'craft', '修补篮里的几样东西用完了，清单又多了新项目。共享的物件会慢慢消耗，补充需要新的取舍。');
  add(5, 'repeat', '换着核对的旧地址', 'community', '你与{n}约好各核对一部分旧地址，再交换记录。今天自己的那份还没做完，只收对方的记录可以省时间，下一次见面却会记得这件事。', '完成答应的核对', '只收记录不替对方核对', '暂停互换各自整理', 'science', '又找出一页不同年代的地址簿，旧的核对方法还能用，具体门牌却都换了。今天的承诺需要重新完成。');
  add(5, 'repeat', '约好的手艺回评', 'art', '你和{n}约好互看新做的小物件，认真写几条意见。{connection}只收对方的意见会轻松一些，自己的回应却仍有人等着。', '写完答应的具体意见', '只收意见不替对方看', '这次各自慢慢修改', 'craft', '这一次各自做了不同的小物件，旧意见只能留作参照。是否继续认真回应，要看这次各自的决定。');
  add(5, 'repeat', '轮流核实的散步路线', 'nature', '你与{n}约好轮流核实一条散步路线再互换。{journey}今天轮到你，省下自己的准备仍能收到对方的记录，以后的同行会带着这件事。', '完成约定的路线核实', '不核实只收对方记录', '暂停互换各作准备', 'science', '路线边新添了岔道和座椅，旧记录需要再走一遍。熟悉的搭档是否还会准备，依然要等各自的行动。');
  add(5, 'auction', '小组课程的实践位', 'work', '一次手艺小组课空出一个实践位，{n}和另一位申请者也拿着课程券。大家同时决定投入，券最多者拿到位置，其余人的券也不退回。', '投入少量课程券', '投入较多课程券', '退出保留课程券', 'craft', '课程换了新的实践主题，位置又一次空出来。三个人各自决定投入，上一场的结果无法代替这一场。');
  add(5, 'auction', '地方展的小讲解席', 'art', '地方展给一人留了讲解旧物的席位，你、{n}和另一位申请者都要交活动点。点数最多者得到机会，所有已交点数都会消耗。', '投入少量活动点', '投入较多活动点', '退出讲解机会争取', 'arts', '展品换成另一批旧物，讲解席也重新安排。你可以重新衡量兴趣，仍要承担投入就消耗的规则。');
  add(5, 'auction', '观察活动的预约位', 'nature', '自然观察活动只剩一个预约位，{n}和另一位居民也想参加。大家投入活动券，投入最多的人获得位置，其余人交出的券同样不退。', '投入适量活动券', '投入较多活动券', '不争取这次预约位', 'science', '观察活动换了一个主题，预约表再次摆在桌上。看见自己感兴趣的内容之后，投入多少仍需要认真决定。');
  add(5, 'volunteer', '书屋归还的那一箱', 'community', '一箱借出的书送回来了，{n}还没空逐本核对。有人完整归架，下一次大家都容易借到书，旁人也可以等着使用整理好的书屋。', '接下整箱核对归架', '等别人归好以后借', '只找好自己要看的书', 'team', '新的归还箱又到了，书的种类与上次不同。书架上的秩序需要有人再花一段时间维护。');
  add(5, 'volunteer', '共用工具的送还', 'home', '住处这次共用的工具需要集中核对送还，{n}把借用纸留在桌上。有人完整处理，大家下次才容易再借，自己另备工具也能留下退路。', '负责核对并送还整批', '等别人送还下次再借', '准备自己的小套工具', 'craft', '另一件事情结束后，工具又集中在门边。这次的借用纸换了几行，归还仍要有人认真核对。');
  add(5, 'volunteer', '相片背面的姓名', 'art', '一批公共老照片缺了姓名说明，{n}也认不全。有人联络核对就能供大家查阅，不承担的人仍能看成册，另整自己的照片也有一条退路。', '接下整批核对联络', '等别人核对后查阅', '只整理自己的照片', 'arts', '又有人送来一批不同年份的照片，过去查到的名字只能帮助一部分。新出现的空白还需要有人去问。');

  const results = {
    split: ['你把平分写进领取卡，折好交出，等着另一张卡也翻开。', '你写下了领取全部的申请。那份额外收益是否到手，要等对方的卡片揭开。', '你收回领取申请，退出这次分配，把自己的资源保留在手中。'],
    stag: ['你把这段精力投入共同的大目标，能完成多少还要看另一边是否跟上。', '你先处理能独立完成的小目标，把自己的进度握在手里。', '你留下余地，只照看已经在手中的那一部分。'],
    chicken: ['你提出了让双方继续下去的办法，愿意挪出一部分空间。', '你把自己的要求摆在前面，对方会不会也坚持，决定了接下来的代价。', '你选了另一条路，避开眼前的相持，也放下原先的一部分便利。'],
    commons: ['你交出完整的一份投入，等大家的份额汇到一起。', '你留住自己的资源，等待使用大家共同准备的成果。', '你只投入了一小份，公共成果也会随着总投入改变。'],
    repeat: ['你完成了这次约定，对方如何回应会留在你们共同的记忆里。', '你省下自己答应的投入，仍打算收取对方的一份，这次的取舍也会被记住。', '你把暂停说清楚，让这一回各自安排，下一次仍有重新商量的可能。'],
    auction: ['你交出一份适中的投入，接受它已经花掉，再等待同时揭晓的申请。', '你增加了投入来争取这次机会，也承担投入后无法收回的成本。', '你退出这一轮争取，把原本要投入的资源留给以后。'],
    volunteer: ['你接下了大家都需要的那件事，把自己的时间放了进去。', '你等着别人先承担，眼前的事情是否有人完成还没有定数。', '你为自己准备了可行的后路，公共事务仍等着大家的决定。']
  };
  const youngResults = {
    stag: ['你把手伸向共同的作品，留出一个位置等对方来帮忙。', '你先做起自己能完成的小东西，一边做，一边看看旁边。', '你慢了下来，先守着手边已经有的东西。'],
    volunteer: ['你先动了手，认真去做眼前这件小事。', '你在旁边等了一会儿，看有没有人先去做。', '你换了一种自己能继续的办法，给眼前的事情留一点时间。']
  };
  const returns = {
    split:['{n}也拿到新的一张领取单，旧账不能带入这场分配。','{n}翻起空白的领取卡，这次仍可以平分、多取或退出。','{n}也在考虑今天这一份，领完不附带下次互换的承诺。'],
    stag:['{n}带来新的准备，完整目标仍要两边都愿意投入。','{n}翻开旧草稿，这次的连接处还得重新做好。','{n}看了看你这边，共同完成与先做小事都还来得及。'],
    chicken:['{n}也带来了新的安排，这处空间还得重新商量。','{n}还没退让，你们可以轮换、坚持或另外找地方。','{n}看向有限的位置，熟悉彼此也不能替今天作决定。'],
    commons:['{n}添了新的补充清单，使用依然向每个人开放。','{n}正在核对缺少的部分，新一轮投入又要由各人决定。','{n}把待补的项目圈了出来，公共便利需要继续维护。'],
    repeat:['{n}带来新一份要互换的东西，旧的往来仍在记忆里。','{n}翻到记录的新页，今天的承诺仍需各自完成。','{n}也在衡量这次安排，履约、占便宜或暂停都由自己选。'],
    auction:['{n}与另一位申请者又来了，投入要重新交出且不退回。','{n}与另一位报名者都没交表，旧的投入不能沿用。','{n}与另一位申请者看着新表，你还不知道他们会投多少。'],
    volunteer:['{n}也还没动手，这次仍要有人交出自己的空闲。','{n}看着新留下的事情，谁先承担还没有定数。','{n}把待处理的部分指给大家看，也有人准备自己的后路。']
  };
  const attention = {
    split:['你又核对了一遍份额。','你想起材料的用途。','你留意每个人的那一份。','你想起可以做的新作品。','你先想自己需要多少。'],
    stag:['你先看需要衔接的细节。','你仔细看了看材料。','你留意哪一边需要回应。','你想起成品可能的样子。','你先想自己能完成多少。'],
    chicken:['你先理清争用的部分。','你想把空间用得顺手些。','你听见了彼此的理由。','你想着是否有新的安排方法。','你先看另一条路的代价。'],
    commons:['你先核对缺少的项目。','你留意物件是否耐用。','你想到以后来使用的人。','你想起可以开始的新作品。','你先衡量手头的余地。'],
    repeat:['你想把承诺说清楚。','你先看具体要做的步骤。','你留意每一次回应。','你想把交出的东西做好。','你先衡量自己的空闲。'],
    auction:['你重新读了一遍规则。','你想到动手尝试的机会。','你也看见旁人的准备。','你想到这次能带来的灵感。','你先算了算留下的资源。'],
    volunteer:['你先看需要核对的细节。','你想把东西整理顺手。','你留意受影响的那些人。','你想起可以继续的创作。','你先看自己的时间安排。']
  };
  function background(text, flags, band) {
    const journey = flags.includes('away') ? '当初选择出门走走，让你更留意陌生路线上的细节。' : flags.includes('stay') ? '你曾选择留在本地，也愿意看看熟悉道路里还藏着什么。' : '这些路线以后也可能派上用场。';
    const connection = flags.includes('date') ? '你曾决定试着认识新的人，也开始留意回应是否具体。' : flags.includes('solo') ? '你为自己留了独处的生活，也会认真衡量答应过的往来。' : '你把自己的空闲与眼前的往来一起放在心里。';
    text = text.replaceAll('{journey}', journey).replaceAll('{connection}', connection);
    if (band >= 4) text = text.replace(/住处(?!的|附近|旁)/g, '住处的').replaceAll('住处', flags.includes('own') ? '自家' : flags.includes('rent') ? '你租住的地方' : '住处');
    return text;
  }
  function hash(value) {
    let h = 2166136261;
    for (const c of value) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function make(input) {
    if (!input || typeof input !== 'object') throw new TypeError('需要提供相遇参数');
    const {seed=1, r, part, rule, lead='team', flags=[], serial=0} = input;
    if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295) throw new RangeError('小镇编号无效');
    if (!Number.isInteger(r) || r < 5 || r > 300 || !Number.isInteger(part) || part < 2 || part > 5) throw new RangeError('附加相遇的回合或场次无效');
    if (!rules.includes(rule) || !tracks.includes(lead)) throw new RangeError('不支持的博弈或兴趣');
    if (!Number.isInteger(serial) || serial < 0 || !Array.isArray(flags)) throw new TypeError('相遇次数或人生标志无效');
    const band = starts.findLastIndex(start => r >= start);
    const group = bank[rule][band];
    if (!group.length) throw new RangeError('这一年龄段尚未开放这种博弈');
    // 固定偏移后依次轮换，同类场景用尽前不会重复。浏览与返回都不消耗随机数。
    const offset = hash(seed + '/' + rule + '/' + band) % group.length;
    const row = group[(offset + serial) % group.length];
    const cycle = Math.floor(serial / group.length);
    const leadIndex = tracks.indexOf(lead);
    let text = row.text;
    if (cycle && band > 0) {
      // 续篇替换本轮背景，避免把相似的回忆句子不断叠到原文后面。
      if (row.again && cycle % 4 === 1) text = row.again + (row.again.includes('{n}') ? '' : '你与{n}重新考虑眼前的安排。');
      else text = row.text.slice(0, row.text.indexOf('。') + 1).replaceAll('{n}', '身边的人') + returns[rule][(cycle+1) % 3];
    }
    // 兴趣只影响关注点，不能打乱这一组的场景轮换或凭空改变机制收益。
    if (rule === 'auction' && !text.includes('另一位')) text = text.replace('{n}', '{n}和另一位报名者');
    if (rule === 'auction') text += '同价时可轮换分享机会。';
    if (rule === 'split') {
      text = text.replaceAll('或领取保底', '或直接退出').replaceAll('固定保底', '退出').replaceAll('保底', '退出');
      if (!/后续|承诺|结清|无需继续合作/.test(text)) text += '这次分配单独结清。';
    }
    text = background(text, flags, band);
    if (band > 1 && text.length + attention[rule][leadIndex].length <= 90) text += attention[rule][leadIndex];
    const copy = (band === 0 ? youngResults : results)[rule];
    return {
      id:'x' + r + 'p' + part + '-' + rule,
      kind:row.kind, title:row.title, text,
      choices:row.labels.map((label, i) => [rule === 'split' && i === 2 ? '不领这份，退出分配' : label, copy[i], i, {}, i === 0 ? row.track : i === 1 ? (rule === 'stag' ? row.track : 'self') : 'self'])
    };
  }
  const catalog = rules.flatMap(rule => bank[rule].flatMap((group, band) => group.map(row => ({rule, band, title:row.title, kind:row.kind}))));
  globalThis.Encounters = Object.freeze({make, rules:Object.freeze(rules.slice()), starts:Object.freeze(starts.slice()), catalog:Object.freeze(catalog.map(Object.freeze))});
  if (typeof module !== 'undefined' && module.exports) module.exports = globalThis.Encounters;
})();

;
/* Independent everyday practice. No world state, encounters, random draws or NPC access. */
(() => {
  'use strict';
  const records=[];
  function item(venue,id,label,track,effects,ages,learning,books=[]){
    records.push({venue,id,label,track,effects,ages,learning,books});
  }
  item('home','home_rest','给自己留一段安静','self',{energy:3,freedom:-1},[
    ['把玩具收进篮子，躺在窗边歇一会儿。原本想做的另一件事要晚些再开始。','你看着窗帘的影子慢慢移动，想玩的事情还在，身上已经没那么倦了。'],
    ['把练习本合上，留一段不安排任务的时间。这一格空白会占去别的活动时段。','桌上的事暂时停了下来。再起身时，你能分清自己还想做什么、又需要歇多久。'],
    ['关掉非必要提醒，把一段空闲完整留给休整。有些琐事可以稍后再处理。','这段时间没有被零碎提醒切开。你把手边的事重新排了顺序，感觉恢复了些力气。'],
    ['把常用物品放到伸手可及的地方，给自己一段舒适的休息时间。别的安排先往后挪一格。','光线从椅背移到脚边，你按自己的节奏起身，今天余下的事可以慢慢做。']
  ],[
    ['认得疲倦','你开始记得自己什么时候最容易疲倦，休息也有了合适的时机。'],
    ['留白习惯','你已经能在日程里给休整留出位置，不必等到事情全部做完。'],
    ['自己的节奏','你更熟悉恢复精力需要的时间，留白成了日常里自然的一部分。']
  ]);
  item('home','home_memories','整理一页家中记忆','team',{family:2,meaning:1,energy:-1},[
    ['独自挑一张家里的旧照片，画上还记得的颜色。想清楚细节要花些精神。','你在照片旁画出那天的衣服和门口的花盆，一件模糊的小事有了自己的位置。'],
    ['从抽屉里选一件有来历的小物件，把能确定的经过写下来。想不起来的部分可以留空。','你把记得的片段和不确定的地方分开记下，这页纸保存了属于家里的一个侧面。'],
    ['独自整理一页家庭旧物记录，留意小物件和日常习惯的来处。翻找与回想都需要时间。','一张旧票据、一句常说的话和一件小物件被放到同一页，你重新想起它们怎样进入生活。'],
    ['在家里为一件旧物写几句说明，今天只处理一小页。无需把所有往事一次写完。','你记下眼前能想起的事，也给没写完的地方留了空白。抽屉里多了一份有来处的记录。']
  ],[
    ['一页来处','你找到了一种记录家中往事的方式，物件旁开始有了自己的注释。'],
    ['记忆有序','几页记录逐渐连起来，你能看见日常习惯如何延续，又怎样改变。'],
    ['家中小档案','你积累了一册可慢慢续写的小档案，零碎回忆也能被妥善安放。']
  ]);
  item('home','home_inventory','清点手边的东西','craft',{money:2,skill:1,energy:-1},[
    ['数一数文具盒里还能用的笔，再画一张缺少物品的小清单。仔细清点要费些工夫。','你找回了藏在夹层里的橡皮，删掉一项原本想买的东西，手头的小预算宽裕了一点。'],
    ['整理已有的文具与零用清单，划掉重复购买的项目。今晚少一点随意消磨的时间。','几样还没用完的东西重新回到眼前，你留下真正需要补充的一项，省下一部分零用开销。'],
    ['核对家里的存量和近期小额开销，找出能少买一次的东西。清点本身需要耐心。','你把重复的购买计划划掉，用现有物品补上了缺口，预算多出一点可以安排的余地。'],
    ['慢慢清点常用物品，把够用的与需要补充的分开。今天只整理伸手能拿到的一层。','抽屉里的存量清楚了，几项暂时不必购买的东西被划去，接下来的小额开销更有把握。']
  ],[
    ['先看存量','你开始先查看已有的东西，再决定是否添置。'],
    ['会用余量','你发现许多不起眼的剩余仍能派上用场，清单也更贴近实际。'],
    ['清楚的账本','一段时间的记录让你看见自己的使用习惯，预算变得容易安排。']
  ]);
  item('library','library_nature','读一段自然笔记','science',{mind:2,meaning:1,energy:-1},[
    ['独自翻法布尔昆虫观察选篇的图画页，选一个看得懂的细节慢慢辨认。今天不必读完。','你在纸上画下一个想继续观察的问题，又对照插图检查了一次，书页上的细节开始有了形状。'],
    ['读法布尔的一个昆虫观察片段，把看到的现象和作者提出的问题分开记。细读需要精神。','你留下一条具体观察和一个尚未弄懂的问题，合上书时，知道下次可以从哪里继续。'],
    ['翻开梭罗《瓦尔登湖》的一小段，把书中的生活选择与你自己的经验放在一起想一想。','你记下一个认同之处和一个仍想追问之处，这次阅读为日常安排多添了一个观察角度。'],
    ['从《瓦尔登湖》里选一小段自然与日常的文字，读到疲倦前就停下，把自己的感受写在旁边。','你把书中的一个细节和窗外此刻的景象并排记下，旧经验也有了新的注解。']
  ],[
    ['带着问题读','你开始带着一个具体问题翻书，读得慢些也能留下线索。'],
    ['观察与推想','你更愿意分清看到的东西、推测的解释和还没有答案的部分。'],
    ['自己的读书札记','零散笔记渐渐形成了自己的提问方式，下一页不再只是接着往下翻。']
  ],['fabre','walden']);
  item('library','library_story','读一则故事','arts',{art:2,mood:1,energy:-1},[
    ['选《伊索寓言》里一则带图的小故事，先看画，再读几句熟悉的字。留意哪个细节让你想笑或发问。','你用自己的画重新排出故事的先后，最喜欢的那一幕留在了纸角。'],
    ['从《安徒生童话》中选一篇，只读今天愿意读的部分。试着写下一个你想继续追问的细节。','你为书中的一个画面画了草稿，又给故事边上的小物件加上自己的颜色。'],
    ['重读《安徒生童话》的一小段，留意自己如今会停在哪句话旁。为阅读留出一点精力。','你发现自己的目光停在了以前略过的地方，于是写下另一种理解，给这页留了一枚书签。'],
    ['拿起熟悉的《伊索寓言》，挑一则短篇慢慢读，再写下今天想到的不同看法。','同一则故事留下了新的联想。你用几句自己的话记下它，读书的这段时间也轻快了一些。']
  ],[
    ['留住一个画面','你已经能从故事里找到属于自己的一个画面。'],
    ['另一个角度','你开始试着换个角度理解同一段经历，笔记也不再只有一个答案。'],
    ['故事边上的声音','那些重新读过、画过和想过的片段，慢慢养成了自己的表达口吻。']
  ],['aesop','andersen']);
  item('library','library_lookup','查清一个小问题','craft',{mind:2,skill:1,energy:-1},[
    ['用图画索引找一个今天好奇的词。先试着认出它的位置，再看看相邻的图示。','你循着索引找到了目标页，给不认识的字画上记号，学会了一次从问题走到资料的过程。'],
    ['选一个学习中的小问题，依次查目录、索引和正文。只记录确实能从资料里找到的答案。','你给答案添上页码，也留下了没有查到的部分，下次可以从这张卡片接着找。'],
    ['为一件日常难题独自查阅两处资料，记下出处和彼此不同的地方。核对要花一点时间。','你把两处资料的相同部分记到一起，对不一致的地方保留疑问，资料也更容易再次找到。'],
    ['在图书馆独自找一条自己关心的小资料，把目录位置与页码记在便签上。找到一条就可以停。','一张简短的检索卡留在本子里，你知道以后怎样找到这一页，也少了重复翻找的工夫。']
  ],[
    ['会用索引','你逐渐熟悉了目录和索引，寻找资料有了入口。'],
    ['留下出处','你的笔记开始带上出处，旧问题也能沿着线索再查一遍。'],
    ['核对习惯','你养成了核对来源与保留疑问的习惯，搜集的资料更经得起回看。']
  ]);
  item('gym','gym_rhythm','按自己的节奏锻炼','self',{health:3,energy:-1},[
    ['独自在空出的活动区走动、停下，再沿地面标线绕一圈。按舒服的速度活动，累了就歇。','你完成了自己选的那一小段活动，记住了走得轻快与需要歇息时的不同感觉。'],
    ['选一段自己能轻松完成的走跑活动，给开始和结束留些缓冲。今天不追赶任何人的成绩。','你照自己的节奏活动了一会儿，结束时给这次练习记下一笔，也给接下来的安排留了余地。'],
    ['为自己安排一次适量的日常锻炼，留意身体的当下感受。投入这段时间会消耗一些精力。','你完成了预先选定的一小段活动，没有临时追加目标，身体和日程都得到了照顾。'],
    ['在平整的室内区域缓慢走动，选择自己感觉舒适的活动量。需要时便停下来歇息。','你走完了适合今天的一小段路，把舒适的节奏记下来，这次活动平稳地告一段落。']
  ],[
    ['记住合适的量','你开始认识适合自己当下状态的活动量。'],
    ['持续的节奏','练习逐渐进入生活，你更容易为它留出一段可持续的时间。'],
    ['熟悉自己的状态','积累的记录让你更能察觉当天的变化，并据此调整活动。']
  ]);
  item('gym','gym_coordination','练一练手眼配合','craft',{skill:2,health:1,energy:-1},[
    ['独自用软球对准地面标记轻轻滚动，再把它拿回来。关注方向与力度，慢慢尝试几次。','球停下的位置比前几次更接近标记，你记住了一点控制方向的手感。'],
    ['在空出的练习区用软球做简单的定点练习。只和自己上一次的记录比较，累了就收拾。','几次尝试里，你认出了用力过多和方向偏移的差别，记下下次想调整的一个细节。'],
    ['独自做一段轻量的定点协调练习，把注意力放在动作和目标之间。练习会用去一些体力。','你减少了几次多余的动作，手眼配合更顺了一点，随后把器材放回原处。'],
    ['坐在稳妥的位置，用柔软的小球做轻缓的定点滚动。选择方便收取的近处目标。','你按自己的节奏做了几次，找到了今天舒服的距离和力度，练习也留下了一点新的手感。']
  ],[
    ['认出偏差','你开始看得出偏差来自方向还是用力。'],
    ['少一点多余动作','你找到了一种更省力的动作顺序。'],
    ['手上有分寸','反复的小练习让你对距离和力度更有分寸。']
  ]);
  item('gym','gym_release','轻轻活动一下','self',{health:2,mood:1,energy:-1},[
    ['在空垫旁慢慢活动手脚，只做觉得舒适的幅度。今天给身体一点不赶时间的活动。','你放松地活动了一会儿，起身收好垫子，心情也跟着轻快了一点。'],
    ['独自做一小段舒适的轻缓活动，留意久坐后哪些地方想动一动。不给自己加难度。','活动结束后，你给下一段学习留了短暂间隔，身上的紧绷感也缓和了一些。'],
    ['在体育馆找一处安静位置，做自己熟悉的轻缓活动。把工作提醒放到这段时间之后。','这次没有安排要完成的次数，你只是照顾了当下的身体感受，然后回到原来的日程。'],
    ['扶着稳固的支撑或坐稳，轻轻活动自己觉得舒服的部位。活动范围由今天的感觉决定。','你完成了一段温和的活动，把注意力放回身体的感受，心情松快了一点。']
  ],[
    ['察觉紧绷','你开始留意身体的小小提醒。'],
    ['懂得停一停','你更愿意在不舒服或疲倦时停下来，调整今天的安排。'],
    ['温和照顾','轻缓活动成为照顾自己的一种熟悉方式。']
  ]);
  item('school','school_review','独自弄懂一道题','science',{mind:3,energy:-1},[
    ['在安静的自习角，把一道会画出来的小题再做一遍。可以用纸片和图形慢慢想。','你把题目画成了几个小格，终于知道自己是在哪一步想通的，也留下了过程。'],
    ['挑一道做过却说不清原因的题，独自重写每一步。只处理这个疑问，暂时不加新题。','你找到了先前省略的一步，重新把它接到前后，答案背后的来路清楚了一点。'],
    ['在学校开放自习区选一个工作或生活中用得到的小知识点，独自试做一个简单例子。','你从纸上的规则走到一个自己算得明白的例子，记录下仍需要再查的地方。'],
    ['在社区夜校的自习桌前选一道感兴趣的小题，按自己的速度想，不必与课程进度保持一致。','你写下今天想通的一步，也给没想通的部分留了一张便签，学习在这里暂时停下。']
  ],[
    ['写出过程','你逐渐习惯留下思考的过程。'],
    ['找到卡住的地方','面对新题时，你更容易发现自己究竟在哪一步不明白。'],
    ['有来路的答案','你积累了一套检查自己理解的方法，答案开始有清楚的来路。']
  ]);
  item('school','school_expression','自己练习说清楚','team',{social:2,nerve:1,energy:-1},[
    ['独自对着空椅子练习介绍一个喜欢的东西。可以先画三个小图，照自己的速度讲。','你讲完一个小片段，停下来补上开头漏掉的意思，这次表达比刚开始更完整。'],
    ['在空教室里独自写下并读出一段简短说明。试着把想说的事分成开头、经过和请求。','你删掉了一句含糊的话，换成具体的意思，再读一遍时，更清楚自己想表达什么。'],
    ['在自习室独自打磨一段尚未发送的说明，分清事实、感受与自己希望怎样安排。','你给这段话做了两次修改，留下一份更清楚的草稿。它仍收在自己手里，没有发给任何人。'],
    ['在夜校开放的安静自习角，独自为一个生活需求写下几句说明，再轻声读给自己听。','你用短一些的句子说清了自己的需要，把草稿收好。这次练习让开口显得容易了一点。']
  ],[
    ['把意思说完整','你发现完整表达一件小事，也可以一步步练习。'],
    ['具体地表达','你的草稿少了一些含糊的代词，多了明确的事情与需要。'],
    ['自己的表达方式','反复练习让你找到适合自己的说话顺序和停顿。']
  ]);
  item('school','school_schedule','安排自己的学习日程','self',{freedom:3,energy:-1},[
    ['在纸上画出今天想做的两件事和一段休息，给它们排一个自己喜欢的顺序。','你把小图标挪了几次，留下一张看得懂的日程，知道先从哪件小事开始。'],
    ['独自整理这一周真正需要完成的事，给兴趣和休息都留出位置。规划本身要花点精神。','你删掉了一项重复安排，给一件在意的事空出了时段，日程更像自己的选择了。'],
    ['在开放自习区整理下一段生活的时间表，先写清必要事项，再给自主学习留出一格。','你把几个过于挤迫的安排挪开，找回一段能自行支配的时间，计划也更容易照着做。'],
    ['在夜校自习桌前挑出近期最想持续的一件事，给它安排合适的时段，剩下的地方可以留白。','你把固定安排与可变动的事情分开，日程里多了一点能按当日状态调整的余地。']
  ],[
    ['排出先后','你学会先安排最想完成的一件小事。'],
    ['给计划留余地','你开始为意外和休息留出空隙，计划也更容易实现。'],
    ['按自己的步调','你的时间表逐渐贴近日常节奏，安排与调整都更从容。']
  ]);
  item('park','park_walk','在近处慢慢散步','self',{health:2,mood:1,energy:-1},[
    ['独自在公园熟悉、平整的一小段路上走走，看看树影落在哪里。走累了就在近处休息。','你沿着熟悉的路走了一小段，发现树影换了位置，回到原处时心情轻快了一点。'],
    ['暂时把任务放下，在公园选一条熟悉的短路慢慢走。给来回留够时间，不急着记步数。','你走过几个平时匆匆经过的转弯，留意到了不同的光线，这段散步有了自己的节奏。'],
    ['独自在公园平坦的路径散步，选择今天感觉合适的距离。日程为这段活动腾出一点时间。','你走到预先选好的转角便往回走，活动了身体，也把注意力从琐事里暂时移开。'],
    ['沿熟悉、方便停歇的公园短路慢慢走，什么时候折返由今天的体力决定。','你在舒服的距离内走了一会儿，经过熟悉的座椅时停了停，回程仍然从容。']
  ],[
    ['熟悉一段路','你找到了一段适合日常活动的小路。'],
    ['看见沿途','反复经过同一条路，你开始留意它细小的变化。'],
    ['散步的习惯','这段来回成为生活里可以安放思绪的时刻。']
  ]);
  item('park','park_observe','观察同一处变化','science',{mind:2,meaning:1,energy:-1},[
    ['独自选近处的一片叶子看一会儿，画出能看到的边缘与颜色。保持原样，离开时把纸带走。','你发现叶缘并不都是一样的，把看见的区别画下来，也给下次观察留了一个问题。'],
    ['在公园选一小处容易再次找到的位置，记录今天的颜色、影子或落叶。仔细观察需要耐心。','你留下日期和一张小图，能确定的变化被记了下来，猜测的原因暂时放在旁边。'],
    ['独自回看同一片树影或花坛，比较这次与上次记录。今天只记一处具体的变化。','你在旧记录旁添了一笔，发现变化有快有慢，生活之外的时间也有自己的刻度。'],
    ['坐在熟悉的位置观察近处一株植物，记录今天看得到的变化。只观察，不采摘也不追逐。','你把这一日的颜色记到旧纸页旁边，一段缓慢的变化渐渐变得可见。']
  ],[
    ['记下所见','你开始把观察写得具体，自己的猜想也有了单独的位置。'],
    ['变化的线索','日期不同的记录能够互相参照，一些细小变化浮现出来。'],
    ['一小片四季','你积累了一册属于这处角落的观察，耐心留下了看得见的痕迹。']
  ]);
  item('park','park_route','试一段新的小路线','self',{nerve:2,freedom:1,energy:-1},[
    ['在公园熟悉区域里，独自选一条看得到原点的小支路。先看清路标，再按自己的决定绕回去。','你从另一侧绕回了熟悉的地方，记住一个新的转弯，也对自己的判断多了一点信心。'],
    ['在公园开放的熟悉区域里设计一条新的短路线，先看清入口、出口和折返点。','你按自己的标记完成了一次小小的绕行，地图上的一条线变成了真实走过的路。'],
    ['独自为散步换一条公开、平整的小路线，事先留好折返的余地。探索也要付出时间与精力。','你尝试了一个新的转弯，又顺利回到熟悉的地方。下次安排散步时，多了一种自己的选择。'],
    ['在公园熟悉区域里选一段很短的新路，先确定方便休息和折返的位置，再慢慢去看看。','你在舒适的范围里完成了一次新尝试，记下好走的路段，给日常多留了一个选择。']
  ],[
    ['认得回程','你开始在尝试新路线前，先为自己留好回程。'],
    ['有准备的尝试','几次小尝试让你更熟悉怎样安排未知和余地。'],
    ['自己的小地图','你积累了几条愿意再走的路线，选择也更有把握。']
  ]);
  item('workshop','workshop_repair','修补一件日常小物','craft',{skill:2,money:1,energy:-1},[
    ['独自在手作桌上用纸胶带修补一本旧本子的书角。把需要固定的地方先摆好，再一点点贴。','翘起的书角被重新固定，你把还够用的本子收好，少了一项想要换新的东西。'],
    ['选一件不需要尖锐工具的简单小物，自己检查松动或磨损处，再用合适材料修补。','你补好了那个小缺口，把工具和余料收整齐。物件还能继续用，手上也多了一点经验。'],
    ['在手作坊独自处理一件熟悉的小修补，只用自己掌握的简单工具。修补需要时间和耐心。','你让一件原本准备替换的小物继续派上用场，省下一点开销，也更清楚它的结构。'],
    ['挑一件看得清、拿得稳的小物做简单修补，材料提前放在手边。需要费力的部分暂时留下。','你完成了适合今天的一小处修补，把能继续使用的物件收好，零碎经验又添了一笔。']
  ],[
    ['先找问题','你开始先检查需要修补的地方，再挑合适的办法。'],
    ['会用手边材料','你越来越熟悉常见材料能做到什么，修补也少了些试错。'],
    ['修补的分寸','你能够判断哪些小问题适合自己处理，哪些部分该暂时停下。']
  ]);
  item('workshop','workshop_create','做一件自己的小作品','arts',{art:2,skill:1,money:-1},[
    ['独自用纸、彩笔和少量胶带做一件小作品。材料会用掉一些，可以先画想要的样子。','一件歪歪的小作品立在桌上，你给它添了自己最喜欢的颜色，也记住了哪一步要慢一点。'],
    ['在手作桌前独自设计一个小作品，先画草图，再决定用多少材料。今天只做能完成的一部分。','草图变成了能拿在手里的东西，你留下一处自己的修改，材料的使用也更有数了。'],
    ['给自己做一件小摆件或纸作，按现有材料调整设计。材料开销换来一段完整的创作时间。','成品保留了最初的想法，也留下制作中的转弯。你记下下一次还想试的一个变化。'],
    ['用轻便、容易操作的材料独自做一件小作品，图样可以简单些，颜色按自己的喜好来。','你完成了今天想做的一部分，把作品摆到方便看见的地方，下一次可以从这里接着做。']
  ],[
    ['从草图开始','你找到了一种把想法先放到纸上的方式。'],
    ['边做边调整','你越来越愿意根据材料和进度调整最初的想法。'],
    ['留下自己的样子','几件作品之间出现了熟悉的颜色和形状，逐渐有了自己的风格。']
  ]);
  item('workshop','workshop_process','把一道工序练熟','craft',{skill:3,energy:-1},[
    ['独自反复折一条纸边，先对齐，再轻轻压平。把做过的几条放在一起看看差别。','你找到了一次折得比较平的纸边，记住手指该按在哪里，下一次有了参照。'],
    ['选一道不需要危险工具的小工序，独自按同一个顺序做几遍。每次只改一个细节。','你把几次结果排在桌上，发现哪一种顺序更省事，也留下了值得继续练的一点。'],
    ['在手作坊独自练一项熟悉的基础工序，把重复出错的地方单独放慢。练习需要专注。','你找到了一个能重复做对的小步骤，手边的工作顺畅了一些，练习本也多了一条说明。'],
    ['选择轻巧、便于看清的一道小工序，在舒服的位置慢慢练。疲倦前停下，把半成品收好。','你稳稳完成了今天的一小段，熟悉的手感仍在，也给下一次留下容易继续的起点。']
  ],[
    ['一个可靠步骤','你找到了一步能比较稳定做好的小工序。'],
    ['检查顺序','你开始懂得在容易偏差的地方停下来检查。'],
    ['手艺里的耐心','练习留下了一套适合自己的做事顺序，细节也更稳妥了。']
  ]);
  const books={
    aesop:{title:'伊索寓言',author:'伊索（传统归属）',url:'https://www.gutenberg.org/ebooks/53103'},
    andersen:{title:'安徒生童话',author:'汉斯·克里斯蒂安·安徒生',url:'https://www.gutenberg.org/ebooks/32571'},
    fabre:{title:'法布尔昆虫观察选篇',author:'让-亨利·法布尔',sourceTitle:'Social Life in the Insect World',url:'https://www.gutenberg.org/ebooks/18350'},
    walden:{title:'瓦尔登湖',author:'亨利·戴维·梭罗',url:'https://www.gutenberg.org/ebooks/205'}
  };
  const venueIds=['home','library','gym','school','park','workshop'];
  const thresholds=[3,8,16];
  Object.values(books).forEach(Object.freeze);Object.freeze(books);
  const all=records.map(({venue,id,label,track,effects})=>Object.freeze({venue,id,label,track,effects:Object.freeze({...effects})}));
  function list(venue,round,counts={}){
    if(!venueIds.includes(venue))throw new RangeError('未知养成地点');
    if(!Number.isInteger(round)||round<1||round>300)throw new RangeError('回合应为 1 至 300');
    if(round<11)return [];
    if(!counts||typeof counts!=='object'||Array.isArray(counts))throw new TypeError('练习次数应为对象');
    const age=round<44?0:round<100?1:round<200?2:3;
    return records.filter(p=>p.venue===venue).map(p=>{
      const count=Object.hasOwn(counts,p.id)?counts[p.id]:0;
      if(!Number.isSafeInteger(count)||count<0)throw new RangeError('练习次数应为非负整数');
      const completed=count+1,level=thresholds.filter(n=>count>=n).length;
      const milestone=thresholds.indexOf(completed),badge=milestone<0?null:p.learning[milestone][0];
      const [intro,base]=p.ages[age];
      const learned=milestone>=0?p.learning[milestone][1]:level?p.learning[level-1][1]:'';
      const selectedBooks=p.id==='library_nature'?[age<2?'fabre':'walden']:p.id==='library_story'?[age===0||age===3?'aesop':'andersen']:p.books;
      return {id:p.id,venue,label:p.label,intro,result:base+(learned?' '+learned:''),effects:{...p.effects},track:p.track,badge,
        count,completed,level,nextMilestone:thresholds.find(n=>n>count)||null,books:selectedBooks.map(k=>({...books[k]}))};
    });
  }
  globalThis.Practice={list,all:Object.freeze(all),venues:Object.freeze(venueIds),milestones:Object.freeze(thresholds),books};
  if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.Practice;
})();

;
/* 原创人际小故事。书籍提供观察角度，人物、事件与分支均为本作创作。 */
(() => {
  'use strict';
  const freeze = value => {
    if (value && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  };
  const books = freeze([
    {id:'fusheng',title:'浮生六记',author:'沈复',chapter:'卷二·闲情记趣',url:'https://zh.wikisource.org/wiki/闲情记趣',blurb:'从草木、旧物和手作中发现日常趣味。这里借用细看身边事物的眼光，让不同年纪的人都能成为带路的人。'},
    {id:'zhaohua',title:'朝花夕拾',author:'鲁迅',chapter:'五猖会；从百草园到三味书屋',url:'https://zh.wikisource.org/zh-hans/朝花夕拾',blurb:'回望童年的期待、疑问与求学经历。故事提醒我们，合适的时机与被认真听见的问题，也属于学习。'},
    {id:'women',title:'小妇人',author:'Louisa May Alcott',chapter:'第六章·Beth Finds the Palace Beautiful',url:'https://www.gutenberg.org/files/514/514-h/514-h.htm',blurb:'贝思在没有催促和注视的邀请中慢慢走近邻居。照顾可以是一扇留着的门，也可以允许对方暂时不进来。'},
    {id:'keller',title:'我的生活',author:'Helen Keller',chapter:'The Story of My Life，第一部第六至七章',url:'https://www.gutenberg.org/files/2397/2397-h/2397-h.htm',blurb:'日常实物、触觉和耐心交谈，让学习与一个人的经验相接。这里借用自传中的教学观察，寻找适合每个人的表达与练习。'},
    {id:'silas',title:'织工马南',author:'George Eliot',chapter:'第十九章',url:'https://www.gutenberg.org/files/550/550-h/550-h.htm',blurb:'更富足的安排未必就是当事人想要的生活。关心不必替人决定去留，长久相处也包含把选择交还给对方。'}
  ]);
  const choice = (label,result,delta,track) => [label,result,0,delta,track];
  const scene = (title,text,...choices) => ({title,text,choices});
  const match = (minAge,maxAge,peer=false,kinPreferred=false) => ({minAge,maxAge,peer,kinPreferred});
  const lines = [];
  const add = (venue,stage,title,source,role,matching,scenes) => {
    const range={study:[11,99],adult:[100,199],elder:[200,300]}[stage];
    lines.push({id:`${venue}-${stage}`,venue,stage,from:range[0],to:range[1],title,source,role,match:matching,scenes});
  };

  add('home','study','外婆的芝麻饼','浮生六记·闲情记趣','外婆',match(45,85,false,true),[
    scene('蓝铁盒里的方子','{n}拿出你小时候见过的蓝铁饼盒。她退休前是糕点师，想取出手写芝麻饼方子，教你烤一炉。盒盖内松动的铁扣却勾住纸角。上次轻拉就起了毛，她怕撕坏，收着没再动。',
      choice('先听方子的来历，记下要备的材料','外婆讲起青溪镇的旧糕点铺，你把芝麻和面粉画在备料纸上。她收好饼盒，和你约定等材料备齐，再一起想办法取方子。',{mind:1,social:1},'science'),
      choice('指出勾住的纸角，请外婆处理铁扣','你说可以先松扣再拿纸。外婆取来钳子，把铁扣压平后抽出方子。她把纸夹进书里，约你下次做个保护它的纸袋，再一起烤饼。',{skill:1,social:1},'craft')),
    h=>h[0]===0 ? scene('给旧方子添张新图','再商量烤饼时，你翻出上次画的备料纸。{n}已备齐材料，可方子还勾在铁扣里。你提议先松扣，外婆用钳子压平铁扣，取出纸来。旧字有些褪色，她想和你留一份容易看懂的新记录。',
      choice('请外婆口述，把步骤画成小图','你画下和面、按饼、撒芝麻的顺序，外婆补上用量。这张步骤图夹在方子旁，留待两人都有空时照着做。',{art:1,mind:1},'arts'),
      choice('用小碗排好次序，再记在一张卡上','外婆边摆小碗边讲先后，你把每只碗里的材料画在次序卡上。碗收起来，卡片留着，下次做饼就不怕忘。',{skill:1,social:1},'craft'))
      : scene('方子的纸口袋','后来你们都空下来，{n}从书中取出上次救出的方子。铁扣已经压平，纸角却仍有点起毛。你们说好先做保护它的纸袋，免得以后取放又勾破。方子收妥，就约个有空的日子烤饼。',
        choice('用硬卡折个封套，画上芝麻作记号','你折好硬卡封套，外婆把方子装进去，封口留在外侧，不再经过铁扣。你画上芝麻，她一看就知道是哪张方子。',{art:1,skill:1},'arts'),
        choice('折一个宽边纸托，让外婆试着取放','你折出宽边纸托，外婆把方子平放在盒底，试着捏住宽边整张取出。铁扣碰不到纸角了，你们约好烤饼时再打开。',{skill:2},'craft')),
    h=>{
      const object=h[0]===0?(h[1]===0?'画着和面、按饼、撒芝麻的步骤图':'画着小碗和材料的次序卡'):(h[1]===0?'画着芝麻的硬卡封套':'托着旧方子的宽边纸托');
      const start=h[0]===0?`约好烤饼的这次，你把${object}摊在桌上。`:`约好烤饼的这次，{n}拿出${object}，和你取出旧方子。`;
      return scene('一炉芝麻香',`${start}${h[0]===0?'{n}照着你的记录备料。':''}你揉面、按饼，外婆负责烤箱。饼晾到温热，蓝铁盒也洗净擦干了。这一炉，你想怎样分享？`,
        choice('留在家里，陪外婆一起吃',`你把${object}收好，先给外婆挑一块圆饼。她却挑了你按得有点歪的那块，说这块一眼就认得。你们坐在桌边慢慢吃。`,{social:1,meaning:1},'team'),
        choice('包几块，陪外婆送给隔壁邻居',`你照着${object}旁的旧方子，在纸包上写明芝麻和面粉。外婆带你把饼送到隔壁，回来时留了两块给你们自己。`,{freedom:1,skill:1},'self'));
    }
  ]);

  add('home','adult','门边的小凳','小妇人·第六章','晚辈',match(6,13),[
    scene('还没进门','邻家孩子{n}随家人来做客，是头一次进你家，站在门边看着陌生的摆设。家人在旁边坐下，说不用急着打招呼。',
      choice('把小凳放在门边，留一个位置','你把小凳留在门边，继续与来客说话。过了一会儿，{n}自己坐下，脚尖轻轻碰着地。',{social:1,mood:1},'team'),
      choice('问要不要先看看窗边的盆栽','你只指了方向，等{n}点头才一起过去。家人始终在看得见的地方。',{mind:1,social:1},'science')),
    h=>scene('再来一次',h[0]===0?'后来{n}随家人再来，先找到了上次坐过的小凳。这回带来自己画的一辆小车，折得很小，想给你看又有些不好意思。':'后来{n}随家人再来，认出了上次一起看过的盆栽，拿出一张自己画的小车给你看，却没松开手。',
      choice('让孩子选一处临时摆画','你拿出夹子，让{n}自己指位置，也说清离开时可以带回去。',{art:1,freedom:1},'arts'),
      choice('坐在旁边看，不接过画','你等{n}慢慢展开纸，没有要求介绍画里每一个人。看完后，画仍回到自己的口袋。',{social:1,meaning:1},'team')),
    h=>{
      const anchor=h[0]===0?'门边的小凳':'窗边的盆栽';
      const token=h[1]===0?'你拿上次用过的夹子夹好了新画':'自己拿着新画，像上次一样给你看';
      return scene('离开也有约定',`这回{n}随家人来，仍在${anchor}旁玩，${token}。到了告别的时候，家人拿好外套，孩子还想再留一会儿。`,
        choice('一起数到十，再和这里道别','你先同家人商量好这一小会儿。数完后，{n}亲手收好东西，走前回头挥了挥手。',{social:1,meaning:1},'team'),
        choice('请孩子选下次想带来的东西','你只约下一次来时可以带什么，没有承诺未知的日期。{n}把这次的东西收好，再随家人回去。',{freedom:1,art:1},'self'));
    }
  ]);

  add('home','elder','找得到的家','织工马南·第十九章','邻居',match(22,65),[
    scene('抽屉的位置','你请邻居{n}帮忙腾一条更好走的通道。对方提议把桌上的东西集中进柜子，你却担心以后拿杯垫、眼镜不顺手。',
      choice('带邻居走一遍自己的取物顺序','你从门口走到桌边，依次取钥匙、杯垫和眼镜。{n}终于看见旧位置里的次序。',{freedom:1,social:1},'self'),
      choice('只试着挪一个小盒子','你选了不常用的纽扣盒，和{n}约好试几天，其余地方先照旧。',{skill:1,freedom:1},'craft')),
    h=>h[0]===0 ? scene('走过的路线','{n}再来帮忙时，先照你上回走过的取物路线画了简图。杯垫和眼镜可以不动，门后的折凳却挡住了拐弯的地方。',
      choice('自己挑一个新位置给折凳','你试着开关门，又坐了一次，才决定把折凳靠到另一面墙。',{skill:1,freedom:1},'craft'),
      choice('先把通道画清，再约时间动','你在图上圈出需要空出的地方。{n}没有当场搬动东西，把笔放回你手边。',{mind:1,freedom:1},'self'))
      : scene('少找了一次','再见到{n}，你告诉对方，试放到柜子里的纽扣盒更好找了。对方提议继续收拾，你想再动一小处，也想留点时间喝茶。',
        choice('只再选一个自己常用的小盒','你亲自决定了第二件物品。收拾停在两只小盒，并没有扩展到整个屋子。',{skill:1,freedom:1},'craft'),
        choice('说今天先到这里，坐下喝茶','你们把暂时不动的东西放回原处，坐下来聊起别的事。',{mood:1,social:1},'self')),
    h=>{
      const recall=h[0]===0?(h[1]===0?'挪好折凳的通道':'圈过通道的简图'):(h[1]===0?'并排放好的两只小盒':'只换过位置的纽扣盒');
      return scene('下一回先敲门',`{n}再次来访，看见${recall}还在，停下来问今天需不需要帮手。你也留意到对方外套掉了一颗扣子。`,
        choice('先一起缝扣子，再谈需要的帮忙','你拿出针线，让{n}自己挑扣子。今天谁帮谁，并没有固定的座次。',{skill:1,social:1},'craft'),
        choice('今天只请喝茶，另约需要帮忙时再说','你明确说出今天想做什么。{n}坐下，把空出的时间留给一场没有任务的谈话。',{freedom:1,mood:1},'self'));
    }
  ]);

  add('library','study','没写名字的书签','小妇人·第六章','同学',match(6,27,true),[
    scene('书架另一边','你在图书馆遇见同学{n}。对方捧着一本童话，想找人一起读，又怕自己讲得不好。桌边正好还有一个空座。',
      choice('坐在旁边，一起安静翻几页童话','你陪{n}慢慢翻书，不急着问感想。离开前，对方折张纸条当书签夹好，约你下回接着读。',{mind:1,mood:1},'science'),
      choice('留张空白书签，请对方画喜欢的地方','你拿出两张卡纸，在自己的书签上先画一片叶子。{n}收下另一张，说读完童话也想画一个喜欢的地方。',{art:1,social:1},'arts')),
    h=>h[0]===0 ? scene('不同的一页','上回安静坐着读完几页，你们约好接着读那本童话。这次{n}指着给小鸟开门的配角，你喜欢的却是赶路的主角。',
      choice('各画一个喜欢的片段','两张小画并排放着，谁也没有把另一张擦掉。你发现同一本书能留下不同的东西。',{art:1,mind:1},'arts'),
      choice('轮流讲理由，不急着说服','你们给彼此留出讲完的时间。合书时，喜欢的人物仍然不同。',{social:1,mind:1},'team'))
      : scene('书签背面','{n}带回上次收下的书签，正面画着童话里给小鸟留的门。对方想讲为什么喜欢这一页，指着图，话却停在嘴边。',
        choice('请对方在背面画出门边发生的事','{n}在背面添上停在门口的小鸟。你们把书翻到那一页，看着画慢慢说完了小鸟避雨的故事。',{art:1,mind:1},'arts'),
        choice('翻到那一页，听对方慢慢讲','你找到画门的那一页，等{n}从小鸟为什么来避雨说起，没有替对方接话。',{social:1,mind:1},'team')),
    h=>{
      const kept=h[0]===0?(h[1]===0?'你们上回画的两张小画':'你们上回对配角的不同看法'):(h[1]===0?'画着门和避雨小鸟的双面书签':'上回讲过的小鸟避雨故事');
      return scene('小小的推荐栏',`这次碰面，{n}说图书馆正在征集读者推荐，想用${kept}介绍那本童话，又有些不愿署名。你们坐下商量怎样写。`,
        choice('只写推荐内容，署名各自决定','你写好自己的部分，给{n}留着能抽出的那半张纸。最后展示什么，由每个人自己定。',{art:1,freedom:1},'arts'),
        choice('暂时不展出，留给自己记着','你们各把喜欢的地方记进本子，已有的小画也收好。推荐栏先不贴，离开时仍约好下回一起读。',{mind:1,mood:1},'self'));
    }
  ]);

  add('library','adult','旧街的检索卡','浮生六记·闲情记趣','长辈',match(60,88),[
    scene('细字的目录','图书馆在整理青溪镇旧街资料，{n}想查清小时候住的街改过几次名字。目录字小，对方拿着铅笔找到了一个编号，想核对又看不清。',
      choice('先问需要哪一步的帮助','{n}请你只读出那行编号。你慢慢念清，对方自己把它记在纸上。',{social:1,mind:1},'team'),
      choice('找来放大镜，请对方试试','你向服务台借来放大镜。{n}自己调好距离，查到地图册编号，把它抄在一张小纸条上。',{skill:1,freedom:1},'craft')),
    h=>scene('两种街名',h[0]===0?'{n}带着上次亲手记的编号，找到一本旧地图册。同一条街在两页上写着不同名字。':'{n}用上回借过的放大镜查地图，发现同一条街曾有另一个名字，正好与你听说的不同。',
      choice('把两个名字和年份并排记下','你们给两种写法各留了一行，没有急着划掉任何一个。',{mind:2},'science'),
      choice('请长辈画记忆里的转角，再查图','{n}先画了门口的台阶。你们随后找地图上的对应处，把记忆和纸面分开标注。',{art:1,mind:1},'arts')),
    h=>{
      const tool=h[0]===0?'手写编号卡':'放大镜旁的小纸条';
      const record=h[1]===0?'并排的街名和年份':'画着台阶的转角';
      return scene('谁来介绍',`{n}带着上回记下的${record}再来核对，${tool}也还留着。馆员想收进旧街资料夹，对方问不确定的地方以后还能不能改。`,
        choice('把“待核对”留下，请长辈自己介绍','你们加上可以补充的日期栏。{n}挑选愿意讲的部分，没把不确定的地方说成定论。',{mind:1,social:1},'science'),
        choice('先只交复印件，原稿留在身边','你陪{n}确认使用范围，原件装回对方的袋子，资料夹里留着约定好的那一页。',{freedom:1,meaning:1},'self'));
    }
  ]);

  add('library','elder','想不起的书名','小妇人·第六章','晚辈',match(14,35),[
    scene('只记得一段路','你想重读年轻时借过的一本小说，只记得夜路、亮着灯的窗，书名却忘了。旁边查书的{n}愿意帮忙，问还有哪些片段记得清楚。',
      choice('说一说记得的画面，不急着补全','你只讲确定的部分，{n}把窗、路和灯分开记下，没替你接上一个似是而非的结尾。',{mind:1,social:1},'science'),
      choice('先找旧目录，抄几个可能的书名','你们一人翻一册目录，把候选书名抄在纸上再圈好，不在馆里的书上做记号。约好下回按这份摘记来找。',{mind:1,freedom:1},'self')),
    h=>scene('不是这一本',h[0]===0?'按窗、路和灯找到的第一本书并不吻合。{n}有点失望，你倒在其中读到一句新鲜的话。':'沿着你圈出的书名找到的第一本书并不吻合。{n}要再借一本，你发现这本也有想读的章节。',
      choice('停下来，各读一段眼前的新书','你们暂时放下寻找，读完各自喜欢的一段，另记下新书名和页码，没有把它混进旧书线索。',{mind:1,mood:1},'science'),
      choice('把不吻合的地方记下，留待再找','你们在纸上写下“这里不一样”，缩小了下一回的方向，今天先合上书。',{mind:1,energy:1},'self')),
    h=>{
      const first=h[0]===0?'画面线索纸':'圈过书名的目录摘记';
      const second=h[1]===0?'新书名和阅读页码的记录':'写着“这里不一样”的排除记录';
      return scene('还可以没有答案',`{n}把${first}和${second}带来。这一次仍没找到旧书，但你们都记得上回坐的是哪张桌子。`,
        choice('保留线索，约定有发现再告诉彼此','你没有给寻找定期限。{n}收好一份副本，你也留下对方推荐的新书名。',{social:1,meaning:1},'team'),
        choice('把这段寻找写成自己的短记','你写下哪些确实记得、哪些尚未找到，最后留了一行给{n}补上这一回的阅读。',{art:1,mind:1},'arts'));
    }
  ]);

  add('gym','study','边线上的位置','小妇人·第六章','同学',match(6,27,true),[
    scene('球滚到脚边','体育馆的接球练习刚结束一轮，{n}连续漏接了几次，怕再被人看见，不愿回到场中。你捡起滚到脚边的球，想问问对方。',
      choice('问要不要先在边上慢慢传几次','{n}愿意试试，你们站得近一些，慢慢传了几次。收球时，对方说下次想从这个距离再练起。',{skill:1,social:1},'team'),
      choice('陪着看一轮，再由对方决定','你把球放好，同{n}坐在边线外。你们留意球的来向，没有催着回场。',{mind:1,mood:1},'science')),
    h=>h[0]===0 ? scene('再远一点','{n}记得上回近距离传球的节奏，今天想试着站远些，又怕大家一起看。',
      choice('移半步，仍由对方决定距离','你们用鞋尖量了半步，失手后就在原处重来，没有追加更远的要求。',{skill:1,freedom:1},'craft'),
      choice('先请对方选一个熟悉的搭档','{n}挑好了人，你把练过的节奏讲清，站在旁边帮着捡球。',{social:1,meaning:1},'team'))
      : scene('看见一个空位','上次在边线看过一轮，{n}今天能说出什么时候容易接球，却仍不想立刻上场。',
        choice('把看到的路线摆成三个标记','你们用安全的软标记摆出方向，走着试了一遍，暂时没有加快。',{mind:1,skill:1},'science'),
        choice('请对方挑一项愿意参与的小任务','{n}选择帮忙收球，你们约好这不是承诺下一轮必须上场。',{social:1,freedom:1},'team')),
    h=>{
      const prior=h[0]===0?(h[1]===0?'鞋尖量过的那半步':'自己选的传球搭档'):(h[1]===0?'摆过的三处软标记':'上回收球时熟悉的位置');
      return scene('自己决定上场',`再来体育馆时，{n}和你说起${prior}。今天还想参加接球练习，但希望累了就能休息，不必坚持到最后一组。`,
        choice('先约一个可以停下来的手势','你们把手势说清。后来用不用都由{n}自己决定，练习从熟悉的节奏开始。',{social:1,nerve:1},'team'),
        choice('各练各的，结束后在边线碰面','你不再替{n}安排每一步。收好器材时，你们把今天想说的部分慢慢讲给彼此。',{freedom:1,mood:1},'self'));
    }
  ]);

  add('gym','adult','改约不等于散伙','织工马南·第十九章','伙伴',match(22,66,true),[
    scene('空出来的场地','你按约到了体育馆，才收到{n}的消息，说家里临时有事，今天来不了。你特意空出了这段时间，握着两人的预约凭条，有些失望。',
      choice('说清自己扑空了，改约短一些的时段','你没有把失望藏起来，也没追问私事。{n}愿意一起重新看能守住的时间。',{social:1,freedom:1},'team'),
      choice('今天自己练，约好以后先确认再出发','你先完成自己的练习，再发消息和{n}商量。往后没确认的邀请，就各按自己的计划来，对方也答应了。',{health:1,freedom:1},'self')),
    h=>h[0]===0 ? scene('只有二十分钟','按新约定见面时，{n}只空出二十分钟。你原本想练的内容做不完。',
      choice('各挑一件最想练的，轮流完成','你们把内容缩小，结束铃响时就收好东西，没有把短时段悄悄拖长。',{health:1,social:1},'team'),
      choice('各自练习，留最后几分钟说话','你先做自己的练习，到点后同{n}在出口碰面。短短几句也不算白来。',{health:1,freedom:1},'self'))
      : scene('确认以后','今天出发前，{n}按约发来了确认。碰面后你才知道，对方最近只能确定当天的空闲。',
        choice('留一个可来可不来的共同时间窗','你们约定各自照常来，遇到了便搭伴，没有遇到也不用解释所有缘由。',{freedom:1,social:1},'team'),
        choice('取消固定约，把见面另作邀请','你们保留偶尔邀请的方式，日常练习各自安排，友谊不用靠考勤维持。',{freedom:2},'self')),
    h=>{
      const pact=h[0]===0?(h[1]===0?'每人只挑一项的短练习':'出口前几分钟的碰面'):(h[1]===0?'不必报到的共同时间窗':'不再固定的偶尔邀请');
      return scene('各有自己的日程',`后来你们照着${pact}来往。这回{n}发来一起活动的邀请，你却抽不开身，得告诉对方这次怎样安排。`,
        choice('说出实际空闲，另约一次散步','你把能做到的时间写清，你们商量好出发前再确认。活动换了，仍能找机会一起说说话。',{social:1,freedom:1},'team'),
        choice('这次先暂停，下一次由自己发起','你没有勉强塞满日程。{n}收到回复，照自己的计划去活动，你把下次主动联系记在了日历上。',{energy:1,freedom:1},'self'));
    }
  ]);

  add('gym','elder','不一样的步幅','织工马南·第十九章','伙伴',match(55,95,true),[
    scene('两种步幅','你和{n}约在室内步道活动。走了几步，你想放慢看窗外，对方想快走一段，两个人渐渐拉开了距离。',
      choice('先走一小段，一起商量节奏','你们边走边说今天的感觉，选了都觉得自在的一段，到了就停下来再决定。',{health:1,social:1},'team'),
      choice('各按舒服的速度，约在出口见','你们确认了碰面的位置，谁也不用追赶。路上打个招呼，就继续各自的步子。',{health:1,freedom:1},'self')),
    h=>h[0]===0 ? scene('今天换个方向','上次一起走过的小段今天有人练习。{n}指向另一侧，问你想换路线还是先坐坐。',
      choice('一起看指示牌，挑平缓的一小段','你们把路线缩到都愿意尝试的范围，保留随时折返的余地。',{mind:1,health:1},'science'),
      choice('今天先坐一会儿，聊聊步道之外的事','你们在座椅上看人来人往。没有把每次见面都变成一项需要完成的锻炼。',{mood:1,social:1},'team'))
      : scene('出口的座位','这次仍照上回商量的各走各的。你按自己的速度走完，{n}已经坐在约好的出口，对方今天想多留一会儿。',
        choice('说明自己能陪多久，再一起坐下','你把接下来的安排讲清，在不赶时间的一小会儿里听完了对方想说的事。',{social:1,freedom:1},'team'),
        choice('各自回去，约好下次仍在这里碰头','你们明确了告别，不把先离开当成冷落。出口的座位仍是下回容易找见的地方。',{energy:1,freedom:1},'self')),
    h=>{
      const habit=h[0]===0?(h[1]===0?'一起挑过的平缓路线':'那次只坐着聊天的长椅'):(h[1]===0?'说好陪坐多久的约定':'可以各自先走的出口');
      return scene('步数之外',`再次碰面，你和{n}说起${habit}。一位常来步道的熟人凑来，问你们每天走多少步。对方笑着说每次不一样，也听听你怎么想。`,
        choice('讲一件路上留意到的小事','你说起窗边新长的叶子。{n}补上一处你没看见的变化，谈话不再围着数字打转。',{mind:1,mood:1},'science'),
        choice('只说各自合适就好，照常出发','你们没替彼此报成绩，按今天的感觉决定走多久，结束后仍能自在告别。',{freedom:1,meaning:1},'self'));
    }
  ]);

  add('school','study','纸上那道弯','我的生活·第一部第六至七章','老师',match(24,75),[
    scene('看不懂的图','模型课要照图搭一间方块小屋，前后两道墙在纸上叠到一起，你看不出位置。老师{n}拿来积木和色笔，问你想先用哪一种试。',
      choice('借几块积木，照着图摆一摆','你移动积木，把前后墙分开看清。{n}只在你提问时指一处位置，最后帮你把模型和图收在一起。',{skill:1,mind:1},'craft'),
      choice('用自己的颜色重画这张图','你把容易混淆的线换了颜色。{n}跟着你的图问问题，没有擦掉重新示范。',{art:1,mind:1},'arts')),
    h=>h[0]===0 ? scene('缺了一块','下一次模型课，你和{n}取出上回的小屋模型，发现一块墙不见了。你想把墙补上，却得先弄清缺口两侧该怎样连。',
      choice('用纸片代替，并标出和积木的区别','你试过大小，把不同的地方写在旁边。模型不完美，但你知道哪里只是替代。',{skill:1,mind:1},'science'),
      choice('先说缺口两边怎么连，再决定补什么','你沿着两侧指给{n}看，讲到不确定处就停下，老师按你的问题递来合适的材料。',{mind:1,nerve:1},'team'))
      : scene('自己的颜色','下一次模型课，{n}让你从另一面看同一间小屋。上回涂过颜色的前后墙换了位置，你得看看原来的颜色该怎样对应。',
        choice('沿用颜色，检查有没有标错的地方','你发现有一条线不能照旧上色，自己在图旁写了一个提醒。',{art:1,mind:1},'science'),
        choice('先指给老师看，再决定哪条线要涂','你用手指追着线走，{n}等你说完才补充。看清两道墙的位置以后，你才照手指走过的路线涂好颜色。',{mind:1,nerve:1},'team')),
    h=>{
      const work=h[0]===0?(h[1]===0?'用纸片补过的积木模型':'讲清缺口两侧关系的模型'):(h[1]===0?'写着颜色提醒的新图':'沿着手指路线画过的图');
      return scene('下一个问题',`再上课时，{n}把你上回的${work}放在桌边。这回小屋要添一扇窗，老师问你打算先在模型上试，还是先看纸上的位置。`,
        choice('自己挑材料，遇到卡点再问','你没有照抄上一次的全部步骤。{n}退开一点，给你留出试一试的桌面。',{skill:1,freedom:1},'self'),
        choice('先讲思路，请老师只问一个问题','你说好希望得到哪种提醒。{n}等你讲完，只留下一个你能自己接着想的问题。',{mind:1,social:1},'science'));
    }
  ]);

  add('school','adult','夜校的空白处','绿山墙的安妮·第二十四章','同学',match(18,72,true),[
    scene('没有填满的表','夜校的生活算术课下课，{n}还没算清练习里的找零，把纸压在书下。对方说平时买菜还能应付，一见题目就发慌。',
      choice('各挑一个没懂的地方，交换着问','你也把自己的空白摊开。两个人先弄清要问什么，再去找资料。',{mind:1,social:1},'team'),
      choice('问要不要用日常的小事试着练一次','{n}选了自己熟悉的菜摊，你们把练习里的抽象数字换成今天见过的价签。',{mind:1,skill:1},'science')),
    h=>h[0]===0 ? scene('写给谁的问题','你们上回记下的问题，{n}已经弄懂一条，另一条仍空着。课前有几分钟可以提问。',
      choice('各自把问题递给老师','你们把两张纸分开递出，老师能看见每个人究竟卡在哪里。',{mind:1,nerve:1},'self'),
      choice('一起写清卡住的步骤，再去问','你们把想到哪一步标出来，没有让较会表达的人包办另一位的全部问题。',{mind:1,social:1},'team'))
      : scene('换成自己的日常','用菜摊价签练过找零后，{n}愿意再试一题。这回带来回家要坐的公交时刻表，想知道几点离开夜校，才能赶上末班车。',
        choice('让对方先选一趟真正会坐的车','你们从真实的出发和到达时间开始，删去暂时用不上的栏位。',{mind:1,freedom:1},'science'),
        choice('各自读一遍时刻表，再比较顺序','你先找出发时间，{n}先找目的地。你们把两种读表顺序写在纸上，按自己的习惯都算出了要离校的时间。',{mind:1,social:1},'team')),
    h=>{
      const trace=h[0]===0?(h[1]===0?'各自递过的问题纸':'标出卡点的共同草稿'):(h[1]===0?'只留下常坐车次的时刻表':'写着两种读法的路线纸');
      return scene('学习并不齐步',`后来夜校开新班，{n}带着${trace}来问你报哪一节。你们各有日常安排，方便上课的时间不同，只能商量还怎样一起学习。`,
        choice('各选适合的课，偶尔交换一页笔记','你们记下方便交流的方式，不要求每次进度相同。下一张笔记由想分享的人先递来。',{mind:1,freedom:1},'self'),
        choice('先一起回顾这一页，再各自决定','你们看见纸上后来补出的部分。今天只完成回顾，报名的答案留给各自。',{social:1,meaning:1},'team'));
    }
  ]);

  add('school','elder','学会一件新东西','我的生活·第一部第六至七章','老师',match(22,60),[
    scene('慢一点的示范','社区课教大家把照片存进手机相册。你想存好一张青溪镇老街的旧照片，老师{n}示范得太快，你还没找到按钮，对方已经要帮你按了。',
      choice('请老师只说一步，让自己来按','{n}收回手，等你找准按钮。做完这一步后，你们才继续下一步。',{skill:1,freedom:1},'self'),
      choice('请先留一张步骤卡，自己对着试','你和{n}把卡片上的字写大，划掉多余的步骤，再慢慢对照操作。',{mind:1,skill:1},'science')),
    h=>h[0]===0 ? scene('停在这里','再到课堂练习，你照上回自己按过的第一步打开相册，接着却进了编辑页。老街照片还在，{n}问要不要帮你退回相册。',
      choice('先自己找返回处，请老师等一下','你慢慢辨认图标，找不到时才问一个具体位置。设备一直留在你面前。',{skill:1,nerve:1},'self'),
      choice('请解释这页是什么，再一起回去','你认识了意外打开的页面，{n}再用一句话说明怎样返回，最后仍由你动手。',{mind:1,skill:1},'science'))
      : scene('卡片没有写到','再到课堂，你按上回的步骤卡保存老街照片，手机却问要不要再存一份。你举起卡片给{n}看，原来已经存过了，这一步没有写。',
        choice('在卡片旁补上这一步的画','你画出弹窗的形状，用自己的记法标好两个按钮，再亲手作出选择。',{art:1,skill:1},'arts'),
        choice('先问清为什么出现，不急着补卡','你听懂了询问的用途，知道不是每次都要遇见它，卡片上只添了一句提醒。',{mind:2},'science')),
    h=>{
      const method=h[0]===0?(h[1]===0?'自己找到返回处的办法':'弄清新页面再回去的办法'):(h[1]===0?'补画过弹窗的步骤卡':'只添了一句提醒的步骤卡');
      return scene('照片里的老街',`后来练习时，你用${method}打开了老街照片。{n}想看看旧街道，认不出照片中的路口，便请在青溪镇长大的你指一指。`,
        choice('画张路口简图，请老师对着照片找','你拿纸画出两条街，再请{n}按图找到照片里的转角。手机仍摆在你面前，这回换对方慢慢辨认。',{skill:1,social:1},'craft'),
        choice('先讲认得的一处，其余留待下次查','你指认一处自己熟悉的屋檐，不记得的地方留着。{n}记下问题，约好以后有机会再找街景图核对。',{meaning:1,freedom:1},'self'));
    }
  ]);

  add('park','study','墙角的小地图','浮生六记·闲情记趣；从百草园到三味书屋','伙伴',match(6,27,true),[
    scene('蹲下来之后','你和{n}在公园散步，发现矮墙石缝里的一株草。你觉得叶子形状有趣，对方觉得石头像小山，两人想留下这处小风景的样子。',
      choice('各画一张看到的样子','你们没有拔出小草，在纸上各留下一种画法。一张细细画了叶形，一张沿着石缝画出了山路。',{art:1,mind:1},'arts'),
      choice('先一起看看阴影怎样移动','你们站到不挡路的地方，在纸上记下时间、砖缝和阴影的位置，再慢慢看。纸收好，下回来时还能比一比。',{mind:2},'science')),
    h=>h[0]===0 ? scene('雨后的山路','下过雨，{n}带着上回的小山图来了。现实里的石缝积了一点水，与你画的叶形都不相同了。',
      choice('在原图旁画下今天的变化','你们添了一张雨后的图，旧图还在，不需要为了新样子把它擦掉。',{art:1,mind:1},'arts'),
      choice('分清哪些看见了，哪些是想出来的','你们给实地看到的部分画实线，想象的小路画虚线，两种趣味都留下来。',{mind:1,art:1},'science'))
      : scene('阴影没在原处','你们按上次的砖缝找阴影，却发现位置变了。{n}抬头看看天，又看向你。',
        choice('记下这次的时间，留待下回比较','你们只记能看见的变化，没有急着给出唯一的解释。',{mind:2},'science'),
        choice('顺着现在的阴影画一条小路','你们在纸上画路，绕过虫子和草根，最后给这条想象的路取了名字。',{art:2},'arts')),
    h=>{
      const page=h[0]===0?(h[1]===0?'并排的晴天图和雨后图':'用实线和虚线分开的地图'):(h[1]===0?'记着两次时间的观察页':'沿阴影画出的命名小路');
      return scene('把小风景讲给人听',`再来散步，{n}把你们留下的${page}摊在长椅上。一位路过的邻居好奇地停下，问画的是公园哪里。你们指了指不远处的矮墙。`,
        choice('请对方先看一眼，再说自己的发现','你们没有公布标准答案。后来多出的一种看法，添在纸角也放得下。',{social:1,mind:1},'team'),
        choice('把地图留给自己，下次换个角落看','你们收好纸，约定慢慢寻找另一个值得停下来的地方，不用每次都有新发现。',{freedom:1,mood:1},'self'));
    }
  ]);

  add('park','adult','一小块自己照看的地方','秘密花园·第十二章','晚辈',match(6,14),[
    scene('分到的一小盆','公园亲子角让孩子试着照看一盆苗。{n}和家人请你一起看，桌上备着观察纸、几颗小石子和小铲，孩子还不知道该先做什么。',
      choice('先问孩子想观察叶子还是土','{n}选了一处，画在观察纸上。你只提醒碰触时轻一些，孩子把纸交给家人保管，想下回再看有没有变化。',{mind:1,social:1},'science'),
      choice('划出一小块让孩子自己安排','你同家人确认好可以动的范围，{n}把小石子围在苗旁，照自己的想法摆了一圈，约你下次再来看。',{freedom:1,skill:1},'craft')),
    h=>h[0]===0 ? scene('今天没有新叶','{n}又来观察上回选的那一处，发现苗没有明显变化。家人在旁问起记录，孩子有些着急。',
      choice('把“今天一样”也画进记录','你和{n}找出确实看过的位置，让没有变化的一天也留在纸上。',{mind:1,art:1},'science'),
      choice('先收起记录，听孩子说想做什么','{n}想看看旁边的旧叶。你们征得家人同意后换了观察对象，没有把它当成补做任务。',{social:1,freedom:1},'self'))
      : scene('小地方有点挤','{n}照自己的想法摆过小石子，苗旁现在有些拥挤。孩子握着铲子，担心你要全部重排。',
        choice('请孩子自己挑两颗石子暂时移开','你们先给苗留出地方，取下的石子装进小袋，原先的安排没有被一把推翻。',{skill:1,freedom:1},'craft'),
        choice('在纸上试画新摆法，再决定动不动','{n}画了几个空隙，挑中一个愿意试的。你等孩子说好才帮忙扶住花盆。',{art:1,skill:1},'arts')),
    h=>{
      const record=h[0]===0?(h[1]===0?'写着“今天一样”的观察纸':'后来转去看的那片旧叶'):(h[1]===0?'装着移开石子的小袋':'画过空隙的摆放草图');
      return scene('下回还来不来',`再去亲子角时，{n}给你看${record}。这一批盆栽将交给大家轮流照看，孩子问必须每次都来吗，家人也在听自己的打算。`,
        choice('一起选能做到的一次，再交接其余照看','你们同工作人员说明安排，让{n}亲口说出愿意做的部分，没有留下无人承担的照料。',{social:1,meaning:1},'team'),
        choice('帮孩子把照看情况交给下一位',`{n}指着花盆说明这阵子做过的事，下一位接手记好。${h[0]===1&&h[1]===0?'移开石子的小袋':'自己留的观察纸'}随家人收好，离开前又看了一眼小苗。`,{freedom:1,meaning:1},'self'));
    }
  ]);

  add('park','elder','长椅边的招呼','小妇人·第六章','伙伴',match(55,95,true),[
    scene('空了几天的长椅','{n}几天没来公园，今天在小路上遇见，只说最近有点忙。你们常坐的长椅正好空着。',
      choice('问要不要坐一会儿，不追问缘由','你们坐下看了一会儿树影。{n}说到哪里，你便听到哪里。',{social:1,mood:1},'team'),
      choice('告诉对方常来的时间，今天各自走','你留下一个容易碰面的时段，没有要求解释缺席。{n}点头，把这条路继续走下去。',{freedom:1,social:1},'self')),
    h=>h[0]===0 ? scene('树影下的半句话','上回坐在一起看树影后，{n}又来长椅边找你。家里正在商量换住处，对方舍不得这里的熟人，话说到一半又停了。',
      choice('问是想有人听，还是一起想办法','{n}选择先讲完。你把已经想好的建议放慢，等对方需要时再说。',{social:2},'team'),
      choice('陪着坐，不把沉默填满','你们看着孩子们从远处跑过。{n}后来换了话题，你也顺着说起了今天的天气。',{mood:1,meaning:1},'self'))
      : scene('时间也会变化','到了你说过的时段，{n}果然来了，却说往后这个时间不一定有空。长椅旁落了几片叶子。',
        choice('换成偶尔路过，不设固定等候','你们不再把准时出现当作约定，碰见时仍会停下来问声好。',{freedom:1,social:1},'self'),
        choice('各说一个方便联系的办法','你们只交换愿意使用的方式，约好没回信时不必连续催问。',{social:1,freedom:1},'team')),
    h=>{
      const memory=h[0]===0?(h[1]===0?'先问想倾诉还是想商量的习惯':'可以不说话的那段树影'):(h[1]===0?'碰见才停下的松散约定':'不催回复的联络办法');
      return scene('今天想自己走',`这回轮到你只想独自走走。{n}朝你招手，你想起${memory}，决定把今天的意思讲明白。`,
        choice('说今天想独处，见面仍然很高兴','{n}收回留座的手，向你挥了挥。你继续往前，下一次碰面不必补交理由。',{freedom:1,mood:1},'self'),
        choice('只停两分钟问候，再各走各的','你说明自己要继续散步。短短的问候说完，两个人自然地走向不同方向。',{social:1,freedom:1},'team'));
    }
  ]);

  add('workshop','study','没有被接过去的作品','我的生活·第一部第六至七章','老师',match(24,75),[
    scene('接不上的纸桥','手作课要搭一座能放住纸偶的小桥，你的桥总在接缝处松开。老师{n}递来几张废纸，问你想自己试，还是先看一个接头的示范。',
      choice('请示范一个接头，其余自己做','{n}只折了一小段便把材料还给你。你的桥仍然保留着自己的形状。',{skill:1,freedom:1},'craft'),
      choice('先拿废纸试两个接法','你给两个小样做了记号，{n}帮你固定桌面，让你自己比一比哪里容易松。',{skill:1,mind:1},'science')),
    h=>h[0]===0 ? scene('不太像示范','你按上回的接头接好一边，另一边却折出了不同的角度。{n}问你想保留哪一处。',
      choice('保留歪的角度，改一下底座','你挪动底座，让桥能稳稳站着，没有把不同的部分全部拆掉。',{skill:1,art:1},'craft'),
      choice('拆下这一小段，自己重折一次','你只返工选中的接头。{n}把其余部分收稳，没有替你完成最难的那一步。',{skill:2},'self'))
      : scene('小样也有用','两种废纸接头都在，{n}请你选一个接到桥上。你发现柔软的那个更容易顺着弯。',
        choice('用柔软接头，给底座添一点支撑','你按自己的弯度加好支撑，旁边留下硬接头，记着它也适合别的位置。',{skill:1,art:1},'craft'),
        choice('用较硬接头，把桥的弯度收小','你自己决定让步的地方，少折了一道弯，保留了一座能站住的纸桥。',{skill:1,mind:1},'science')),
    h=>{
      const detail=h[0]===0?(h[1]===0?'配合歪角度挪过的底座':'自己重新折过的接头'):(h[1]===0?'撑着柔软接头的底座':'为了硬接头收小的弯度');
      return scene('作品旁的名字',`下次到手作坊，你把小桥带来，${detail}仍好好留着。纸偶放上去站稳了，{n}问要不要摆上小展台，也可以继续带回家。`,
        choice('写一张自己的制作说明，再决定展示','你在卡上写下改过的地方，是否放上展台由你最后点头。{n}只署上协助的部分。',{art:1,freedom:1},'arts'),
        choice('带回家，留着下回继续改','你把纸桥装进合适的盒子。今天的作品没有成为范本，也已经足够属于自己。',{skill:1,meaning:1},'self'));
    }
  ]);

  add('workshop','adult','慢工里的快办法','浮生六记·闲情记趣','长辈',match(55,88),[
    scene('夹好之前','工坊的修物活动上，{n}想把自己的旧木盒修好。盒角开了胶，夹紧时却容易碰坏薄边。你借来新夹具，对方仍在摸接缝，没有急着夹。',
      choice('先问看接缝时在看什么','{n}指给你看沿木纹裂开的薄边，夹口得避开这里。你们对齐裂口，垫住完好的地方，才慢慢夹紧。',{skill:1,mind:1},'science'),
      choice('请对方试夹具，位置仍由对方定','你只扶稳底座，{n}挪过两次夹口，选定不会压伤旧边的位置。',{skill:1,social:1},'craft')),
    h=>h[0]===0 ? scene('带节疤的小木片','再来修物活动，你想给自己的小盒补块木板，照上回学的办法看木纹，却碰到节疤。{n}递来一块带节疤的废料，提议先试夹的位置。',
      choice('先在废料上试，再请长辈看一眼','你试着固定废料，留下一道压痕。{n}指出节疤旁的薄处，你把夹口挪到厚实的地方，记住了这次调整。',{skill:2},'craft'),
      choice('把判断画成草图，请长辈补上例外','你画下木纹和打算夹的位置，{n}在节疤旁圈出容易裂的薄处。你把夹口移开，保留草图作提醒。',{mind:1,art:1},'science'))
      : scene('夹口外的一点空隙','再来修物活动，你借用上次一起调好的夹具，想修自己带来的小木盒。你的盒子比{n}的窄，夹口合上后仍有空隙。',
        choice('一起做一块能拆下来的软垫','你负责裁垫，{n}决定厚薄，试过之后留下一块可随盒子更换的小配件。',{skill:2},'craft'),
        choice('请长辈讲定位，再由自己调整','{n}说明需要空出的边，你动手移夹口，知道了同一件工具也要看对象来用。',{mind:1,skill:1},'science')),
    h=>{
      const record=h[0]===0?(h[1]===0?'带着试痕的废料':'标出节疤例外的草图'):(h[1]===0?'可以拆换的软垫':'你亲自调过位置的夹具');
      return scene('把谁的名字写上',`你和{n}带着上回留下的${record}再到工坊。管理员正在收集修物经验，拿来记录册，请你们讲清方法，也留个名字。`,
        choice('一起分清谁做了哪一步，再署名','你们把判断、试验和制作分别写清，{n}选了愿意公开的部分，两个人的名字各有来由。',{social:1,meaning:1},'team'),
        choice('先留作两人的工作笔记，不急着发表','你们把可继续改的地方圈出，记录册收回桌下，下回需要时再摊开来。',{skill:1,freedom:1},'self'));
    }
  ]);

  add('workshop','elder','借出去的手艺','绿山墙的安妮·第二十四章；我的生活·第七章','晚辈',match(18,40),[
    scene('一只歪把手','工坊的缝补桌旁，{n}带来自己做的布袋。两只把手高低不同，背着有些斜。桌上有接缝样片，对方邀你一起看看，想找个不用全拆的改法。',
      choice('先请对方说想保留的地方','{n}指着自己选的布面，你们把不能动的部分先圈出来，再看剩下的接缝。',{social:1,skill:1},'team'),
      choice('拿另一块布试一种小修法','你照着桌上的样片，在废布上试一个短接缝，再递给{n}试。两人先在小样上练，布袋还放在对方面前。',{skill:1,meaning:1},'craft')),
    h=>h[0]===0 ? scene('保留下来的布面','{n}照上次圈定的范围修好一边，另一边仍不齐。那块想保留的布面完好地留着。',
      choice('让对方试背，再决定要不要继续改','你们把轻东西放进袋里。{n}按自己的感受决定调整哪一段，不只照外观作判断。',{skill:1,freedom:1},'craft'),
      choice('请对方画两种接法，挑一个试','你只说明各自会动到哪里，最后的样子由{n}自己选。',{art:1,social:1},'arts'))
      : scene('自己的针脚','{n}照废布上的短接缝练过，针脚比你的疏些，但拉着仍结实。对方问是不是必须拆掉重来。',
        choice('一起检查受力处，再决定要不要拆','你们只检查需要承担重量的地方，没有为了看起来像你的针脚就要求重做。',{skill:1,mind:1},'science'),
        choice('请对方在小样上再试一种间距','{n}并排留下两个小样，自己挑合适的接法，旧样也保留着作为比较。',{skill:1,freedom:1},'craft')),
    h=>{
      const detail=h[0]===0?(h[1]===0?'试背后留下的调整':'自己画图选中的接法'):(h[1]===0?'检查过受力处的疏针脚':'两种间距的比较小样');
      return scene('布袋做成以后',`再碰面，{n}带着修好的布袋和上回留下的${detail}，装了两本书试背。一旁的人觉得针脚还可以更齐，{n}却挺喜欢现在的样子，转头想听听你。`,
        choice('先问做袋子的人想不想再改','你把决定交给{n}。今天无论收针还是再拆一小段，都沿着对方愿意走的方向。',{freedom:1,social:1},'self'),
        choice('介绍这处细节的来由，让作者自己接话','你讲到自己参与的那一步便停下，{n}继续说如何作的选择，没有被你的手艺遮住。',{social:1,meaning:1},'team'));
    }
  ]);

  const catalog=freeze(lines.map(({scenes,...meta})=>({...meta,steps:scenes.length})));
  function get(venue,round,log={}) {
    if (!Number.isInteger(round) || round<11 || round>300 || typeof venue!=='string') return null;
    if (!log || typeof log!=='object' || Array.isArray(log)) return null;
    const line=lines.find(t=>t.venue===venue && round>=t.from && round<=t.to);
    if (!line) return null;
    const saved=Object.hasOwn(log,line.id)?log[line.id]:[];
    if (!Array.isArray(saved) || saved.length>line.scenes.length || Array.from(saved).some(a=>a!==0 && a!==1)) return null;
    if (saved.length===line.scenes.length) return null;
    const history=saved.slice();
    const part=line.scenes[history.length];
    const fragment=typeof part==='function'?part(history):part;
    return {
      id:`th-${line.id}-${history.length+1}-${history.join('')||'start'}`,
      thread:line.id, title:fragment.title, text:fragment.text,
      choices:fragment.choices.map(([label,result,,delta,track],i)=>[label,result,i,{...delta},track]),
      source:line.source,role:line.role,match:{...line.match}
    };
  }
  globalThis.Threads=Object.freeze({get,catalog,books});
  if (typeof module!=='undefined' && module.exports) module.exports=globalThis.Threads;
})();

;
/* 地点索引即插画在图集中的位置。两项当日邀约和一个需练习才能接下的委托。 */
(()=>{
 'use strict';
 const map={
  home:{name:'家里',kind:'home',blurb:'歇脚 · 整理起居',detail:'风把窗纱吹得一鼓一鼓的，沙发上还留着一块太阳。'},
  library:{name:'图书馆',kind:'art',blurb:'读书 · 写作',detail:'靠窗的座位空着。翻过一页纸的声音，隔两排书架也听得见。'},
  gym:{name:'体育馆',kind:'community',blurb:'锻炼 · 练球',detail:'高窗落下斜斜几块光，地板上还听得见球鞋擦过的回音。'},
  school:{name:'学校',kind:'school',blurb:'求学 · 练习',detail:'窗上贴着新课表。最后一排能看见操场，也能听见粉笔尖断掉的声音。'},
  park:{name:'公园',kind:'nature',blurb:'散步 · 观察',detail:'柳枝扫过湖面。长椅一半在树荫里，一半晒得暖洋洋的。'},
  workshop:{name:'手作坊',kind:'art',blurb:'动手 · 创作',detail:'推开门，空气里浮着木头的香味。窗台的那艘木船还差一面帆。'}
 };
 const keys=Object.keys(map);
 const name=(v,r)=>v==='school'&&r>=100?'社区夜校':map[v]?.name||'小镇';
 const extra={};
 const add=(v,rule,title,text,labels,track,stat,min,move,special)=>{
   const items=extra[v]||(extra[v]=[]);
   const id=v+'-'+items.length;
   items.push({id,venue:v,kind:map[v].kind,rule,title,text,labels,track,stat,min,move,special,advanced:items.length===2});
 };
 add('home','repeat','借来的一罐酵头','住在隔壁的{n}送来一小罐酵头。你们约好各养一份，下一次烤面包时交换，免得谁家的那份没发起来。',['按约养好一份','只拿对方的那份','这阵子暂停交换'],'team','family',72,0,'照家里的老办法留双份');
 add('home','volunteer','门口的一叠报纸','{n}把一叠社区报带到楼下。楼里只要有一个人愿意逐户分送，大家就能读到。好几个人跑同一趟又有些浪费。',['挨家送到门边','等人送来','自己下楼取一份'],'team','energy',66,0,'趁着有精神按楼层分送');
 add('home','commons','楼道里的小书架','{n}想用楼道尽头的凹角放个换书架。几家都可以取书，分类和整理却得有人常做。',['认下一整层','只来借书','照料半层'],'craft','family',75,0,'照家人的阅读习惯轮换书目');
 add('library','stag','两半张旧地图','{n}从报纸夹层找到了河道的旧图。只有两人都查齐自己的半边，才知道旧渡口在哪儿。单看一边也能认出几条街。',['一起查地图','只找熟悉的街名','改天再查'],'science','mind',21,0,'交叉核对两版地名');
 add('library','repeat','接力写书签','{n}把写着疑问的书签夹在目录页。你们商量每次还书都留下一张，给下一位读者一个入口。',['写一张换一张','只看对方的书签','先停一期'],'arts','meaning',34,0,'把自己的经历写成一问');
 add('library','auction','闭馆后的阅览席','{n}和另一位读者也想借到唯一一套旧地方志。馆员征集索引卡，交得最多的可以先借，同数轮流，交出的卡都会留下。',['交一张索引卡','交三张索引卡','这次不借'],'science','mind',29,1,'按年代编三张互相参照的卡');
 add('gym','stag','接力的最后一棒','{n}在弯道尽头等你。两人都肯花工夫磨合，才能顺利交棒。只练自己的那一段，今天就能记下个人成绩。',['一起练交棒','自己跑一段','坐在场边休息'],'team','health',83,0,'匀速伴跑，多试一次交棒');
 add('gym','chicken','最后一块空场','你和{n}都带了球，只剩同一块场地。可以商量轮流，谁都坚持独占就只好等管理员清场。',['轮流用场','坚持先打整场','到场边练步法'],'self','nerve',28,1,'说明练习安排，争取先用');
 add('gym','repeat','搭档的训练单','你和{n}为对方记折返练习的时间。有人漏记一趟，对方便失去一次调整的依据。',['照约替对方计时','只请对方帮自己','各自休息一轮'],'team','health',85,0,'跟完全程，分段报时');
 add('school','commons','班里的错题本','{n}借来一本厚册子，想把大家最易错的题收在一起。谁都能翻，但整理题目得花掉课间的时间。',['写题目和解法','只翻别人的笔记','只整理题目'],'science','social',24,0,'征得同意，合并相似解法');
 add('school','chicken','靠窗的展示板','{n}刚铺开画纸，你也抱着一卷图来了。要是都把板面占满，老师就得把两份一起撤下来重新排。',['各用半面','争取整块板','用自己的小册子'],'arts','mood',73,2,'换个心情做成折页展');
 add('school','stag','没有讲稿的课','{n}提议换一次位置，两人轮流教对方擅长的部分。只有彼此都认真准备，这堂课才能讲完整。',['互相备半堂课','先练自己的内容','先去听别组讲'],'team','social',30,0,'先听对方疑问，再设计例子');
 add('park','volunteer','雨后的小径','{n}隔着一地落叶朝你挥手。有人去借一把大扫帚就能清出路来，大家都跑去借，路口又要堵一阵。',['去借扫帚','等别人清理','走旁边的干路'],'self','freedom',39,0,'腾出空来顺路取扫帚');
 add('park','split','两张花笺','公园的拓印活动剩下两张花笺。你和{n}分别把想领的份数写在纸上。都想全拿就会起争执，也可以都不领。',['一人一张','两张都要','退出分配'],'arts','art',22,0,'各取一张拼成一幅画');
 add('park','commons','树下的露天画展','{n}沿小路量了几棵树的间距。大家都能来看画，展架和防雨的小棚子还缺人搭。',['做一套展架','只来看展','只备画夹'],'arts','art',29,0,'用透光纸设计一整组展架');
 add('workshop','auction','周末的压花机','只有一台压花机。你、{n}和另一位学员可以先做样卡，交得最多的人先用机器，同数轮流。样卡都要留下。',['交一张样卡','交三张样卡','改用手压'],'craft','skill',16,1,'用同一块底版压三张样卡');
 add('workshop','split','一盒剩下的边角料','{n}也喜欢这盒带纹路的木片。两人都同意就分成两份，都要求整盒就会争起来。也可以取消这回分配。',['平分木片','领走整盒','留下不领'],'craft','money',24,2,'自带备好的材料，退出分配');
 add('workshop','repeat','修理铺的备用件','{n}打算和你互存一套备用零件。每次拿走一枚，就要补回一枚。时间一长，谁靠得住就看出来了。',['补上约好的零件','只取不补','暂停互换'],'craft','skill',22,0,'照尺寸手工配好替件');
 const venueOf=s=>{
   if(s.venue)return s.venue;
   if(/球场|跑步|体操|运动会|篮球|球赛|游泳|比赛跑|跳绳/.test(s.title))return 'gym';
   if(/图书|书架|借书|还书|阅读|图册|书签/.test(s.title))return 'library';
   return ({home:'home',family:'home',care:'home',nature:'park',community:'park',art:'workshop',school:'school',love:'park',travel:'park',work:'workshop'})[s.kind]||'park';
 };
 // 通过同场人物真实的选择，写下这件事具体怎样收尾。另在手记保留计算明细。
 const endings={
   'home-0':['两个罐子都冒起小泡。出炉的面包隔着墙也闻得到。','窗台上只放着一个罐子，没法像说好的那样交换了。','小罐子收回了厨房，等哪天两边都得空再开火。'],
   'home-1':['楼梯上传来纸张擦过门缝的沙沙声。','报纸还在楼下，饭后有人专程去取。','两个人走到同一层，才发现门口已经有一份了。'],
   'home-2':['书脊朝外，一整排字从楼梯口就看得清。','书架旁多了几张写着书名的小纸片，还有空处。','几本书仍装在纸箱里，得一本本翻找。'],
   'library-0':['两半张图对齐了，旧渡口就在今天的菜场门口。','对岸的地名还空着。图书馆员帮忙留了一张便条。','图纸卷回了筒里。河两岸的旧路，只好下回再接。'],
   'library-1':['书翻到一半，刚好读到一个自己也想问的问题。','翻过目录，书签没能像说好的那样换到下一双手里。','书签暂时夹回了自己的本子。'],
   'library-2':['索引卡放进抽屉。地方志摊开来，占了整张长桌。','几个人把借阅时间分了分，轮到谁，谁就坐到台灯底下。','旧书留在馆员那里，今天没人来领。'],
   'gym-0':['交接区那条白线从脚下滑过，棒子稳稳地交到了下一只手里。','有人跑到了白线，另一双手却没在约好的地方等着。','各自练完一段，跑道上渐渐静了。'],
   'gym-1':['球场中线成了界标，前半场和后半场刚好换人。','管理员听见争执，吹哨把场地暂时收了回去。','场边还有一段空地，球在那儿一下一下弹了起来。'],
   'gym-2':['手里的两张计时单对起来，原来最费力的是折返的那一下。','今天的表格留了白，没法把来回的时间对着看。','两块秒表都停在了零。'],
   'school-0':['错题旁写了好几种办法，有一种只用画三个圆。','笔记还缺几页，有人用铅笔给空白处打了个小星号。','下课铃响了，本子还是空的。'],
   'school-1':['两张画并排挂起来，远看好像连成了一张。','两卷纸都撤了下来，展示板上只剩四个图钉。','空出来的角落刚好能贴一张小小的介绍。'],
   'school-2':['你们各自讲完，又换了位置。听别人讲过一遍，才知道哪儿最绕。','讲到一半，下一段没人接上。','今天先各自准备，没轮到交换讲台。'],
   'park-0':['湿叶拢成一堆，小径露出原来的砖色。','雨水顺着落叶往低处流，路过的人都绕了绕。','扫帚碰到一起，几个人在窄路口侧身让了半天。'],
   'park-1':['两张花笺一人一张，印出来的叶脉恰好一深一浅。','两张纸还叠在一起，没能分到两个人手里。','花笺留在了摊上。'],
   'park-2':['沿路走过去，画一直挂到了湖边。','展架还差几个，只好先挑几张放在檐下。','画装在文件夹里，展览没有开成。'],
   'workshop-0':['样卡排成一列，压花机慢慢转了起来。','轮流用机器的人商量好时间，先把花瓣夹进了纸里。','今天谁都没用机器，桌边安静了下来。'],
   'workshop-1':['盒底还剩一点木屑，两个人各自挑到了喜欢的纹路。','那盒木片没能像最初约的那样分开。','木盒合上了，等下次有需要再来取。'],
   'workshop-2':['两只抽屉里都找得到合适的垫圈，修东西时不用再满屋找。','抽屉里缺了几枚零件，临时要用却没找到。','抽屉重新上了锁，各人先用自己的。']
 };
 function aftermath(s,act,partners){
   const lines=endings[s.id];if(!lines)return '';
   const a=[act,...partners],n=a.length,count=k=>a.filter(x=>x===k).length;
   let j;
   switch(s.rule){
     case 'repeat': case 'split':j=count(2)?2:count(1)?1:0;break;
     case 'stag':j=count(0)===n?0:count(0)?1:2;break;
     case 'chicken':j=count(1)===n?1:count(0)===n?0:2;break;
     case 'commons':j=count(0)+.5*count(2)>=n/2?0:count(1)===n?2:1;break;
     case 'volunteer':j=count(0)>1?2:count(0)?0:1;break;
     case 'auction':j=count(2)===n?2:(count(1)||count(0))>1?1:0;break;
   }
   return lines[j];
 }
 const times=(g,v)=>Practice.all.filter(a=>a.venue===v).reduce((s,a)=>s+(g.habits[a.id]||0),0);
 function describe(g,v){
   const practice=times(g,v);
   return extra[v].map(row=>{
     const current=g.stats[row.stat],ready=current>=row.min;
     const locked=row.advanced&&(!ready||practice<3);
     const training=ready&&!locked?{move:row.move,stat:row.stat,special:row.special}:null;
     const choices=row.labels.map((label,i)=>[training?.move===i?row.special:label,'',i,{},i===0?row.track:i===1&&row.rule==='stag'?row.track:'self']);
     let text=row.text,title=row.title;
     if(g.round>=200&&row.id==='gym-0'){
       title='慢走接力';text='{n}约你参加环场的慢走接力。两人都得提前到，试试在哪儿交棒最顺手。也可以按自己的步子走。';
       choices[1][0]='自己走一段';
     }
     if(g.round>=100&&row.id==='school-0'){
       title='夜校的笔记';text='夜校下课已经很晚了。{n}想把容易弄错的题目整理出来，方便下次新来的学员也能看懂。';
     }
     if(g.round>=100&&row.id==='home-1')text='一捆社区报送到了楼下。{n}问谁顺路，挨家送到门边只要一趟，大家都去就会白跑。';
     return {...row,title,text,choices,practice,current,training,locked};
   });
 }
 const lesson=t=>!t?'':t.move===0?'有人响应时，你多得 1 份，响应者各多得 0.5 份。独力承担亏损时可少亏 0.5 份。':t.move===1?'没有其他人争取时多得 1 份。遇到竞争而亏损时，最多少亏 0.6 份。':'凭自己的准备，另有 0.8 份收获。';
 globalThis.Places={map,keys,name,venueOf,times,describe,lesson,extra,aftermath,endingIds:Object.keys(endings)};
})();

;
/* 书中关系的回应。人物和情境为本镇原创。 */
(()=>{
 'use strict';
 const books=[
 ['《论语·先进》','同样的问题，为什么得到不同的回答','问话的人一个容易迟疑，一个总抢在前面。带学生上台之前，老师也会先看看他的习惯。'],
 ['《礼记·学记》','给一点提示，剩下的自己试','说出下一个可试的动作，把做完这件事的机会留给对方。'],
 ['《孟子·梁惠王上》','从自家门前想到别人家','坐惯的椅子、看得清的字号，也可以给不认识的人留一份。'],
 ['朱自清《背影》','不善言辞的送行','把不放心藏在手边一件寻常东西里。长大以后，送行的人也会换个位置。'],
 ['鲁迅《社戏》','一群人怎么记住一趟出游','多年后仍记得的，也许是一路上谁等谁、谁把好东西分了一半。'],
 ['奥尔科特《小妇人》第二章','邻居怎样过这个早晨','一家人坐下来之前，先想到了附近另一家的早饭。照顾也可以从一句询问开始。'],
 ['蒙哥马利《绿山墙的安妮》第十五章','放学路上的小团体','熟人之间的约定有时会把新同学落在门外。先问清对方的意愿。']
 ].map(([title,chapter,blurb])=>({title,chapter,blurb}));
 const go=(label,result,track,d)=>[label,result,track==='team'?0:track==='self'?2:1,d,track];
 function get(g){
   const r=g.round,p=g.stats,prev=g.memories,kept=Childhood.keepsake(g.child);
   function at(book,venue,title,text,role,choices,thread){
     return {id:'letter'+r,venue,title,text,role,kind:Places.map[venue].kind,choices,source:books[book].title,letter:true,link:thread||'letter'+r};
   }
   if(r===13){
     const quiet=p.nerve<28,active=p.mind>=18;
     const help=quiet?'老师见你攥着衣角，便把椅子挪到你身边，说可以先悄悄讲给她听。':active?'你刚举起手，老师就笑了，让你先听同桌讲一遍，再补上他没想到的地方。':'老师先把粉笔交给同桌，请你等他画完再来接下一笔。';
     const cue=g.child[9]===0?'你带来了入学前收好的那本小册子。':g.child[9]===1?'你记得和爸爸画过的回家路线。':'你想起爸爸曾经让你慢慢说完一件担心的事。';
     return {...at(0,'school','先说给谁听',cue+'今天要讲一段上学路上的见闻。'+help,'老师',[
       go(quiet?'坐在老师身边小声说':'先记住同桌说的细节',quiet?'老师把椅子挪近。你讲到桥下那只小船时，自己又多讲了一句。':'你发现同桌看见的是桥下的倒影。两个人走同一条路，眼里装着两条河。','team',{social:2,nerve:1,energy:-1}),
       go('借粉笔画出那条路','你把河道画得拐了个大弯。讲到拐弯的地方，你已经忘了紧张。','arts',{art:2,nerve:1,energy:-1})
     ],'teacher'),quiet};
   }
   if(r===17)return at(6,'park','回家路上多一个人','{n}总在半路停下来系鞋带。今天才知道，对方刚搬来，过了石桥就认不得自家那条巷子。','同学',[
     go('问一句，想不想一块儿走','对方点头。你们轮流给路口起名字，开着黄花的那一个叫蛋黄巷。','team',{social:2,mood:1,freedom:-1}),
     go('一起找一处好认的标记','你们选了门口挂着三把剪刀的理发店。临走，{n}把路重新指给你看了一遍。','science',{mind:2,social:1,energy:-1})
   ],'walk');
   if(r===22)return at(1,'school','把最后一步留着',(prev.letter13===1?'上回画过路线的粉笔还剩一小截。':prev.letter13===0?(prev.teacherSeat?'你又见到了那把挪过来的椅子。':'你还记得上回同桌说起的河中倒影。'):'讲台旁的小凳子空着。')+'一个同学总把纸桥折塌。{n}没有动那张纸，小声问你怎么帮。','老师',[
     go('拿另一张纸，只折第一下','同学照着第一道痕试出第二道，纸桥总算立住。你们都没舍得碰它。','craft',{skill:2,social:1,energy:-1}),
     go('问他想让桥先托住什么','一块橡皮变成了试桥的货车。每次掉下去，他都知道接下来要加固哪一头。','team',{meaning:2,mind:1,energy:-1})
   ],'teacher');
   if(r===32)return at(4,'park','散场时的一盏灯',(prev.letter17===0?'你们在蛋黄巷看过一回露天戏。':prev.letter17===1?'理发店门前今晚摆着看戏的板凳。':'露天戏散了。')+'{n}的鞋带又松了，最后一班小巴还没开。','同学',[
     go('请司机等一会儿，一起上车','司机闪了两下车灯。等系好鞋带，两个人一起小跑。过了很久，那两下灯还在你记忆里。','team',{nerve:2,social:1,freedom:-1}),
     go('陪同学去找来接人的大人','你们站在路灯下等。家里人来时，两个人的影子已经在地上排完了一出戏。','arts',{art:2,family:1,energy:-1})
   ],'walk');
   if(r===54)return at(5,'home','楼下多了一碗粥','隔壁一家刚搬来，灶台还没接好。{n}照旧煮了一大锅粥，想给楼下送去一点，又怕人家不方便。','家人',[
     go('先敲门问问，顺便说说附近的早点铺','小孩刚睡着，邻居用气声说想留到中午。你找了个带盖的碗，约好晚些再来。','team',{social:2,family:1,energy:-1}),
     go('问家里有没有能借的小电锅','洗好的小锅隔天还回来，里面夹着一张对方手写的家乡粥谱。','craft',{skill:2,meaning:1,energy:-1})
   ]);
   if(r===93)return at(3,'home','箱子还有一角空着','你要出门几天。爸爸把一块洗得发白的毛巾塞进你刚理好的行李，想了想，又伸手去拿。','爸爸',[
     go('请他教我怎么把毛巾卷得更小','他把毛巾卷成枕头，恰好塞进空角。你靠在车窗边时，闻到家里的肥皂味。','craft',{skill:2,family:1,freedom:-1}),
     go('说已经带了，陪他在门边坐一会儿','他把毛巾搭回肩上。两个人没聊行李，倒是把楼下的新面店说了一遍。','self',{family:2,freedom:1,energy:-1})
   ]);
   if(r===238){
     const memory=prev.letter153===0?'你记得有个孩子搭好桥脚以后，最想做的事情就是再拆开试一次。':prev.letter153===1?'你找出了当年拿来试桥的玩具车。':'作坊里又摆起了窄窄的小木桥。';
     return at(1,'workshop','一座能拆掉的桥',memory+'今天，{n}把桥搭得歪歪扭扭的，刚想拆，旁边就有人伸手要帮忙。','小学员',[
       go('问问小桥为什么要拐弯','孩子指着地上一片蓝纸，说那儿有条小河。你们把整座桥往上游挪了挪。','arts',{art:2,meaning:1,energy:-1}),
       go('把拆下的木片放到孩子手边','这一次小桥留出了一个洞。孩子把小纸船推进去，又从另一头接了出来。','team',{social:1,meaning:2,energy:-1})
     ]);
   }
   if(r===153){
     const taught=prev.letter22!==undefined,show=g.habits.workshop_process>=3||p.skill>=42;
     return at(1,'workshop','这把小刨子先放一放',(taught?'你还记得小时候纸桥塌掉的声音。':'桌角摆着几条薄木片。')+'{n}想自己搭一座小桥，又怕弄坏材料。你先把利器收好，只把磨圆过的木片留在桌面。','小学员',[
       go(show?'拼一侧桥脚，留另一侧给孩子':'和孩子一起选两块合适的桥脚',show?'你把木纹朝上的一面指给孩子看。另一侧搭好时，孩子问能不能自己重搭一次。':'你们试了三种摆法。小手刚扶稳第二块，就示意你可以松手了。','craft',{skill:1,meaning:2,energy:-1}),
       go('请孩子先挑一辆要过桥的玩具车','为了让车轮不陷下去，孩子自己把窄木片换成了宽的。','team',{social:2,meaning:1,energy:-1})
     ]);
   }
   if(r===181)return at(3,'home','轮到你来收拾行李',(prev.letter93===0?'那条卷成枕头的毛巾你一直没忘。':prev.letter93===1?'你想起那天没有塞进行李的毛巾。':'爸爸准备回老家住几天。')+'爸爸把小提包往背后一藏，笑着说他自己拿得动。','爸爸',[
     go('问他想让我送到哪儿','他说送到巷子口就好。走过面店，他又说不如坐下吃碗面。','team',{family:2,meaning:1,energy:-1}),
     go('商量好到站后互相报声平安','到站后传来的第一条消息，是父亲拍下的一碗面。他还记得你爱加的葱花。','self',{family:2,freedom:1,mood:-1})
   ]);
   if(r===216||r===268)return at(2,r===216?'park':'library',r===216?'树荫下空出一段':'大字的借阅单',r===216?
     '长椅上放满了活动的纸箱。{n}在一旁慢慢歇脚，你记起外婆以前出门也会找块树荫。':'{n}带着孩子找书，柜台上的目录又高又密。旁边一位老人也凑得很近。','邻居',r===216?[
       go('先把纸箱搬开，问对方要不要坐','对方谢过你，说还想再走一小段。后来一个抱孩子的人坐下了。','team',{meaning:2,social:1,energy:-1}),
       go('把纸箱集中放到不挡路的墙边','长椅和通道一下都宽敞了。你也给自己留了个晒不着的位置。','self',{health:1,meaning:2,energy:-1})
     ]:[
       go('和馆员一起把常借的书做成大字卡','大字卡摆在低架子上，孩子和老人都能自己翻了。','arts',{art:2,meaning:1,energy:-1}),
       go('征求同意，再把书名读给他们听','老人说自己看得清书名，只是想知道书架在哪儿。你们一起找到了那一排。','team',{social:2,meaning:1,energy:-1})
     ]);
   if(r===295)return at(3,'home','抽屉里的入学册',kept.text+(g.child[9]===0?'你在抽屉里翻出当年的小册子。':'你把这段记忆写进了一本空白小册子。')+'{n}很想知道那时的故事。','晚辈',[
     go('让对方自己挑想听的一页','那一页被翻开，你说完往事，也听见了对方第一次离开家时的事。','team',{family:2,meaning:1,energy:-1}),
     go('在空白页写下今天的日期','日期旁边添了今天窗外的天气。你把本子放回去，没有锁抽屉。','self',{freedom:2,meaning:1,energy:-1})
   ]);
   return null;
 }
 globalThis.Letters={get,books};
})();

/* 从桥边到菜摊。角色跟随这一局的实际职业和任期；没有合适的人时，留给其他故事。 */
(()=>{
 const answer=(name,text,d,track)=>[name,text,null,d,track];
 function town(g){
   const r=g.round,w=g.world,past=g.memories,seen=g.contacts;
   if(![15,18,24,31,52,106,135,208,267].includes(r))return null;
   const farmer=w.byId.get(w.careers.incomingFarmerId),mayor=w.byId.get(w.careers.mayorId);
   const worker=code=>w.npcs.find(n=>n.job.code===code&&n.job.onDuty)||w.npcs.find(n=>n.job.code===code);
   function day(n,key,venue,title,text,choices,join=null){
     if(!n)return null;
     return {id:'town'+r,link:key,lead:n.id,role:n.job.title,title,text,choices,kind:Places.map[venue].kind,venue,civic:true,join};
   }
   if(r===15&&farmer?.job.farmer){
     const biscuits=g.threadLog['home-study']?.length===3;
     return day(farmer,'garden','park','菜篮子从哪边进', (biscuits?'你跟外婆又做了一回芝麻饼。今天一早，两个人去河边买菜。':'外婆牵你去河边买菜。')+
       '卖菜的{n}从河湾村搬来时，你还只有巴掌大。如今菜地收成好，手推车却过不了新装的窄门。几只菜篮只好搁在桥头。',[
       answer('沿着公园的围墙找另一扇门','外婆陪你一路走，果然发现西边有道宽门。你把转弯处画在菜袋背面，给{n}送了回去。',{mind:2,social:1,energy:-1},'science'),
       answer('问问爸爸，公交站后面能不能借道','晚上爸爸拿出站点图。站台要留给乘客，背后的小巷倒能直通西门。第二天，外婆把图捎给了{n}。',{family:2,social:1,energy:-1},'team')
     ]);
   }
   if(r===18){
     const n=worker('cleaner'),can=seen.garden===farmer?.id&&!!farmer&&n&&n.id!==farmer.id;
     const start=can?(past.town15===0?'上次你在菜袋上画的那条路，今天走不通了。':'爸爸指过的那条小巷，今天被两辆车堵住了。'):'外婆带你去早市。西门前，一辆手推车没地方转弯。';
     return day(n,'sweep','park','谁先过西门',start+'环卫工人{n}'+(n?.job.onDuty?'正在收落叶':'今天轮休，正陪家人买菜')+'。原来每天收叶子的车和送菜的车，赶在同一个钟点进门。',[
       answer(can?'请外婆帮忙，让两个人当面商量':'陪着外婆问一问清扫的时间',can?'外婆喊来'+farmer.name+'。两个人一合计，收叶子提前一刻，送菜推迟一刻，谁也不用多跑一趟。':'{n}用手比出桥头钟楼的两根指针。赶早市的人记住了车子清路的钟点。',{social:2,meaning:1,energy:-1},'team'),
       answer('用两块石头摆出车子的位置','你蹲在外婆脚边摆给{n}看。把靠墙的筐往里收一收，两辆车就有了先后停靠的地方。',{skill:2,art:1,energy:-1},'craft')
     ],can?farmer.id:null);
   }
   if(r===24&&mayor){
     const what=past.town18===0?'你见过两辆车怎样错开时间。':past.town18===1?'你还记得那两块代表车子的石头。':'你常和外婆一起从西门去赶集。';
     return day(mayor,'townhall','school','画一张早市地图','学校要给早市画一张新地图，市长{n}托老师收集意见。大人画了停车位，孩子们却找不到可以安心等家人的地方。'+what,[
       answer('把行人等候的位置也画上去','你在树荫底下画了一圈小脚印。老师把图捎去镇上，盖章的回信说，会请买菜的人来试走。',{art:2,nerve:1,energy:-1},'arts'),
       answer('把最挤的两个钟点写在图旁','一张纸画不出一整天。你另描了一张透明纸，一翻开就能看见早晚的区别。镇上来信说，会请早市的人一起试。',{mind:2,skill:1,energy:-1},'science')
     ]);
   }
   if(r===31&&seen.garden===farmer?.id&&farmer?.job.farmer){
     const help=seen.sweep!=null&&past.town18===0?'上回你和外婆喊来商量的两个人，见了面已经会相互捎口信。':'手推车今天顺顺当当地进了西门。';
     const map=past.town24===0?'早市门口画出了你提过的小脚印。':past.town24===1?'新牌子上分开写了早晚的进车时间。':'西门口挂了一张新画的地图。';
     return day(farmer,'garden','park','留给小车的一道缝',map+help+'{n}指着一筐刚摘的芝麻叶，问你还认不认得。',[
       answer('请教它和芝麻饼有什么关系','原来芝麻藏在小小的蒴果里。你剥开一个，手心落下几粒白点，认出了外婆案板上熟悉的形状。',{mind:2,family:1,energy:-1},'science'),
       answer('听听第一天来摆摊的故事','刚来的那天，{n}推着车绕了三圈才找到西门。现在摊前挂了一张给新来人看的路线图。',{social:2,mood:1,energy:-1},'team')
     ]);
   }
   if(r===52){
     const n=w.byId.get(0);
     return day(n,'post','home','邮袋里的回信', (n.job.late?'妈妈今晚要加班，出门前把一封信放到你手边。':n.job.onDuty?'妈妈送完最后一封信，带着一只信封回来了。':'今天妈妈轮休，在收拾书架时找出一只旧信封。')+
       (past.town24!==undefined?'原来是镇上给你那张早市地图的回信。':'信里夹着你入学那年，外婆给妈妈写下的接送时间。'),[
       answer('把信封留在小册子里','你把邮戳描在旁边。妈妈说，投递一封信只有几步路，等一封信却可能长得多。',{family:2,art:1,energy:-1},'arts'),
       answer('给十年后的家里写几句','你写的是车站、路口的树，还有外婆一边等车一边剥芝麻的手。写完才发现，这些都不用看照片。',{family:2,meaning:1,energy:-1},'self')
     ]);
   }
   if(r===106){
     const n=w.byId.get(1);
     return day(n,'driver','home','最后一班车之后',(n.job.late?'爸爸又加了一个晚班。你把饭热了一遍，他才拿钥匙开门。':n.job.onDuty?'爸爸按时收车，晚饭还热着。':'爸爸终于轮休了，坐在窗边翻看这周的班表。')+'你也开始工作了，第一次问他，过去谁来替他跑你开学那天的车。',[
       answer('陪他翻出那张旧班表','爸爸用铅笔圈了一个名字。替他开车的那个人，后来也请他代过一次班，去听女儿参加的朗诵会。',{family:2,meaning:1,energy:-1},'team'),
       answer('把下次一起吃饭的日子空出来','你们把两份日历铺到一起。终于有一个晚上，两个人都能等到锅里的水烧开。',{family:2,mood:1,freedom:-1},'self')
     ]);
   }
   if(r===135){
     const father=w.byId.get(1);
     return day(father,'driver','park','换个座位看河桥',(past.town106===0?'上次在旧班表上圈过的名字，你现在也记住了。':past.town106===1?'约好的晚饭，慢慢变成你们每月见面的习惯。':'爸爸退休后第一次提议陪你坐公交。')+'爸爸不再开车，坐在靠窗的位置。车子拐上河桥，他的右脚轻轻动了一下。',[
       answer('让他挑一站，咱们下去走走','爸爸选了过去最忙、从来没空逛过的那一站。下车后，你们发现菜场后面有一条开满花的小路。',{health:1,family:2,energy:-1},'team'),
       answer('把沿途的站名念给他听','爸爸听见旧站名，便接一句那里从前卖什么。你把一路的地名记在旧车票背面。',{mind:1,family:2,energy:-1},'science')
     ]);
   }
   if(r===208){
     const n=worker('librarian');
     return day(n,'archive','library','给旧物写一行字','图书馆征集青溪镇的老物件。管理员{n}打开一只空展柜。'+(past.town135===1?'你摸到那张背面写满站名的旧车票。':'你想起外婆的蓝铁饼盒。')+'展柜里只能写一小行字。',[
       answer('写下用过它的人的名字','玻璃上映出几张探过来的脸。旁边有人问起这个名字，你搬来两把椅子，慢慢把故事讲完。',{family:1,meaning:2,energy:-1},'team'),
       answer('留一句给孩子们猜的问题','你写下“它每天要经过几双手？”第二天来看时，下面已经多了一张画着小手的便条。',{art:2,meaning:1,energy:-1},'arts')
     ]);
   }
   if(r===267&&mayor){
     return day(mayor,'council','park','老树下的新站牌','早市西门要换站牌了。市长{n}带着几张草图来问大家。'+(past.town24===0?'当年你画的那串脚印早已磨浅，树下仍有人等家人。':past.town24===1?'那张把早晚分开画的地图有了好多版。':'你站在老树下，看见几个孩子像当年的你一样踮着脚。'),[
       answer('让孩子试读最上面一行','几个孩子把站名读出来，却看不清开车时间。设计图上，整张时刻表往下移了一格。',{social:2,meaning:1,energy:-1},'team'),
       answer('先坐到长椅上，再试一遍','坐下以后，你才发现新牌子会被树枝挡住。大家把它移到椅子侧面，谁都不用再站起来确认。',{health:1,meaning:2,energy:-1},'self')
     ]);
   }
   return null;
 }
 Letters.town=town;
})();

;
/* Detached world snapshots and an offline, accessible history of the whole town. */
(() => {
  'use strict';
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sum=a=>a.reduce((v,n)=>v+n,0);
  const mean=a=>a.length?sum(a)/a.length:0;
  const num=(v,d=1)=>Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
  const sign=v=>(v>0?'+':'')+num(v);
  const pct=v=>num(v*100)+'%';
  const titles=['合作','争取','守成'];
  const periods=[[0,'初始小镇'],[10,'初识世界'],[99,'求学结束'],[199,'成年结束'],[300,'人生终章']];
  const abilityNames={mind:'学识',health:'体魄',energy:'精力',social:'人缘',skill:'手艺',nerve:'勇气'};
  const activityNames={child:'童年经历',story:'生活抉择',thread:'人情故事',practice:'个人培养',game:'策略邀约'};
  const venueNames={home:'家中',library:'图书馆',gym:'体育馆',school:'学校',park:'公园',workshop:'手作坊'};
  const definitions={trust:['公共互信','分'],wealth:['人均资源','分'],cooperation:['居民整轮合作比例','%'],gini:['资源基尼系数',''],...Object.fromEntries(Object.entries(abilityNames).map(([key,name])=>['npc_'+key,['居民平均'+name,'分']]))};
  const state=new WeakMap();
  let attached=null;
  function quantile(sorted,p){
    if(!sorted.length)return 0;
    const i=(sorted.length-1)*p,k=Math.floor(i);
    return sorted[k]+(sorted[Math.min(k+1,sorted.length-1)]-sorted[k])*(i-k);
  }
  function capture(w){
    const people=w.npcs,wealth=people.map(n=>n.wealth).sort((a,b)=>a-b),total=sum(wealth);
    const ages=[0,0,0,0],bins=[0,0,0,0,0],groups=w.groups.map(()=>({n:0,wealth:0}));
    const abilities=Object.fromEntries(Object.keys(abilityNames).map(k=>[k,0])),abilityCounts={...abilities};
    const interests=Object.fromEntries(Object.keys(venueNames).map(k=>[k,0]));
    let original=0,experienced=0,contact=0,updates=0;
    for(const n of people){
      ages[n.stage]++;bins[Math.max(0,Math.min(4,Math.floor(n.wealth/20)))]++;
      if(n.id<w.count)original++;
      if(n.updates)experienced++;
      if(n.met>Number(n.kin))contact++;
      updates+=n.updates;
      for(const k of Object.keys(abilities))if(Number.isFinite(n.stats?.[k])){abilities[k]+=n.stats[k];abilityCounts[k]++}
      if(Object.hasOwn(interests,n.interest))interests[n.interest]++;
      groups[n.group].n++;groups[n.group].wealth+=n.wealth;
    }
    const population=people.length,games=w.games??w.round;
    for(const k of Object.keys(abilities))abilities[k]=abilityCounts[k]?abilities[k]/abilityCounts[k]:null;
    const trusts=w.groups.map(x=>x.trust),trust=groups.reduce((s,v,i)=>s+v.n*trusts[i],0)/Math.max(1,population);
    const civic=globalThis.Society?.projects&&w.groups.some(g=>g.project)?globalThis.Society.projects(w):null;
    const construction=civic?{
      ...civic,meanAssets:Array.from(civic.meanAssets),
      facilities:[0,1,2].map(k=>w.groups.filter(g=>g.project?.assets[k]>=.25).length),
      events:w.groups.flatMap((g,id)=>(g.project?.history||[]).filter(e=>e.round===w.round).map(e=>({...e,group:id,assetsBefore:Array.from(e.assetsBefore),assetsAfter:Array.from(e.assetsAfter)})))
    }:null;
    return {
      round:w.round,games,population,trust,wealth:mean(wealth),
      gini:total?Math.max(0,2*wealth.reduce((s,v,i)=>s+(i+1)*v,0)/(population*total)-(population+1)/population):0,
      quantiles:[0,.25,.5,.75,1].map(p=>quantile(wealth,p)),bins,ages,
      relations:w.bonds?Bonds.summary(w):null,original,generations:w.generations,experienced,contacts:contact,updates:w.updates,activeUpdates:updates,
      interactions:w.interactionCount,socialVisits:w.socialVisits||0,abilities,interests,lastRates:games?Array.from(w.rates):null,
      lifetimeActions:w.lifetimeActions?Array.from(w.lifetimeActions):null,
      ruleCounts:{...(w.ruleCounts||{})},
      groups:groups.map((v,i)=>[trusts[i],v.n?v.wealth/v.n:0,v.n]),construction
    };
  }
  function snapshots(g){return g.snapshots?.length?g.snapshots:[capture(g.world)]}
  function turns(g,round){return (g.history||[]).filter(h=>h.r<=round)}
  function activities(g,round){
    const experiences=turns(g,round).flatMap(h=>h.games||[]),byMode=Object.fromEntries(Object.keys(activityNames).map(k=>[k,0]));
    const records={},seen=new Set();let gamePeople=0,socialPeople=0,socialMeetings=0,gameBonds=0,socialBonds=0;
    for(const h of experiences){
      if(Object.hasOwn(byMode,h.mode))byMode[h.mode]++;
      for(const n of h.actors||[])seen.add(n.id);
      if(h.mode==='game'){
        const rule=h.rule;
        const row=records[rule]??={n:0,pay:0,paid:0,peerPay:0,peers:0};row.n++;
        gamePeople+=(h.actors||[]).length;gameBonds+=sum(h.bonds||[]);
        if(h.outcome?.pay?.length){
          row.pay+=h.outcome.pay[0];row.paid++;
          row.peerPay+=sum(h.outcome.pay.slice(1));row.peers+=h.outcome.pay.length-1;
        }
      }else{
        socialPeople+=(h.actors||[]).length;
        if(h.actors?.length)socialMeetings++;
        socialBonds+=sum(h.bonds||[]);
      }
    }
    return {experiences:experiences.length,byMode,records,people:seen.size,gamePeople,socialPeople,socialMeetings,gameBonds,socialBonds};
  }
  function roundStats(g,list,i){
    const now=list[i],before=list[i-1];
    if(!before)return {games:0,total:0,counts:[0,0,0],rates:null};
    const games=now.games-before.games;
    let counts;
    if(now.lifetimeActions&&before.lifetimeActions)counts=now.lifetimeActions.map((n,k)=>n-before.lifetimeActions[k]);
    else counts=[0,0,0]; // Player visits omit background slots after an early return home.
    const total=sum(counts);
    return {games,total,counts,rates:total?counts.map(n=>n/total):null};
  }
  function metricValue(g,list,i,k){
    if(k==='cooperation')return roundStats(g,list,i).rates?.[0]===undefined?null:roundStats(g,list,i).rates[0]*100;
    if(k.startsWith('npc_'))return list[i].abilities?.[k.slice(4)]??null;
    return list[i][k];
  }
  function frame(g){
    const list=snapshots(g),st=state.get(g)||{index:list.length-1,metric:'trust',length:list.length,civicGroup:0};
    if(st.length!==list.length){st.index=list.length-1;st.length=list.length}
    st.index=Math.max(0,Math.min(list.length-1,st.index));
    if(!definitions[st.metric])st.metric='trust';
    state.set(g,st);return {list,st};
  }
  function valueCaption(g,list,st){
    const value=metricValue(g,list,st.index,st.metric);
    return definitions[st.metric][0]+' · '+(value===null?(st.metric==='cooperation'?'尚未行动':'暂无记录'):num(value,st.metric==='gini'?3:2)+definitions[st.metric][1]);
  }
  const signedChange=(a,b)=>Math.abs(a-b)<.05?'与初始接近':'比初始 '+sign(a-b);
  function card(label,value,unit,note){return `<div class="cr-stat"><span>${label}</span><strong>${value}<small>${unit}</small></strong><small>${note}</small></div>`}
  function bar(label,n,total,color){return `<div class="cr-bar"><span>${label}</span><i><i style="width:${total?100*n/total:0}%;background:${color}"></i></i><b>${num(n,0)} 人</b></div>`}
  const civicEvents=(list,ix)=>list.slice(0,ix+1).flatMap(s=>s.construction?.events||[]);
  function projectHistory(list,ix,group){
    const events=civicEvents(list,ix).filter(e=>e.group===group).reverse();
    return events.length?`<ol class="cr-build-log">${events.map(e=>`<li><span>第 ${e.round} 回合</span><div><strong>${esc(e.name)} <em class="${e.status==='completed'?'cr-finished':'cr-delayed'}">${e.status==='completed'?'完成':'延期'}</em></strong><small>累计 ${num(e.progress,1)} / ${num(e.target,1)} 工时 · 居民 ${num(e.npcContribution,1)}，你 ${num(e.playerContribution,1)}${e.carried?'，前期准备 '+num(e.carried,1):''}</small></div></li>`).join('')}</ol>`:'<p class="cr-empty">这条街的首期工程尚未到评估时间。</p>';
  }
  function publicWorks(g,list,ix,group){
    const s=list[ix],c=s.construction;if(!c)return '';
    const all=civicEvents(list,ix),finished=all.filter(e=>e.status==='completed');
    const first=finished[0],recent=finished.at(-1);
    const checkpoints=periods.map(([r])=>list.findIndex(s=>s.round===r)).filter(i=>i>=0&&i<=ix);
    if(!checkpoints.includes(ix))checkpoints.push(ix);
    const periodsRows=checkpoints.filter(i=>i>0).map((p,k)=>{
      const before=list[checkpoints[k]],after=list[p],a=after.construction,b=before.construction;
      if(!a||!b)return '';
      return `<div><span>第 ${before.round+1}–${after.round} 回合</span><strong>完成 ${a.completed-b.completed} 次 · 延期 ${a.delayed-b.delayed} 次</strong><small>互信 ${sign(after.trust-before.trust)} · 人均资源 ${sign(after.wealth-before.wealth)}</small></div>`;
    }).join('');
    const ratio=c.target?Math.min(1,c.progress/c.target):0;
    return `<section class="cr-civic"><div class="cr-civic-heading"><h3>共同建起的生活</h3><span>${num(c.completed,0)} 次建设完成 · ${num(c.delayed,0)} 次延期</span></div>
      <p>${s.round===0?'书屋、照护站和工坊从空地起步。居民愿意付出的时间，决定街坊能留下什么。':`目前 ${c.active} 个街坊有有效等级至少 0.25 的公共设施。居民累计投入 ${num(c.npcContribution,0)} 工时，你投入 ${num(c.playerContribution,0)} 工时。`}</p>
      <div class="cr-facilities">${['公共书屋','照护站','共享工坊'].map((label,k)=>`<div><span class="cr-building cr-building-${k}" aria-hidden="true">${['册','护','工'][k]}</span><div><strong>${label}</strong><span>${c.facilities[k]} 个街坊可用</span><small>平均有效等级 ${num(c.meanAssets[k],2)}</small></div></div>`).join('')}</div>
      <p class="cr-caption">有效等级会随使用和维护变化。每次建设都计入经历，同类设施可以继续改善。</p>
      <div class="cr-project-progress"><span>第 ${c.cycle} 期 · ${num(c.progress,0)} / ${num(c.target,0)} 工时</span><i><i style="width:${ratio*100}%"></i></i><small>全镇投入 ${pct(c.target?c.progress/c.target:0)} · 各街坊分别验收</small></div>
      ${first?`<p class="cr-civic-memory">第 ${first.round} 回合，第 ${first.group+1} 街坊完成了${esc(first.name)}。${recent!==first?`到了第 ${recent.round} 回合，第 ${recent.group+1} 街坊也留下了${esc(recent.name)}的建设记录。`:''}</p>`:s.round?'<p class="cr-civic-memory">第一项完工记录还在等待。已投入的工时会反映在每期验收中。</p>':''}
      ${periodsRows?`<div class="cr-era-works">${periodsRows}</div>`:''}
      <details class="cr-small-details"><summary>翻看一条街的建设记录</summary><label class="cr-history-label">街坊<select id="cr-civic-hood">${s.groups.map((_,i)=>`<option value="${i}" ${i===group?'selected':''}>第 ${i+1} 街坊</option>`).join('')}</select></label><div data-cr-project-history>${projectHistory(list,ix,group)}</div></details>
    </section>`;
  }
  function selected(g,list,ix,civicGroup=0){
    const s=list[ix],first=list[0],rs=roundStats(g,list,ix),q=s.quantiles;
    const when=s.round?'第 '+s.round+' 回合结束':'尚未开始的清晨';
    const aged=s.generations-first.generations;
    const actions=rs.rates?`<div class="cr-stacked" aria-label="${esc(titles.map((n,i)=>n+' '+pct(rs.rates[i])).join('，'))}">${rs.rates.map((p,i)=>`<span class="cr-action-${i}" style="flex-grow:${p}" title="${titles[i]} ${pct(p)}"></span>`).join('')}</div><div class="cr-legend">${titles.map((v,i)=>`<span><i class="cr-action-${i}"></i>${v} <b>${pct(rs.rates[i])}</b></span>`).join('')}</div><p class="cr-caption">整轮 ${rs.games} 个时段，累计 ${num(rs.total,0)} 次居民决策。同一人每个时段计一次。</p><details class="cr-small-details"><summary>最后时段的行为</summary><p>${titles.map((v,i)=>v+' '+pct(s.lastRates?.[i]||0)).join(' · ')}。这组比例只反映本轮最后时段。</p></details>`:'<p class="cr-empty">居民尚未完成博弈，暂时没有行动比例。</p>';
    const townRules=Object.entries(s.ruleCounts).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    const totalRules=sum(townRules.map(([,v])=>v));
    const changed=s.groups.map((n,k)=>({id:k,now:n[0],first:first.groups[k]?.[0]??n[0],diff:n[0]-(first.groups[k]?.[0]??n[0])})).sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff)||a.id-b.id);
    const spread=s.groups.length?Math.max(...s.groups.map(v=>v[0]))-Math.min(...s.groups.map(v=>v[0])):0;
    const high=s.groups.filter(n=>n[0]>=68).length;
    const modalAge=['幼儿','学生与青年','成年居民','退休邻居'];
    const visits=activities(g,s.round),counts=visits.records;
    const ruleName=k=>esc(globalThis.Tables?.rules?.[k]?.name||k);
    return `<div class="cr-selected" aria-live="polite"><div class="cr-time"><span>${when}</span><span>居民已同步行动 ${num(s.games,0)} 轮</span></div>
      <div class="cr-stats">${card('公共互信',num(s.trust),'分',signedChange(s.trust,first.trust))}${card('人均资源',num(s.wealth),'分',signedChange(s.wealth,first.wealth))}${card('初始居民仍在镇',num(s.original,0),'人','当前人口 '+num(s.population,0)+' 人')}${card('资源差距',num(s.gini,3),'','基尼系数 · 0 为完全均等')}</div>
      <p class="cr-narrative">${s.round?`小镇经历了 ${num(aged,0)} 次居民更替。当前居民中有 ${num(s.experienced,0)} 人积累了博弈经验，所有世代合计学习 ${num(s.updates,0)} 次。`:`${num(s.population,0)} 名居民生活在 ${s.groups.length} 个街坊，年幼的人和年长的人从同一天开始。`}</p>
      <section class="cr-abilities"><h3>他们也在成长</h3><p class="cr-caption">当时在镇居民的六项均值。点选一项可查看走势，变化同时包含个人成长和居民更替。</p><div class="cr-ability-grid">${Object.entries(abilityNames).map(([k,label])=>`<button type="button" data-cr-ability="${k}" aria-pressed="${state.get(g)?.metric==='npc_'+k}" aria-label="查看居民平均${label}走势"><span>${label}</span><strong>${Number.isFinite(s.abilities?.[k])?num(s.abilities[k],2):'—'}</strong><small>${Number.isFinite(s.abilities?.[k])&&Number.isFinite(first.abilities?.[k])?signedChange(s.abilities[k],first.abilities[k]):'暂无记录'}</small></button>`).join('')}</div><details class="cr-small-details"><summary>各自偏爱的去处</summary><div class="cr-interests">${Object.entries(venueNames).map(([k,label])=>`<span>${label} <b>${num(s.interests?.[k]||0,0)} 人</b></span>`).join('')}</div></details></section>
      ${publicWorks(g,list,ix,civicGroup)}
      <div class="cr-columns"><div class="cr-panel"><h3>这一轮，大家怎样行动</h3>${actions}</div><div class="cr-panel"><h3>资源落在谁手中</h3><div class="cr-histogram" role="img" aria-label="${esc(s.bins.map((n,i)=>['0 至不足 20','20 至不足 40','40 至不足 60','60 至不足 80','80 至 100'][i]+' 分资源的居民 '+n+' 人').join('，'))}">${s.bins.map((n,i)=>`<div><b>${num(n,0)}</b><i style="height:${Math.max(2,80*n/Math.max(1,...s.bins))}px"></i><small>${i*20}–${(i+1)*20}</small></div>`).join('')}</div><p class="cr-caption">中位数 ${num(q[2])} 分。中间一半居民的资源介于 ${num(q[1])} 至 ${num(q[3])} 分。区间含下限，最后一档包含 100。</p></div>
      <div class="cr-panel"><h3>几代人住在一起</h3>${s.ages.map((n,i)=>bar(modalAge[i],n,s.population,['#b6bd8f','#8daa86','#568c79','#af9576'][i])).join('')}<p class="cr-caption">年龄按居民本人计。每回合时间推进一次，96 岁离镇后由新居民补位。</p></div>
      <div class="cr-panel"><h3>每条街有自己的经历</h3><p class="cr-caption">${high} 个街坊互信达到 68，最高与最低相差 ${num(spread)} 分。以下按与初始互信的变化幅度排列。</p><div class="cr-streets">${changed.slice(0,4).map(n=>`<button type="button" data-do="hood" data-v="${n.id}" aria-label="查看当前第 ${n.id+1} 街坊居民"><span>第 ${n.id+1} 街坊</span><span>${num(n.first)} → <b>${num(n.now)}</b></span><em>${sign(n.diff)}</em></button>`).join('')}</div><small>数字对应所选回合，点击查看今天在镇的居民。</small></div></div>
      <details class="cr-detail"><summary>全镇都经历了哪些博弈</summary><p class="cr-caption">累计至所选回合，统计全体居民的参局人次。</p>${townRules.length?`<div class="cr-rule-list">${townRules.map(([k,v])=>`<div><span>${ruleName(k)}</span><i><i style="width:${100*v/Math.max(1,totalRules)}%"></i></i><b>${num(v,0)} 人次</b></div>`).join('')}</div>`:'<p class="cr-empty">第一次博弈之后，经历会从这里展开。</p>'}</details>
      <section class="cr-encounter-summary"><h3>你在小镇度过的日常</h3><div class="cr-experience-counts">${Object.entries(activityNames).map(([k,label])=>`<span>${label} <b>${visits.byMode[k]}</b> 次</span>`).join('')}</div><p class="cr-caption">${visits.experiences} 次实际停留，与 ${visits.people} 位不同居民有过交集。提前回家的空档，居民仍会继续自己的生活。</p><div class="cr-relationship-lines"><p>人情往来 <b>${visits.socialMeetings} 次</b>，共 ${visits.socialPeople} 人次，关系净变化 ${sign(visits.socialBonds)}。</p><p>邀约同场 <b>${visits.byMode.game} 场</b>，共 ${visits.gamePeople} 人次，关系净变化 ${sign(visits.gameBonds)}。</p></div><small>关系变化累计自实际相遇，包含已经离镇的人。</small>
      <details class="cr-small-details"><summary>策略邀约的回报</summary>${visits.byMode.game?`<p class="cr-caption">仅统计有双方行动与结算的策略邀约。</p><div class="cr-table-wrap"><table><thead><tr><th>博弈</th><th>场数</th><th>你的平均回报</th><th>同场居民平均回报</th></tr></thead><tbody>${Object.entries(counts).map(([k,v])=>`<tr><th>${ruleName(k)}</th><td>${v.n}</td><td>${v.paid?num(v.pay/v.paid,2):'—'}</td><td>${v.peers?num(v.peerPay/v.peers,2):'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="cr-empty">这段人生还没有参加策略邀约，暂时没有博弈回报。</p>'}</details></section></div>`;
  }
  function chart(g,list,st,width){
    const w=Math.max(250,Math.round(width||650)),h=212,pad={l:44,r:16,t:30,b:31},end=list.at(-1).round;
    const k=st.metric;
    const values=list.map((s,i)=>({r:s.round,v:k==='cooperation'&&i===0?null:metricValue(g,list,i,k)}));
    const observed=values.map(x=>x.v).filter(v=>v!==null&&Number.isFinite(v));
    const maxValue=k==='gini'?1:100,minSpan=k==='gini'?.04:k==='cooperation'?10:4;
    const low=observed.length?Math.min(...observed):0,high=observed.length?Math.max(...observed):maxValue;
    const span=Math.max(high-low,minSpan),mid=(low+high)/2,rawStep=span*1.3/4;
    const power=10**Math.floor(Math.log10(rawStep));
    const step=[1,2,2.5,5,10].find(v=>v*power>=rawStep)*power;
    const bottom=Math.max(0,Math.floor((mid-span*.65)/step)*step),top=Math.min(maxValue,Math.ceil((mid+span*.65)/step)*step);
    let precision=Math.max(0,-Math.floor(Math.log10(step)));if(!Number.isInteger(step*10**precision))precision++;
    const yTicks=[];for(let v=bottom;v<=top+step*.001;v+=step)yTicks.push(v);
    const x=r=>pad.l+(w-pad.l-pad.r)*r/Math.max(1,end),y=v=>h-pad.b-(v-bottom)/(top-bottom)*(h-pad.b-pad.t);
    const baseline=values.find(x=>x.v!==null),baselineLabel=k==='cooperation'?'首轮':'初始';
    let path='',begun=false;
    for(const p of values){if(p.v===null){begun=false;continue}path+=(begun?'L':'M')+x(p.r).toFixed(1)+' '+y(p.v).toFixed(1);begun=true}
    const v=values[st.index],label=definitions[k][0],ticks=end?[0,...[10,99,199,300].filter(n=>n>0&&n<end),end]:[0];
    const filtered=ticks.filter((n,i)=>i===0||i===ticks.length-1||x(n)-x(ticks[i-1])>45&&x(end)-x(n)>45);
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label+'从初始到第 '+end+' 回合的走势。纵轴显示 '+num(bottom,precision)+' 至 '+num(top,precision)+'。所选'+(v.r?'第 '+v.r+' 回合':'初始')+' '+(v.v===null?'暂无行动数据':num(v.v,k==='gini'?3:2)+definitions[k][1]))}" data-cr-y-min="${bottom}" data-cr-y-max="${top}">
      ${yTicks.map(t=>`<path d="M${pad.l} ${y(t)}H${w-pad.r}" class="cr-grid-line"/><text x="${pad.l-7}" y="${y(t)+4}" text-anchor="end">${num(t,precision)}</text>`).join('')}
      ${filtered.map(n=>`<text x="${x(n)}" y="${h-7}" text-anchor="${n===end?'end':n===0?'start':'middle'}">${n===0?'初始':n}</text>`).join('')}
      ${baseline?`<path d="M${pad.l} ${y(baseline.v)}H${w-pad.r}" class="cr-baseline"/>`:''}
      <path d="${path}" class="cr-data-line"/><path d="M${x(v.r)} ${pad.t}V${h-pad.b}" class="cr-cursor-line"/>
      ${v.v!==null?`<circle cx="${x(v.r)}" cy="${y(v.v)}" r="4" class="cr-data-dot"/><text class="cr-selected-number" x="${Math.max(pad.l+25,Math.min(w-pad.r-25,x(v.r)))}" y="${y(v.v)-10}" text-anchor="middle">${num(v.v,k==='gini'?3:2)}</text>`:''}
    </svg><div class="cr-chart-notes"><span>纵轴 ${num(bottom,precision)}–${num(top,precision)}${definitions[k][1]}</span>${baseline?`<span><i></i>${baselineLabel} ${num(baseline.v,k==='gini'?3:2)}${definitions[k][1]}</span>`:''}</div>`;
  }
  function html(g){
    const {list,st}=frame(g),last=list.at(-1),title=last.round===300?'九十年，小镇留下了什么':'小镇的岁月';
    const milestones=periods.filter(([r])=>list.some(s=>s.round===r));
    return `<section class="chronicle" data-chronicle><div class="cr-heading"><div><span class="cr-kicker">众生的共同经历</span><h2>${title}</h2><p>${last.population.toLocaleString('zh-CN')} 位居民 · ${last.groups.length} 个街坊 · 已完成 ${last.round} 回合</p></div><span class="cr-seal" aria-hidden="true">众<br>生</span></div>
      <div class="cr-controls"><div class="cr-preset">${milestones.map(([r,label])=>`<button type="button" data-cr-round="${r}" aria-pressed="${list[st.index].round===r}">${label}<small>${r?'第 '+r+' 回合':'回合 0'}</small></button>`).join('')}</div><label for="cr-round" class="cr-slider-label">回看时间 <output id="cr-round-label">${list[st.index].round?'第 '+list[st.index].round+' 回合':'初始'}</output></label><input id="cr-round" type="range" min="0" max="${list.length-1}" step="1" value="${st.index}" ${list.length===1?'disabled':''} aria-describedby="cr-scope"><p id="cr-scope" class="cr-caption">每轮结束留下快照。无论你在外活动、独处还是提前回家，居民都会按固定时段继续行动与学习。</p></div>
      <div class="cr-chart-panel"><div class="cr-chart-header"><label for="cr-metric">世界发展走势</label><select id="cr-metric">${Object.entries(definitions).map(([k,[n]])=>`<option value="${k}" ${st.metric===k?'selected':''}>${n}</option>`).join('')}</select></div><div data-cr-chart>${chart(g,list,st,650)}</div><p class="cr-caption" data-cr-value>${valueCaption(g,list,st)}</p></div>
      <div data-cr-selected>${selected(g,list,st.index,st.civicGroup)}</div></section>`;
  }
  function bind(g){
    const root=document.querySelector('[data-chronicle]');
    if(attached?.root===root&&attached?.game===g)return;
    attached?.observer?.disconnect();attached=null;
    if(!root)return;
    const {list,st}=frame(g),range=root.querySelector('#cr-round'),metric=root.querySelector('#cr-metric'),plot=root.querySelector('[data-cr-chart]');
    function draw(){plot.innerHTML=chart(g,list,st,plot.clientWidth)}
    function update(){
      const open=new Set([...root.querySelectorAll('details[open]')].map(d=>d.querySelector('summary').textContent));
      root.querySelector('#cr-round-label').textContent=list[st.index].round?'第 '+list[st.index].round+' 回合':'初始';
      root.querySelector('[data-cr-selected]').innerHTML=selected(g,list,st.index,st.civicGroup);
      root.querySelector('[data-cr-value]').textContent=valueCaption(g,list,st);
      for(const d of root.querySelectorAll('details'))if(open.has(d.querySelector('summary').textContent))d.open=true;
      for(const b of root.querySelectorAll('[data-cr-round]'))b.setAttribute('aria-pressed',String(+b.dataset.crRound===list[st.index].round));
      for(const b of root.querySelectorAll('[data-cr-ability]'))b.setAttribute('aria-pressed',String('npc_'+b.dataset.crAbility===st.metric));
      draw();
    }
    range.addEventListener('input',()=>{st.index=range.valueAsNumber;update()});
    metric.addEventListener('change',()=>{st.metric=metric.value;update()});
    root.addEventListener('change',e=>{if(e.target.id==='cr-civic-hood'){st.civicGroup=+e.target.value;root.querySelector('[data-cr-project-history]').innerHTML=projectHistory(list,st.index,st.civicGroup)}});
    root.addEventListener('click',e=>{
      const ability=e.target.closest('[data-cr-ability]');
      if(ability){const key=ability.dataset.crAbility;st.metric='npc_'+key;metric.value=st.metric;update();root.querySelector('[data-cr-ability="'+key+'"]').focus({preventScroll:true});return}
      const b=e.target.closest('[data-cr-round]');if(!b)return;st.index=list.findIndex(s=>s.round===+b.dataset.crRound);range.value=st.index;update();
    });
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(draw):null;
    observer?.observe(plot);draw();attached={root,game:g,observer};
  }
  globalThis.Chronicle={capture,html,bind,activities};
})();

;
/* 游戏规则独立于界面。存档只记初始条件和决策，恢复时重演全部学习。 */
(() => {
  'use strict';
  const stats = {
    health:['体魄',80,'#dc7667','身体健康与活动能力'], energy:['精力',75,'#e3a441','能投入日常的力气'],
    mood:['心情',72,'#e6aa47','此时的情绪和愉悦感'], family:['亲情',68,'#dd848e','与家人相处的温度'],
    mind:['学识',8,'#6294bb','积累的见识与理解'], skill:['手艺',5,'#64a597','动手和实践的本领'],
    art:['创造',12,'#a08bc1','想象和表达的能力'], nerve:['勇气',22,'#dd8b55','面对不确定的胆量'],
    social:['人缘',15,'#599f93','与他人建立联系的能力'], money:['积蓄',20,'#d4a34d','可支配的资源，含家庭支持'],
    freedom:['自由',35,'#709ec8','自己安排生活的余地'], meaning:['充实',24,'#87a66d','对所做之事的意义感']
  };
  const tracks={science:'探索',craft:'实作',arts:'创作',team:'协作',self:'自主'};
  const actions=['合作','争取','守成'];
  const kinds={family:'家中',school:'校园',work:'职场',love:'相约',home:'居所',travel:'出行',community:'街坊',care:'照护',art:'创作',nature:'户外'};
  const flags={date:'尝试约会',solo:'选择独处',own:'购置住房',rent:'继续租住',away:'启程远行',stay:'留在本地'};
  const chapters=['初识世界','求学时光','成年生活','岁月渐长'];
  const all=[...EARLY,...SCHOOL,...ADULT,...ELDER], fixed=new Map(all.filter(s=>s.at).map(s=>[s.at,s]));
  const clamp=n=>Math.max(0,Math.min(100,n));
  const when=r=>r<=10?0:r<100?1:r<200?2:3;
  const job={
    science:['进观测站做助理','一封附着旧观测笔记的信替你敲开了门。值夜之后，你知道了星星也会准时下班。',1,{mind:3,money:2,energy:-2},'science'],
    craft:['接下修复学徒的工作','你带着那双惯于拆装的手进了老铺。师傅交给你的第一件活，是一只停摆的钟。',0,{skill:3,money:1,freedom:-1},'craft'],
    arts:['带作品去插画社','你把作品摊开在编辑面前。回家时，包里多了一本等待上色的诗集。',1,{art:3,freedom:2,money:-2},'arts'],
    team:['加入社区服务站','你把一张张需求卡摊在桌上，原来有人缺的东西，就在楼下邻居的闲置清单里。',0,{social:3,meaning:2,energy:-2},'team'],
    self:['开一家自己的小店','门口的营业时间是你亲笔写的。第一个顾客进来时，油漆还没干透。',2,{freedom:4,skill:2,money:-3},'self']
  };
  // Deterministic, non-consuming choice of offers. Looking around never rerolls NPCs.
  function mix(seed,r,key) {
    let a=seed ^ Math.imul(r,0x9e3779b1);
    for(const ch of key) a=Math.imul(a ^ ch.charCodeAt(0),0x45d9f3b);
    a=Math.imul(a ^ (a>>>16),0x7feb352d); a=Math.imul(a ^ (a>>>15),0x846ca68b);
    return ((a ^ (a>>>16))>>>0)/4294967296;
  }
  const initStats=()=>Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,v[1]]));
  function offers(g){
    const r=g.round;
    if(fixed.has(r)) return [fixed.get(r)];
    const required=ADULT.find(s=>s.after===r&&g.flags.includes(s.need));
    if(required) return [required];
    const school=r<100, elder=r>=200;
    const band=school?(r<44?0:r<74?1:2):(r<235?0:r<270?1:2);
    let pool=(school?SCHOOL:elder?ELDER:ADULT).filter(s=>!s.at&&!s.after&&(!s.need||g.flags.includes(s.need))&&
      ((!school&&!elder)||s.band===band));
    const fresh=pool.filter(s=>!g.seen.has(s.id));
    pool=fresh.length?fresh:pool.filter(s=>s.id!==g.history.at(-1)?.id);
    if(!pool.length) throw Error('本阶段的故事不足，第 '+r+' 回合');
    // 在一个教学单元内换序，避免毕业故事过早出现。
    if(school){
      const center=r-[11,44,74][band],first=[1,34,64][band];
      const distance=s=>Math.abs(Number(s.id.slice(1))-first-center);
      pool.sort((a,b)=>distance(a)-distance(b));
      pool=pool.slice(0,7);
    }
    const [first,second]=g.leading;
    const affinity={science:'nature',craft:'work',arts:'art',team:'community',self:'travel'};
    const prior=g.history.at(-1);
    const weight=s=>mix(g.seed,r,s.id)+
      (s.track===first||s.kind===affinity[first]?0.42:s.track===second?0.18:0)+
      (s.need?2:0)-(prior?.kind===s.kind?0.25:0)+
      (g.stats.energy<30&&s.choices.some(c=>c[3].energy>0)?0.31:0);
    pool.sort((a,b)=>weight(b)-weight(a));
    const count=school?3:!elder?8:r<220?6:r<240?5:r<255?4:r<270?3:r<285?2:1;
    if(!school&&!elder) return pool.filter((s,i)=>pool.findIndex(o=>o.kind===s.kind)===i);
    return pool.slice(0,count);
  }
  // 新的经历替换相同动机的行动。童年的回应由 Childhood 单独管理。
  function mainChoices(g,s){
    const r=g.round;
    let choices=s.choices.slice(0,3);
    const replace=c=>{const i=choices.findIndex(x=>x[2]===c[2]);if(i>=0)choices[i]=c};
    if(r>=11&&r<100){
      const fourth=s.choices[3];
      if(fourth&&g.leading.slice(0,2).includes(fourth[4])&&g.tracks[fourth[4]]>0)replace(fourth);
    }
    if(r===100)replace(job[g.leading[0]]);
    return choices.map(c=>{
      const clone=c.slice();
      clone[3]=Balance.main(r,s,c);
      clone.unlocked=c===s.choices[3]&&r>10||r===100&&c===job[g.leading[0]];
      return clone;
    });
  }
  // 街坊上一次的集体行动决定新一轮开头的环境条件。
  function outlook(g){
    if(g.round<=10||!g.cast.length)return null;
    const groups=[...new Set(g.cast.map(n=>n.group))];
    const rates=[0,1,2].map(i=>groups.reduce((v,j)=>v+g.world.groups[j].rates[i],0)/groups.length);
    const ratio=(v)=>(v*100).toFixed(0)+'%';
    const common={groups,rates};
    if(rates[1]>=.28)return {...common, title:'竞争升温',action:2,bonus:'mood',reason:'附近的争取比例达到 '+ratio(rates[1])+'。此时避开争执更容易放松。'};
    if(rates[0]>=.58)return {...common, title:'邻里互助',action:0,bonus:'energy',reason:'附近的合作比例达到 '+ratio(rates[0])+'。分工能省下一点力气。'};
    if(rates[2]>=.29)return {...common, title:'大家都在观望',action:1,bonus:'nerve',reason:'附近的守成比例达到 '+ratio(rates[2])+'。率先尝试更能磨炼勇气。'};
    return {...common,title:'各有打算',action:null,reason:'身边几个街坊都还没有明显的行动倾向。本回合没有额外加成。'};
  }
  const tenth=v=>Math.round(v*10)/10;
  function add(d,k,value){d[k]=tenth((d[k]||0)+value);if(!d[k])delete d[k]}
  function merge(...parts){
    const out={};
    for(const part of parts)for(const [k,v] of Object.entries(part))add(out,k,v);
    return out;
  }
  const focusStat={team:'social',self:'freedom',arts:'art',craft:'skill',science:'mind'};
  const sideCost={
    split:['freedom','social','nerve'],stag:['energy','family','skill'],chicken:['nerve','mood','freedom'],
    commons:['energy','social','freedom'],repeat:['freedom','social','nerve'],auction:['energy','money','nerve'],volunteer:['energy','meaning','social']
  };
  const returns={story:'mood',split:'money',stag:'skill',chicken:'nerve',commons:'meaning',repeat:'social',auction:'money',volunteer:'mood'};
  function sideChoices(g,s){
    return s.choices.map(([label,result,a,blank,t])=>{
      const gainByRule={split:'freedom',stag:focusStat[t],chicken:'nerve',commons:'energy',repeat:'freedom',auction:'nerve',volunteer:'energy'};
      const reserveByRule={split:'energy',stag:'health',chicken:'mood',commons:'family',repeat:'mind',auction:'energy',volunteer:g.round>=200?'health':'skill'};
      const gains=[s.kind==='family'?'family':focusStat[t],gainByRule[s.rule],reserveByRule[s.rule]];
      const gain=gains[a];
      let cost=sideCost[s.rule][a];
      if(cost==='money'&&g.round<100)cost='energy';
      if(cost===gain)cost=cost==='freedom'?'mood':'freedom';
      return [label,result,a,{[gain]:a===2?.3:.4,[cost]:a===2?-.3:-.4},t];
    });
  }
  function response(g,actors,action,step){
    const out=step.outcome;
    if(!actors.length)return out.note;
    const name=i=>actors[i].kin?actors[i].role:actors[i].name;
    const j=Math.max(0,step.moves.findIndex(m=>m!==action)),n=actors[j],x=step.moves[j];
    const utterances={
      story:['我来搭把手。','这次我也想试试。','我想先等等。'],
      split:['一人一半很公平。','我想把这份都拿走。','这次我不冒险。'],
      stag:['你准备好了，我就跟上。','我先自己做一小份。','先等等看吧。'],
      chicken:['我们各退一步吧。','我希望你能让一让。','我换条路吧。'],
      commons:['算我一整份。','我以为别人会出够的。','我出半份，剩下的还得留用。'],
      repeat:['上次说好的，我记得。','这次我先顾自己了。','我们先缓一缓。'],
      auction:['我只出一份。','我出了三份，想拿下它。','这个价我就不跟了。'],
      volunteer:['我来吧，你们歇一会儿。','还好有人愿意动手。','我自己留了个后手。']
    };
    let line=utterances[g.rule][x];
    if(g.rule==='repeat'&&!n.repeatMemory&&x===0)line='第一次合作，先让你看看我的诚意。';
    if(g.rule==='repeat'&&n.repeatMemory?.player===1)line=['上次你没来。这一回我还是来了。','上次我也没等到你。','先把上次的事说清楚吧。'][x];
    if(g.rule==='volunteer'&&x===1&&!step.moves.includes(0)&&action!==0)line='原来我们都在等别人。';
    if(g.rule==='story'&&n.bond>6&&x===0&&n.memory?.player===0)line='上回你帮了我，这次换我来。';
    return name(j)+'说「'+line+'」'+out.note;
  }
  // 生活节奏只在回合收尾时生效，不随回合内的博弈场数重复扣费。
  function background(g,d,left){
    const r=g.round,p=g.stats,b={};
    const tick=(k,x)=>add(b,k,x);
    if(left)tick('energy',.4*left);
    if(r>10){
      if(p.energy<65&&r%2===0)tick('energy',p.energy<30?2:1);
      if(p.mood<48&&r%3===0)tick('mood',1);
      if(r>=100&&r<200&&r%2===0)tick('money',p.money<30?2:1);
      if(r>=200&&r%5===0){tick('health',-1);if(p.money<30)tick('money',1)}
      if(r%6===0&&p.energy<20)tick('health',-1);
      if(p.energy<15)tick('energy',1);
      if((p.money+(d.money||0))<0)tick('freedom',-2);
      for(const [i,k] of Object.keys(stats).entries()){
        const period=p[k]>=94?1:p[k]>=86?2:p[k]>=76?4:0;
        if(period&&(r+i)%period===0)tick(k,-1);
        if(p[k]<20)tick(k,p[k]<10?.6:.3);
      }
      if(r%10===0&&r>=120&&r<=200){
        if(g.flags.includes('own')){tick('money',-1);tick('family',1)}
        if(g.flags.includes('rent')){tick('money',-1);tick('freedom',1)}
        if(g.flags.includes('date')){tick('social',1);tick('energy',-1)}
        if(g.flags.includes('solo'))tick('energy',1);
      }
    }
    return b;
  }
  function apply(p,change){
    const delta={};
    for(const [k,v] of Object.entries(change)){
      const next=tenth(clamp(p[k]+v));
      if(next!==p[k])delta[k]=tenth(next-p[k]);
    }
    return delta;
  }
  const slots=['早些时候','午后','傍晚'];
  const modes={child:'童年',practice:'独处',thread:'相识',story:'生活',game:'邀约'};
  const milestones=[100,110,125,140,200,300];
  const blank=()=>({venue:null,mode:'map',rule:null,scene:null,choices:[],cast:[],focus:null,text:'',outlook:null});
  const cost=(ls)=>ls.reduce((s,h)=>s+h.effort,0);
  const unique=(ls)=>new Set(ls).size===ls.length;
  const availableId=(g,id)=>g.world.byId.has(id)?id:null;
  function annual(g){
    let story=Letters.get(g)||Letters.town(g)||offers(g)[0];
    if(g.round===11){
      const opening=['小册子塞在书包外袋里。','进校门前，你又看了一眼那张画过的路线图。','走到校门口，你想起昨天一家人说好的接送安排，心里安定了一点。'][g.child[9]];
      story={...story,role:'同学',match:{minAge:6,maxAge:8,peer:true},text:opening+story.text};
    }
    if(story.id==='s10'&&g.child[6]===0)story={...story,text:'小时候你蹲在草边看蚂蚁，也是这样的雨后。'+story.text};
    const venue=Places.venueOf(story);
    return {...story,venue};
  }
  // 每个地点另有流动的镇民来信，沿用按年龄分组的往来故事。
  function post(g){
    const n=g.round,rule=Encounters.rules[(n+g.seed)%7],serial=g.serial[Pace.band(n)+'-'+rule]||0;
    const s=Encounters.make({seed:g.seed,rule,r:n,part:2,serial,lead:g.leading[0],flags:g.flags});
    return {...s,id:'mail-'+n+'-'+rule,rule,venue:Places.venueOf(s),mail:true,training:null};
  }
  const actor=(w,id,role)=>{
    const n=w.byId.get(id);
    if(!n)return null;
    const p=Society.neighborhood(w,n.group).find(a=>a.id===id);
    return {...p,role:n.kin?n.kinRole:role||p.role};
  };
  function meet(g,s){
    const w=g.world,r=g.round,m=s.match,role=s.role;
    if(s.lead!=null)return actor(w,s.lead,role);
    if(s.thread==='home-study')return actor(w,2,'外婆');
    if(role==='爸爸')return actor(w,1,role);
    const prior=g.contacts[s.thread||s.link];
    if(prior!==undefined&&w.byId.has(prior))return actor(w,prior,role);
    if(m||s.letter){
      const min=m?.minAge??({'老师':24,'晚辈':18,'小儿童':7,'小学员':7,'同学':Math.max(6,g.age-2)})[role]??18;
      const max=m?.maxAge??({'老师':59,'晚辈':49,'小学员':12,'同学':g.age+2})[role]??88;
      const near=m?.peer||role==='同学',kin=m?.kinPreferred||role==='家人';
      const key=s.thread||s.link||s.id;
      const used=new Set(Object.values(g.contacts));
      const pool=w.npcs.filter(n=>n.age>=min&&n.age<=max&&(role==='家人'?n.kin:!n.kin||kin)&&(!near||g.age>=18&&n.age>=18||g.age<18&&n.age<18&&Math.abs(n.age-Math.floor(g.age))<=3));
      const score=n=>(role==='老师'&&n.job.teacher?50:0)+(n.kin?100:0)+(n.interest===s.venue?2:0)+(used.has(n.id)?-6:0)-(near?Math.abs(n.age-g.age):0)+mix(g.seed,0,key+n.id);
      const selected=pool.reduce((best,n)=>!best||score(n)>score(best)?n:best,null);
      return selected?actor(w,selected.id,role):null;
    }
    let focus=s.need&&s.need!=='solo'?g.anchors[s.need]:null;
    if(s.kind==='family'&&focus==null){
      const family=w.npcs.filter(n=>n.kin);
      if(family.length)focus=family[r%family.length].id;
    }
    const match=Society.cast(w,r,s.kind,s.id,{limit:1,venue:s.venue,focus:availableId(g,focus)});
    return match[0]||null;
  }
  function applyDelta(g,delta){
    for(const [k,x] of Object.entries(delta))g.stats[k]=tenth(g.stats[k]+x);
  }
  class Life {
    constructor(seed=1,count=1200,name='小满',options={}){
      if(![30,300,1200,3000].includes(count))throw Error('小镇规模无效');
      this.seed=seed>>>0;this.count=count;this.name=name;
      this.history=[];this.pending=[];this.flags=[];this.seen=new Set();this.stats=initStats();
      this.tracks=Object.fromEntries(Object.keys(tracks).map(k=>[k,0]));
      this.affinity={...this.tracks};this.serial={};this.partner=null;this.anchors={};
      this.habits={};this.child=[];this.threadLog={};this.contacts={};this.memories={};
      this.commands=[];this.badges=[];this.world=Society.create(count,this.seed,options);
      this.snapshots=[Chronicle.capture(this.world)];this.prepare();
    }
    get round(){return this.history.length+1}
    get part(){return this.pending.length+1}
    get total(){return this.done?0:Pace.total(this.round)}
    get done(){return this.history.length===300}
    get stage(){return when(this.round)}
    get age(){return Society.ageAtRound(Math.min(this.round,300))}
    get leading(){return Object.keys(tracks).sort((a,b)=>this.affinity[b]-this.affinity[a])}
    get latest(){return this.pending.at(-1)||this.history.at(-1)?.games.at(-1)}
    get effort(){return this.plan[this.part-1]}
    get spent(){return cost(this.pending)}
    get remaining(){return this.budget-this.spent}
    get reserve(){return this.budget-this.plan.reduce((v,k)=>v+k,0)}
    get maxEffort(){return Math.min(3,this.effort+this.reserve)}
    get gameLog(){return this.history.flatMap(h=>h.games).concat(this.pending)}
    get required(){return !this.done&&this.part===1&&(this.round<=10||milestones.includes(this.round))}
    get used(){return this.pending.map(h=>h.venue)}
    get available(){return this.done?[]:this.required?[this.round<=10?'home':this.story.venue]:Places.keys.filter(v=>!this.used.includes(v))}
    get keepsake(){return Childhood.keepsake(this.child)}
    get stageNote(){return slots[this.part-1]}
    get training(){return this.mode==='game'?this.scene.training:null}
    get payStat(){return this.rule==='split'&&this.round<100?'freedom':this.rule==='auction'&&this.round<100?'skill':returns[this.rule]}
    setPlan(plan){
      if(this.done)throw Error('已经到达终章');
      Pace.verify(plan,this.total,this.pending,this.budget);this.plan=plan.slice();
    }
    setEffort(v){const a=this.plan.slice();a[this.part-1]=v;this.setPlan(a)}
    prepare(){
      Object.assign(this,blank());
      if(this.done){this.plan=[];this.story=null;this.mail=null;return}
      if(this.part===1){
        this.budget=Pace.budget(this.round,this.stats.energy);
        this.plan=Array(this.total).fill(1);
        this.story=this.round<=10?{...Childhood.scene(this.round,this.child,{mother:this.world.byId.get(0).job,father:this.world.byId.get(1).job}),venue:'home'}:annual(this);
        this.mail=this.round>10?post(this):null;
      }
      if(this.required)this.visit(this.story.venue,this.round<=10?'child':'story');
    }
    map(){
      if(this.done||this.required)throw Error('先完成眼前这件事');
      Object.assign(this,blank());
    }
    say(v){
      if(this.round<=10||this.done)return null;
      const t=Threads.get(v,this.round,this.threadLog);
      if(!t)return null;
      // 一条连续故事里的人不会中途换成同名新人。
      if(t.thread==='home-study'&&!this.world.byId.has(2))return null;
      const old=this.contacts[t.thread];
      if(old!==undefined&&!this.world.byId.has(old))return null;
      const scene={...t,venue:v,kind:Places.map[v].kind};
      return old===undefined&&!meet(this,scene)?null:scene;
    }
    invites(v){
      if(!Places.keys.includes(v)||this.done||this.round<=10)return [];
      const list=Places.describe(this,v);
      if(this.mail?.venue===v)list.push(this.mail);
      return list;
    }
    introducer(id){
      const n=this.world.byId.get(id);
      if(!n||n.met||n.kin)return null;
      return Bonds.related(this.world,n).find(x=>x.n.met>0&&x.edge.closeness>=.52)?.n||null;
    }
    canInvite(id){
      return this.mode==='game'&&this.rule!=='split'&&(!!this.world.byId.get(id)?.met||!!this.introducer(id))&&
        Society.canMeet(this.world,id,this.round,this.scene.kind,{venue:this.venue,peerOnly:true});
    }
    // 在地点内浏览、调整投入、查看对手，都不会消耗时间或抽取随机数。
    visit(v,mode='practice',id=null,focus=null){
      if(this.done||!this.available.includes(v)||this.required&&mode!==(this.round<=10?'child':'story'))throw Error('这一站不能再选');
      let s,cs,cast=[],rule=null;
      if(mode==='child'||mode==='story'){
        if((mode==='child')!==(this.round<=10)||this.story.venue!==v)throw Error('不在这里发生');
        s=this.story.letter?Letters.get(this):this.story;cs=mode==='child'||s.letter||s.civic?s.choices:mainChoices(this,s);
      }else if(mode==='thread'){
        s=this.say(v);if(!s)throw Error('这段故事还没有新消息');cs=s.choices;
      }else if(mode==='practice'){
        const list=Practice.list(v,this.round,this.habits);
        s={id:'solo-'+v,kind:Places.map[v].kind,venue:v,title:Places.name(v,this.round),text:v==='school'&&this.round>=100?'傍晚的社区夜校，教室最后一排留着几张空桌。':Places.map[v].detail,items:list};
        cs=list.map(a=>[a.label,a.result,null,{...a.effects},a.track]);
      }else if(mode==='game'){
        s=this.invites(v).find(o=>o.id===id);
        if(!s||s.locked)throw Error('还没有准备好这件事');
        rule=s.rule;
        const config={venue:v,peerOnly:true,rule,limit:Tables.rules[rule].limit};
        if(focus!==null&&(rule==='split'||(!this.world.byId.get(focus)?.met&&!this.introducer(focus))||!Society.canMeet(this.world,focus,this.round,s.kind,config)))throw Error('这位伙伴不能参加');
        const partner=rule==='repeat'?this.partner:null;
        cast=Society.cast(this.world,this.round,s.kind,rule==='repeat'?'互惠'+v:s.id+'-'+this.round,{...config,focus:focus??partner});
        if(cast.length<config.limit)throw Error('这时没凑齐合适的伙伴，换件事做吧。');
        cs=sideChoices(this,s);
      }else throw Error('未知行程');
      if(id!==null&&id!==s.id||mode!=='game'&&focus!==null)throw Error('场景或人物不符');
      if(mode!=='practice'&&mode!=='game'){
        const lead=meet(this,s);
        if(lead)cast=[lead];
      }
      if(mode==='game'&&s.kind==='school')cast=cast.map(n=>({...n,role:'同学'}));
      const lead=cast[0],who=lead?(lead.kin?lead.role:lead.name):s.role||'身边的朋友';
      const choices=cs.map(c=>{
        const copy=Object.assign(c.slice(),c);
        copy[0]=c[0].replaceAll('{n}',who);copy[1]=c[1].replaceAll('{n}',who);
        return copy;
      });
      Object.assign(this,{venue:v,mode,rule,scene:s,cast,choices,focus,text:s.text.replaceAll('{n}',who)});
      const via=focus==null?null:this.introducer(focus);
      if(via)this.text=via.name+'把你介绍给了'+this.world.byId.get(focus).name+'。'+this.text;
      this.outlook=mode==='game'?outlook(this):null;
      return this;
    }
    impact(c,pay=0,effort=this.effort){
      const effects=c[3],social={},focus={},action=c[2],game=this.mode==='game';
      const rate=game?.4:0;
      if(game){add(social,this.payStat,pay*rate);add(social,'energy',-.4)}
      if(this.outlook?.action===action)add(social,this.outlook.bonus,.5);
      if(effort>1){
        const target=this.mode==='practice'?Object.keys(effects).find(k=>effects[k]>0):focusStat[c[4]];
        add(focus,target,(this.mode==='practice'?.7:.4)*(effort-1));
        if(target!=='energy')add(focus,'energy',-.4*(effort-1));
      }
      const d=merge(effects,social,focus),adaptation={};
      if(this.round>10)for(const [k,x] of Object.entries(d)){
        const scale=Math.min(1,(x>0?100-this.stats[k]:this.stats[k])/(x>0?35:30));
        if(scale<1)add(adaptation,k,x*(scale-1));
      }
      return {effects,social,focusEffects:focus,adaptation,delta:apply(this.stats,merge(d,adaptation)),rate,payStat:game?this.payStat:null};
    }
    odds(id){return Society.odds(this.world,id,this.rule,{round:this.round,venue:this.venue})}
    preview(i){
      const c=this.choices[i];
      if(!c||this.mode!=='game')throw Error('只有共同邀约需要预估对手');
      const rows=Tables.possibilities(this.rule,c[2],this.cast,this.effort,this.training);
      const weights=this.cast.map(n=>this.odds(n.id));
      for(const row of rows){
        row.p=row.moves.reduce((v,m,j)=>v*weights[j][m],1);
        row.delta=this.impact(c,row.pay[0]).delta;
      }
      return rows;
    }
    address(){
      return [this.venue,this.mode,this.scene?.id??null,this.focus,this.plan.slice()];
    }
    restore(place){
      if(!Array.isArray(place)||place.length!==5)throw Error('行程格式不符');
      const [v,mode,id,focus,plan]=place;
      if(mode==='map'){
        if(v!==null||id!==null||focus!==null)throw Error('地点无效');
        this.map();
      }else{
        if(typeof id!=='string')throw Error('场景格式无效');
        this.visit(v,mode,id,focus);
      }
      this.setPlan(plan);
    }
    tick(action=null){
      const playing=action!==null;
      return Society.step(this.world,this.round,playing?this.scene.kind:'community',playing?this.cast.map(n=>n.id):[],playing?action:0,
        {part:this.world.part+1,total:this.total,rule:playing?this.rule:'story',effort:playing?this.effort:1,
         scene:playing?{title:this.scene.title,choice:this.choices.find(ch=>ch[2]===action)?.[0]}:null,peerOnly:playing,venue:playing?this.venue:undefined,training:playing?this.training:null});
    }
    play(index,effort=this.effort){
      if(this.done||!Number.isInteger(index)||!this.choices[index])throw Error('请选择地点和活动');
      this.setEffort(effort);
      const r=this.round,part=this.part,total=this.total,s=this.scene,c=this.choices[index],actors=this.cast;
      const {mode,venue,rule,focus,training}=this,game=mode==='game';
      const [label,result,action,base,track,flag]=c;
      const before=this.address(),cursor=this.commands.length;
      const works=game&&['commons','volunteer'].includes(rule)?[...new Set(actors.map(n=>n.group))].map(group=>{
         const p=this.world.groups[group].project;return {group,name:p.name,cycle:p.cycle,prior:p.playerContribution};
      }):[];
      const greetings=!game&&actors.length?Society.greet(this.world,actors.map(n=>n.id),{round:r,bond:mode==='thread'?2:1}):[];
      const step=this.tick(game?action:null);
      for(const w of works){
        const p=this.world.groups[w.group].project;
        w.work=(p.cycle===w.cycle?p:p.last).playerContribution-w.prior;
      }
      const impact=this.impact(c,game?step.outcome.pay[0]:0);
      applyDelta(this,impact.delta);
      const a=mode==='practice'?s.items[index]:null;
      const h={r,part,total,cursor,before,venue,mode,rule,focus,age:this.age,effort,id:s.id,index,action:game?action:null,
        title:mode==='practice'?Places.name(venue,r):s.title,kind:s.kind,text:a?.intro||this.text,label,result:game?Places.aftermath(s,action,step.moves)||result:result,track,flag,
        actors,training,source:s.source||null,habit:a?.id,badge:a?.badge,books:a?.books,climate:this.outlook,works,
        moves:game?step.moves:[],bonds:game?step.bondDelta:greetings.map(x=>x.bond),outcome:game?step.outcome:null,
        trust:step.trust,rates:step.rates,response:game?response(this,actors,action,step):'',...impact,stats:{...this.stats},
        important:!!(this.required||s.need||s.at||a?.badge||s.letter||s.thread||s.civic)};
      if(s.civic&&s.join!=null&&index===0&&actors[0])h.introduced=Bonds.introduce(this.world,actors[0].id,s.join,r);
      this.commands.push([...before,index]);
      if(flag){this.flags.push(flag);this.anchors[flag]=actors[0]?.id??null}
      if(mode==='child')this.child.push(index);
      if(mode==='story'){this.seen.add(s.id);this.memories[s.id]=index;if(s.id==='letter13')this.memories.teacherSeat=s.quiet}
      if(s.thread)(this.threadLog[s.thread]??=[]).push(index);
      if((s.thread||s.link)&&actors[0])this.contacts[s.thread||s.link]=actors[0].id;
      if(a){
        this.habits[a.id]=(this.habits[a.id]||0)+1;
        if(a.badge)this.badges.push({r,part,venue,name:a.badge,id:a.id,count:this.habits[a.id],label:a.label});
      }
      if(rule==='repeat')this.partner=actors[0].id;
      if(s.mail){const k=Pace.band(r)+'-'+rule;this.serial[k]=(this.serial[k]||0)+1}
      for(const k in this.tracks)this.affinity[k]*=.97;
      this.affinity[track]+=(mode==='game'?.45:1)*Tables.weight(effort);this.tracks[track]++;
      this.pending.push(h);
      if(part===total)this.finish();else this.prepare();
      return h;
    }
    endDay(){
      if(this.done||!this.pending.length)throw Error('今天还没出发');
      this.commands.push(0);
      // 保留固定世界时钟，空闲时段不产生玩家记录和对手。
      const left=this.total-this.pending.length;
      for(let j=0;j<left;j++)this.tick();
      this.finish();
    }
    finish(){
      const r=this.round,games=this.pending,unused=this.budget-cost(games);
      if(this.world.round!==r||unused<0||!unique(games.map(h=>h.venue)))throw Error('本回合记录不完整');
      const rest=apply(this.stats,background(this,{},unused));
      applyDelta(this,rest);
      const first=games[0],ref=games.find(h=>h.mode==='story')||first;
      const snapshot=Chronicle.capture(this.world),prev=this.snapshots.at(-1);
      const rates=snapshot.lifetimeActions.map((v,i)=>(v-prev.lifetimeActions[i])/(snapshot.updates-prev.updates));
      const daily={...ref,games,unused,r,budget:this.budget,important:games.some(h=>h.important),rest,
        stats:{...this.stats},rates,delta:merge(...games.map(h=>h.delta),rest)};
      this.history.push(daily);this.pending=[];this.snapshots.push(snapshot);this.prepare();
    }
    auto(policy='mix'){
      if(this.done)throw Error('已写完这一生');
      const r=this.round,p=this.part,roll=key=>mix(this.seed,r,p+'-'+key);
      if(this.mode==='map'){
        const venues=this.available,venue=venues[Math.floor(roll('place')*venues.length)];
        if(p===1&&policy!=='solo'&&(policy!=='social'||this.story.letter||this.story.at||this.story.need))this.visit(this.story.venue,'story');
        else {
          const withPeople=policy!=='solo'&&(policy==='social'||p===3||this.total<3&&r%2===0);
          const v=withPeople?(venues.find(v=>this.say(v))||venue):venue;
          if(withPeople&&this.say(v))this.visit(v,'thread');
          else if(withPeople){
             const choices=this.invites(v).filter(a=>!a.locked);
             try{this.visit(v,'game',choices[Math.floor(roll('invite')*choices.length)].id)}
             catch(e){if(!e.message.includes('合适的伙伴'))throw e;this.visit(v)}
          }else this.visit(v);
        }
      }
      const preferred=this.mode==='game'?actions.indexOf(policy):-1;
      const scores=this.choices.map((c,i)=>{
        const value=d=>Object.entries(d).reduce((sum,[k,v])=>sum+v*(1.08-this.stats[k]/100),0);
        const projected=this.mode==='game'?this.preview(i).reduce((v,row)=>v+value(row.delta)*row.p,0):value(this.impact(c).delta);
        return projected+((preferred>=0&&preferred===c[2])||c[4]===policy?8:0)+roll('choice'+i)*.65;
      });
      const i=scores.indexOf(Math.max(...scores));
      return this.play(i,Math.max(this.effort,Math.min(this.maxEffort,this.stats.energy>=55&&this.mode==='practice'?2:1)));
    }
    serialize(){
      return {version:4,influence:this.world.influence,seed:this.seed,count:this.count,name:this.name,path:this.commands.map(a=>a===0?0:[...a.slice(0,4),a[4].slice(),a[5]]),at:this.done?null:this.address()};
    }
    rewind(r,part=1){
      const h=(this.history[r-1]?.games||(r===this.round?this.pending:[]))[part-1];
      if(!h)throw Error('没有这次经历');
      const d=this.serialize();d.path.length=h.cursor;d.at=h.before;
      return Life.load(d);
    }
    static load(d){
      const fail=()=>{throw Error('版本或存档格式不符')};
      if(!d||d.version!==4||typeof d.influence!=='boolean'||!Number.isInteger(d.seed)||d.seed<0||d.seed>4294967295||
        ![30,300,1200,3000].includes(d.count)||!Array.isArray(d.path)||d.path.length>900||
        typeof d.name!=='string'||d.name.length>24||!d.name.trim())fail();
      const g=new Life(d.seed,d.count,d.name,{influence:d.influence});
      for(const row of d.path){
        if(g.done)fail();
        if(row===0){g.endDay();continue}
        if(!Array.isArray(row)||row.length!==6||typeof row[2]!=='string')fail();
        g.restore(row.slice(0,5));g.play(row[5]);
      }
      if(g.done){if(d.at!==null)fail()}else g.restore(d.at);
      return g;
    }
  }
  Object.assign(Life,{stats,actions,kinds,chapters,flags,tracks,all,when,initStats,job,focusStat,mainChoices,sideChoices,modes,milestones});
  globalThis.Life=Life;
})();

;
/* 人际图只读当下的人和关系。口述的旧事保留当时的姓名、职业、时间与方向。 */
(()=>{
 'use strict';
 function create({get,modal,attr,link,avatar,face,I,fmt,escapeHtml:esc}){
   const names=['合作','争取','守成'],types=Bonds.types;
   const world=()=>get().world,who=id=>world().byId.get(+id);
   const portrait=(n,size)=>face(avatar(n),size);
   const shift=j=>j.kind==='work'?(j.late?'加班':j.onDuty?'正常班':'轮休'):j.kind==='student'?(j.onDuty?'上学':'休息'):(j.kind==='child'?'在家':'退休');
   const weekly=j=>j.kind==='work'?(j.overtime?'每周通常加班 '+j.overtime+' 晚':'通常不加班'):j.kind==='student'?j.site:'';
   function scene(s,tag){
     const r=get().round;
     const art=r<=10?['','bridge','lamp','bridge','lamp','lamp','tin','','lamp','lamp','bridge'][r]:
       s.thread==='home-study'?'tin':s.civic?([15,18,24,31,267].includes(r)?'market':r===52?'lamp':r===208?'tin':'bridge'):'';
     if(!art)return '';
     return `<section class="card actScene" aria-label="当前故事">
       <div class="story"><div class="eyebrow">${I(r<=10?'leaf':'pin',16)}${tag}</div>
       <h1>${s.title}</h1><p>${get().text}</p></div>
       <div class="qingxiFrame" aria-hidden="true"><div class="qingxiPic ${art}"></div></div>
       </section>`;
   }
   function home(n){
     return `<button ${attr('person',n.id)}>${portrait(n,40)}<span><b>${n.kinRole}</b>　${n.name}<small>${n.job.title} · ${shift(n.job)}</small>${weekly(n.job)?'<small>'+weekly(n.job)+'</small>':''}</span>${I('right',14)}</button>`;
   }
   function introduced(h){
     const m=h.introduced;return m?m.first+'和'+m.second+(m.isNew?'从这天起成了朋友。':'这次又熟悉了一些。'):'';
   }
   function log(h){
     const c=introduced(h);
     if(c)return `<p class="hint">${c}</p>${link('kinmap','看他们的关系',h.introduced.a)}`;
     const msg=h.mode==='game'&&world().bonds.events.find(x=>x.r===h.r&&x.part===h.part);
     if(!msg)return '';
     return `<p class="qxLog">${I('people',16)} ${msg.reached?'后来有 '+msg.reached+' 位居民听到了这件事，最远传了 '+msg.depth+' 层。':get().round-h.r<=1?'在场的人记住了这件事。':'这件事留在了同桌的人之间。'}</p>`;
   }
   const reached=packet=>{
     const e=world().bonds.events[packet.event];return e.title+' · '+names[e.action];
   };
   function path(packet){
     const g=get(),entry=g.world.bonds.events[packet.event],more=packet.route.length>1;
     return `<div class="qxPath">
       <div class="qxSource">${link('entry','第 '+entry.r+' 回合 · '+entry.title+I('right',14),entry.r+'-'+entry.part)}<p>你选了「${entry.choice}」。${packet.cue===entry.action?'':'有人从这次失利中记住了教训，劝朋友谨慎些。'}</p></div>
       <div class="qxWay" style="--nc:${packet.route.length}">${packet.route.map((p,i)=>{
         const active=!!who(p.id);
         return `<button ${active?attr('kinmap',p.id):'disabled'} class="qxStep" title="${active?'打开关系图':'已离镇'}"><small><span>${i?'转告'+p.via:'亲历'}</span> <span>第 ${p.at} 回合</span></small><b>${p.name}</b><span>${p.job}${!active?' · 已离镇':''}</span></button>`;
       }).join('')}</div>
       <p class="hint">${more?'这是其中一条传话路线。':''}这件事共由 ${entry.witnesses.length} 人亲历，另有 ${entry.reached} 人听说。${more?'传话会影响之后的选择倾向，听过的人仍能自己做决定。':''}</p></div>`;
   }
   function relay(key){
     const b=world().bonds,p=key.startsWith('id')?who(key.slice(2))?.social.news:b[key];
     if(!p)return;
     modal('一件事怎样传开',path(p)+`<div class="qxTools">${b.latest?link('relay','最近传开','latest'):''}${b.recent?link('relay','传到场外','recent'):''}${b.longest?link('relay','传得最远','longest'):''}</div><p class="hint">每回合只传一层，最多四层。只有当天碰面的熟人才有机会互相转告。每个人一天只带走一件印象最深的事，往日的影响会渐渐淡去。</p>`,true);
   }
   function profile(n){
     const raw=who(n.id),j=raw?.job||n.job;if(!j)return '';
     const last=raw?.social.news,via=get().introducer(n.id);
     return `<section class="qxProfile"><div class="titleLine"><h3>${j.title}</h3><b class="qxShift ${j.late?'late':''}">${n.departed?'离开时':shift(j)}</b></div>
       <p>${j.site} · ${j.shift}。</p><p>${weekly(j)&&j.kind==='work'?weekly(j)+'。':''}${j.origin}</p>
       <details><summary>履历与班表</summary>${j.history.map(h=>`<div class="qxJob"><small>第 ${h.round} 回合 · ${h.age} 岁</small><b>${h.title}</b><span>${h.reason}</span></div>`).join('')}
       <p class="hint">每回合抽取一个代表日，七个代表日构成一份典型周班表。${j.worked?'记录中出勤 '+j.worked+' 天，其中 '+j.overtimeCount+' 天加班。':''}${j.last?'第 '+j.last.round+' 回合为'+shift(j.last)+'，作息带来的精力变化为 '+j.last.energy.toFixed(2)+'。':''}</p></details>
       ${raw?`<div class="qxTools">${link('kinmap',I('people',16)+'亲友关系 · '+raw.links.length,n.id)}${link('directory','职业名册'+I('right',14))}</div>`:''}
       ${via?`<p class="hint">你认识${via.name}，可以请对方介绍你们认识。合适的伙伴邀约里会有这个选项。</p>`:''}
       ${last?`<div class="qxHeard"><small>第 ${last.day} 回合 · ${last.route.length>1?'听'+last.route.at(-2).name+'说起':'亲身经历'}</small>${link('relay',reached(last)+I('right',14),'id'+n.id)}
          ${raw.social.encounters?'听过 '+raw.social.encounters+' 次转述，':''}转告别人 ${raw.social.shared} 次。${world().influence&&Math.max(...raw.social.bias)>.12?'近来的交往让这位居民更倾向于'+names[raw.social.bias.indexOf(Math.max(...raw.social.bias))]+'。':''}</div>`:''}</section>`;
   }
   function brief(){
     const b=world().bonds,p=b.latest;if(!p)return '';
     return `<button class="card qxBrief" ${attr('relay','latest')}><small>${I('people',16)} 第 ${p.day} 回合 · 小镇传闻</small><b>${reached(p)}</b>${p.route.at(-2).name}把这件事告诉了${p.route.at(-1).name}。<span>看看经过 ${I('right',15)}</span></button>`;
   }
   function stats(){
     const w=world(),q=Bonds.summary(w);
     return `<div class="qxCounts">${Object.entries(types).map(([k,t])=>`<div class="qx-${k}"><small>${t}</small><b>${fmt(q[k])}</b></div>`).join('')}</div>
       <p class="hint">全镇共 ${fmt(q.edges)} 对熟人，含老同学、老同事。在职 ${q.workers} 人，今天排了 ${q.late} 人加班。</p>`;
   }
   function dash(){
     const g=get(),w=g.world,b=w.bonds,q=Bonds.summary(w),res=w.npcs;
     const featured=[who(w.careers.mayorId),res.find(n=>n.job.code==='cleaner'),res.find(n=>n.id===w.careers.incomingFarmerId&&n.job.code==='farmer')||res.find(n=>n.job.code==='farmer')].filter(Boolean);
     return `<section class="card qxDash">
       <div class="qxSide"><div class="titleLine"><h2>${I('people',21)}青溪镇的熟人圈</h2>${link('directory','职业名册'+I('right',15))}</div>
        ${stats()}<div class="qxFeatured">${featured.map(n=>`<button ${attr('person',n.id)}>${portrait(n,38)}<span><b>${n.name}</b><small>${n.job.title} · ${shift(n.job)}</small></span>${I('right',15)}</button>`).join('')}</div>
        ${featured.length?link('kinmap','从'+featured[0].name+'开始，看看谁认识谁 '+I('right',14),featured[0].id):''}
       </div>
       <div class="qxEcho"><div class="titleLine"><h2>${I('book',20)}从一张桌子传开的事</h2>${b.latest?link('relay','更多路线'+I('right',15),'latest'):''}</div>
         ${b.latest?`<p class="qxBlurb">还住在镇上的人里，<b>${fmt(q.remote)}</b> 人从没和你同场博弈，却听说过你的选择。</p>${path(b.latest)}`:
         `<div class="qxPostcard"><div class="qingxiPic market"></div></div><p>第 11 回合起，试着参加一次伙伴邀约。同桌的人回家后，可能会把这件事讲给朋友和家人听。这里会记下它的去向。</p>`}
         <details><summary>这张网怎么变化</summary><p>从开局起新结识 ${fmt(q.formed)} 对，因离镇或疏远失去联系 ${fmt(q.ended)} 对。转述累计送达 ${fmt(q.relayed)} 人次。最近四回合，${q.active} 位在镇居民亲历或听说过你的选择。</p>
          <p>升学、转岗、退休会改变身边的熟人。有人反复搭把手，慢慢成了朋友。熟人碰面会互相观察，也可能聊起你的事。加班时见面的机会更少。每件事每回合最多传一层，四层后停下。${w.influence?'居民会参考最近听到的事，也会按亲身经历继续学习。':'此存档关闭了熟人对决定的影响。'}</p></details>
       </div></section>`;
   }
   let trail=[],search='',page=0;
   function graph(id,back=false){
     const n=who(id);if(!n)return modal('已经离开青溪镇','<p>这位居民已经离镇。镇上不再保留他现在的亲友名单。</p>');
     const list=Bonds.related(world(),n);
     if(!back)trail=[...trail.slice(-29),n.id];
     const near=[],used=new Set();
     for(const item of list)if(!used.has(item.edge.kind)){used.add(item.edge.kind);near.push(item)}
     for(const item of list)if(near.length<6&&!near.includes(item))near.push(item);
     const places=near.map((_,i)=>{
       const side=i%2,k=i>>1,count=Math.ceil((near.length-side)/2);
       return [side?84:16,50+(k-(count-1)/2)*33];
     });
     const dot=(a,x,y,label,k,root=false)=>`<button class="qxDot qx-${k} ${root?'qxMe':''}" style="left:${x}%;top:${y}%" ${attr(root?'person':'branch',a.id)} title="${a.job.title} · ${a.age} 岁">
       ${portrait(a,root?51:33)}<b>${a.name}</b><small>${label}</small></button>`;
     const focus=get().mode==='game'&&get().canInvite(n.id)&&get().cast[0]?.id!==n.id;
     modal(n.name+'的亲友',`<div class="qxTools">
       ${trail.length>1?link('prevGraph',I('left',14)+'上一个'):''}${link('person',n.job.title+' · '+n.age+' 岁 · 读小传',id)}
       ${focus?link('inviteNow',get().introducer(n.id)?'请'+get().introducer(n.id).name+'介绍':'一起赴约',id):''}
       ${link('directory','职业名册'+I('right',14))}</div>
       ${near.length?`<div class="qxGraph">
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${places.map(([x,y],i)=>`<path class="qx-${near[i].edge.kind}" d="M50,50 L${x},${y}" vector-effect="non-scaling-stroke" stroke-width="${1+2*near[i].edge.closeness}" ${near[i].edge.former?'stroke-dasharray="4 4"':''}/>`).join('')}</svg>
        ${dot(n,50,50,'读小传','self',true)}${near.map(({n:a,word,edge},i)=>dot(a,...places[i],word,edge.kind)).join('')}
       </div><p class="hint">点周围的人继续走访。这里先展示各类关系中走得近的几位，虚线表示老同学或老同事。</p>`:'<p>在镇上还没建立新的联系。</p>'}
       <div class="titleLine qxListTitle"><h3>日常来往 · ${list.length} 人</h3><small>按亲近程度排列</small></div>
       <div class="qxListing">${list.map(({n:a,word,edge:e})=>`<button ${attr('branch',a.id)} class="qxItem qx-${e.kind}"><span><b>${a.name} · ${word}</b><small>${a.job.title} · ${a.age} 岁</small></span><span><small>${e.since?'第 '+e.since+' 回合相识':'开局已相识'}</small><small>碰面 ${e.meetings} 次 · 传话 ${e.shared} 次</small></span>${I('right',14)}</button>`).join('')}</div>`,true);
   }
   function rows(){
     const matches=world().npcs.filter(a=>(a.name+a.job.title+a.job.site+a.job.origin+shift(a.job)).includes(search.trim()));
     const pages=Math.ceil(matches.length/12)||1;
     page=Math.min(page,pages-1);
     document.getElementById('qxRows').innerHTML=`<div class="titleLine qxListTitle"><small>${matches.length} 位 · 第 ${page+1} / ${pages} 页</small><div class="qxTools">${page?link('qxPg','上一页',-1):''}${page+1<pages?link('qxPg','下一页',1):''}</div></div>
     <div class="qxListing qxDirectory">${matches.slice(page*12,page*12+12).map(n=>`<button ${attr('person',n.id)} class="qxItem">${portrait(n,38)}<span><b>${n.name} · ${n.age} 岁</b><small>${n.job.title} · ${shift(n.job)}</small></span>${I('right',15)}</button>`).join('')||'<p>镇上暂时没有符合条件的人。</p>'}</div>`;
   }
   function directory(){
     modal('青溪镇职业名册',`<div class="qxSearch"><input id="qxQuery" type="search" aria-label="按姓名、职业或单位查找" placeholder="查姓名、职业、单位或班次" value="${esc(search)}"/>
       <div class="qxTools">${['全部','市长','环卫工人','菜农','加班','退休','学生'].map(t=>link('qxFilter',t,t==='全部'?'':t)).join('')}</div></div><div id="qxRows" aria-live="polite"></div>
       <p class="hint">从这里可以看全镇居民的工作和亲友。翻阅名册不会消耗回合，也不会让对方自动认识你。</p>`,true);
     document.getElementById('qxQuery').oninput=e=>{search=e.target.value;page=0;rows()};rows();
   }
   const handlers={
     kinmap(id){trail=[];graph(id)},branch:id=>graph(id),
     prevGraph(){trail.pop();graph(trail.at(-1),true)},relay,directory,
     qxFilter(q){search=q;page=0;document.getElementById('qxQuery').value=q;rows()},
     qxPg(v){page+=+v;rows()}
   };
   return{scene,home,profile,brief,dash,log,handlers,introduced};
 }
 globalThis.People={create};
})();

;
/* 已验证的六份人生，在一张时间轴上逐人比对。只查看，不读写当前存档。 */
(()=>{
 'use strict';
 const data={"seed":20261224,"source":"970d27593a72b96bb056e323876037842d6e4bc7fd1f951bf3fc60aaf61887ce","runs":13,"old":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,2,0,0,0,0,1,0,0,0,0,0,2,1,0,1,0,1,2,0,1,0,5,1,0,2,0,0,0,0,1,0,2,1,1,0,1,1,1,0,2,2,1,1,1,1,1,0,0,0,1,1,1,2,1,1,1,1,0,0,1,0,0,1,0,1,1,3,1,1,0,0,0,0,3,3,1,2,1,0,0,0,0,1,2,1,0,0,0,2,4,1,1,0,2,2,0,1,1,2,2,2,2,2,0,1,0,2,1,2,1,2,1,1,2,3,0,2,4,2,0,2,0,3,0,0,2,2,1,2,0,1,0,0,1,0,3,4,3,2,1,1,0,4,3,2,2,3,2,2,1,2,2,1,3,2,2,0,2,0,1,2,1,0,1,1,3,3,4,3,2,1,1,2,3,2,2,3,3,1,0,2,0,0,1,1,2,3,3,0,1,0,1,1,0,0,1,4,2,2,4,5,4,0,3,1,2,2,1,1,1,2,0,1,2,1,0,2,1,2,0,1,1,2,2,0,1,2,0,1,1,0,2,1,0,1,2,1,1,0,2,2,0,0,2,0,2,2,4,0,1,1,1,4,4,2,0,3,0,0,3,0],"on":{"series":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[2,0],[6,2],[10,2],[22,7],[29,11],[65,32],[76,42],[67,36],[64,35],[83,53],[109,66],[111,67],[141,92],[133,80],[152,104],[152,99],[133,83],[148,92],[115,72],[131,85],[111,72],[115,74],[130,86],[130,75],[130,88],[105,63],[136,87],[114,75],[146,99],[126,87],[132,77],[122,71],[150,104],[147,93],[140,85],[149,104],[143,95],[146,83],[145,101],[131,79],[130,78],[132,83],[117,74],[129,77],[141,94],[158,103],[125,80],[127,85],[128,83],[156,105],[167,118],[158,100],[148,92],[158,108],[159,104],[155,103],[165,111],[171,123],[156,104],[147,91],[141,87],[170,111],[144,87],[141,94],[162,100],[138,93],[132,80],[137,96],[134,86],[160,114],[187,125],[169,109],[159,107],[145,109],[142,92],[175,120],[160,109],[166,110],[143,100],[149,103],[143,104],[168,121],[161,105],[134,88],[152,102],[119,74],[132,95],[163,110],[164,102],[160,105],[146,94],[164,112],[152,102],[146,104],[166,117],[147,102],[162,109],[170,117],[147,101],[158,114],[175,123],[155,113],[178,121],[156,105],[155,99],[161,105],[137,101],[150,104],[147,106],[121,85],[170,115],[151,96],[177,130],[174,130],[158,116],[162,112],[174,122],[149,105],[164,117],[140,101],[159,111],[177,128],[158,100],[160,115],[161,106],[168,115],[172,117],[164,119],[173,121],[132,83],[147,95],[149,102],[141,92],[161,123],[180,126],[167,114],[152,116],[157,106],[135,86],[152,97],[144,109],[157,111],[173,122],[148,100],[156,107],[168,120],[156,115],[166,124],[190,139],[148,105],[167,124],[175,121],[156,103],[168,120],[150,112],[153,102],[168,118],[153,106],[149,103],[157,108],[168,119],[181,134],[160,110],[179,127],[172,123],[162,119],[148,102],[155,104],[153,113],[168,121],[132,90],[151,120],[147,104],[122,93],[138,108],[134,98],[147,107],[164,120],[143,102],[144,103],[140,100],[122,94],[146,111],[166,119],[141,111],[163,117],[148,115],[159,123],[162,116],[145,120],[140,103],[145,105],[143,110],[150,116],[146,109],[156,115],[162,118],[165,114],[164,130],[170,131],[167,123],[167,127],[166,128],[176,132],[175,132],[181,141],[185,137],[176,138],[210,162],[197,163],[185,141],[169,130],[168,135],[156,128],[159,123],[141,109],[149,117],[143,122],[152,125],[136,105],[144,119],[171,129],[172,140],[168,119],[161,129],[172,134],[153,127],[151,123],[162,129],[137,103],[144,117],[165,137],[150,113],[165,130],[130,101],[139,105],[131,97],[133,101],[135,104],[145,116],[169,135],[179,144],[148,124],[159,139],[136,112],[126,102],[127,102],[135,116],[140,115],[123,108],[93,79],[117,98],[115,86],[119,95],[108,89],[107,80],[110,82],[105,74],[101,82],[123,101],[119,97],[115,94],[112,89],[96,79],[121,96],[110,90],[107,89],[80,69],[106,82],[113,97],[118,97],[121,97],[106,88],[88,70],[75,66],[68,55],[87,75],[65,49],[64,62],[67,55],[65,56],[69,61],[73,60],[58,47],[53,49],[52,45],[49,43],[64,59],[63,58]],"range":[41,71],"rows":[[[431,529,240,51.896234735447685,35.91666666666667,49.732924538734345,0,5054,0],[427,540,233,51.216429289945204,35.583333333333336,49.676517714626385,0,5111,0],[422,549,229,50.59482161341625,35.16666666666667,49.62461069366722,0,5199,0],[381,584,235,49.93031588434296,31.75,49.53674847979378,0,5283,0],[388,589,223,49.36030394692885,32.33333333333333,49.476685176864635,0,5370,0],[354,614,232,48.70407963117455,29.5,49.35185980666068,0,5434,0],[381,613,206,48.165993260680594,31.75,49.26212094386084,0,5530,0],[381,613,206,47.69195379982613,31.75,49.1899935249836,0,5623,0],[399,579,222,47.305757495840055,33.25,49.13319797544918,0,5666,0],[368,613,219,46.893523562839526,30.666666666666664,49.05163881105328,29,5697,0],[387,614,199,46.02492858810036,31.11111111111111,48.47232804799272,29,5702,0],[363,620,217,45.331952221744054,30.583333333333336,47.940098116442165,29,5706,1],[364,597,239,44.851976960978774,31.416666666666664,47.42228516219837,29,5708,7],[395,577,228,44.52725062512396,32.083333333333336,46.98137745290633,29,5730,28],[402,581,217,44.2193694094432,32.58333333333333,46.54856595207988,29,5736,67],[385,596,219,44.15140739870051,32.52777777777778,46.22858698600635,29,5743,148],[417,579,204,44.08630424447932,34.94444444444444,45.90832360213124,29,5741,240],[395,579,226,44.058891674191806,34.02777777777778,45.63397122142647,29,5740,291],[409,580,211,44.102054975993035,34.833333333333336,45.39330035920499,29,5759,321],[427,579,194,44.08400524114608,34.86111111111111,45.123474506847565,49,5777,376],[406,573,221,44.200673461484236,34.69444444444444,44.86464246001556,49,5795,447],[395,584,221,44.34169237797624,35.19444444444444,44.65874166046028,49,5805,540],[417,570,213,44.45616810002154,35.61111111111111,44.462767901112436,49,5815,648],[403,591,206,44.4929878190696,34.97222222222222,44.248634195624184,49,5834,740],[425,556,219,44.519277025789,36.05555555555556,44.08562126369981,49,5839,855],[453,529,218,44.645474835590925,37.361111111111114,43.93794239888655,49,5850,897],[435,555,210,44.6621346170433,35.19444444444444,43.748816099054125,49,5861,943],[414,574,212,44.722450578276224,35.80555555555556,43.66549331387746,49,5859,1012],[444,552,204,44.76025059749678,36.22222222222222,43.531750989313466,49,5876,1040],[435,558,207,44.840624048196894,36.27777777777778,43.43650609640965,84,5872,1096],[442,568,190,45.08897267369033,34.94444444444444,43.3227202501826,84,5902,1137],[458,549,193,45.32105240017858,37.27777777777778,43.23385834763318,84,5918,1183],[431,565,204,45.474921415571615,36.55555555555556,43.15741777543073,84,5906,1256],[432,572,196,45.710342960763306,38.083333333333336,43.092462472151894,84,5918,1316],[455,559,186,45.90369713294551,38.083333333333336,43.04598497295782,84,5944,1404],[418,578,204,45.96019986657375,36.02777777777778,42.97146946279134,84,5960,1457],[415,567,218,45.947788501883906,35,42.87003084441453,84,5985,1546],[420,577,203,46.064081019803,37.361111111111114,42.84170354381391,84,6001,1606],[418,603,179,45.98406308266303,35.388888888888886,42.75197869768641,84,6025,1703],[438,576,186,46.08689617656073,36.97222222222222,42.720466890102294,101,6067,1772],[432,542,226,46.19101806577329,35.97222222222222,42.71190421374364,101,6080,1834],[450,566,184,46.38249002477379,37.666666666666664,42.73389910838522,101,6097,1902],[465,552,183,46.425483240250635,37.72222222222222,42.74988096608352,101,6104,1990],[476,522,202,46.608402351890525,38.77777777777778,42.785130159934,101,6113,2059],[430,593,177,46.53176622376183,35.583333333333336,42.73246560287877,101,6130,2169],[441,564,195,46.611647347754904,36.80555555555556,42.73755004311275,101,6146,2271],[432,575,193,46.61439962310149,36.75,42.721753517216534,101,6177,2341],[449,556,195,46.58588962421989,36.333333333333336,42.69944493789797,101,6192,2401],[415,583,202,46.56878356621079,36.583333333333336,42.643750213944365,101,6200,2474],[431,561,208,46.71796564144512,37.52777777777778,42.67382275769236,133,6226,2526],[449,561,190,46.87905322137112,35.94444444444444,42.651749830892356,133,6244,2590],[461,534,205,47.178869514808554,38.166666666666664,42.746483801997904,133,6256,2635],[440,566,194,47.28082645404603,36.80555555555556,42.77259362835506,133,6264,2719],[440,572,188,47.33489242181371,36.30555555555556,42.75324392284099,133,6285,2783],[435,557,208,47.473555758122764,37.69444444444445,42.80345056419358,133,6285,2859],[452,555,193,47.43386832214661,36.41666666666667,42.744014223973366,133,6296,2946],[441,558,201,47.54065432533451,37.69444444444445,42.76475015556828,133,6325,2984],[456,541,203,47.66404945925156,37.888888888888886,42.84145748403841,133,6308,3034],[448,558,194,47.60433024395787,36.388888888888886,42.789876457299464,133,6315,3094],[427,561,212,47.714989676972564,36.97222222222222,42.823918749024294,148,6324,3167],[461,547,192,47.817631362725386,38.138888888888886,42.85117514101555,148,6317,3269],[470,545,185,47.96182959572084,38.19444444444444,42.9242349267251,148,6294,3322],[454,537,209,48.001089536042336,38.27777777777778,42.93179623462483,148,6278,3388],[467,531,202,47.972674945784696,37.861111111111114,42.928486221505764,148,6244,3462],[441,572,187,47.97822112265949,37.27777777777778,42.9532717178408,148,6216,3535],[461,541,198,47.98073039203777,37.72222222222222,42.97888229033335,148,6202,3619],[456,558,186,47.936495295324754,37.583333333333336,42.95991449662502,148,6158,3680],[437,557,206,47.88637339100216,36.666666666666664,42.93685343635404,148,6108,3772],[470,557,173,47.998418006902334,39.25,43.02232397451822,148,6053,3838],[418,574,208,47.95608088743506,37.111111111111114,43.04890285379433,175,6002,3911],[440,580,180,48.084205579294185,37.22222222222222,43.043882529584046,175,5924,3972],[452,551,197,48.19901407801525,37.361111111111114,43.046661712668154,175,5868,4018],[449,567,184,48.267744232933985,37.583333333333336,43.06558274861008,175,5797,4075],[467,556,177,48.335779483807386,38,43.062914405971426,175,5748,4130],[467,559,174,48.33490922657284,37.69444444444445,43.060679813605795,175,5695,4197],[463,541,196,48.37462198904069,37.19444444444445,43.05492979951925,175,5638,4239],[438,576,186,48.45636952062128,37.861111111111114,43.086020187484536,175,5562,4270],[425,590,185,48.33843524115933,36.16666666666667,43.10317313458692,175,5503,4300],[467,555,178,48.34251436362036,38.111111111111114,43.08061965240831,175,5434,4342],[443,579,178,48.42012343133131,37.47222222222222,43.123231620151415,194,5377,4399],[434,590,176,48.49296566564938,37.5,43.135726683210265,194,5321,4469],[490,542,168,48.62957292740602,38.333333333333336,43.185658164035544,194,5262,4530],[471,544,185,48.770277560182116,38.97222222222222,43.25858839860305,194,5203,4572],[441,577,182,48.6861130546026,36.80555555555556,43.24794276523523,194,5163,4615],[480,550,170,48.730859345415254,38.52777777777778,43.2730577573277,194,5107,4682],[463,573,164,48.840961283782235,38.55555555555556,43.31370022946927,194,5046,4775],[444,563,193,48.80236529129866,38.58333333333333,43.306566472089386,194,4992,4855],[442,594,164,48.783759481770296,37.916666666666664,43.32191859674253,194,4936,4915],[482,525,193,48.85868495049361,39.30555555555556,43.37173794317106,194,4883,4967],[429,583,188,48.84280007654945,37.72222222222222,43.400721609940256,215,4842,5029],[464,550,186,48.9351607974227,37.97222222222222,43.43924559000188,215,4790,5093],[458,542,200,49.115859350437965,39.666666666666664,43.502823256122504,215,4756,5156],[436,581,183,49.033207913288344,37.166666666666664,43.45810780219355,215,4726,5185],[437,585,178,48.94335572966386,35.80555555555556,43.43656238834213,215,4705,5218],[460,570,170,48.97813105650169,37.611111111111114,43.45179375798478,215,4692,5260],[418,608,174,48.85736553553966,35.72222222222222,43.43432068976536,215,4663,5282],[449,576,175,48.77518496421949,36.72222222222222,43.381998197804826,215,4638,5328],[447,571,182,48.765316718165984,36.22222222222222,43.364382603121484,215,4614,5367],[471,543,186,48.84957935604976,37.97222222222222,43.38422612536324,215,4598,5423],[439,566,195,48.783506514351515,36.72222222222222,43.382552168792856,232,4586,5486],[452,552,196,48.82399384429212,36.75,43.41436528924977,232,4610,5531],[462,545,193,48.9642937702689,37.861111111111114,43.528151309431486,232,4608,5599],[479,535,186,49.02741495636126,37.77777777777778,43.579604935922006,232,4617,5652],[444,584,172,49.01510375451717,37.30555555555555,43.604985861989384,232,4623,5687],[444,560,196,49.08144644937552,37.083333333333336,43.631960879241504,232,4627,5708],[457,542,201,49.186979136416134,38.333333333333336,43.67157308627805,232,4633,5743],[464,556,180,49.20995549075571,38.30555555555556,43.71470558073699,232,4624,5790],[473,569,158,49.20393266216368,38.80555555555556,43.769921922938444,232,4647,5837],[425,574,201,49.17274596847969,37.5,43.76189926319888,232,4652,5909],[446,548,206,49.08101467234827,36.80555555555556,43.714051129374155,255,4649,6000],[457,559,184,49.21596773686893,38.72222222222222,43.757968921671676,255,4679,6067],[492,541,167,49.34227365277438,39.52777777777778,43.81804208980976,255,4705,6102],[450,565,185,49.34894021781899,37.69444444444445,43.818266851982536,255,4726,6150],[455,526,219,49.46860123735376,38.05555555555556,43.915061050220494,255,4743,6202],[467,534,199,49.500387474666574,36.916666666666664,43.909492739186824,255,4767,6235],[455,570,175,49.42687094022722,36.97222222222222,43.86200178074677,255,4789,6284],[439,581,180,49.35738496639105,36.77777777777778,43.823562260977475,255,4806,6361],[434,580,186,49.37766862439651,37.111111111111114,43.88347026398125,255,4822,6410],[445,561,194,49.366899596148144,37.94444444444444,43.86687350611174,255,4846,6458],[465,540,195,49.350701403079476,37.94444444444444,43.87504872150588,271,4874,6498],[437,552,211,49.34680561687273,37.44444444444445,43.84792709333189,271,4902,6550],[424,568,208,49.276290094902976,36.138888888888886,43.84090566230359,271,4926,6628],[448,547,205,49.29431885079804,37.19444444444445,43.89260227115465,271,4934,6706],[436,558,206,49.368472890668464,37.388888888888886,43.89435854929356,271,4960,6805],[399,584,217,49.29227151700042,35.05555555555556,43.88131684212251,271,4982,6875],[395,596,209,49.13028480040828,34.416666666666664,43.78750505689879,271,4994,6939],[434,554,212,49.10364001870522,36.27777777777778,43.76206186176883,271,5016,6992],[433,555,212,49.05168080426376,35.083333333333336,43.741828009631654,271,5032,7054],[428,561,211,49.100429662155456,37.44444444444445,43.68055829651623,271,5070,7090],[457,559,184,49.08402712480944,36.861111111111114,43.68267029210634,285,5099,7130],[438,559,203,49.05498178078979,36.138888888888886,43.66834237993256,285,5109,7172],[444,540,216,49.097767506612506,36.888888888888886,43.66134828719115,285,5149,7234],[461,543,196,49.1981303605486,38.333333333333336,43.690808317401064,285,5163,7292],[449,538,213,49.10512008922105,37.02777777777778,43.6232249620949,285,5173,7345],[422,559,219,49.07825075772823,36.388888888888886,43.60901390564235,285,5197,7407],[464,548,188,49.203285627726736,37.94444444444444,43.6318061442113,285,5211,7442],[442,535,223,49.232404087242806,37,43.623777299004466,285,5212,7509],[426,545,229,49.252482570246414,37,43.60648975690989,285,5220,7562],[459,529,212,49.254300100019584,36.72222222222222,43.58053692926945,285,5243,7624],[454,534,212,49.31267948464357,37.77777777777778,43.5813807301185,308,5285,7697],[457,518,225,49.37100305778783,36.666666666666664,43.593272016463764,308,5300,7742],[436,540,224,49.38209130831242,35.97222222222222,43.593125145525846,308,5315,7788],[432,555,213,49.41681135593688,36.27777777777778,43.65900075760899,308,5333,7866],[417,543,240,49.39613320038152,35.833333333333336,43.69124949575794,308,5344,7940],[399,590,211,49.28907975278839,35.30555555555556,43.64461989099805,308,5389,8017],[424,539,237,49.34385944578901,36.333333333333336,43.67797348458073,308,5411,8061],[459,509,232,49.37393147937227,36.47222222222222,43.701868809221324,308,5442,8107],[466,522,212,49.45961735239248,37.69444444444445,43.744152345951505,308,5478,8156],[430,568,202,49.3905485321495,35.66666666666667,43.737196700852365,308,5501,8201],[446,524,230,49.43767162531881,37.138888888888886,43.77072986649494,329,5539,8233],[444,550,206,49.43601585844935,36.638888888888886,43.735490442457895,329,5560,8285],[433,536,231,49.365821743323956,35.44444444444444,43.67141847084395,329,5572,8379],[448,544,208,49.35398557487185,37.05555555555556,43.64567344017373,329,5616,8452],[477,516,207,49.44687739386556,37.916666666666664,43.64777395091286,329,5649,8523],[450,518,232,49.46927044528081,35.86111111111111,43.65008910893645,329,5674,8580],[421,556,223,49.53070984303455,36.361111111111114,43.651447111108034,329,5697,8641],[418,544,238,49.51611181545932,35.55555555555556,43.64957270274667,329,5718,8715],[432,544,224,49.51303284789613,36.666666666666664,43.66191792682756,329,5769,8805],[422,544,234,49.53017758613562,35.888888888888886,43.679728092818046,329,5793,8881],[459,549,192,49.58685285206588,36.69444444444444,43.71124245965355,350,5819,8933],[437,548,215,49.630260241024416,36.75,43.73867510654612,350,5842,9004],[438,542,220,49.61814713391782,36.138888888888886,43.708947144893976,350,5844,9112],[458,539,203,49.70014633343782,38.166666666666664,43.68728374593799,350,5868,9164],[437,547,216,49.6650369741137,36.388888888888886,43.72581655875624,350,5857,9215],[443,551,206,49.68095025998696,36.94444444444444,43.75198739169998,350,5867,9265],[419,558,223,49.73305961140372,36.138888888888886,43.78833026628886,350,5895,9336],[418,565,217,49.64529305003971,33.83333333333333,43.73494085547292,350,5905,9381],[404,571,225,49.54965871923761,33.86111111111111,43.67466432781785,350,5892,9438],[403,581,216,49.51650316278734,34.86111111111111,43.63694972162278,350,5911,9482],[426,548,226,49.57603971817954,36.19444444444444,43.663824446931294,370,5901,9559],[453,519,228,49.638537658382184,36.44444444444444,43.70918813375683,370,5909,9636],[428,541,231,49.66541555310935,36.19444444444444,43.711888504912196,370,5917,9707],[440,502,258,49.70371426319866,37.22222222222222,43.69382505632904,370,5930,9785],[423,525,252,49.73469673182733,36.41666666666667,43.751366966554755,370,5955,9859],[457,520,223,49.79687874969223,37.388888888888886,43.79256488535964,370,5962,9943],[409,567,224,49.75556196748609,36.30555555555556,43.772023989260006,370,5995,9996],[436,542,222,49.769696114316815,36.27777777777778,43.82690918400657,370,6039,10041],[432,533,235,49.760462460844195,35.888888888888886,43.81998222185243,370,6057,10121],[398,562,240,49.61084371768889,33.5,43.78296841263944,370,6061,10159],[395,574,231,49.50809174448545,34.30555555555556,43.711840896409264,394,6060,10219],[418,528,254,49.572228950844796,35.388888888888886,43.68687320254323,394,6077,10275],[420,526,254,49.6199688797903,34.36111111111111,43.71853255831535,394,6095,10310],[436,531,233,49.704751282914394,34.583333333333336,43.7704374404791,394,6113,10345],[432,521,247,49.689004221504945,35,43.73968209103343,394,6115,10398],[419,521,260,49.763467400416786,35.66666666666667,43.771504209939145,394,6155,10466],[430,510,260,49.72027805627733,35.30555555555556,43.72435342705817,394,6174,10492],[414,506,280,49.7971438429347,34.77777777777778,43.74045405303839,394,6184,10534],[410,548,242,49.733803663282025,34.80555555555556,43.72142927511687,394,6176,10603],[432,519,249,49.83955417213532,35.25,43.72702276650084,394,6202,10668],[414,529,257,49.874735171039944,34.75,43.793251975552195,410,6220,10730],[400,527,273,49.8278144696932,34.97222222222222,43.8218648286463,410,6246,10776],[426,545,229,49.7884196426029,34.72222222222222,43.80060467236687,410,6275,10832],[415,543,242,49.70661103281893,34.61111111111111,43.77212375165998,410,6298,10896],[392,564,244,49.65886948475016,33.666666666666664,43.77686316162087,410,6303,10981],[406,534,260,49.603822930167574,33.77777777777778,43.78647803098969,410,6327,11067],[416,544,240,49.534855478672775,34.13888888888889,43.684522298146106,410,6306,11150],[417,531,252,49.581876813136525,34.27777777777778,43.688630990814964,410,6320,11205],[424,530,246,49.607568306027446,33.88888888888889,43.699732417058456,410,6324,11290],[413,533,254,49.581085152576996,34.55555555555556,43.69764287372116,410,6321,11336],[445,501,254,49.57452087344965,34.91666666666667,43.67785786138229,429,6317,11370],[417,536,247,49.57352111052538,34.63888888888889,43.64806764228388,429,6304,11408],[399,551,250,49.4940740631334,33.361111111111114,43.63839738054259,429,6279,11480],[413,543,244,49.52043963802717,34.11111111111111,43.61479418295205,429,6266,11535],[422,532,246,49.43488213081002,33.05555555555556,43.576273356762584,429,6272,11594],[426,537,237,49.4020228332968,33.80555555555556,43.51507133309126,429,6250,11653],[421,534,245,49.434656193968166,34.72222222222222,43.51734304857764,429,6211,11708],[431,505,264,49.51820692032261,35.27777777777778,43.55099519841083,429,6205,11762],[416,537,247,49.55182821232609,34.86111111111111,43.56731721486219,429,6185,11817],[404,536,260,49.60083249562039,33.94444444444444,43.572826765621066,429,6186,11907],[421,532,247,49.61029880697026,34.94444444444444,43.596273997100276,448,6198,11967],[423,523,254,49.69044594536153,34.80555555555556,43.6690542002412,448,6203,12034],[399,528,273,49.55666085092781,33.19444444444444,43.61693849042827,448,6176,12140],[418,535,247,49.5708706913134,35.388888888888886,43.595830773704876,448,6163,12172],[399,548,253,49.605491222170265,34.63888888888889,43.63132524377904,448,6151,12235],[466,477,257,49.7087005021021,36.77777777777778,43.68570540150752,448,6131,12313],[410,530,260,49.74375784454036,35.22222222222222,43.694902681072634,448,6110,12385],[448,499,253,49.82112829907557,36.97222222222222,43.75045598815188,448,6111,12465],[422,505,273,49.87672706091004,36.25,43.763107924770715,448,6109,12544],[409,530,261,49.88515484556539,34.75,43.7867013062109,448,6085,12629],[422,565,213,49.82755903900974,35.583333333333336,43.79586121220391,468,6074,12699],[446,498,256,49.88252826167942,35.80555555555556,43.777398732064,468,6087,12758],[414,531,255,49.871793511741615,35.25,43.848757480976595,468,6080,12821],[422,538,240,49.84630538144873,33.666666666666664,43.87061429253575,468,6076,12889],[420,522,258,49.80476574958053,34.27777777777778,43.881859171976856,468,6047,12943],[436,495,269,49.794206174053706,34.36111111111111,43.84647852560776,468,6036,13008],[413,527,260,49.82203243397253,34.583333333333336,43.8459649246304,468,6069,13075],[426,511,263,49.76386047265617,33.38888888888889,43.82523204995494,468,6058,13124],[380,562,258,49.585592168442716,31.972222222222225,43.741240110733855,468,6033,13155],[382,564,254,49.45215772850466,31.833333333333336,43.675051818875744,468,6032,13210],[423,522,255,49.447737387338144,33.05555555555556,43.67009012467651,493,6021,13272],[386,558,256,49.49825765513725,32.77777777777778,43.670366199980776,493,6026,13343],[414,539,247,49.55562005076253,34.13888888888889,43.625655966213756,493,6042,13428],[385,554,261,49.52679254788717,32.47222222222222,43.607775629429234,493,6020,13496],[415,529,256,49.65599176532816,33.97222222222222,43.70081480455208,493,6037,13546],[407,541,252,49.718116088225564,34.47222222222222,43.7386717056309,493,6012,13612],[402,532,266,49.76675066764051,34.61111111111111,43.739859193729814,493,6032,13681],[431,494,275,49.851946417682676,34.44444444444444,43.7813161415055,493,6015,13717],[423,502,275,49.952696520558156,36,43.77956748661655,493,6007,13774],[421,505,274,50.02943293666608,35.638888888888886,43.799929417834164,493,6011,13854],[409,530,261,49.983742801718975,34.88888888888889,43.7745886008387,509,6001,13904],[409,539,252,49.94264425876804,33.75,43.78686103663865,509,5996,13963],[439,519,242,49.903971791221394,35.11111111111111,43.77814030374497,509,5983,14018],[386,563,251,49.77829478347908,33.58333333333333,43.727133031149336,509,5981,14054],[421,545,234,49.727547232340896,34.72222222222222,43.701467894364114,509,5999,14102],[394,564,242,49.664663619240166,33.33333333333333,43.70597956409797,509,6005,14152],[417,538,245,49.6974833149887,35.41666666666667,43.6956184615603,509,5996,14173],[405,534,261,49.63847097823173,32.83333333333333,43.68446271010403,509,6013,14203],[364,536,300,49.54496965974708,31.11111111111111,43.6373713856746,509,5997,14244],[381,558,261,49.5041172517256,32.75,43.58391960834722,509,5994,14325],[403,517,280,49.581270650678626,34.625,43.680148301015635,528,5979,14420],[425,506,269,49.560807161160945,33.625,43.72745281175111,528,5989,14494],[399,553,248,49.5502873969665,33.416666666666664,43.797171590609054,528,5978,14566],[431,505,264,49.662177068552346,35.583333333333336,43.90639711230443,528,5967,14594],[410,546,244,49.60327835324927,32.875,43.936711257723324,528,5967,14617],[431,511,258,49.66977101395007,33.958333333333336,43.98543091981948,528,5955,14645],[400,545,255,49.59088293530059,32.83333333333333,43.99620618144882,528,5957,14669],[393,556,251,49.53957606553163,33,44.04965493152586,528,5953,14700],[408,536,256,49.564443264292514,33.33333333333333,44.08282337638893,528,5946,14755],[409,549,242,49.522785261323754,33.416666666666664,44.10958580937179,528,5932,14783],[384,540,276,49.503769660944336,31.791666666666668,44.11893496062424,547,5916,14809],[364,569,267,49.472974788225336,32.083333333333336,44.14755807893543,547,5910,14856],[399,537,264,49.45643054128925,32.083333333333336,44.19500102597324,547,5892,14882],[383,543,274,49.425272824015956,32.208333333333336,44.16955742794146,547,5884,14892],[417,535,248,49.45920973211578,33.541666666666664,44.226012002567884,547,5907,14908],[375,565,260,49.384750464464844,30.625000000000004,44.24657734301261,547,5878,14936],[386,536,278,49.42038254032508,31.541666666666668,44.289697231267944,547,5880,14963],[349,564,287,49.30919966266653,30.166666666666668,44.27420641175554,547,5867,14984],[381,555,264,49.25718460834966,30.666666666666664,44.29011151238852,547,5868,15018],[357,537,306,49.25082466637587,30.541666666666668,44.29037150636336,547,5867,15051],[404,525,271,49.28811147815589,32.875,44.28275242252046,569,5869,15094],[384,541,275,49.306256489982246,31.583333333333336,44.283433132235686,569,5872,15144],[401,528,271,49.316758427992134,33.125,44.30182411111609,569,5873,15187],[390,516,294,49.40978380165699,33.541666666666664,44.320029776018934,569,5883,15206],[393,565,242,49.40258821126029,32,44.30720487983969,569,5878,15244],[379,543,278,49.42210479688184,31.041666666666668,44.32338237155874,569,5857,15287],[390,549,261,49.37254043495189,31.833333333333336,44.30058589055534,569,5864,15319],[379,572,249,49.3253934256811,31.583333333333336,44.307901610413936,569,5853,15331],[419,533,248,49.35145513036761,33.25,44.33249412166865,569,5846,15357],[369,563,268,49.32431429054761,30.916666666666664,44.332200591660154,569,5851,15402],[372,551,277,49.33437914810472,31,44.42493435836301,588,5849,15417],[390,534,276,49.31573841696119,32.5,44.50798020279383,588,5863,15443],[399,544,257,49.32262894430909,33.25,44.599198747073444,588,5840,15465],[409,546,245,49.37122156280254,34.08333333333333,44.69016446781163,588,5840,15477],[378,574,248,49.34823343848315,31.5,44.77597098251163,588,5860,15477],[361,557,282,49.306577697442656,30.083333333333336,44.86349818813983,588,5866,15477],[384,552,264,49.307441082352085,32,44.95699912743089,588,5859,15477],[374,544,282,49.30754206313539,31.166666666666664,45.017189864320954,588,5887,15477],[381,555,264,49.27804829878939,31.75,45.07081777523897,588,5894,15477],[378,550,272,49.21999403559104,31.5,45.12913294603859,588,5880,15477],[376,548,276,49.24871744678193,31.333333333333336,45.194645847956494,614,5890,15477],[368,527,305,49.2332359663263,30.666666666666664,45.24312228590553,614,5901,15477],[371,542,287,49.278113004307095,30.916666666666664,45.36135675344074,614,5917,15477],[365,542,293,49.27935987924943,30.416666666666664,45.419063091844016,614,5913,15477],[369,573,258,49.283320337529716,30.75,45.46209750441134,614,5918,15477],[347,588,265,49.24419062581428,28.916666666666668,45.508781486595794,614,5908,15477],[365,566,269,49.24871129103603,30.416666666666664,45.583226382071075,614,5897,15477],[372,548,280,49.32096363637339,31,45.69249296650802,614,5908,15477],[381,560,259,49.31959579408376,31.75,45.78193982069548,614,5891,15477],[388,540,272,49.31647071251062,32.33333333333333,45.83508639789344,614,5888,15477],[365,563,272,49.29056897079671,30.416666666666664,45.85585175263273,636,5846,15477]],[[431,529,240,51.896234735447685,35.91666666666667,49.732924538734345,0,5054,0],[427,540,233,51.216429289945204,35.583333333333336,49.676517714626385,0,5111,0],[422,549,229,50.59482161341625,35.16666666666667,49.62461069366722,0,5199,0],[381,584,235,49.93031588434296,31.75,49.53674847979378,0,5283,0],[388,589,223,49.36030394692885,32.33333333333333,49.476685176864635,0,5370,0],[354,614,232,48.70407963117455,29.5,49.35185980666068,0,5434,0],[381,613,206,48.165993260680594,31.75,49.26212094386084,0,5530,0],[381,613,206,47.69195379982613,31.75,49.1899935249836,0,5623,0],[399,579,222,47.305757495840055,33.25,49.13319797544918,0,5666,0],[368,613,219,46.893523562839526,30.666666666666664,49.05163881105328,29,5697,0],[387,614,199,46.01322458810035,31.11111111111111,48.47116138132604,29,5702,0],[362,621,217,45.309177657392055,30.527777777777775,47.934458925775516,29,5706,1],[364,599,237,44.82333878767932,31.333333333333336,47.4154134277231,29,5708,7],[390,582,228,44.488228097900425,31.722222222222225,46.97282206022542,29,5730,28],[395,592,213,44.16402578776455,32.083333333333336,46.53342671693172,29,5736,67],[382,600,218,44.01203362728946,31.555555555555554,46.175323678332134,29,5743,149],[392,607,201,43.80823128383344,32.25,45.79299181038809,29,5741,242],[360,618,222,43.59978728727905,30.944444444444446,45.423690455407225,29,5740,292],[367,629,204,43.51347129115676,31.444444444444446,45.10669558869601,29,5759,322],[386,620,194,43.37784029010161,31.305555555555554,44.75206645518259,43,5777,377],[361,617,222,43.31820406675199,30.88888888888889,44.3976315117196,43,5795,446],[343,638,219,43.301249596597636,30.916666666666664,44.09385131534502,43,5805,522],[355,642,203,43.28262768480876,30.63888888888889,43.80681033331201,43,5815,617],[332,660,208,43.142728838895046,29.138888888888886,43.473865857910965,43,5834,706],[354,633,213,42.98328122770152,29.555555555555557,43.18120585430261,43,5839,805],[365,622,213,42.90747422490309,29.97222222222222,42.88974173698029,43,5850,840],[353,641,206,42.81916737884135,29.02777777777778,42.59015858810877,43,5861,878],[342,643,215,42.86350465482856,29.916666666666668,42.43516990079836,43,5859,915],[364,630,206,42.849767287592464,30.083333333333336,42.204715103887175,43,5876,929],[380,618,202,42.99405117790749,31.38888888888889,42.07090477413349,57,5872,957],[376,631,193,43.03726568407044,29.61111111111111,41.86348141380014,57,5902,994],[399,604,197,43.19124039744543,32.47222222222222,41.730749182281855,57,5918,1035],[377,616,207,43.34607866972068,31.944444444444443,41.647818503502386,57,5906,1091],[372,632,196,43.46675183828212,32.77777777777778,41.517847099360374,57,5918,1143],[399,613,188,43.6832517065629,33.72222222222222,41.4620865333118,57,5944,1215],[362,632,206,43.77293048399471,32.083333333333336,41.3903716629125,57,5960,1257],[378,597,225,43.83056907716889,31.5,41.301522097517115,57,5985,1325],[360,628,212,43.943619963343835,33.13888888888889,41.264897031417085,57,6001,1360],[381,629,190,43.87429015846429,31.416666666666664,41.16446407359153,57,6025,1413],[390,620,190,43.969493012695544,32.97222222222223,41.122818675788544,77,6067,1458],[389,587,224,44.157533184104125,31.916666666666664,41.12486965753652,77,6080,1491],[402,613,185,44.35136717443128,33.19444444444444,41.13236642822955,77,6097,1538],[409,606,185,44.4381153446911,33.416666666666664,41.15376699106614,77,6104,1617],[411,584,205,44.49347402122771,33.05555555555556,41.117749970909344,77,6113,1673],[371,652,177,44.40514465700937,30.97222222222222,41.04720305991888,77,6130,1763],[398,601,201,44.51204112371155,32.361111111111114,41.03934935853189,77,6145,1839],[368,630,202,44.48864957024163,31.86111111111111,41.00145997031998,77,6176,1876],[393,604,203,44.50831045358655,32,40.981878947434325,77,6190,1907],[369,623,208,44.5212740781833,32.52777777777778,40.91778466965385,77,6198,1946],[389,602,209,44.70053691042667,34.08333333333333,40.944618279875925,91,6224,1983],[393,610,197,44.714482299949786,32.02777777777778,40.89348741996485,91,6242,2028],[402,602,196,44.851637130093444,33.361111111111114,40.93921505049773,91,6251,2064],[384,612,204,44.89302261180166,32.611111111111114,40.95105920689568,91,6260,2120],[394,620,186,44.888807219115435,32.666666666666664,40.915946311239644,91,6277,2173],[394,599,207,44.99721342608201,33.75,40.96215501993923,91,6274,2212],[415,596,189,45.01396610790577,32.88888888888889,40.928818973627976,91,6284,2244],[398,601,201,45.091867262876384,34.36111111111111,40.94499994187289,91,6305,2276],[415,574,211,45.24261026143817,34.5,41.044144960120605,91,6285,2306],[423,586,191,45.201952132168884,32.916666666666664,40.99756560677718,91,6281,2349],[374,611,215,45.25601800147112,32.72222222222222,41.01274442496555,103,6278,2407],[401,599,200,45.30052271166381,33.166666666666664,41.012462671601625,103,6256,2470],[411,588,201,45.35026556876766,32.55555555555556,41.043019585229885,103,6215,2504],[398,590,212,45.35936737201347,33.25,41.02932850320326,103,6189,2550],[402,593,205,45.34691521031268,32.94444444444444,41.032983167921145,103,6138,2609],[379,619,202,45.33587720808888,32.361111111111114,41.04536124112364,103,6096,2661],[392,597,211,45.34875622421325,33.08333333333333,41.064863579801425,103,6067,2705],[403,594,203,45.38801873018773,33.80555555555556,41.07466566035412,103,5998,2736],[383,596,221,45.332944783106676,32.52777777777778,41.04399373521085,103,5938,2785],[414,608,178,45.41267871073538,34.19444444444444,41.11575327486701,103,5860,2819],[370,618,212,45.37454727803935,32.69444444444444,41.14971980450796,112,5786,2853],[387,622,191,45.41094020584006,33.111111111111114,41.14503053812266,112,5703,2890],[391,605,204,45.373839390003326,32.77777777777778,41.11065007150805,112,5624,2915],[381,628,191,45.31506740325438,32.25,41.0971651217564,112,5524,2949],[410,605,185,45.39956593577017,33.63888888888889,41.12681113207908,112,5466,2977],[424,586,190,45.32009640905782,33.5,41.09953599835153,112,5379,3004],[407,581,212,45.3517162662412,33.02777777777778,41.08844619838201,112,5305,3022],[381,618,201,45.43633937892498,33.75,41.12625358658058,112,5231,3032],[383,611,206,45.39963542662782,32.916666666666664,41.19779858783796,112,5159,3041],[429,579,192,45.43472195542143,34.69444444444444,41.19964333009752,112,5091,3062],[397,608,195,45.52270116368802,33.58333333333333,41.26146844987186,128,5022,3102],[388,623,189,45.65194149150826,33.05555555555556,41.307243526599656,128,4978,3163],[422,589,189,45.682298530564616,32.80555555555556,41.31593821306743,128,4919,3209],[402,602,196,45.706628733926664,33.08333333333333,41.33470446930376,128,4870,3241],[375,630,195,45.6176257206556,31.5,41.30949832662161,128,4823,3260],[413,605,182,45.676513656924215,33.111111111111114,41.33538799034884,128,4758,3296],[412,607,181,45.69828004757472,33.02777777777778,41.322160710892994,128,4707,3341],[372,624,204,45.73142665077754,33.44444444444444,41.34593796457054,128,4652,3390],[358,659,183,45.640155976932384,31.63888888888889,41.33562029807495,128,4606,3429],[411,586,203,45.71974096112389,34.11111111111111,41.385137431015615,128,4567,3452],[380,622,198,45.675301206627346,32.361111111111114,41.38384720142271,135,4534,3495],[425,567,208,45.70869813574692,33.13888888888889,41.42621130442273,135,4494,3540],[418,573,209,45.83357483568919,35.333333333333336,41.45438379834806,135,4471,3582],[394,603,203,45.81415031141384,33.52777777777778,41.440062947190576,135,4444,3603],[384,621,195,45.76469500345492,31.222222222222225,41.45416184127128,135,4429,3621],[416,593,191,45.807951148611004,33.80555555555556,41.477346485709674,135,4423,3629],[372,639,189,45.73961021110366,32.05555555555556,41.50170348748012,135,4405,3643],[408,607,185,45.698677783157905,32.88888888888889,41.489440871022474,135,4380,3669],[415,594,191,45.654660128705686,32.58333333333333,41.46326598679499,135,4373,3684],[409,588,203,45.71988002406227,33.86111111111111,41.49287320381945,135,4364,3715],[397,591,212,45.70755216060437,32.75,41.54262270920562,147,4362,3751],[403,584,213,45.65523825262612,31.75,41.5447306988963,147,4377,3782],[419,584,197,45.77306748025033,33.55555555555556,41.6451277508699,147,4374,3821],[404,606,190,45.75692763251726,32.52777777777778,41.66986435284785,147,4387,3850],[395,628,177,45.756703278765656,32.416666666666664,41.70288764580199,147,4390,3872],[402,592,206,45.79803473185822,32.52777777777778,41.71565056661043,147,4398,3887],[390,592,218,45.8275392517373,33.166666666666664,41.71139957347182,147,4405,3909],[403,602,195,45.835179325979574,33.38888888888889,41.73397774495721,147,4401,3947],[406,624,170,45.853759813444455,34.166666666666664,41.79535710129326,147,4418,3992],[368,621,211,45.83950356540086,32.5,41.809407201352414,147,4428,4041],[397,587,216,45.72649728679093,32.138888888888886,41.7355862830515,159,4422,4106],[396,598,206,45.820016764191344,32.861111111111114,41.78849619383154,159,4449,4151],[419,600,181,45.823920453676,33.25,41.80838541361051,159,4476,4170],[393,605,202,45.79645695650008,32.416666666666664,41.799752941540426,159,4496,4199],[397,577,226,45.92437266614446,32.77777777777778,41.89242400559021,159,4508,4233],[402,587,211,45.90881361158937,31.916666666666664,41.84862861189775,159,4540,4262],[384,621,195,45.82789107184932,31.805555555555554,41.787197918369856,159,4569,4304],[375,618,207,45.761060807890885,31.5,41.73860031674017,159,4587,4373],[367,628,205,45.778525928642935,31.277777777777775,41.810005662576025,159,4601,4409],[400,592,208,45.8673465659245,33.80555555555556,41.834722926261705,159,4635,4437],[408,583,209,45.90981349032798,33.47222222222222,41.86939210795686,172,4665,4454],[387,598,215,45.9774323610457,33.47222222222222,41.85806815711637,172,4693,4485],[381,597,222,45.93212388958046,32.02777777777778,41.86379276952106,172,4719,4542],[388,596,216,45.932706043885496,32.666666666666664,41.90168759175667,172,4727,4614],[390,594,216,46.092445824456945,33.666666666666664,41.947040136039256,172,4741,4688],[364,599,237,46.091334629377265,31.694444444444443,41.96130826742424,172,4777,4751],[356,623,221,45.962469077769704,31.166666666666664,41.87493235581558,172,4783,4804],[382,602,216,45.96621859245286,32.416666666666664,41.8858826321149,172,4804,4841],[370,597,233,45.88454089720912,30.72222222222222,41.86690400854832,172,4816,4882],[375,597,228,45.85500733872184,32.5,41.78205650876702,172,4856,4910],[392,608,200,45.836245537797176,32.27777777777778,41.78750201373502,181,4888,4944],[374,619,207,45.71824028166535,30.694444444444446,41.72809680227318,181,4898,4979],[396,587,217,45.721416327445276,32.25,41.682707886219944,181,4927,5024],[386,602,212,45.782038766848174,32.611111111111114,41.694879208662066,181,4927,5071],[389,588,223,45.72709757560862,31.77777777777778,41.660253563329974,181,4940,5114],[351,613,236,45.68694511861802,30.75,41.64009446853901,181,4959,5178],[406,603,191,45.72640952752224,32.138888888888886,41.60715986030823,181,4963,5230],[375,595,230,45.63775206382974,31.444444444444446,41.52736803625647,181,4964,5280],[361,602,237,45.63110310207529,31.13888888888889,41.463094482483854,181,4978,5330],[410,576,214,45.63722069667794,31.972222222222225,41.42671559645721,181,4993,5387],[406,581,213,45.75249253285055,33.19444444444444,41.43415018995444,192,5024,5452],[417,555,228,45.86183691584334,33.19444444444444,41.47687271874308,192,5038,5495],[403,565,232,45.93035777608055,32.25,41.50191358009634,192,5059,5545],[389,593,218,45.90987924636363,32.02777777777778,41.556323156665236,192,5082,5601],[374,573,253,45.8646340023487,31.305555555555554,41.57226880796493,192,5104,5645],[341,645,214,45.678054575110565,29.888888888888886,41.491832230864055,192,5161,5680],[353,600,247,45.69076120607335,30.916666666666664,41.509875101781,192,5176,5703],[382,583,235,45.71273190979117,30.805555555555557,41.53343237156034,192,5198,5730],[400,570,230,45.762844649127786,32.111111111111114,41.566782777333124,192,5227,5765],[366,614,220,45.705055808563,30.555555555555557,41.56277439994353,192,5253,5795],[388,582,230,45.73455068921463,31.86111111111111,41.591829145103375,204,5280,5817],[367,608,225,45.63656691150874,30.75,41.51866058415272,204,5308,5856],[385,567,248,45.6597023809478,31.36111111111111,41.48622365312755,204,5312,5923],[378,596,226,45.65144447737438,31.222222222222225,41.476073278072654,204,5347,5975],[399,580,221,45.70905414695659,32.55555555555556,41.46590291869728,204,5375,6022],[392,563,245,45.743405668010915,30.833333333333336,41.4814284823144,204,5411,6056],[372,595,233,45.85674160123763,31.88888888888889,41.511006290044236,204,5424,6089],[361,594,245,45.852925385743426,30.694444444444446,41.50776504631009,204,5434,6138],[372,600,228,45.84215254986603,31.916666666666664,41.5195718495242,204,5482,6192],[380,568,252,45.890011786508964,31.444444444444446,41.5527977861116,204,5501,6243],[395,600,205,46.02754883177197,32.25,41.62618796321749,214,5530,6279],[393,583,224,46.038577384662716,33.111111111111114,41.64808940036522,214,5549,6311],[376,589,235,45.97201713312272,31.38888888888889,41.607756952506634,214,5552,6352],[385,600,215,45.98791727730491,32.94444444444444,41.5643365724359,214,5590,6389],[386,588,226,45.92806143011119,31.63888888888889,41.60447291358847,214,5573,6431],[382,595,223,45.99023234683825,31.916666666666664,41.65817617416857,214,5579,6473],[380,592,228,46.01591506964261,31.88888888888889,41.672634614857024,214,5607,6527],[358,616,226,45.84730862836437,28.805555555555557,41.585390118472596,214,5605,6558],[340,633,227,45.6799671731516,28.72222222222222,41.48931318175475,214,5596,6599],[340,637,223,45.643428518074906,29.777777777777775,41.44846715870269,214,5608,6633],[371,596,233,45.68497711649721,31.694444444444443,41.45076377797128,226,5592,6691],[391,578,231,45.69526269625839,31.13888888888889,41.46420689615828,226,5598,6756],[354,605,241,45.70024716445817,30.083333333333336,41.458790786778025,226,5605,6814],[354,590,256,45.66739118736501,30.666666666666664,41.388809613380836,226,5625,6882],[352,597,251,45.621978002941,30.138888888888886,41.39333812270564,226,5645,6935],[369,595,236,45.61628105052155,31,41.38367260426801,226,5643,6984],[336,629,235,45.59099406470264,30.277777777777775,41.342031048967776,226,5672,7018],[362,600,238,45.60909389895591,29.61111111111111,41.394897148070825,226,5699,7048],[367,582,251,45.57316899335758,30.388888888888886,41.35400384548009,226,5717,7091],[338,600,262,45.55780188980041,28.388888888888893,41.367134926885214,226,5718,7120],[338,615,247,45.594751507998986,29.833333333333336,41.36203412428854,237,5724,7158],[353,573,274,45.627235820637395,29.833333333333336,41.3326772477484,237,5729,7185],[373,559,268,45.745864597077144,30.194444444444446,41.41008521142186,237,5740,7210],[383,568,249,45.826760980412146,30.36111111111111,41.4713322323843,237,5761,7249],[374,567,259,45.85823863135848,30.805555555555557,41.483748794471865,237,5757,7310],[370,564,266,45.91438996441866,31.555555555555554,41.53022896910026,237,5801,7363],[385,551,264,45.85934850965655,31.11111111111111,41.49376500922397,237,5818,7386],[368,547,285,45.96490735466409,30.583333333333336,41.528599954769334,237,5824,7416],[352,601,247,45.88487815789867,30.166666666666668,41.526268306203534,237,5821,7474],[362,590,248,45.920148372061156,30.47222222222222,41.50175749283453,237,5841,7515],[355,583,262,45.87406741392024,29.61111111111111,41.533710994485666,246,5865,7543],[339,573,288,45.83701683836885,30.416666666666664,41.56707178980423,246,5868,7571],[369,591,240,45.77707420246054,30.333333333333336,41.52752488406372,246,5882,7608],[367,581,252,45.76837482852374,30.833333333333336,41.518502982909546,246,5885,7658],[344,605,251,45.66812527443163,28.638888888888893,41.50776412835999,246,5904,7731],[342,585,273,45.64619388298809,28.97222222222222,41.532749720553284,246,5919,7798],[370,577,253,45.638059040981034,29.75,41.472913098106154,246,5910,7846],[372,554,274,45.69411406246155,29.888888888888886,41.47545397530265,246,5918,7892],[362,581,257,45.71135833636154,29.5,41.479440370723935,246,5914,7950],[342,590,268,45.62670404818283,28.749999999999996,41.483569474427476,246,5919,7988],[378,547,275,45.57098519649619,29.75,41.43562792777894,256,5902,8012],[368,577,255,45.53546082401239,29.583333333333332,41.383432005138076,256,5886,8050],[344,595,261,45.484029888118364,28.749999999999996,41.387687883540465,256,5849,8113],[352,581,267,45.49893455817563,29.22222222222222,41.365830208347695,256,5833,8151],[356,587,257,45.46625401122651,28.916666666666668,41.34670359072314,256,5821,8198],[371,574,255,45.52190396015043,29.333333333333332,41.33952451138826,256,5816,8249],[360,580,260,45.58570965157809,30.166666666666668,41.36377768673306,256,5795,8301],[363,562,275,45.58934889515787,30.277777777777775,41.366388876231525,256,5790,8356],[350,599,251,45.56916011712921,29.888888888888886,41.35734064568456,256,5778,8413],[331,604,265,45.504963240610266,28.194444444444443,41.30163495250929,256,5773,8489],[366,581,253,45.48640984989414,29.805555555555557,41.30101803094192,267,5789,8541],[343,589,268,45.52034824923875,28.888888888888886,41.344781963906506,267,5798,8596],[328,597,275,45.360698532214286,27.861111111111107,41.269606914850996,267,5772,8670],[350,591,259,45.35680312269725,29.11111111111111,41.230492838363375,267,5773,8693],[327,604,269,45.360670379384594,28.77777777777778,41.23731195950272,267,5754,8737],[374,554,272,45.408158885759924,29.944444444444446,41.26263619303936,267,5743,8804],[334,597,269,45.37823815981235,28.555555555555557,41.226281508704865,267,5728,8870],[372,556,272,45.43531887623235,30.666666666666664,41.246557848514556,267,5731,8944],[348,566,286,45.52736417180667,29.97222222222222,41.26201255900231,267,5714,9005],[333,593,274,45.46235937892683,27.805555555555557,41.239428793406944,267,5699,9063],[326,655,219,45.32919816410215,28.111111111111107,41.20252277317098,276,5689,9105],[354,582,264,45.34846025066077,29.388888888888886,41.14760313297777,276,5696,9155],[332,602,266,45.30925537431893,28.52777777777778,41.19700793993666,276,5672,9211],[361,592,247,45.388261236903396,28.27777777777778,41.24249952698646,276,5650,9260],[340,584,276,45.38087320469422,28.194444444444443,41.25568513198712,276,5637,9294],[386,543,271,45.491250067335955,30,41.25772832954933,276,5625,9327],[358,579,263,45.570726779086115,29.583333333333332,41.27419393213336,276,5649,9366],[375,565,260,45.61455968480541,29.416666666666668,41.29530665285581,276,5642,9388],[329,605,266,45.53659223716081,28.444444444444443,41.264547432931906,276,5641,9415],[360,568,272,45.59038033728932,29.583333333333332,41.293602928203015,276,5629,9465],[377,547,276,45.67094606406886,30.083333333333336,41.364512779232044,284,5631,9501],[364,571,265,45.7259211063251,30.36111111111111,41.417210073111775,284,5637,9559],[374,581,245,45.70883628536284,31.38888888888889,41.38398610768367,284,5664,9631],[341,586,273,45.615848828297395,28.583333333333332,41.38087042572515,284,5653,9676],[366,563,271,45.71618725666335,29.75,41.52108422850567,284,5664,9710],[354,568,278,45.65695751743746,29.86111111111111,41.5354242030001,284,5644,9744],[337,585,278,45.60128769959243,29.555555555555557,41.51504334490595,284,5658,9778],[352,561,287,45.56891534714099,28.749999999999996,41.52896368790574,284,5648,9806],[341,578,281,45.59678702208865,30.25,41.505200662864986,284,5639,9846],[353,554,293,45.58823715557693,30,41.481685675709166,284,5642,9893],[359,559,282,45.514711999789334,28.72222222222222,41.44191202354971,294,5637,9914],[358,574,268,45.54653615039557,28.999999999999996,41.47525187993368,294,5638,9930],[370,566,264,45.561667485249494,29.75,41.48190549003719,294,5639,9950],[331,595,274,45.45302957279091,28.416666666666668,41.43000068216555,294,5624,9966],[361,586,253,45.46817642201435,30.138888888888886,41.43902373819351,294,5644,9987],[340,604,256,45.409931945075805,28.77777777777778,41.442890318986365,294,5636,10012],[365,575,260,45.39486665115077,30.527777777777775,41.39940092084669,294,5631,10020],[349,568,283,45.39513437822157,28.444444444444443,41.40507242278122,294,5658,10037],[317,569,314,45.34892903007889,26.833333333333332,41.38621609154095,294,5646,10060],[346,568,286,45.32833123994432,28.72222222222222,41.3361343157299,294,5639,10105],[341,547,312,45.42541585362943,29.708333333333332,41.445975254612456,306,5622,10179],[358,554,288,45.374877398262306,28.041666666666664,41.47557792506432,306,5636,10229],[339,582,279,45.40853578297289,27.791666666666664,41.5741865654822,306,5618,10275],[355,555,290,45.48414263979194,29.375,41.67279519434857,306,5614,10296],[368,565,267,45.481246150070234,29.125,41.759301216160665,306,5607,10309],[373,551,276,45.54959189450314,29.125,41.81170300331866,306,5600,10323],[359,559,282,45.555891999257796,29.625,41.8507232368852,306,5612,10354],[346,583,271,45.54962334125548,29.25,41.93906080903209,306,5618,10377],[363,567,270,45.57928234912233,29.666666666666668,41.97115263533386,306,5599,10411],[363,580,257,45.547714800047494,29.583333333333332,42.0009057333543,306,5594,10436],[337,581,282,45.546801893177204,28.333333333333332,42.01887595545254,322,5580,10455],[329,588,283,45.62237539576549,29.5,42.099408986166324,322,5571,10483],[372,560,268,45.71856480835622,29.958333333333332,42.19570776701084,322,5565,10502],[346,573,281,45.72861206050633,29.375,42.18586785337061,322,5566,10508],[386,552,262,45.79553792139285,30.875000000000004,42.256875407047254,322,5593,10517],[351,588,261,45.7967738367139,28.749999999999996,42.32138889330167,322,5566,10532],[356,555,289,45.85962204877496,28.999999999999996,42.38281009884958,322,5571,10552],[323,589,288,45.76227597546344,27.875,42.379285460961434,322,5554,10565],[365,555,280,45.78658465901254,29.125,42.43259922764236,322,5564,10588],[326,557,317,45.82038886210185,28.708333333333336,42.46256034423887,322,5559,10612],[377,542,281,45.91371007292999,30.916666666666664,42.49213106507216,338,5572,10636],[346,568,286,45.924258152969266,28.833333333333332,42.50112416761396,338,5573,10667],[383,543,274,45.95835031458119,31.083333333333336,42.52992543685163,338,5577,10694],[372,535,293,46.10667152016952,31.541666666666668,42.57999050157454,338,5581,10706],[362,592,246,46.12389218857949,29.583333333333332,42.58670487644644,338,5599,10724],[347,576,277,46.130974428988345,28.625,42.61136879461742,338,5586,10748],[359,565,276,46.125772570603765,29.583333333333332,42.62156616845667,338,5592,10760],[335,606,259,46.09459158433366,28.875,42.65639242591675,338,5595,10763],[394,552,254,46.12266826422135,30.708333333333332,42.693443104777316,338,5597,10770],[337,587,276,46.08494169941163,28.666666666666668,42.701541515800535,338,5601,10776],[333,574,293,46.07276529431357,27.750000000000004,42.79480973420508,353,5601,10790],[350,558,292,46.06987219658739,29.166666666666668,42.888900274575924,353,5620,10815],[355,573,272,46.06191721334605,29.583333333333332,42.98395932479321,353,5615,10831],[372,563,265,46.133625295430626,31,43.08465907200338,353,5625,10841],[348,590,262,46.134596730948445,28.999999999999996,43.18203514402932,353,5635,10841],[339,565,296,46.094490451624864,28.249999999999996,43.269349648512595,353,5638,10841],[356,565,279,46.11945934131383,29.666666666666668,43.37192738980555,353,5619,10841],[354,562,284,46.132164053161,29.5,43.4371434510527,353,5651,10841],[355,569,276,46.11894572139371,29.583333333333332,43.50138293887951,353,5649,10841],[364,557,279,46.11182485616784,30.333333333333336,43.58491421129505,353,5652,10841],[363,555,282,46.17002032682669,30.25,43.675496001474684,377,5658,10841],[349,536,315,46.19717091806789,29.083333333333332,43.742955563913775,377,5652,10841],[355,552,293,46.2731094620098,29.583333333333332,43.8708328810557,377,5667,10841],[347,550,303,46.312346255769704,28.916666666666668,43.94741401358724,377,5672,10841],[353,582,265,46.33108410602879,29.416666666666668,43.99997292576867,377,5667,10841],[338,587,275,46.34056292826717,28.166666666666668,44.06684482426302,377,5652,10841],[356,568,276,46.36644344472645,29.666666666666668,44.156578605148084,377,5648,10841],[367,552,281,46.45444018653568,30.583333333333336,44.27692145215475,377,5656,10841],[373,561,266,46.48831718900018,31.083333333333336,44.38614021945626,377,5631,10841],[386,536,278,46.51141736460084,32.166666666666664,44.44757362809733,377,5641,10841],[369,555,276,46.569242859486764,30.75,44.50505996007469,400,5606,10841]],[[431,529,240,51.896234735447685,35.91666666666667,49.732924538734345,0,5054,0],[427,540,233,51.216429289945204,35.583333333333336,49.676517714626385,0,5111,0],[422,549,229,50.59482161341625,35.16666666666667,49.62461069366722,0,5199,0],[381,584,235,49.93031588434296,31.75,49.53674847979378,0,5283,0],[388,589,223,49.36030394692885,32.33333333333333,49.476685176864635,0,5370,0],[354,614,232,48.70407963117455,29.5,49.35185980666068,0,5434,0],[381,613,206,48.165993260680594,31.75,49.26212094386084,0,5530,0],[381,613,206,47.69195379982613,31.75,49.1899935249836,0,5623,0],[399,579,222,47.305757495840055,33.25,49.13319797544918,0,5666,0],[368,613,219,46.893523562839526,30.666666666666664,49.05163881105328,29,5697,0],[387,614,199,46.020054988100355,31.11111111111111,48.47185671465938,29,5702,0],[362,620,218,45.31778178390726,30.527777777777775,47.93690089727951,29,5706,1],[364,596,240,44.83337311774719,31.333333333333336,47.41890272510024,29,5708,7],[389,581,230,44.500355459645654,31.666666666666664,46.97653878000241,29,5730,27],[396,581,223,44.182517218827215,31.972222222222225,46.54036457051873,29,5736,65],[383,580,237,44.0703613867608,31.61111111111111,46.201104904625375,29,5743,144],[398,583,219,43.927798996867324,32.69444444444444,45.848859264325505,29,5741,231],[365,585,250,43.7843964839393,31.444444444444446,45.51500885765084,29,5740,282],[374,595,231,43.754043179952376,31.972222222222225,45.234925047951606,29,5759,311],[396,591,213,43.67387714371078,31.77777777777778,44.92260764539833,44,5777,367],[370,582,248,43.674797201548536,31.722222222222225,44.61259920828777,44,5795,440],[345,593,262,43.743628754212786,31.86111111111111,44.36806861761344,44,5805,527],[368,581,251,43.801109276960425,31.583333333333336,44.13963200248488,44,5815,637],[338,608,254,43.74428198225777,30.055555555555557,43.879763488840105,44,5834,736],[371,564,265,43.67594054046701,30.72222222222222,43.6611999355483,44,5839,848],[375,560,265,43.65620362384186,30.916666666666664,43.434105448219725,44,5850,888],[365,570,265,43.59493102237551,30,43.18000465234076,44,5861,924],[362,582,256,43.671747017551525,31.305555555555554,43.0755342144984,44,5859,963],[374,572,254,43.676222657869836,30.805555555555557,42.901606737560556,44,5876,977],[387,572,241,43.7796721159447,32.44444444444444,42.78331547614692,64,5872,1007],[391,580,229,43.88101795413543,30.72222222222222,42.61419432092171,64,5902,1047],[407,571,222,44.03808983551779,33.111111111111114,42.49904977956314,64,5918,1093],[384,578,238,44.166868262021026,32.75,42.413404835000215,64,5906,1165],[374,600,226,44.29087260006463,33.80555555555556,42.2976716521996,64,5918,1219],[397,587,216,44.46122851138048,34.13888888888889,42.23109301853213,64,5944,1293],[380,597,223,44.51443246058448,33.38888888888889,42.14103565738966,64,5960,1345],[398,549,253,44.5844189853823,32.80555555555556,42.056164263014644,64,5985,1432],[385,583,232,44.71337154307068,34.55555555555556,42.02522381939075,64,6001,1492],[396,595,209,44.63901562431199,32.63888888888889,41.92584748216714,64,6025,1585],[402,570,228,44.8027267626456,34.27777777777778,41.91980458386012,86,6067,1642],[403,533,264,45.01141271329719,33,41.93387012777302,86,6080,1697],[414,566,220,45.19182284417157,34.08333333333333,41.937040970054674,86,6097,1766],[417,564,219,45.27474717882852,34.05555555555556,41.953032196496395,86,6104,1853],[428,532,240,45.34436838713385,34.52777777777778,41.921575668354876,86,6113,1914],[389,599,212,45.23522879725339,31.444444444444446,41.84025226789585,86,6130,2013],[405,560,235,45.34675549228857,32.63888888888889,41.84496816145993,86,6146,2117],[378,596,226,45.357225122058786,32.916666666666664,41.82772878419147,86,6177,2180],[402,575,223,45.3386130891253,32.69444444444444,41.794974389212236,86,6191,2227],[373,595,232,45.34561563175771,33,41.73523552397672,86,6199,2298],[387,581,232,45.43824589967505,33.75,41.7303128614181,105,6226,2347],[395,582,223,45.4546493224922,32.02777777777778,41.66307188594919,105,6244,2405],[408,564,228,45.63640342033217,34.11111111111111,41.71523280197974,105,6251,2447],[385,593,222,45.67562476060429,32.63888888888889,41.71733009727107,105,6260,2523],[390,601,209,45.69710568095148,32.44444444444444,41.684601945971195,105,6279,2584],[398,563,239,45.79056501052142,33.88888888888889,41.71352370417475,105,6277,2661],[408,572,220,45.78098263161229,32.55555555555556,41.662567299885,105,6289,2737],[393,573,234,45.86118703881094,33.77777777777778,41.67132349933261,105,6315,2783],[415,552,233,45.94817287491032,34,41.732037388427266,105,6298,2821],[409,572,219,45.88187949898419,32.416666666666664,41.664466279392464,105,6297,2879],[377,584,239,45.87993041067102,32.44444444444444,41.631426849564356,116,6299,2949],[403,568,229,45.93553246546673,33.33333333333333,41.622617745111896,116,6278,3040],[410,565,225,46.029754707644784,32.88888888888889,41.659507988921916,116,6248,3088],[398,559,243,46.058967935628615,33.44444444444444,41.64862209314441,116,6233,3153],[414,547,239,46.03542180303418,33.19444444444444,41.639418494942646,116,6194,3222],[378,592,230,46.05935203480322,33.08333333333333,41.65929701839553,116,6148,3282],[406,565,229,46.11352998445228,33.94444444444444,41.69510397852798,116,6123,3336],[405,575,220,46.196786183708596,34.44444444444444,41.73016992378145,116,6076,3381],[391,562,247,46.11579637099513,32.83333333333333,41.69131674797402,116,6017,3449],[413,569,218,46.1836233117129,34.44444444444444,41.75497600587477,116,5957,3507],[379,575,246,46.14317335252651,33.30555555555556,41.782014696695164,130,5892,3563],[392,596,212,46.18395204717991,33.30555555555556,41.767526371051005,130,5809,3605],[391,580,229,46.14680915936215,32.916666666666664,41.72484270069363,130,5745,3632],[396,590,214,46.13191376633311,33.13888888888889,41.715477237867034,130,5654,3673],[429,564,207,46.2236442251928,34.61111111111111,41.73124623334888,130,5593,3719],[427,566,207,46.23141959540798,34.19444444444444,41.740999095184385,130,5515,3761],[408,560,232,46.2835492548901,33.30555555555556,41.74758928093732,130,5452,3782],[398,587,215,46.43475500850627,34.583333333333336,41.82470597967174,130,5375,3801],[389,588,223,46.40172589304476,33.69444444444444,41.90112075869053,130,5314,3818],[446,551,203,46.448740789184306,35.583333333333336,41.91649203652048,130,5212,3849],[402,592,206,46.490250201962716,34.22222222222222,41.95902005414535,144,5152,3902],[407,585,208,46.59422353178261,34.30555555555556,42.00395227157035,144,5104,3978],[428,558,214,46.62432210270008,33.58333333333333,42.026866115515716,144,5027,4035],[411,562,227,46.68751425069065,33.88888888888889,42.0808995955072,144,4975,4072],[386,602,212,46.57104102602513,32.33333333333333,42.059933185770646,144,4938,4105],[441,568,191,46.59027799299011,34.08333333333333,42.07481998910918,144,4885,4164],[424,573,203,46.58849054832215,33.55555555555556,42.05882739101605,144,4823,4232],[389,579,232,46.656405950608544,34.44444444444444,42.10189394081661,144,4778,4299],[364,638,198,46.52670899271746,32.25,42.083140138264696,144,4723,4354],[417,552,231,46.59703362930448,34.66666666666667,42.128512253478206,144,4680,4401],[388,593,219,46.527288211919206,33.02777777777778,42.1188896054909,159,4636,4459],[431,542,227,46.605838349697585,34.166666666666664,42.15154071274829,159,4607,4523],[427,541,232,46.81131966338398,36.361111111111114,42.2065437563554,159,4570,4578],[407,580,213,46.801585272575814,34.27777777777778,42.18848231759276,159,4540,4615],[399,594,207,46.7399918005995,32.27777777777778,42.18261981074652,159,4523,4657],[427,570,203,46.789555207093244,34.583333333333336,42.200231230513424,159,4505,4681],[374,619,207,46.69687791430233,32.47222222222222,42.206873669314575,159,4489,4700],[419,582,199,46.616957319866906,33.47222222222222,42.165812415610596,159,4474,4737],[418,566,216,46.587918480027206,32.88888888888889,42.13942805444421,159,4467,4777],[411,577,212,46.59095471057675,34.05555555555556,42.126392297926785,159,4460,4842],[398,575,227,46.55737959487091,32.52777777777778,42.15478995669005,171,4446,4912],[395,564,241,46.51281016868135,31.86111111111111,42.15300255980739,171,4458,4959],[410,572,218,46.59176554734065,33.361111111111114,42.229232828773256,171,4458,5033],[408,579,213,46.604491931904754,32.58333333333333,42.26768809792597,171,4468,5071],[394,602,204,46.57887477484824,32.22222222222222,42.29028435019883,171,4473,5097],[396,580,224,46.63313517272084,32.916666666666664,42.3037591366697,171,4482,5115],[388,585,227,46.69201196808617,33.69444444444444,42.30923511680764,171,4499,5146],[412,580,208,46.675456787448915,33.75,42.32241263648416,171,4492,5199],[398,614,188,46.65335908828218,33.94444444444444,42.36138504555704,171,4510,5257],[364,604,232,46.610893272446795,32.416666666666664,42.345189296884016,171,4524,5318],[391,579,230,46.47236687791223,31.88888888888889,42.25525892816862,188,4510,5391],[391,599,210,46.53822012133298,32.30555555555556,42.27395886693908,188,4537,5452],[411,592,197,46.57632007307908,33.22222222222222,42.288354059972896,188,4564,5478],[400,576,224,46.59285763763772,32.63888888888889,42.27852352928639,188,4582,5509],[396,566,238,46.74245929404209,32.44444444444444,42.373599168374696,188,4597,5545],[413,551,236,46.739750089997635,31.833333333333336,42.326290649612666,188,4643,5573],[408,588,204,46.69912978798532,32.361111111111114,42.27462350117909,188,4668,5615],[379,595,226,46.68197421158529,31.944444444444443,42.24149850902306,188,4688,5687],[384,601,215,46.71084399944283,32.19444444444444,42.30087391494264,188,4688,5728],[402,573,225,46.790805410143385,34.25,42.31479595663927,188,4716,5763],[429,548,223,46.848347627785635,34.47222222222222,42.35301039567826,204,4744,5797],[389,584,227,46.95519286027511,34,42.356179155718706,204,4772,5850],[386,576,238,46.918297283338504,32.5,42.36170147457454,204,4798,5931],[399,570,231,46.95541347632492,33.166666666666664,42.41033897577008,204,4803,6018],[401,561,238,47.13805586907577,33.97222222222222,42.47026606426441,204,4823,6099],[375,571,254,47.13027997526882,32.083333333333336,42.49141913436303,204,4852,6164],[362,606,232,47.05912164140542,32.138888888888886,42.44917468779894,204,4870,6226],[395,569,236,47.03594627405932,33.27777777777778,42.44582882527183,204,4890,6277],[385,568,247,47.033018272277985,32.083333333333336,42.474991535126,204,4907,6329],[380,585,235,46.99076346709355,33.08333333333333,42.39248738410865,204,4941,6364],[405,572,223,46.98859389602075,33.13888888888889,42.41252680645406,214,4976,6402],[387,583,230,46.88744863860511,31.5,42.37670422735835,214,4992,6448],[402,556,242,46.92614824306527,33,42.36370886977349,214,5027,6515],[399,564,237,47.00048522999652,33.55555555555556,42.394200171486624,214,5036,6568],[396,547,257,46.95199879500934,32.5,42.370423953452665,214,5054,6611],[364,578,258,46.91882908058871,31.972222222222225,42.362697777208204,214,5077,6673],[402,568,230,46.934493192672605,32.33333333333333,42.340507455142095,214,5078,6723],[373,558,269,46.822822296783,31.722222222222225,42.25989812542243,214,5076,6784],[373,562,265,46.86081561153786,31.75,42.230852336701076,214,5092,6839],[407,551,242,46.83525942981768,32,42.19343972870954,214,5112,6896],[410,549,241,46.926343820453056,33.52777777777778,42.19575362686322,230,5159,6964],[406,547,247,46.98286051392003,32.83333333333333,42.21264468434176,230,5170,7014],[409,529,262,47.0440627502558,32.97222222222223,42.22675642269636,230,5184,7072],[394,564,242,47.04933391459692,32.52777777777778,42.282506657992705,230,5212,7144],[372,551,277,47.02632622968209,31.555555555555554,42.30971331474539,230,5232,7203],[337,610,253,46.88745012286446,30.11111111111111,42.25231559007106,230,5283,7254],[352,574,274,46.90920007966551,31.194444444444446,42.279436207270685,230,5297,7288],[389,552,259,46.88554773136034,31.277777777777775,42.28064103264345,230,5323,7330],[408,545,247,46.93680903556329,32.94444444444444,42.299858599997776,230,5366,7368],[379,578,243,46.86757387534381,31.5,42.287980407648654,230,5393,7392],[396,549,255,46.98515632690281,33.22222222222222,42.349038522626344,245,5428,7418],[378,577,245,46.95083838276196,31.75,42.31130137366875,245,5462,7461],[393,543,264,46.96960915014147,32.166666666666664,42.283017941952465,245,5466,7541],[389,570,241,46.98618960411738,32.27777777777778,42.29141868000668,245,5495,7605],[411,546,243,47.05963257266297,33.55555555555556,42.29156403201771,245,5511,7664],[396,531,273,47.063252685620455,31.88888888888889,42.29491753667829,245,5541,7714],[381,553,266,47.138399112139105,32.47222222222222,42.302504626023314,245,5552,7777],[364,568,268,47.12754984737872,31.277777777777775,42.30069626567202,245,5571,7844],[374,573,253,47.09242886576764,32.138888888888886,42.305822331487065,245,5613,7896],[386,556,258,47.06126195483886,31.694444444444443,42.296549651257486,245,5639,7962],[396,578,226,47.11698049530159,32.44444444444444,42.32220660267691,257,5671,8006],[401,554,245,47.14215661973861,33.02777777777778,42.34577900542664,257,5687,8050],[382,562,256,47.118313221724264,31.77777777777778,42.32526968905492,257,5692,8116],[390,576,234,47.15623205114457,33.361111111111114,42.293181326277185,257,5734,8150],[385,579,236,47.03109123392159,31.277777777777775,42.305120097759776,257,5713,8196],[392,565,243,47.1103715759065,32.72222222222222,42.35863435506883,257,5716,8240],[386,554,260,47.13907465351269,32.33333333333333,42.372723568420994,257,5736,8299],[367,581,252,46.98052128894107,29.638888888888886,42.2795927053829,257,5736,8339],[358,591,251,46.882172289256175,29.694444444444446,42.21097723591696,257,5723,8385],[357,606,237,46.86602784472288,30.944444444444446,42.1773940247512,257,5737,8421],[381,560,259,46.92299999683147,32.44444444444444,42.19254628684823,272,5727,8483],[389,558,253,46.93487250595502,31.77777777777778,42.213304056106644,272,5738,8547],[362,570,268,46.941975854339425,30.833333333333336,42.2091909061434,272,5744,8602],[362,549,289,46.91684564248616,31.25,42.15237928151309,272,5765,8665],[361,556,283,46.8902009734119,30.72222222222222,42.16683799250932,272,5783,8720],[379,559,262,46.895960460006485,31.583333333333336,42.164348570850336,272,5779,8774],[349,583,268,46.93083000710383,31.305555555555554,42.15878784275849,272,5812,8812],[372,560,268,46.984759187660636,30.5,42.22887545445749,272,5841,8845],[387,534,279,46.976196884076735,31.583333333333336,42.20648922765479,272,5859,8899],[355,562,283,46.926534939690264,29.666666666666668,42.21466934774722,272,5860,8935],[347,573,280,46.885305592873166,30.583333333333336,42.17120563950828,286,5866,8988],[367,536,297,46.87882158886153,30.555555555555557,42.125861540120056,286,5888,9020],[380,533,287,46.98187187941238,30.61111111111111,42.19676460120195,286,5889,9045],[387,547,266,47.02374395739417,30.86111111111111,42.23282752691682,286,5902,9088],[377,550,273,47.034302010053665,31.166666666666664,42.2285672463846,286,5901,9145],[374,536,290,47.074542212296315,31.722222222222225,42.26034246296562,286,5930,9200],[391,513,296,47.0407775109002,31.555555555555554,42.22803815940563,286,5948,9222],[378,502,320,47.15897694843282,31.055555555555554,42.26594492265584,286,5948,9254],[360,563,277,47.07837032804624,30.944444444444446,42.25074434320507,286,5945,9314],[379,550,271,47.09273796003063,30.97222222222222,42.2117991735987,286,5956,9370],[360,553,287,47.104343995978645,30.416666666666664,42.26325924083149,297,5976,9419],[347,546,307,47.07956173196258,31,42.30043645991183,297,5997,9454],[379,564,257,47.02563617636045,30.97222222222222,42.26488132695234,297,6013,9498],[371,572,257,46.9875256546531,31.194444444444446,42.25297211939736,297,6033,9562],[362,569,269,46.94060279272582,30.083333333333336,42.26106165180812,297,6048,9649],[356,548,296,46.9242114885507,30.11111111111111,42.28729625618913,297,6065,9732],[381,554,265,46.90629622468525,30.555555555555557,42.221528012315694,297,6058,9798],[371,532,297,46.92659514636296,30.277777777777775,42.211786014403486,297,6082,9850],[367,562,271,46.98353758775306,30,42.239101536795765,297,6087,9921],[354,559,287,46.91726729555424,30.138888888888886,42.24420514661686,297,6083,9963],[392,513,295,46.86257812359586,30.694444444444446,42.19897783510153,308,6059,9987],[371,548,281,46.827809841477944,30.416666666666664,42.15973821288475,308,6045,10021],[349,563,288,46.80333794674544,29.416666666666668,42.18572055725054,308,6013,10081],[364,557,279,46.79745341064664,29.944444444444446,42.16449326895372,308,6004,10113],[376,548,276,46.79276640366761,29.888888888888886,42.17372546538971,308,6004,10163],[384,546,270,46.800519119577125,30.138888888888886,42.14994046098727,308,5977,10221],[382,535,283,46.87644532508993,31.61111111111111,42.182812767274996,308,5952,10274],[375,521,304,46.91778651820832,31.555555555555554,42.20329010037902,308,5951,10336],[367,549,284,46.92976793452859,31.36111111111111,42.21692054818015,308,5947,10407],[350,554,296,46.91843342097354,29.388888888888886,42.20230316114194,308,5945,10493],[375,524,301,46.90266279528237,30.805555555555557,42.22017518277209,322,5959,10553],[353,554,293,46.95448366790229,29.833333333333336,42.28886507767566,322,5964,10615],[332,549,319,46.82546347956091,28.055555555555557,42.244875896611795,322,5932,10697],[357,544,299,46.8015791511418,29.61111111111111,42.21472061799595,322,5931,10720],[328,567,305,46.753213521880426,28.999999999999996,42.21328439823639,322,5912,10767],[386,504,310,46.79891221342881,30.63888888888889,42.24675947575784,322,5883,10836],[336,545,319,46.790018580153244,29.22222222222222,42.22378988873852,322,5873,10911],[385,502,313,46.88345046264513,31.5,42.27622041129712,322,5881,10994],[360,508,332,46.97238646569232,30.666666666666664,42.302089937005356,322,5870,11067],[340,540,320,46.95143126669981,28.583333333333332,42.31360871734558,322,5852,11136],[333,596,271,46.85357907004004,29.02777777777778,42.30886775261186,336,5842,11186],[374,521,305,46.84029969085377,30.055555555555557,42.24013887431565,336,5842,11241],[344,541,315,46.79991774696733,28.999999999999996,42.29130748980234,336,5821,11300],[366,545,289,46.81712945184629,28.305555555555557,42.31300894841179,336,5818,11351],[355,541,304,46.75714780789504,28.77777777777778,42.29521303334028,336,5806,11403],[384,506,310,46.86285099752995,30.083333333333336,42.29788461312382,336,5797,11449],[353,568,279,46.837670648193715,29.61111111111111,42.265909474832256,336,5818,11506],[376,553,271,46.82458520966311,29.305555555555557,42.2533911695013,336,5799,11531],[336,576,288,46.7276379757046,28.888888888888886,42.195913457379866,336,5793,11559],[364,554,282,46.71119703732125,29.666666666666668,42.1706199888566,336,5802,11610],[390,526,284,46.73682750789337,30.138888888888886,42.1885933202395,346,5794,11666],[355,574,271,46.785522888406746,30.166666666666668,42.22577896638642,346,5789,11736],[387,549,264,46.81649018620132,31.472222222222225,42.19791892304091,346,5803,11821],[348,558,294,46.74563304138633,29.416666666666668,42.18306629810139,346,5786,11875],[373,532,295,46.816074990337995,30.333333333333336,42.284991404488544,346,5797,11917],[357,543,300,46.812355898683265,30.333333333333336,42.309637648800994,346,5785,11961],[349,551,300,46.76422227597417,30.166666666666668,42.28213355258001,346,5798,12014],[362,523,315,46.76781458824073,29.36111111111111,42.303284521460334,346,5773,12048],[361,531,308,46.82369478002828,31.055555555555554,42.28713542737079,346,5768,12095],[363,521,316,46.84788266014427,30.666666666666664,42.28374473142167,346,5775,12146],[361,529,310,46.806648480136026,29.5,42.26257568913101,358,5765,12176],[353,557,290,46.82369853436763,29.333333333333332,42.299344160798626,358,5777,12219],[377,546,277,46.833543441663764,30.194444444444446,42.308515889916976,358,5772,12240],[334,571,295,46.67121776616975,28.833333333333332,42.231912962027835,358,5766,12258],[377,547,276,46.67889333990395,30.916666666666664,42.226950451268664,358,5782,12285],[342,581,277,46.58373310773058,29.27777777777778,42.21827039291313,358,5790,12319],[380,542,278,46.65407745685994,31.77777777777778,42.211932209774865,358,5788,12330],[357,544,299,46.629282173394834,29.47222222222222,42.20899530242406,358,5812,12361],[320,559,321,46.540230767703946,27.13888888888889,42.17007307750561,358,5814,12394],[352,549,299,46.5318745787093,29.777777777777775,42.12147984754831,358,5803,12458],[350,528,322,46.620121708775784,30.291666666666668,42.230731358435506,372,5781,12541],[371,521,308,46.605684869154636,28.749999999999996,42.28215262778758,372,5797,12604],[342,557,301,46.62350446143264,28.416666666666668,42.373154788045895,372,5774,12666],[363,520,317,46.680797097670094,30.25,42.459485624864705,372,5773,12696],[371,537,292,46.67498558498146,29.291666666666664,42.535873826778065,372,5777,12710],[378,516,306,46.72117338730848,30.041666666666668,42.57253595465408,372,5765,12723],[359,541,300,46.70144167653139,29.791666666666668,42.60243872376533,372,5783,12752],[353,554,293,46.72262608986299,29.75,42.6997941495249,372,5782,12778],[362,543,295,46.70516777730684,29.75,42.70544052000952,372,5769,12824],[358,569,273,46.65944599489267,29.5,42.73031232307296,372,5765,12850],[337,557,306,46.64077427825734,28.375,42.73818683326747,389,5741,12877],[326,584,290,46.65838551471554,29.208333333333332,42.787666982832775,389,5735,12908],[374,549,277,46.707317265253785,29.958333333333332,42.855318005196835,389,5725,12928],[344,561,295,46.678191765576,29.25,42.82346985639982,389,5716,12934],[387,545,268,46.740763942648734,31.083333333333336,42.887005334545094,389,5734,12945],[350,569,281,46.69893836665644,28.208333333333336,42.92344938784454,389,5717,12962],[355,553,292,46.76623159913654,29.125,42.97985988856297,389,5714,12985],[323,581,296,46.69131499110772,28.083333333333332,42.97885727568818,389,5704,12995],[363,550,287,46.71156210740544,28.875,43.0261410248003,389,5701,13008],[322,552,326,46.70450886663985,28.583333333333332,43.02605568131146,389,5702,13028],[377,541,282,46.7553592703225,30.958333333333332,43.02428947657133,405,5709,13050],[335,577,288,46.69885735212768,28.333333333333332,42.993895357903334,405,5712,13085],[376,544,280,46.733506128567605,30.75,43.0245580294934,405,5711,13126],[358,541,301,46.807238719613,30.666666666666664,43.03317396202646,405,5713,13138],[366,576,258,46.83406198467383,29.333333333333332,43.03475435284451,405,5727,13156],[344,568,288,46.833199329554645,28.458333333333336,43.04846597246285,405,5702,13183],[358,551,291,46.836753444928426,29.541666666666664,43.051363668172556,405,5711,13195],[337,592,271,46.79379524818079,28.666666666666668,43.06941448597644,405,5709,13200],[389,544,267,46.82004343045361,30.25,43.096746025220135,405,5705,13212],[336,577,287,46.78295269192931,28.208333333333336,43.097758030429745,405,5719,13229],[332,572,296,46.77691324691874,27.666666666666668,43.18898465883881,419,5715,13244],[348,544,308,46.77150507840111,28.999999999999996,43.27963697482339,419,5728,13270],[364,555,281,46.75834289669819,30.333333333333336,43.36717709638096,419,5717,13290],[376,542,282,46.84455368953155,31.333333333333336,43.475529931505946,419,5729,13303],[348,585,267,46.83505428560488,28.999999999999996,43.565674236665934,419,5748,13303],[339,554,307,46.81091483399235,28.249999999999996,43.659493805538254,419,5748,13303],[364,554,282,46.832399871842156,30.333333333333336,43.76163772864209,419,5738,13303],[358,559,283,46.83816610666395,29.833333333333336,43.82488316335147,419,5767,13303],[363,562,275,46.835377709366696,30.25,43.88660543424365,419,5762,13303],[368,552,280,46.8147590505199,30.666666666666664,43.96267393803919,419,5758,13303],[362,550,288,46.86430988438081,30.166666666666668,44.04750506900322,443,5768,13303],[348,540,312,46.87184459791793,28.999999999999996,44.104136313746004,443,5765,13303],[359,548,293,46.936323201038704,29.916666666666668,44.23029223824455,443,5785,13303],[349,557,294,46.95751018257651,29.083333333333332,44.29880335230487,443,5789,13303],[362,580,258,46.9946555389246,30.166666666666668,44.35823046369916,443,5796,13303],[341,586,273,46.99514926676483,28.416666666666668,44.42298640900049,443,5776,13303],[355,569,276,47.01375016304455,29.583333333333332,44.510836735453196,443,5765,13303],[373,541,286,47.11862298762185,31.083333333333336,44.63544979723148,443,5770,13303],[370,561,269,47.140105986232996,30.833333333333336,44.73573818629032,443,5750,13303],[381,542,277,47.14417701162192,31.75,44.79147871394836,443,5740,13303],[365,554,281,47.167069021646384,30.416666666666664,44.832781382064894,467,5700,13303]]],"late":[[49.31354157873673,31.554166666666678,44.92608691449149,67],[46.191197897315526,29.7,43.35523094187341,62],[46.882063764711326,29.709722222222222,43.7463555171182,62]],"saves":[{"version":4,"influence":true,"seed":20261224,"count":1200,"name":"同一座小镇","path":[["home","child","b1",null,[1],0],["home","child","b2",null,[1],0],["home","child","b3",null,[1],0],["home","child","b4",null,[1],0],["home","child","b5",null,[1],0],["home","child","b6",null,[1],0],["home","child","b7",null,[1],0],["home","child","b8",null,[1],0],["home","child","b9",null,[1],0],["home","child","b10",null,[1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["home","thread","th-home-study-1-start",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","thread","th-home-study-2-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["home","thread","th-home-study-3-00",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["library","thread","th-library-study-1-start",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","story","a01",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","story","a02",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","thread","th-library-adult-1-start",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","story","a03",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","thread","th-home-adult-1-start",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","story","a04",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["home","thread","th-home-adult-2-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","thread","th-home-adult-3-00",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","story","e01",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["home","thread","th-home-elder-1-start",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["home","thread","th-home-elder-2-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1],0],["library","game","library-0",null,[1,1],0],["library","practice","solo-library",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],1],["library","game","library-1",null,[1,1],0],["home","practice","solo-home",null,[1,1],1],["library","thread","th-library-elder-1-start",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["park","game","park-0",null,[1,1],0],["park","practice","solo-park",null,[1,1],1],["school","game","school-1",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],1],["park","game","park-1",null,[1,1],0],["library","practice","solo-library",null,[1,1],2],["school","game","school-0",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],2],["workshop","game","workshop-0",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["gym","game","gym-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],2],["gym","game","gym-1",null,[1,1],1],["park","practice","solo-park",null,[1,1],2],["home","game","home-0",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],2],["home","game","home-1",null,[1,1],2],["library","practice","solo-library",null,[1,1],0],["park","game","park-1",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],0],["school","game","school-0",null,[1,1],0],["home","practice","solo-home",null,[1,1],0],["workshop","game","workshop-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],0],["library","game","library-0",null,[1,1],0],["park","practice","solo-park",null,[1,1],0],["library","game","library-1",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],0],["park","game","park-0",null,[1,1],2],["library","practice","solo-library",null,[1,1],1],["school","game","school-1",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],1],["workshop","game","workshop-1",null,[1,1],0],["home","practice","solo-home",null,[1,1],1],["school","game","school-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],0],["park","practice","solo-park",null,[1,1],1],["gym","game","gym-0",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],1],["gym","game","gym-1",null,[1,1],0],["library","practice","solo-library",null,[1,1],2],["home","game","home-0",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],2],["home","thread","th-home-elder-3-00",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["park","game","park-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],2],["park","game","park-1",null,[1,1],0],["park","practice","solo-park",null,[1,1],2],["school","game","school-0",null,[1,1],0],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["gym","practice","solo-gym",null,[1],0],["home","practice","solo-home",null,[1],0],["school","practice","solo-school",null,[1],0],["park","practice","solo-park",null,[1],0],["workshop","practice","solo-workshop",null,[1],0],["library","practice","solo-library",null,[1],1],["gym","practice","solo-gym",null,[1],1],["home","practice","solo-home",null,[1],1],["school","practice","solo-school",null,[1],1],["park","practice","solo-park",null,[1],1],["workshop","practice","solo-workshop",null,[1],1],["library","practice","solo-library",null,[1],2],["gym","practice","solo-gym",null,[1],2],["home","practice","solo-home",null,[1],2],["school","practice","solo-school",null,[1],2],["park","practice","solo-park",null,[1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["home","story","e75",null,[1],0]],"at":null},{"version":4,"influence":true,"seed":20261224,"count":1200,"name":"同一座小镇","path":[["home","child","b1",null,[1],0],["home","child","b2",null,[1],0],["home","child","b3",null,[1],0],["home","child","b4",null,[1],0],["home","child","b5",null,[1],0],["home","child","b6",null,[1],0],["home","child","b7",null,[1],0],["home","child","b8",null,[1],0],["home","child","b9",null,[1],0],["home","child","b10",null,[1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["home","thread","th-home-study-1-start",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","thread","th-home-study-2-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["home","thread","th-home-study-3-00",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["library","thread","th-library-study-1-start",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","story","a01",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","story","a02",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","thread","th-library-adult-1-start",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","story","a03",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","thread","th-home-adult-1-start",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","story","a04",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["home","thread","th-home-adult-2-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","thread","th-home-adult-3-00",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","story","e01",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["home","thread","th-home-elder-1-start",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["home","thread","th-home-elder-2-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1],0],["library","game","library-0",null,[1,1],1],["library","practice","solo-library",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],1],["library","game","library-1",null,[1,1],1],["home","practice","solo-home",null,[1,1],1],["library","thread","th-library-elder-1-start",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["park","game","park-0",null,[1,1],1],["park","practice","solo-park",null,[1,1],1],["school","game","school-1",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],1],["park","game","park-1",null,[1,1],1],["library","practice","solo-library",null,[1,1],2],["school","game","school-0",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],2],["workshop","game","workshop-0",null,[1,1],1],["home","practice","solo-home",null,[1,1],2],["gym","game","gym-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],2],["gym","game","gym-1",null,[1,1],2],["park","practice","solo-park",null,[1,1],2],["home","game","home-0",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],2],["home","game","home-1",null,[1,1],0],["library","practice","solo-library",null,[1,1],0],["park","game","park-1",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],0],["school","game","school-0",null,[1,1],1],["home","practice","solo-home",null,[1,1],0],["workshop","game","workshop-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],0],["library","game","library-0",null,[1,1],1],["park","practice","solo-park",null,[1,1],0],["library","game","library-1",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],0],["park","game","park-0",null,[1,1],0],["library","practice","solo-library",null,[1,1],1],["school","game","school-1",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],1],["workshop","game","workshop-1",null,[1,1],1],["home","practice","solo-home",null,[1,1],1],["school","game","school-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],1],["park","practice","solo-park",null,[1,1],1],["gym","game","gym-0",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],1],["gym","game","gym-1",null,[1,1],1],["library","practice","solo-library",null,[1,1],2],["home","game","home-0",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],2],["home","thread","th-home-elder-3-00",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["park","game","park-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],2],["park","game","park-1",null,[1,1],1],["park","practice","solo-park",null,[1,1],2],["school","game","school-0",null,[1,1],1],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["gym","practice","solo-gym",null,[1],0],["home","practice","solo-home",null,[1],0],["school","practice","solo-school",null,[1],0],["park","practice","solo-park",null,[1],0],["workshop","practice","solo-workshop",null,[1],0],["library","practice","solo-library",null,[1],1],["gym","practice","solo-gym",null,[1],1],["home","practice","solo-home",null,[1],1],["school","practice","solo-school",null,[1],1],["park","practice","solo-park",null,[1],1],["workshop","practice","solo-workshop",null,[1],1],["library","practice","solo-library",null,[1],2],["gym","practice","solo-gym",null,[1],2],["home","practice","solo-home",null,[1],2],["school","practice","solo-school",null,[1],2],["park","practice","solo-park",null,[1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["home","story","e75",null,[1],0]],"at":null},{"version":4,"influence":true,"seed":20261224,"count":1200,"name":"同一座小镇","path":[["home","child","b1",null,[1],0],["home","child","b2",null,[1],0],["home","child","b3",null,[1],0],["home","child","b4",null,[1],0],["home","child","b5",null,[1],0],["home","child","b6",null,[1],0],["home","child","b7",null,[1],0],["home","child","b8",null,[1],0],["home","child","b9",null,[1],0],["home","child","b10",null,[1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["home","thread","th-home-study-1-start",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","thread","th-home-study-2-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["home","thread","th-home-study-3-00",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["library","thread","th-library-study-1-start",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","story","a01",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","story","a02",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","thread","th-library-adult-1-start",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","story","a03",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","thread","th-home-adult-1-start",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["park","story","a04",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["home","thread","th-home-adult-2-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","thread","th-home-adult-3-00",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","story","e01",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["home","thread","th-home-elder-1-start",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["home","thread","th-home-elder-2-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1],0],["library","game","library-0",null,[1,1],2],["library","practice","solo-library",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],1],["library","game","library-1",null,[1,1],2],["home","practice","solo-home",null,[1,1],1],["library","thread","th-library-elder-1-start",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["park","game","park-0",null,[1,1],2],["park","practice","solo-park",null,[1,1],1],["school","game","school-1",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],1],["park","game","park-1",null,[1,1],2],["library","practice","solo-library",null,[1,1],2],["school","game","school-0",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],2],["workshop","game","workshop-0",null,[1,1],2],["home","practice","solo-home",null,[1,1],2],["gym","game","gym-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],2],["gym","game","gym-1",null,[1,1],0],["park","practice","solo-park",null,[1,1],2],["home","game","home-0",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],2],["home","game","home-1",null,[1,1],1],["library","practice","solo-library",null,[1,1],0],["park","game","park-1",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],0],["school","game","school-0",null,[1,1],2],["home","practice","solo-home",null,[1,1],0],["workshop","game","workshop-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],0],["library","game","library-0",null,[1,1],2],["park","practice","solo-park",null,[1,1],0],["library","game","library-1",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],0],["park","game","park-0",null,[1,1],1],["library","practice","solo-library",null,[1,1],1],["school","game","school-1",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],1],["workshop","game","workshop-1",null,[1,1],2],["home","practice","solo-home",null,[1,1],1],["school","game","school-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],2],["park","practice","solo-park",null,[1,1],1],["gym","game","gym-0",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],1],["gym","game","gym-1",null,[1,1],2],["library","practice","solo-library",null,[1,1],2],["home","game","home-0",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],2],["home","thread","th-home-elder-3-00",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["park","game","park-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],2],["park","game","park-1",null,[1,1],2],["park","practice","solo-park",null,[1,1],2],["school","game","school-0",null,[1,1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["gym","practice","solo-gym",null,[1],0],["home","practice","solo-home",null,[1],0],["school","practice","solo-school",null,[1],0],["park","practice","solo-park",null,[1],0],["workshop","practice","solo-workshop",null,[1],0],["library","practice","solo-library",null,[1],1],["gym","practice","solo-gym",null,[1],1],["home","practice","solo-home",null,[1],1],["school","practice","solo-school",null,[1],1],["park","practice","solo-park",null,[1],1],["workshop","practice","solo-workshop",null,[1],1],["library","practice","solo-library",null,[1],2],["gym","practice","solo-gym",null,[1],2],["home","practice","solo-home",null,[1],2],["school","practice","solo-school",null,[1],2],["park","practice","solo-park",null,[1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["home","story","e75",null,[1],0]],"at":null}]},"off":{"series":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[1,0],[1,0],[0,0],[1,0],[0,0],[0,0],[3,0],[0,0],[1,0],[0,0],[1,0],[0,0],[0,0],[2,1],[0,0],[0,0],[0,0],[0,0],[1,0],[1,0],[2,0],[1,1],[2,1],[0,0],[0,0],[0,0],[0,0],[0,0],[3,1],[2,0],[1,0],[1,0],[0,0],[2,0],[1,0],[0,0],[0,0],[0,0],[1,1],[0,0],[1,0],[0,0],[0,0],[1,0],[2,2],[1,1],[0,0],[1,0],[0,0],[0,0],[0,0],[0,0],[0,0],[1,1],[0,0],[1,1],[1,0],[2,1],[0,0],[0,0],[0,0],[0,0],[1,0],[2,2],[2,0],[1,0],[0,0],[0,0],[1,0],[0,0],[1,1],[1,0],[0,0],[1,0],[3,2],[1,0],[1,0],[1,1],[0,0],[0,0],[2,1],[1,0],[2,0],[0,0],[2,1],[2,0],[2,1],[2,0],[2,2],[1,1],[1,0],[0,0],[1,1],[2,2],[3,1],[2,1],[2,0],[1,1],[1,1],[1,0],[0,0],[0,0],[0,0],[2,0],[3,2],[1,0],[3,1],[3,2],[4,1],[0,0],[0,0],[3,1],[2,0],[0,0],[2,1],[1,0],[0,0],[1,1],[3,1],[2,2],[0,0],[1,1],[0,0],[1,1],[1,1],[3,2],[5,2],[6,2],[4,2],[2,2],[1,0],[1,0],[2,1],[4,1],[2,1],[5,3],[3,1],[1,0],[4,4],[5,5],[3,3],[3,1],[1,1],[0,0],[1,0],[3,1],[2,1],[2,2],[3,1],[3,1],[0,0],[0,0],[1,1],[0,0],[4,1],[2,1],[4,3],[4,3],[0,0],[2,2],[2,1],[4,1],[1,1],[0,0],[3,2],[3,1],[3,1],[1,0],[2,2],[2,1],[0,0],[1,1],[2,1],[0,0],[0,0],[0,0],[1,1],[2,2],[1,1],[0,0],[2,2],[0,0],[3,3],[3,0],[3,2],[2,1],[1,0],[3,3],[0,0],[4,2],[11,6],[2,2],[1,1],[3,2],[2,2],[2,1],[3,3],[0,0],[0,0],[0,0],[2,2],[6,5],[4,2],[2,1],[3,2],[5,3],[4,3],[2,2],[3,3],[2,1],[2,2],[2,2],[0,0],[0,0],[2,1],[2,2],[2,2],[4,4],[5,4],[4,3],[1,0],[0,0],[2,2],[2,0],[4,2],[3,2],[3,3],[0,0],[2,1],[3,0],[2,1],[2,1],[4,4],[1,0],[0,0],[0,0],[3,1],[1,1],[2,2],[3,3],[2,2],[3,3],[3,1],[3,1],[1,1],[6,6],[0,0],[0,0],[0,0],[0,0]],"range":[0,3],"rows":[[[431,529,240,51.896234735447685,35.91666666666667,49.732924538734345,0,5054,0],[431,532,237,51.22912262327854,35.91666666666667,49.68104438129305,0,5111,0],[429,534,237,50.62611281341624,35.75,49.6369101603339,0,5199,0],[388,563,249,49.991517121676274,32.33333333333333,49.56389862379383,0,5283,0],[386,582,232,49.42078241860885,32.166666666666664,49.504832317984594,0,5370,0],[353,598,249,48.7667464917868,29.416666666666668,49.382687338291596,0,5434,0],[396,583,221,48.263886772443854,33,49.30728859152578,0,5530,0],[393,587,220,47.82421583064835,32.75,49.25199115302858,0,5623,0],[414,551,235,47.46795856419647,34.5,49.210928009841616,0,5666,0],[389,577,234,47.08762854572745,32.416666666666664,49.14106083379633,29,5697,0],[401,582,217,46.30182192101543,32.666666666666664,48.610057529147575,29,5702,0],[380,590,230,45.67306188669833,31.75,48.123934204371146,29,5706,1],[377,563,260,45.242515859762705,32.388888888888886,47.6536692202138,29,5708,7],[399,558,243,44.92672152314024,32.666666666666664,47.24080276134652,29,5730,29],[409,556,235,44.67360303607769,33.52777777777778,46.860375330527496,29,5736,69],[394,561,245,44.578249182290584,32.97222222222223,46.55516456072177,29,5743,156],[412,569,219,44.445934259259495,34.11111111111111,46.233915423781106,29,5741,252],[390,566,244,44.30812410447429,33.44444444444444,45.92325790052238,29,5740,302],[392,567,241,44.29526472399819,33.52777777777778,45.6731995412674,29,5759,332],[419,560,221,44.2271116520674,33.69444444444444,45.38833282397792,50,5777,387],[394,556,250,44.31004664772505,33.75,45.115692990232,50,5795,458],[377,574,249,44.34878956562375,33.69444444444444,44.859768559762436,50,5805,548],[397,560,243,44.414591192209755,33.916666666666664,44.63485031150435,50,5815,655],[367,592,241,44.41611791587942,32.388888888888886,44.404239470961684,50,5834,748],[396,556,248,44.385219034613655,33.111111111111114,44.20681219370219,50,5839,856],[407,542,251,44.36809250522525,33.77777777777778,43.982106635411235,50,5850,898],[392,567,241,44.36159882097552,32.55555555555556,43.76424818525053,50,5861,937],[376,580,244,44.419611621641124,33.25,43.65768477948367,50,5859,982],[407,552,241,44.42496797869914,33.55555555555556,43.488509366156975,50,5876,996],[411,562,227,44.49100527766396,33.916666666666664,43.36113243718945,76,5872,1026],[412,564,224,44.64595744290159,32.69444444444444,43.20762741224323,76,5902,1064],[427,540,233,44.89768138921282,35.16666666666667,43.12737668213908,76,5918,1109],[407,553,240,45.027323197518044,34.30555555555556,43.03950332871272,76,5906,1170],[404,575,221,45.181655989943586,35.55555555555556,42.93591594812046,76,5918,1224],[420,557,223,45.37325925941185,35.75,42.88286993412491,76,5944,1296],[387,583,230,45.40895860744093,34.05555555555556,42.79491856598253,76,5960,1346],[400,548,252,45.421200226692285,33.86111111111111,42.69049789198881,76,5985,1428],[407,563,230,45.53649205270389,35.86111111111111,42.65244803415944,76,6001,1474],[412,569,219,45.56033934745056,34.25,42.602535910119826,76,6025,1552],[406,571,223,45.679445568368926,35.27777777777778,42.58396299313071,96,6067,1603],[412,539,249,45.81719620282699,34.38888888888889,42.58270881180989,96,6080,1646],[425,563,212,45.96998167287187,34.88888888888889,42.58662645014883,96,6097,1698],[431,568,201,46.002085020970156,35.138888888888886,42.5938870682306,96,6104,1782],[438,528,234,46.07892669156077,35.61111111111111,42.573664035205205,96,6113,1842],[404,584,212,46.00332916234965,33.02777777777778,42.51125468219499,96,6130,1944],[410,574,216,46.11157510552329,34.02777777777778,42.52076850193073,96,6146,2029],[389,588,223,46.077655215854655,33.80555555555556,42.48455168199689,96,6177,2086],[417,551,232,46.10976886080833,34.27777777777778,42.47274915753278,96,6190,2129],[395,569,236,46.13159501877001,34.52777777777778,42.42736387666148,96,6199,2194],[416,542,242,46.243215980727584,35.36111111111111,42.43416887407711,120,6227,2240],[405,573,222,46.27412981740885,33.416666666666664,42.36627107395836,120,6245,2296],[424,545,231,46.5013201310665,35.638888888888886,42.4322336872121,120,6255,2340],[405,558,237,46.58994476336132,34.22222222222222,42.4505229347937,120,6264,2403],[404,579,217,46.589842549033676,34.27777777777778,42.40166135967117,120,6287,2457],[415,544,241,46.71736472662999,35.61111111111111,42.44177892247424,120,6287,2517],[417,567,216,46.64937392139145,33.72222222222222,42.36672501330839,120,6301,2567],[403,569,228,46.73843193990854,35.083333333333336,42.37830451690134,120,6330,2614],[423,545,232,46.82213454756487,35.083333333333336,42.43066572123427,120,6316,2649],[435,551,214,46.825712827715584,34.47222222222222,42.396341798718474,120,6323,2704],[394,575,231,46.88047702619625,34.47222222222222,42.39594617130642,135,6332,2776],[424,554,222,46.898843061979136,34.5,42.37172374416224,135,6327,2862],[432,540,228,46.95794901765085,34.55555555555556,42.3863881794648,135,6308,2901],[424,543,233,46.97954139072757,35.16666666666667,42.36021130549579,135,6298,2959],[427,538,235,47.06282020053396,35.333333333333336,42.39441495726074,135,6262,3027],[399,576,225,47.09096129571781,34.44444444444444,42.42008430086764,135,6223,3084],[407,558,235,47.12085510084436,34.583333333333336,42.45455479170237,135,6208,3134],[423,552,225,47.1537262641707,35.41666666666667,42.46169644284872,135,6165,3173],[397,563,240,47.16148349793231,34.5,42.464761375592744,135,6110,3232],[441,552,207,47.225944400109,36.41666666666667,42.52960650891942,135,6053,3269],[382,583,235,47.1272742644365,34.08333333333333,42.53160807478493,156,6000,3307],[421,568,211,47.25772842691477,34.833333333333336,42.53386406527284,156,5941,3346],[424,556,220,47.35088901111996,35.22222222222222,42.535793057404916,156,5883,3376],[423,558,219,47.38807340544689,34.72222222222222,42.54581032240537,156,5809,3420],[443,546,211,47.51395561509651,36.16666666666667,42.57518004577696,156,5748,3460],[434,553,213,47.435553813164155,34.97222222222222,42.54475131281481,156,5687,3497],[417,545,238,47.41462497748773,34.13888888888889,42.513405363911595,156,5613,3524],[414,569,217,47.5416818429592,36.16666666666667,42.561521445805944,156,5525,3539],[392,576,232,47.453327958086135,34.27777777777778,42.59798854574953,156,5459,3554],[443,554,203,47.44773077084872,35.66666666666667,42.578250971115885,156,5398,3581],[413,572,215,47.48821941231322,34.77777777777778,42.60899564322612,171,5338,3627],[398,590,212,47.549881181099195,34.30555555555556,42.630894570171975,171,5274,3693],[439,548,213,47.56232782051164,34.416666666666664,42.63495393650214,171,5219,3751],[429,546,225,47.62469387459573,35.138888888888886,42.665689997735576,171,5156,3786],[410,570,220,47.54968728985175,33.75,42.64745614414551,171,5110,3817],[433,569,198,47.559062365057244,34.27777777777778,42.65782482061502,171,5038,3875],[427,561,212,47.58045732228556,34.25,42.647772518626425,171,4982,3939],[403,561,236,47.66210643873974,34.94444444444444,42.69863735315095,171,4928,3997],[394,602,204,47.57721851126655,34.13888888888889,42.68628283720642,171,4873,4048],[438,537,225,47.635379444798325,36.22222222222222,42.722247295890774,171,4815,4096],[405,567,228,47.574878905808276,34.30555555555556,42.71154792567405,193,4768,4152],[444,530,226,47.71493827295292,35,42.74555770276562,193,4716,4210],[433,527,240,47.95672978143604,37.55555555555555,42.80321796716882,193,4690,4262],[408,575,217,47.96975471692704,34.88888888888889,42.78634043255413,193,4662,4291],[400,587,213,47.965409760561336,33.25,42.80687117077639,193,4639,4326],[426,565,209,47.99711196317884,35.583333333333336,42.80929465879979,193,4619,4348],[386,595,219,47.91969208259733,33.611111111111114,42.810020331786646,193,4592,4368],[439,549,212,47.91423701996042,34.47222222222222,42.79997767456745,193,4550,4409],[429,553,218,47.942172246812454,34.47222222222222,42.80305238729222,193,4528,4451],[432,550,218,47.99170354740609,35.36111111111111,42.81839183072724,193,4522,4525],[415,553,232,47.94820244880273,34.13888888888889,42.842528098861855,208,4519,4594],[414,548,238,47.88340880458788,33.33333333333333,42.83752756128291,208,4543,4637],[429,555,216,47.97023720336149,34.69444444444444,42.92345938587373,208,4532,4694],[422,568,210,47.97994148887904,34.19444444444444,42.955626281278896,208,4542,4737],[410,587,203,47.96968382756015,34.13888888888889,42.979974837345566,208,4543,4770],[426,544,230,48.03161562711641,34.47222222222222,42.99167696021886,208,4551,4790],[413,551,236,48.09057604558259,35.22222222222222,42.9962780298554,208,4564,4824],[428,549,223,48.058727901250535,35.16666666666667,43.00335765434929,208,4561,4878],[419,585,196,48.00168832543685,35.16666666666667,43.02706085848402,208,4587,4940],[386,576,238,48.000399844225676,34.416666666666664,43.02868046889885,208,4594,5009],[418,545,237,47.92749608203499,34.11111111111111,42.97056590734316,228,4591,5100],[412,564,224,47.999937717886084,34.66666666666667,42.990754379349085,228,4619,5162],[449,543,208,48.13600012109036,35.47222222222222,43.05680204450873,228,4639,5188],[413,554,233,48.0702783457167,34.19444444444444,43.01022950692672,228,4656,5224],[412,538,250,48.191405651894534,34.19444444444444,43.099677113799856,228,4678,5266],[426,542,232,48.2065809863542,33.80555555555556,43.066577959444565,228,4709,5297],[419,574,207,48.1960470318606,34.25,43.03219325661544,228,4735,5346],[408,558,234,48.23412018657055,34.47222222222222,43.03440654067678,228,4751,5416],[402,578,220,48.17293412193201,33.05555555555556,43.05399530653141,228,4767,5458],[424,550,226,48.251910259630776,35.69444444444444,43.0724219180131,228,4786,5489],[446,516,238,48.26591599834309,35.388888888888886,43.09207886895924,243,4814,5514],[412,550,238,48.344480358545205,36.05555555555556,43.09814606576483,243,4841,5562],[401,545,254,48.298930272395616,33.86111111111111,43.11625941831305,243,4869,5634],[415,554,231,48.31290241757859,34.44444444444444,43.165433316595376,243,4872,5723],[415,561,224,48.449019330033515,35.36111111111111,43.21012313212116,243,4899,5807],[389,553,258,48.44917400569254,33.58333333333333,43.24145555269904,243,4924,5875],[395,571,234,48.35545526043881,33.27777777777778,43.190654033009515,243,4937,5932],[415,544,241,48.31977545413462,34.97222222222222,43.17869605798426,243,4959,5976],[397,559,244,48.33952129712328,33.30555555555556,43.22131623685409,243,4961,6031],[397,561,242,48.30088976677509,34.333333333333336,43.14143580486492,243,5003,6062],[425,545,230,48.29517135633798,34.97222222222222,43.14909664543199,259,5027,6102],[390,571,239,48.17274307658286,32.55555555555556,43.093211145513386,259,5042,6150],[424,537,239,48.22652569761031,34.27777777777778,43.081725564040134,259,5082,6218],[414,540,246,48.31274509921289,35.19444444444444,43.10921757206916,259,5088,6273],[403,556,241,48.219092413941375,33.69444444444444,43.054787400494135,259,5107,6316],[381,567,252,48.22116753575261,33.75,43.05434732941885,259,5130,6383],[420,552,228,48.27016467753891,34.22222222222222,43.042380528228,259,5140,6433],[394,550,256,48.197743507882215,33.27777777777778,42.977463975546655,259,5136,6482],[393,541,266,48.1771733081246,33.55555555555556,42.917668153252,259,5153,6531],[434,519,247,48.21299709774903,33.86111111111111,42.89890285606161,259,5171,6595],[416,536,248,48.28645583151077,34.88888888888889,42.895102566669124,275,5201,6672],[428,522,250,48.3632035366112,34.27777777777778,42.932635490855745,275,5214,6721],[418,519,263,48.408746042933764,33.88888888888889,42.95563136298008,275,5219,6779],[409,544,247,48.3943382354304,33.38888888888889,43.011065523754155,275,5249,6846],[394,532,274,48.366726323287914,33.13888888888889,43.052074991428576,275,5275,6902],[364,592,244,48.177007999978805,31.694444444444443,42.97259119824071,275,5327,6958],[372,557,271,48.14950774357123,32.22222222222222,42.979469947636176,275,5348,6996],[415,520,265,48.16189095724307,32.77777777777778,42.99519364793076,275,5374,7039],[428,527,245,48.222301659797445,34.13888888888889,43.023323132851445,275,5401,7089],[390,566,244,48.10275635961473,32.47222222222222,42.981709690782615,275,5427,7114],[414,534,252,48.167643527572785,34.05555555555556,43.018897824924004,291,5458,7137],[385,563,252,48.10722659105891,33.05555555555556,42.96630069096066,291,5491,7185],[410,518,272,48.09578939426553,33.25,42.91886220830417,291,5496,7257],[405,548,247,48.1116453490355,33.75,42.925083427781935,291,5528,7317],[423,544,233,48.15008650541012,34.47222222222222,42.90766539274028,291,5551,7376],[423,511,266,48.21345586325178,33.02777777777778,42.935089587875,291,5581,7428],[393,551,256,48.24961308843752,33.33333333333333,42.921286466076936,291,5598,7492],[385,545,270,48.23234631246959,32.80555555555556,42.91258080293051,291,5623,7553],[405,546,249,48.29979148389133,34.22222222222222,42.96289271205085,291,5664,7607],[402,528,270,48.313096213535395,33.166666666666664,42.981007748330384,291,5691,7675],[419,558,223,48.41940539618581,34.22222222222222,43.04113231954441,306,5723,7730],[423,527,250,48.406820874568915,34.47222222222222,43.05197039647982,306,5739,7791],[393,543,264,48.37749542126676,33.02777777777778,43.03473892061807,306,5739,7884],[409,551,240,48.398714677352515,35,42.99028343827565,306,5766,7929],[410,540,250,48.336342305435366,33.33333333333333,43.02697424592149,306,5746,7987],[399,555,246,48.40474032255863,34.02777777777778,43.08540404406789,306,5759,8034],[389,561,250,48.41103839238298,33.5,43.099234752043664,306,5785,8101],[392,556,252,48.33414435177836,31.63888888888889,43.04949423099582,306,5794,8141],[383,554,263,48.26419955442137,31.63888888888889,43.00658541197272,306,5793,8187],[384,574,242,48.23501096672373,32.611111111111114,42.97403523994224,306,5794,8225],[413,531,256,48.29687514507993,34.166666666666664,42.99852613674036,321,5776,8291],[419,520,261,48.297537969158256,33.72222222222222,43.025197398956955,321,5786,8359],[384,548,268,48.273291179647494,32.5,43.020118598198906,321,5806,8415],[386,515,299,48.21936723161694,33.361111111111114,42.95863184714185,321,5810,8486],[387,533,280,48.14197493237295,32.83333333333333,42.95910473296388,321,5834,8549],[406,535,259,48.15101533099255,33.83333333333333,42.958969609154444,321,5841,8612],[365,562,273,48.11612772757951,32.5,42.93109746023465,321,5873,8667],[397,548,255,48.157369446786376,32.75,42.98589084957045,321,5903,8696],[403,525,272,48.158262075965446,33.166666666666664,42.96894368621709,321,5927,8746],[371,540,289,48.07840596626229,30.805555555555557,42.965901601716865,321,5924,8785],[358,566,276,48.05632782524313,32.05555555555556,42.938463109071826,338,5931,8843],[393,513,294,48.10975057209349,32.63888888888889,42.91649084125503,338,5941,8884],[395,519,286,48.17984129599292,32.27777777777778,42.96600850798719,338,5960,8906],[414,520,266,48.25747326427139,32.80555555555556,43.01483237917401,338,5986,8946],[399,523,278,48.232661903719524,32.83333333333333,42.99460841588553,338,5988,9005],[389,519,292,48.27667689099414,33.166666666666664,43.031585865457586,338,6026,9071],[402,509,289,48.21780237473833,33,42.98689183143372,338,6035,9090],[397,497,306,48.30245001809081,32.63888888888889,43.004647997855855,338,6044,9124],[379,550,271,48.19587945019768,31.722222222222225,42.97286364159651,338,6036,9189],[396,529,275,48.24654327315943,32.55555555555556,42.95127862094179,338,6056,9249],[382,533,285,48.30949741080053,32.666666666666664,43.02223766581094,352,6076,9307],[364,526,310,48.2670627868841,32.27777777777778,43.04814204345456,352,6083,9345],[395,544,261,48.20925465445583,32.611111111111114,42.99967471662911,352,6100,9391],[399,535,266,48.19044171276492,32.75,42.99499625851423,352,6120,9457],[393,539,268,48.134404695492115,31.75,42.99480894216082,352,6129,9546],[367,541,292,48.103614526586014,31.5,43.016740489435115,352,6147,9633],[392,533,275,48.05941378087419,32.19444444444444,42.93146669011601,352,6137,9710],[375,526,299,48.07739457193063,31.194444444444446,42.92448504322724,352,6152,9762],[388,525,287,48.136039944823516,31.61111111111111,42.94525854124911,352,6161,9834],[372,543,285,48.04346039828403,31.25,42.931293885252295,352,6165,9867],[407,493,300,48.02078058968165,32.02777777777778,42.89864972585848,368,6151,9901],[391,527,282,48.000592797659834,31.916666666666664,42.84795870837315,368,6138,9943],[358,557,285,47.94400110493257,30.305555555555557,42.84343695984917,368,6112,10017],[382,536,282,47.98144598223952,31.722222222222225,42.824528301090204,368,6093,10058],[390,541,269,47.973343421526614,31.11111111111111,42.82496417199388,368,6083,10109],[393,539,268,47.968960668063495,31.194444444444446,42.78475382474032,368,6065,10168],[394,516,290,48.103493193201494,32.75,42.84203605800194,368,6046,10220],[396,505,299,48.12009148013612,32.861111111111114,42.844902209274004,368,6037,10284],[379,540,281,48.13704262832605,32.58333333333333,42.8559107475904,368,6027,10367],[374,537,289,48.1559652066744,30.944444444444446,42.85231633579135,368,6012,10461],[381,539,280,48.12747490336333,32.111111111111114,42.85990595224543,384,6029,10521],[369,544,287,48.140813007437615,31.25,42.904340035650534,384,6051,10584],[351,542,307,47.99211969835638,29.916666666666668,42.84240635418994,384,6030,10673],[380,533,287,47.9811903228945,32.33333333333333,42.805000661577616,384,6020,10696],[369,534,297,48.049547077374854,31.916666666666664,42.84849408732615,384,5998,10745],[410,495,295,48.07866133647429,32.77777777777778,42.86797359442488,384,5970,10826],[356,546,298,48.102324815330604,31.36111111111111,42.86590508165106,384,5966,10908],[409,496,295,48.148758727687614,33.33333333333333,42.89834218687035,384,5983,11001],[378,510,312,48.20758443936641,32.111111111111114,42.91232398186554,384,5977,11072],[358,542,300,48.141262312475426,30.138888888888886,42.897274424699965,384,5961,11137],[359,592,249,48.026054206797646,31.222222222222225,42.87244530860879,399,5950,11181],[397,513,290,48.06020525237713,32.111111111111114,42.82848378946312,399,5954,11234],[364,544,292,48.02630422442398,31.61111111111111,42.875391984012154,399,5944,11294],[379,530,291,48.02650244476922,29.944444444444446,42.89731265847533,399,5923,11338],[379,526,295,48.04291524990675,31,42.915687239330836,399,5907,11391],[408,494,298,48.09595208831368,32.083333333333336,42.89543555492156,399,5890,11443],[381,534,285,48.131957648605756,31.77777777777778,42.89558736440724,399,5905,11497],[394,529,277,48.11186604233846,31,42.88359077237065,399,5903,11523],[357,563,280,48.0440516696374,30.527777777777775,42.85348780525,399,5894,11550],[383,522,295,48.01350382072089,31.027777777777775,42.83430404570117,399,5896,11602],[407,505,288,48.10320991067712,32.166666666666664,42.89129520007447,412,5885,11641],[378,533,289,48.12508496298965,31.722222222222225,42.92708120456607,412,5891,11710],[390,543,267,48.10777599839146,32.77777777777778,42.8859512055373,412,5909,11793],[377,525,298,48.09810637669973,31.222222222222225,42.908660049958804,412,5891,11840],[389,523,288,48.18879167032389,31.833333333333336,43.02529231260107,412,5901,11878],[380,525,295,48.15498680424547,32.22222222222222,43.04759000531131,412,5894,11912],[357,537,306,48.064782934021935,31.36111111111111,43.00716046296008,412,5915,11951],[380,510,310,48.045409548058664,30.97222222222222,43.01889688965468,412,5898,11988],[382,519,299,48.07117744222296,32.5,42.98928866711114,412,5886,12044],[383,499,318,48.10919006952737,32.361111111111114,42.99104817777104,412,5879,12111],[370,524,306,48.051249544924424,30.86111111111111,42.96757562045821,426,5876,12135],[377,534,289,48.05639490660136,31.027777777777775,42.993738648880765,426,5876,12165],[389,533,278,48.00784243399488,31.38888888888889,42.97787814515729,426,5864,12192],[349,562,289,47.86450808087251,30.138888888888886,42.9119631137899,426,5856,12210],[388,542,270,47.863388246775045,32.22222222222222,42.90037986500682,426,5883,12237],[375,547,278,47.792733696068034,30.72222222222222,42.89007658993,426,5897,12275],[382,538,280,47.8660505866204,33.33333333333333,42.88039914611654,426,5881,12292],[378,521,301,47.86206779882417,30.97222222222222,42.88799978255785,426,5901,12325],[332,537,331,47.782266503094085,28.36111111111111,42.849670081785774,426,5895,12357],[364,535,301,47.72829037305789,31,42.77992730246592,426,5869,12419],[360,509,331,47.842258612833454,31.791666666666668,42.895351917770704,442,5846,12505],[389,510,301,47.815430830050225,30.458333333333332,42.93827511614516,442,5864,12571],[367,541,292,47.82912592803584,29.833333333333336,43.031996151128794,442,5857,12635],[388,512,300,47.91230519230418,32.416666666666664,43.13476489394334,442,5846,12668],[392,526,282,47.90120892158091,31.374999999999996,43.20016145639281,442,5841,12682],[409,490,301,47.98612103804072,31.791666666666668,43.2556196579422,442,5830,12702],[370,535,295,47.954021586745675,30.875000000000004,43.28516304772908,442,5844,12735],[361,546,293,47.95765847783618,30.666666666666664,43.374268760828194,442,5847,12759],[391,522,287,47.97440234245518,31.666666666666664,43.40107644316583,442,5829,12801],[386,533,281,47.941189816135406,31.416666666666664,43.43125302092232,442,5823,12822],[355,541,304,47.9127267338583,29.958333333333332,43.43812634576674,462,5808,12842],[344,555,301,47.95265443620124,30.916666666666664,43.4972551232228,462,5803,12876],[391,523,286,48.03397457679762,31.416666666666664,43.58933499054638,462,5792,12893],[355,540,305,48.015200210465075,30.333333333333336,43.57283374350802,462,5782,12899],[410,515,275,48.111774120134534,32.875,43.655033227950724,462,5813,12909],[368,540,292,48.08625614394542,30.041666666666668,43.70255298514763,462,5795,12925],[370,513,317,48.13222626223228,30.416666666666664,43.75498988242559,462,5792,12948],[331,571,298,48.01245590368364,28.875,43.742269619293126,462,5779,12963],[393,503,304,48.03177027220807,30.416666666666664,43.79153979000439,462,5788,12988],[348,513,339,48.037033687060465,30.25,43.80170260973982,462,5786,13017],[392,512,296,48.105359574724865,32.25,43.814368915429085,484,5773,13048],[372,527,301,48.12377398260441,30.708333333333332,43.810121578853376,484,5775,13089],[400,507,293,48.17203140410028,32.083333333333336,43.84980320425272,484,5777,13134],[377,506,317,48.25781941898776,32.125,43.86698061279029,484,5779,13149],[387,554,259,48.24840266145518,31.25,43.84563941375055,484,5786,13177],[363,529,308,48.27495178454625,30.041666666666668,43.8703811331529,484,5770,13204],[375,527,298,48.252665628997214,30.333333333333336,43.86966407600921,484,5774,13216],[351,564,285,48.21927836027385,29.916666666666668,43.890428091535426,484,5777,13221],[403,519,278,48.20333510935971,31.333333333333336,43.90067687499553,484,5764,13233],[359,540,301,48.198885541786005,30.291666666666668,43.90981018920309,484,5780,13252],[355,533,312,48.232283190747246,29.583333333333332,44.01801436000848,503,5776,13269],[368,524,308,48.235361342048435,30.666666666666664,44.112653969129184,503,5784,13298],[378,528,294,48.24912657457884,31.5,44.214829135101745,503,5776,13318],[399,516,285,48.338950588506876,33.25,44.318846059835,503,5789,13331],[347,570,283,48.27965534798727,28.916666666666668,44.39116323084926,503,5797,13331],[345,537,318,48.2542770600426,28.749999999999996,44.48277672501306,503,5804,13331],[371,536,293,48.27271570180017,30.916666666666664,44.58517802660625,503,5797,13331],[378,510,312,48.30581258555045,31.5,44.65705892630424,503,5827,13331],[377,523,300,48.32512838526738,31.416666666666664,44.72875500436832,503,5826,13331],[382,519,299,48.316965587673636,31.833333333333336,44.810915654108136,503,5823,13331],[375,524,301,48.34700248055404,31.25,44.88214806378923,528,5837,13331],[361,509,330,48.34908245855002,30.083333333333336,44.93822559958124,528,5831,13331],[370,525,305,48.41631603830635,30.833333333333336,45.06485931925061,528,5836,13331],[359,522,319,48.440624265015515,29.916666666666668,45.14050634865971,528,5846,13331],[375,547,278,48.45984116692124,31.25,45.18941837242145,528,5859,13331],[351,555,294,48.45452071667453,29.25,45.251697254222044,528,5848,13331],[375,531,294,48.482465902447544,31.25,45.33770341594649,528,5844,13331],[378,524,298,48.55417547335876,31.5,45.44698330877577,528,5851,13331],[389,523,288,48.5704949452637,32.416666666666664,45.53817193509391,528,5840,13331],[398,511,291,48.575828859416255,33.166666666666664,45.59632623599847,528,5851,13331],[367,530,303,48.59388272710328,30.583333333333336,45.640707078436854,554,5817,13331]],[[431,529,240,51.896234735447685,35.91666666666667,49.732924538734345,0,5054,0],[431,532,237,51.22912262327854,35.91666666666667,49.68104438129305,0,5111,0],[429,534,237,50.62611281341624,35.75,49.6369101603339,0,5199,0],[388,563,249,49.991517121676274,32.33333333333333,49.56389862379383,0,5283,0],[386,582,232,49.42078241860885,32.166666666666664,49.504832317984594,0,5370,0],[353,598,249,48.7667464917868,29.416666666666668,49.382687338291596,0,5434,0],[396,583,221,48.263886772443854,33,49.30728859152578,0,5530,0],[393,587,220,47.82421583064835,32.75,49.25199115302858,0,5623,0],[414,551,235,47.46795856419647,34.5,49.210928009841616,0,5666,0],[389,577,234,47.08762854572745,32.416666666666664,49.14106083379633,29,5697,0],[401,582,217,46.29011792101543,32.666666666666664,48.60889086248091,29,5702,0],[380,590,230,45.65559452234633,31.75,48.120549480371146,29,5706,1],[377,563,260,45.221315832750165,32.388888888888886,47.64955021172945,29,5708,7],[399,558,243,44.901619716505905,32.666666666666664,47.23516011684646,29,5730,29],[409,556,235,44.65190456047321,33.52777777777778,46.854938518665186,29,5736,69],[394,561,245,44.543119239719076,32.97222222222223,46.546780810224796,29,5743,157],[412,569,219,44.415518194538386,34.11111111111111,46.22441937155003,29,5741,256],[390,566,244,44.28282027986873,33.44444444444444,45.91354282546423,29,5740,306],[392,567,241,44.268376939423746,33.52777777777778,45.664149123676616,29,5759,336],[419,560,221,44.20235365687269,33.69444444444444,45.377649310011485,50,5777,393],[394,556,250,44.27645429396288,33.75,45.10353355235489,50,5795,468],[377,574,249,44.317182770857386,33.69444444444444,44.846197855441346,50,5805,556],[397,560,243,44.38773936040673,33.916666666666664,44.62067767316299,50,5815,661],[367,591,242,44.38621671667639,32.388888888888886,44.3887582971359,50,5834,748],[396,556,248,44.35882172960866,33.111111111111114,44.19187557008008,50,5839,844],[407,542,251,44.34162524058551,33.77777777777778,43.965047738084415,50,5850,882],[392,567,241,44.333155479607726,32.55555555555556,43.746883954224366,50,5861,924],[376,580,244,44.383002333038114,33.25,43.63879603748902,50,5859,970],[407,552,241,44.39038076497543,33.55555555555556,43.47082476663489,50,5876,984],[411,562,227,44.451679882717215,33.94444444444444,43.34228526026273,76,5872,1014],[412,564,224,44.61615122976129,32.69444444444444,43.19047193343055,76,5902,1052],[427,540,233,44.869564982048374,35.138888888888886,43.11054408272443,76,5918,1097],[407,553,240,45.00128223798929,34.333333333333336,43.023319216804424,76,5906,1158],[404,575,221,45.150111540583424,35.52777777777778,42.91873712479862,76,5918,1212],[420,557,223,45.34227999656183,35.77777777777777,42.86589713771164,76,5944,1284],[387,583,230,45.37643542721073,34.05555555555556,42.77891023911407,76,5960,1334],[400,548,252,45.39598500319186,33.83333333333333,42.67501079614015,76,5985,1414],[406,564,230,45.50751592741348,35.833333333333336,42.63579503677679,76,6001,1460],[412,569,219,45.52951358640042,34.25,42.5855513755406,76,6025,1539],[406,571,223,45.64353791814831,35.27777777777778,42.56669395172767,96,6067,1590],[412,539,249,45.79758894649199,34.38888888888889,42.56874199486034,96,6080,1627],[425,563,212,45.94853133765088,34.88888888888889,42.572543460437124,96,6097,1679],[431,568,201,45.985837902337586,35.138888888888886,42.580632270977866,96,6104,1763],[438,528,234,46.06477125524702,35.61111111111111,42.55887405940263,96,6113,1823],[404,584,212,45.991202493957374,33.02777777777778,42.49733447528943,96,6130,1925],[410,574,216,46.095412214366256,34.02777777777778,42.506710247886204,96,6146,2009],[389,588,223,46.06274936646536,33.80555555555556,42.47039149908954,96,6177,2069],[417,551,232,46.089040254759084,34.27777777777778,42.45812397332851,96,6190,2112],[395,569,236,46.11159150198273,34.52777777777778,42.41312277028991,96,6199,2176],[416,542,242,46.22608748224752,35.36111111111111,42.42007459202235,120,6227,2219],[406,572,222,46.25605339451774,33.44444444444444,42.35070031510936,120,6245,2266],[425,544,231,46.48985117081162,35.66666666666667,42.41920480688282,120,6255,2310],[405,558,237,46.5801401229717,34.25,42.43754815929084,120,6264,2374],[404,578,218,46.58361899321796,34.27777777777778,42.38885040476608,120,6287,2434],[415,544,241,46.70232651839896,35.61111111111111,42.42686520619774,120,6287,2493],[417,567,216,46.632271849100455,33.72222222222222,42.35105734285866,120,6301,2534],[403,569,228,46.70991156144039,35.083333333333336,42.36030074748209,120,6330,2581],[423,545,232,46.79358633776294,35.11111111111111,42.41266885082036,120,6316,2616],[435,550,215,46.80473784732135,34.47222222222222,42.37863293125987,120,6323,2671],[394,575,231,46.856323260663,34.47222222222222,42.37801359359199,135,6332,2743],[424,553,223,46.8822348146036,34.5,42.35506507881137,135,6327,2829],[432,540,228,46.94015877471849,34.55555555555556,42.37013751023922,135,6308,2868],[424,543,233,46.95872834203907,35.16666666666667,42.34393630562602,135,6298,2926],[427,537,236,47.03505100394345,35.30555555555556,42.37750986200997,135,6261,2994],[399,576,225,47.07052762222982,34.47222222222222,42.40460782712505,135,6223,3051],[407,558,235,47.10300764450332,34.583333333333336,42.44090312509431,135,6207,3100],[423,552,225,47.13160359742078,35.388888888888886,42.44766973678388,135,6164,3136],[397,563,240,47.138111242806126,34.5,42.45018755205816,135,6110,3192],[441,551,208,47.21262470550929,36.41666666666667,42.516912858619946,135,6052,3229],[382,582,236,47.107623124754745,34.11111111111111,42.51807504816879,156,5999,3267],[422,566,212,47.23765725359158,34.86111111111111,42.521006022219275,156,5940,3306],[423,557,220,47.31988617597395,35.138888888888886,42.51980514348058,156,5883,3336],[424,558,218,47.365603869752704,34.77777777777778,42.532190625723096,156,5809,3380],[443,546,211,47.49066205728588,36.16666666666667,42.56114598522411,156,5749,3420],[434,553,213,47.41108579921972,34.97222222222222,42.530627900628275,156,5687,3457],[417,545,238,47.3968973619787,34.11111111111111,42.5005194260758,156,5613,3484],[414,569,217,47.51739596149369,36.16666666666667,42.5482929042024,156,5527,3499],[392,576,232,47.42609363361951,34.27777777777778,42.58399421488728,156,5459,3514],[442,554,204,47.41219039586514,35.638888888888886,42.560346155165924,156,5398,3541],[413,572,215,47.45703758346465,34.86111111111111,42.58959984833908,171,5337,3587],[397,591,212,47.51992293182344,34.27777777777778,42.610399403190634,171,5274,3653],[440,547,213,47.53169942463292,34.44444444444444,42.614063382634,171,5218,3711],[429,546,225,47.588902128932396,35.11111111111111,42.64350526581305,171,5155,3746],[409,571,220,47.5102337536713,33.72222222222222,42.62262338527117,171,5109,3777],[432,570,198,47.523571345875965,34.27777777777778,42.63455379595793,171,5037,3834],[427,561,212,47.54582089154134,34.25,42.625734683054006,171,4982,3894],[403,561,236,47.63283327908971,34.97222222222222,42.67671037194622,171,4928,3950],[394,602,204,47.55488305312501,34.13888888888889,42.664716671245735,171,4873,4000],[438,537,225,47.61522069156901,36.22222222222222,42.701256612387574,171,4814,4048],[405,567,228,47.55918152657365,34.30555555555556,42.69173888034212,192,4768,4103],[444,529,227,47.68223843211147,35,42.72214644777159,192,4716,4160],[433,527,240,47.92695512777088,37.55555555555555,42.782754047925145,192,4690,4212],[408,575,217,47.93089680474716,34.94444444444444,42.77008094880667,192,4662,4241],[401,586,213,47.922144530641816,33.33333333333333,42.787953401415805,192,4639,4276],[426,565,209,47.94689736782324,35.583333333333336,42.791159399690855,192,4620,4298],[386,595,219,47.86540849976909,33.611111111111114,42.79100776432872,192,4591,4318],[439,549,212,47.85114522141507,34.47222222222222,42.77896253377286,192,4546,4359],[428,554,218,47.86978560705344,34.44444444444444,42.77776539743083,192,4526,4401],[432,550,218,47.9138586463321,35.333333333333336,42.79091305072141,192,4521,4475],[415,553,232,47.868189078475226,34.13888888888889,42.81164612594454,207,4518,4544],[414,548,238,47.81522777354095,33.33333333333333,42.81090104612803,207,4541,4587],[429,555,216,47.90618460359096,34.66666666666667,42.89631707962207,207,4531,4642],[422,568,210,47.912650315668934,34.19444444444444,42.92923942865743,207,4541,4685],[410,586,204,47.916620256075525,34.13888888888889,42.95765738717498,207,4541,4718],[426,544,230,47.96660947836418,34.47222222222222,42.965672711457934,207,4549,4738],[413,551,236,48.02030555522299,35.22222222222222,42.968819243000226,207,4563,4772],[428,550,222,47.99983493125339,35.16666666666667,42.976253887478784,207,4560,4826],[419,586,195,47.943668760682414,35.19444444444444,42.998844500069,207,4588,4888],[386,576,238,47.93525452298619,34.416666666666664,42.999458162201165,207,4594,4957],[418,545,237,47.860568419729645,34.11111111111111,42.940868462857765,227,4591,5048],[412,564,224,47.927280381868826,34.72222222222222,42.95902999831468,227,4619,5110],[449,543,208,48.06025549290975,35.47222222222222,43.02469506467609,227,4640,5134],[414,553,233,47.994302885509335,34.22222222222222,42.97742299241725,227,4656,5170],[413,537,250,48.1305799602246,34.25,43.070042699603185,227,4678,5212],[426,541,233,48.14211946964713,33.75,43.0350643411607,227,4709,5243],[419,574,207,48.14161919516033,34.27777777777778,43.00399668710524,227,4733,5293],[408,558,234,48.186140122754104,34.47222222222222,43.00697807467512,227,4751,5367],[402,578,220,48.1213876614869,33.05555555555556,43.026234887742326,227,4767,5411],[424,550,226,48.19900428892767,35.69444444444444,43.042470028051014,227,4786,5442],[446,516,238,48.22757810264961,35.36111111111111,43.06663704746736,242,4814,5467],[413,549,238,48.311535715306185,36.083333333333336,43.07397929681716,242,4842,5515],[401,545,254,48.260921076790574,33.86111111111111,43.09330835254371,242,4870,5587],[415,554,231,48.26706556915405,34.47222222222222,43.14226784866134,242,4874,5676],[416,560,224,48.39948654229028,35.388888888888886,43.185526482264684,242,4899,5760],[389,553,258,48.39839683435311,33.55555555555556,43.21515806009728,242,4924,5828],[394,572,234,48.28819475585894,33.25,43.15765606379209,242,4936,5886],[415,544,241,48.24689226909382,34.91666666666667,43.14244285565969,242,4957,5930],[397,559,244,48.26763611827964,33.30555555555556,43.18589967942217,242,4960,5985],[397,561,242,48.229503323381124,34.333333333333336,43.10597170094874,242,5003,6016],[425,545,230,48.224764205587206,34.94444444444444,43.113738197167656,257,5025,6056],[390,571,239,48.0983201433319,32.58333333333333,43.05916985829801,257,5042,6104],[424,537,239,48.13940951471579,34.25,43.04554403003001,257,5083,6172],[413,540,247,48.2197485684733,35.16666666666667,43.073029729561625,257,5088,6227],[403,556,241,48.12592194023232,33.63888888888889,43.01701109271468,257,5107,6270],[381,568,251,48.12579473474057,33.75,43.01610977309434,257,5131,6334],[420,552,228,48.18665135068397,34.22222222222222,43.00787916539521,257,5140,6383],[394,549,257,48.11437381123972,33.27777777777778,42.943819312948364,257,5136,6432],[393,540,267,48.101493054604916,33.55555555555556,42.88501861215568,257,5151,6481],[434,519,247,48.132808521315816,33.86111111111111,42.866469377100415,257,5170,6545],[416,536,248,48.20943708345801,34.91666666666667,42.86342860475586,274,5199,6622],[427,523,250,48.2852786137553,34.25,42.90098260671153,274,5215,6671],[418,519,263,48.33606597796614,33.88888888888889,42.925405494292775,274,5218,6729],[408,545,247,48.318553969028734,33.361111111111114,42.97647185696574,274,5247,6796],[394,531,275,48.292861172479945,33.13888888888889,43.013805075433744,274,5274,6852],[365,591,244,48.10183798812095,31.722222222222225,42.93307101118293,274,5325,6908],[372,555,273,48.084021918738834,32.22222222222222,42.941797518467965,274,5350,6945],[415,520,265,48.10966462063714,32.77777777777778,42.96211267280532,274,5375,6988],[429,526,245,48.17040382622626,34.19444444444444,42.99214697138966,274,5403,7038],[390,566,244,48.052979692748046,32.52777777777778,42.9508277900926,274,5428,7063],[413,535,252,48.11485812909817,34.05555555555556,42.98666612080955,290,5459,7086],[385,563,252,48.057144582022694,33,42.93359982703342,290,5494,7134],[410,518,272,48.04052416214428,33.22222222222222,42.883154142041285,290,5498,7206],[405,548,247,48.07172320329664,33.72222222222222,42.89243127844321,290,5529,7266],[422,545,233,48.09907077025351,34.44444444444444,42.872685412813695,290,5551,7324],[421,514,265,48.16387229647203,32.94444444444444,42.90162913499031,290,5579,7376],[394,550,256,48.20068694198673,33.361111111111114,42.88828483566387,290,5598,7440],[387,543,270,48.19941981400658,32.861111111111114,42.886538585295284,290,5622,7501],[404,547,249,48.2490778953207,34.13888888888889,42.93391751378228,290,5663,7555],[401,529,270,48.251906132676304,33.05555555555556,42.94659740402628,290,5689,7623],[419,558,223,48.36521481516631,34.25,43.00911088291162,305,5722,7677],[423,527,250,48.35974817013409,34.47222222222222,43.02021836340713,305,5737,7738],[393,542,265,48.324935241913906,32.97222222222223,43.00280924541595,305,5738,7831],[408,553,239,48.35789241113064,35,42.961100383190754,305,5766,7876],[410,540,250,48.28976248331371,33.33333333333333,42.99451720152371,305,5746,7934],[401,553,246,48.36180548074843,34.11111111111111,43.05644841396347,305,5760,7981],[390,560,250,48.368040050334926,33.5,43.07000800923678,305,5787,8048],[392,556,252,48.28527501619038,31.61111111111111,43.0184752510937,305,5794,8088],[383,554,263,48.20689501594915,31.555555555555554,42.97398884451902,305,5791,8134],[382,576,242,48.17421763165459,32.52777777777778,42.94133867593499,305,5792,8172],[413,530,257,48.246346928633066,34.19444444444444,42.96822155095175,320,5776,8238],[419,520,261,48.241155775314915,33.75,42.99199255947478,320,5786,8306],[384,548,268,48.2212051771866,32.52777777777778,42.98812416488535,320,5805,8362],[386,515,299,48.175186088497924,33.416666666666664,42.92708515710209,320,5809,8433],[387,532,281,48.100524141698436,32.861111111111114,42.927689858798644,320,5832,8496],[406,536,258,48.103752585002375,33.83333333333333,42.925002560655805,320,5840,8559],[367,561,272,48.0721014577285,32.55555555555556,42.8974486880026,320,5873,8616],[396,550,254,48.109870187400546,32.69444444444444,42.952151225314076,320,5905,8650],[403,524,273,48.111157875971394,33.166666666666664,42.93532882147812,320,5925,8709],[371,539,290,48.04468977827591,30.777777777777775,42.934599350661756,320,5923,8748],[358,565,277,48.02546844421764,32.05555555555556,42.90756960043575,337,5928,8806],[394,512,294,48.08397855746427,32.63888888888889,42.88636149713364,337,5940,8847],[394,519,287,48.1560386458614,32.27777777777778,42.93732448840418,337,5961,8869],[413,521,266,48.22517096130852,32.77777777777778,42.986163892554785,337,5985,8909],[400,521,279,48.20135162575939,32.861111111111114,42.96774842451207,337,5988,8968],[390,518,292,48.239443922999335,33.19444444444444,43.002632243685554,337,6026,9033],[402,508,290,48.16814487108583,33.02777777777778,42.95286781940314,337,6033,9052],[396,497,307,48.26703844561606,32.63888888888889,42.97438631557691,337,6041,9086],[378,551,271,48.15250076804657,31.666666666666664,42.94097828850977,337,6033,9151],[399,526,275,48.21791470364196,32.666666666666664,42.92178206553515,337,6052,9211],[381,534,285,48.276265830322885,32.63888888888889,42.993595709388984,352,6073,9269],[363,527,310,48.23743820730699,32.27777777777778,43.019363412348476,352,6079,9307],[395,545,260,48.18085757652933,32.611111111111114,42.969351459125875,352,6099,9353],[399,535,266,48.17371051297702,32.75,42.966115077676626,352,6119,9419],[393,539,268,48.11650850835358,31.77777777777778,42.96469718134153,352,6128,9509],[368,540,292,48.09463251111069,31.5,42.987737023655384,352,6146,9597],[392,533,275,48.04994571056964,32.166666666666664,42.90223703766247,352,6137,9674],[373,528,299,48.066622896563224,31.13888888888889,42.89168882707245,352,6151,9726],[389,525,286,48.11566148783691,31.52777777777778,42.90957547559329,352,6161,9798],[372,542,286,48.02423901573195,31.222222222222225,42.89575545779998,352,6166,9831],[409,492,299,48.012321241773485,32.05555555555556,42.86918467219368,368,6154,9865],[391,527,282,47.9912369679677,31.88888888888889,42.820944039171096,368,6142,9907],[358,557,285,47.9394857769664,30.305555555555557,42.81643330894222,368,6116,9981],[383,535,282,47.979674209547994,31.77777777777778,42.80010039573923,368,6096,10022],[390,541,269,47.97735303573811,31.11111111111111,42.80098577531835,368,6083,10073],[395,538,267,47.96384335754642,31.194444444444446,42.75782805023174,368,6066,10131],[396,514,290,48.11075197058804,32.83333333333333,42.81895404225629,368,6046,10183],[394,507,299,48.12267009932682,32.80555555555556,42.82239205794968,368,6038,10247],[378,542,280,48.12378669915822,32.55555555555556,42.82913993778179,368,6027,10329],[374,537,289,48.14735798471437,30.97222222222222,42.8242918311694,368,6016,10422],[381,539,280,48.12527308858818,32.138888888888886,42.83547570711277,384,6034,10479],[370,544,286,48.13639855971769,31.222222222222225,42.879833676252005,384,6052,10543],[350,544,306,47.9855233345806,29.86111111111111,42.81660738275094,384,6027,10632],[379,534,287,47.9754051566024,32.22222222222222,42.78107630320335,384,6019,10655],[369,534,297,48.043681047495554,31.916666666666664,42.824789378721114,384,6002,10704],[411,494,295,48.06746313375673,32.80555555555556,42.84325472405595,384,5973,10786],[356,546,298,48.076687345609905,31.333333333333336,42.834168037059435,384,5969,10868],[411,494,295,48.13518104068946,33.44444444444444,42.86817430687547,384,5986,10961],[377,511,312,48.19268848312356,32.138888888888886,42.88359436526868,384,5980,11032],[359,542,299,48.13042578779101,30.138888888888886,42.87191476354656,384,5963,11097],[360,591,249,48.03230009942122,31.222222222222225,42.8511003478895,399,5948,11141],[397,513,290,48.06017409517993,32.166666666666664,42.80601773232625,399,5953,11194],[364,543,293,48.03288670785595,31.61111111111111,42.85476344978482,399,5945,11254],[380,529,291,48.041745717462085,29.97222222222222,42.87749604913834,399,5925,11307],[379,526,295,48.05173809526761,31.027777777777775,42.894244221320555,399,5909,11361],[408,494,298,48.0994673706229,32.083333333333336,42.87321480242899,399,5897,11416],[381,534,285,48.14521466192408,31.805555555555554,42.8749855607969,399,5911,11470],[394,528,278,48.129534211359505,31.027777777777775,42.8623708692368,399,5909,11496],[357,563,280,48.06109043267027,30.5,42.83332866176999,399,5899,11523],[383,523,294,48.01097151286362,31.083333333333336,42.80826685433069,399,5898,11575],[407,505,288,48.10784019143722,32.22222222222222,42.86715271291514,412,5887,11614],[378,533,289,48.14981061026826,31.77777777777778,42.91264380163689,412,5894,11683],[390,543,267,48.11887753843365,32.69444444444444,42.86973624392114,412,5911,11765],[377,525,298,48.10847792125956,31.25,42.89228726775354,412,5897,11812],[390,523,287,48.1826874481615,31.833333333333336,43.00722531487742,412,5903,11850],[379,528,293,48.13515626824571,32.19444444444444,43.023428194285735,412,5897,11884],[358,536,306,48.04358740215279,31.416666666666664,42.98085211793365,412,5918,11923],[381,509,310,48.02958974495263,31,42.994079971372834,412,5903,11960],[383,518,299,48.05387391592939,32.58333333333333,42.96368291132531,412,5891,12017],[383,499,318,48.09100730312563,32.361111111111114,42.964915061120784,412,5883,12086],[368,524,308,48.0373624341347,30.805555555555557,42.94043184948878,426,5886,12118],[377,533,290,48.0423119827965,30.97222222222222,42.96862550744281,426,5879,12163],[388,535,277,47.99635615294482,31.36111111111111,42.951764215772215,426,5867,12195],[349,562,289,47.85785879304262,30.138888888888886,42.888038547704504,426,5856,12213],[389,541,270,47.84956076352176,32.25,42.87450798526069,426,5882,12240],[375,547,278,47.76922678217689,30.694444444444446,42.86104086463458,426,5891,12278],[381,540,279,47.84276093357806,33.30555555555556,42.85263642867716,426,5875,12295],[379,519,302,47.851079782864396,30.944444444444446,42.86166898936197,426,5894,12328],[332,537,331,47.76587106431077,28.388888888888893,42.822706555856854,426,5887,12360],[364,535,301,47.707451812344345,31.027777777777775,42.75169277262761,426,5869,12422],[360,509,331,47.82720823245024,31.833333333333336,42.867583572095,442,5849,12508],[390,508,302,47.801755000209994,30.458333333333332,42.91113400165359,442,5866,12574],[363,546,291,47.80234045110855,29.625,42.99868360672262,442,5858,12638],[388,512,300,47.89386157674907,32.458333333333336,43.10411966191518,442,5842,12671],[390,528,282,47.86992345749122,31.25,43.167608039262,442,5837,12685],[409,491,300,47.96175503335136,31.833333333333336,43.225387331051294,442,5827,12705],[370,535,295,47.93392714582604,30.875000000000004,43.255733146105065,442,5840,12738],[360,547,293,47.94856402182466,30.666666666666664,43.34851279476691,442,5844,12762],[390,524,286,47.96205240700318,31.624999999999996,43.373478015053024,442,5827,12804],[386,533,281,47.93133084288495,31.458333333333332,43.40453655824999,442,5822,12825],[356,539,305,47.917590511015305,29.958333333333332,43.416101107122145,462,5808,12845],[345,553,302,47.9538750945158,30.958333333333332,43.477167605185016,462,5804,12879],[391,523,286,48.0413383659906,31.416666666666664,43.57079343968018,462,5793,12896],[355,540,305,48.020672878966884,30.291666666666668,43.55511715633953,462,5783,12902],[410,515,275,48.110176810750026,32.875,43.63746669033228,462,5812,12912],[369,538,293,48.09101080527792,30.125,43.68896527904612,462,5796,12928],[370,513,317,48.14512523157967,30.416666666666664,43.74720287483188,462,5793,12951],[332,569,299,48.021312215334795,28.958333333333336,43.7343498749759,462,5784,12966],[392,505,303,48.04394354505182,30.375000000000004,43.783955335539694,462,5789,12991],[349,513,338,48.051157902524295,30.291666666666668,43.79813036859169,462,5785,13020],[391,512,297,48.11165400135567,32.208333333333336,43.80752652000957,484,5775,13051],[373,526,301,48.12102933442078,30.791666666666668,43.803141792115206,484,5778,13092],[400,507,293,48.172036616327105,32.166666666666664,43.84348740802407,484,5779,13137],[378,504,318,48.25281131306592,32.166666666666664,43.85942621521288,484,5781,13152],[389,552,259,48.246048883052374,31.374999999999996,43.838363503300144,484,5787,13180],[363,530,307,48.27062916228887,30.083333333333336,43.86356481884125,484,5769,13207],[375,526,299,48.24669631063462,30.333333333333336,43.861786267900435,484,5770,13219],[352,563,285,48.21001661166118,29.958333333333332,43.88281048416057,484,5772,13224],[403,519,278,48.195726114450046,31.333333333333336,43.89324459038599,484,5762,13236],[359,540,301,48.185413037610516,30.291666666666668,43.90262338917366,484,5780,13255],[355,532,313,48.22503168957043,29.583333333333332,44.013827502948864,503,5776,13272],[369,523,308,48.22877811264397,30.75,44.10802385300443,503,5786,13301],[378,529,293,48.24474482187161,31.5,44.21067047049905,503,5779,13321],[399,517,284,48.33463419436105,33.25,44.31456667516609,503,5789,13334],[348,569,283,48.280812417051365,28.999999999999996,44.38933081820239,503,5799,13334],[345,537,318,48.25613638192642,28.749999999999996,44.48168616050408,503,5804,13334],[371,536,293,48.275221096278166,30.916666666666664,44.58428203345881,503,5798,13334],[378,509,313,48.30891236681507,31.5,44.656948891909956,503,5828,13334],[377,522,301,48.3308950023757,31.416666666666664,44.72979518774113,503,5828,13334],[382,519,299,48.32154569375813,31.833333333333336,44.8113555532255,503,5825,13334],[375,523,302,48.355730996496675,31.25,44.88480819320423,528,5839,13334],[359,511,330,48.35114546669408,29.916666666666668,44.938093756002324,528,5830,13334],[371,525,304,48.41920677927568,30.916666666666664,45.06423248483174,528,5837,13334],[357,525,318,48.4355565201841,29.75,45.13599507301461,528,5841,13334],[374,548,278,48.453944948486495,31.166666666666664,45.184171122417766,528,5856,13334],[351,555,294,48.44979563585804,29.25,45.24664360265407,528,5844,13334],[372,535,293,48.48009826823989,31,45.33388660448362,528,5841,13334],[378,524,298,48.552696690031176,31.5,45.44417710501565,528,5847,13334],[389,523,288,48.56983390474582,32.416666666666664,45.53577018715551,528,5836,13334],[398,511,291,48.57592014228327,33.166666666666664,45.594154285697535,528,5848,13334],[367,530,303,48.59466614748443,30.583333333333336,45.63873975737497,554,5815,13334]],[[431,529,240,51.896234735447685,35.91666666666667,49.732924538734345,0,5054,0],[431,532,237,51.22912262327854,35.91666666666667,49.68104438129305,0,5111,0],[429,534,237,50.62611281341624,35.75,49.6369101603339,0,5199,0],[388,563,249,49.991517121676274,32.33333333333333,49.56389862379383,0,5283,0],[386,582,232,49.42078241860885,32.166666666666664,49.504832317984594,0,5370,0],[353,598,249,48.7667464917868,29.416666666666668,49.382687338291596,0,5434,0],[396,583,221,48.263886772443854,33,49.30728859152578,0,5530,0],[393,587,220,47.82421583064835,32.75,49.25199115302858,0,5623,0],[414,551,235,47.46795856419647,34.5,49.210928009841616,0,5666,0],[389,577,234,47.08762854572745,32.416666666666664,49.14106083379633,29,5697,0],[401,582,217,46.29694832101543,32.666666666666664,48.60958619581424,29,5702,0],[380,590,230,45.66091327286152,31.75,48.12120392254182,29,5706,1],[377,563,260,45.22687347995136,32.388888888888886,47.65060950079828,29,5708,7],[399,558,243,44.9101409896897,32.666666666666664,47.23652297791039,29,5730,29],[409,556,235,44.66108397364615,33.52777777777778,46.85760256592901,29,5736,69],[394,561,245,44.55462713860389,32.97222222222223,46.54977819019713,29,5743,156],[412,569,219,44.426162457305196,34.11111111111111,46.22723581493428,29,5741,252],[390,566,244,44.2933168395541,33.44444444444444,45.917336972779275,29,5740,302],[392,567,241,44.278772884492014,33.52777777777778,45.66772014477635,29,5759,332],[419,560,221,44.21373205454602,33.69444444444444,45.38240565983572,50,5777,389],[394,556,250,44.28752251569033,33.75,45.108490390758675,50,5795,464],[377,574,249,44.33137669429788,33.69444444444444,44.852984864092264,50,5805,552],[397,560,243,44.399751998262765,33.916666666666664,44.6272988847425,50,5815,662],[367,592,241,44.39917881362323,32.388888888888886,44.39572746183817,50,5834,756],[396,556,248,44.37194875895599,33.111111111111114,44.199034092144544,50,5839,868],[407,542,251,44.35994310081392,33.77777777777778,43.97432394844998,50,5850,910],[392,567,241,44.34981457755327,32.55555555555556,43.7558479825441,50,5861,949],[376,580,244,44.40057297269914,33.25,43.647667375897996,50,5859,994],[407,552,241,44.4038564112318,33.55555555555556,43.47860273270803,50,5876,1008],[411,562,227,44.46866995341596,33.916666666666664,43.350539059707046,76,5872,1038],[412,564,224,44.63004359393356,32.69444444444444,43.198240343437135,76,5902,1076],[427,540,233,44.881118799320944,35.138888888888886,43.11762698140869,76,5918,1121],[407,553,240,45.01860850752031,34.30555555555556,43.03114785504954,76,5906,1182],[404,575,221,45.16923156541863,35.55555555555556,42.92755997648581,76,5918,1236],[420,557,223,45.35795410912738,35.75,42.874525160470135,76,5944,1308],[387,583,230,45.39249667057619,34.05555555555556,42.786802198443525,76,5960,1358],[400,548,252,45.41271751399895,33.86111111111111,42.68357749845869,76,5985,1438],[407,563,230,45.52430906612214,35.86111111111111,42.64407728179871,76,6001,1484],[412,569,219,45.545295801995195,34.25,42.593994291630594,76,6025,1562],[406,571,223,45.662289740045395,35.27777777777778,42.575107023474914,96,6067,1610],[412,539,249,45.803837165181385,34.38888888888889,42.57437364401761,96,6080,1655],[425,563,212,45.95242075056568,34.88888888888889,42.57792792357075,96,6097,1707],[431,568,201,45.994416941501385,35.138888888888886,42.58582808460353,96,6104,1791],[438,528,234,46.072411650095404,35.61111111111111,42.56399765095394,96,6113,1851],[404,584,212,45.99589437774106,33.02777777777778,42.501573425335444,96,6130,1953],[410,574,216,46.10026572796602,34.02777777777778,42.51116658042458,96,6146,2038],[389,588,223,46.070664739263314,33.80555555555556,42.474823763624,96,6177,2098],[417,551,232,46.09903426057238,34.27777777777778,42.462528918583565,96,6190,2141],[395,569,236,46.12245371438148,34.52777777777778,42.41787300285773,96,6199,2207],[416,542,242,46.23413135669588,35.36111111111111,42.424197806246674,120,6227,2253],[405,573,222,46.26909572969085,33.416666666666664,42.3564243846849,120,6245,2309],[425,544,231,46.49289348070289,35.66666666666667,42.42275606204143,120,6255,2353],[405,558,237,46.58052459984298,34.22222222222222,42.43898111223608,120,6264,2417],[404,579,217,46.5822991807439,34.27777777777778,42.38942162194785,120,6287,2477],[415,544,241,46.70479479626319,35.61111111111111,42.42879931880002,120,6287,2539],[417,567,216,46.638224267453964,33.72222222222222,42.35393704750037,120,6301,2589],[403,567,230,46.71795943818325,35.083333333333336,42.364797969119884,120,6330,2636],[423,545,232,46.80148085614142,35.083333333333336,42.41646713318141,120,6316,2671],[435,551,214,46.81037884604845,34.47222222222222,42.382081734565176,120,6323,2726],[394,575,231,46.863568638679816,34.47222222222222,42.38211311300585,134,6332,2798],[424,553,223,46.87204822352075,34.5,42.35801351368753,134,6327,2883],[432,540,228,46.93547171848135,34.55555555555556,42.375749053557186,134,6308,2925],[424,543,233,46.9470661075919,35.16666666666667,42.34970784530454,134,6298,2983],[428,537,235,47.00902360725957,35.30555555555556,42.37745807431642,134,6262,3051],[399,576,225,47.04021805409419,34.44444444444444,42.404124618295505,134,6223,3108],[407,558,235,47.06888146751093,34.583333333333336,42.43907633280961,134,6208,3158],[423,552,225,47.0988702729109,35.388888888888886,42.447013907833195,134,6165,3197],[397,563,240,47.10586731581019,34.5,42.449570291096414,134,6111,3256],[441,552,207,47.1790642664847,36.41666666666667,42.51589211505349,134,6054,3293],[382,583,235,47.07539273361154,34.11111111111111,42.51732567699346,155,6001,3332],[421,568,211,47.20446031903974,34.833333333333336,42.51994138673069,155,5941,3372],[424,556,220,47.296915592334976,35.22222222222222,42.522325143742485,155,5883,3402],[424,558,218,47.34247076952003,34.77777777777778,42.53594376314292,155,5809,3446],[443,546,211,47.47074480733192,36.16666666666667,42.567102274805215,155,5748,3486],[434,553,213,47.386037493287546,34.97222222222222,42.535837712731706,155,5687,3523],[417,545,238,47.37238903099567,34.13888888888889,42.50567163407569,155,5614,3550],[414,569,217,47.49551183585718,36.16666666666667,42.55384212115423,155,5527,3565],[392,576,232,47.40395534519586,34.27777777777778,42.59028062682194,155,5460,3580],[443,554,203,47.38945517526242,35.66666666666667,42.56663056144725,155,5399,3607],[414,570,216,47.435580045604,34.80555555555556,42.59701450274931,170,5338,3653],[398,590,212,47.499194577403124,34.30555555555556,42.618451349937644,170,5274,3719],[439,548,213,47.51061460994073,34.416666666666664,42.622341343830044,170,5219,3777],[429,546,225,47.57463085757072,35.138888888888886,42.653906130282,170,5155,3812],[409,571,220,47.49673592540521,33.72222222222222,42.63454619570246,170,5110,3843],[432,570,198,47.505286689800435,34.25,42.64500972442003,170,5037,3901],[427,561,212,47.52634636875921,34.25,42.63501091260846,170,4982,3965],[403,561,236,47.61331552804819,34.94444444444444,42.686392898326375,170,4928,4023],[394,602,204,47.53943265409,34.13888888888889,42.67466512094783,170,4873,4074],[439,536,225,47.601288424066546,36.25,42.71170806095657,170,4815,4122],[405,567,228,47.541477276544704,34.30555555555556,42.70162848206785,191,4768,4178],[444,529,227,47.665915627814364,35,42.73282646179904,191,4716,4236],[433,527,240,47.90467123868782,37.55555555555555,42.79078961835431,191,4690,4288],[408,575,217,47.90580095714095,34.88888888888889,42.77350509674338,191,4662,4317],[401,586,213,47.90150096467715,33.30555555555556,42.79295470821501,191,4639,4352],[427,565,208,47.93781501214548,35.638888888888886,42.79927584163983,191,4619,4374],[386,594,220,47.85317153580716,33.58333333333333,42.799667409334226,191,4592,4394],[439,549,212,47.84238507117091,34.47222222222222,42.78767123304155,191,4550,4435],[429,553,218,47.8624407992629,34.47222222222222,42.78784728884625,191,4528,4477],[432,550,218,47.90763482872606,35.36111111111111,42.80196203798421,191,4522,4551],[415,553,232,47.857493949140654,34.13888888888889,42.82276403603709,206,4519,4620],[414,548,238,47.80617690415584,33.361111111111114,42.822623538163846,206,4543,4664],[429,555,216,47.897198675697396,34.69444444444444,42.90829286201291,206,4532,4721],[422,568,210,47.90452189026886,34.19444444444444,42.94017897420742,206,4542,4764],[410,587,203,47.906431898910434,34.166666666666664,42.96729485335253,206,4543,4797],[426,544,230,47.9563847357195,34.47222222222222,42.97520075085783,206,4551,4817],[414,550,236,48.01149141297534,35.25,42.97755446384572,206,4564,4851],[428,550,222,47.98595715860771,35.19444444444444,42.986163356568156,206,4561,4905],[420,584,196,47.93367298114264,35.19444444444444,43.00986474643348,206,4587,4967],[386,576,238,47.92994682089409,34.44444444444444,43.01096643925084,206,4594,5036],[418,545,237,47.85237245128914,34.08333333333333,42.95165712115067,226,4591,5127],[412,564,224,47.92412414335701,34.72222222222222,42.96965086385735,226,4619,5189],[449,543,208,48.052317903616625,35.47222222222222,43.03284051035793,226,4640,5215],[413,554,233,47.986107310405664,34.19444444444444,42.985812223166924,226,4655,5251],[413,537,250,48.118628913332756,34.22222222222222,43.076722964708054,226,4676,5293],[427,540,233,48.13355684993954,33.83333333333333,43.04366339860323,226,4709,5324],[418,575,207,48.1175865163733,34.25,43.00823001089823,226,4735,5373],[408,558,234,48.16498563860261,34.44444444444444,43.01122712845685,226,4752,5443],[402,578,220,48.10218398229309,33.05555555555556,43.03048092983597,226,4768,5485],[424,549,227,48.18627487814477,35.69444444444444,43.04830503556786,226,4787,5516],[446,516,238,48.20327941765373,35.388888888888886,43.068378168348794,241,4815,5541],[412,550,238,48.29097975966063,36.05555555555556,43.07502652847575,241,4842,5589],[400,546,254,48.235888819577305,33.83333333333333,43.09005161727842,241,4870,5661],[415,554,231,48.25259812295901,34.47222222222222,43.14090635122816,241,4873,5749],[416,560,224,48.386232987657394,35.388888888888886,43.184972885105836,241,4899,5832],[390,552,258,48.39155145584629,33.58333333333333,43.21870977434452,241,4924,5900],[394,572,234,48.291530493870034,33.25,43.16539178216118,241,4936,5957],[416,543,241,48.25059971769735,35,43.15144151682312,241,4959,6001],[397,558,245,48.27240980279433,33.33333333333333,43.19546946301003,241,4961,6057],[397,561,242,48.231920606338306,34.333333333333336,43.11545890470336,241,5003,6088],[425,545,230,48.22206338692839,34.94444444444444,43.12149147744389,256,5026,6128],[390,571,239,48.09444245570877,32.58333333333333,43.06611521289052,256,5042,6176],[424,536,240,48.13710341335257,34.25,43.05164712368903,256,5083,6244],[414,540,246,48.216925975804955,35.19444444444444,43.077840579155406,256,5088,6299],[403,556,241,48.12413854864923,33.69444444444444,43.02367728060084,256,5107,6345],[382,566,252,48.1261199699055,33.77777777777778,43.02375518102076,256,5131,6417],[419,553,228,48.1724798815274,34.19444444444444,43.01030501622029,256,5140,6466],[394,550,256,48.10706113238842,33.30555555555556,42.948777016248734,256,5136,6515],[394,539,267,48.09450514812555,33.58333333333333,42.890638657507,256,5153,6564],[434,517,249,48.128489959185195,33.88888888888889,42.87276580790893,256,5171,6628],[416,535,249,48.202958473072925,34.88888888888889,42.86951988972812,273,5202,6705],[428,522,250,48.28448107348698,34.27777777777778,42.907037917915645,273,5216,6755],[418,519,263,48.334560485491515,33.88888888888889,42.930197686084554,273,5218,6813],[409,544,247,48.320697735999815,33.38888888888889,42.9839927394145,273,5247,6880],[395,531,274,48.29694492065698,33.13888888888889,43.02232109649408,273,5274,6936],[363,594,243,48.10933362438329,31.694444444444443,42.9428789028915,273,5326,6992],[372,555,273,48.08938862331055,32.22222222222222,42.950350647539224,273,5351,7030],[416,519,265,48.11070835698185,32.80555555555556,42.96811961555633,273,5378,7073],[428,527,245,48.15985670042157,34.166666666666664,42.99194874753711,273,5405,7120],[390,567,243,48.047643488344605,32.55555555555556,42.953037436280226,273,5430,7145],[413,535,252,48.11101032665887,34.08333333333333,42.990493734478314,290,5458,7168],[385,563,252,48.064869072557926,33.02777777777778,42.93838273859071,290,5492,7216],[410,518,272,48.05894199168461,33.22222222222222,42.889885272628376,290,5499,7288],[405,548,247,48.085072607600175,33.72222222222222,42.89737315689495,290,5528,7348],[423,544,233,48.12434118597957,34.47222222222222,42.87961973594413,290,5550,7407],[423,512,265,48.18953622340731,33.02777777777778,42.908139375220166,290,5579,7459],[393,551,256,48.233868235378566,33.33333333333333,42.89823001491994,290,5598,7523],[386,544,270,48.22787960111639,32.83333333333333,42.8921848605713,290,5623,7584],[407,544,249,48.28845314481342,34.25,42.94086014290185,290,5665,7638],[403,528,269,48.3060400870744,33.22222222222222,42.9598413470901,290,5691,7706],[419,558,223,48.41541007063644,34.22222222222222,43.022426709505126,305,5723,7761],[423,527,250,48.40623937130549,34.47222222222222,43.03312444620363,305,5740,7822],[393,542,265,48.36802214045154,32.97222222222223,43.01482123838752,305,5740,7915],[409,552,239,48.39986335339238,35.02777777777778,42.973814436118886,305,5766,7960],[410,540,250,48.326665510481476,33.33333333333333,43.00607625796745,305,5747,8018],[399,555,246,48.39088751658091,34.05555555555556,43.06318447951057,305,5760,8065],[389,561,250,48.400290320733134,33.47222222222222,43.0772777232524,305,5785,8132],[392,556,252,48.323176032826105,31.666666666666664,43.02711764964195,305,5793,8172],[384,553,263,48.250003240871074,31.61111111111111,42.982938899146355,305,5793,8218],[383,574,243,48.21935988984919,32.58333333333333,42.9507920662475,305,5795,8256],[414,530,256,48.28584550146196,34.19444444444444,42.97504004402306,320,5778,8322],[419,520,261,48.281198157770895,33.72222222222222,42.99892861865312,320,5788,8390],[384,547,269,48.2571866870068,32.52777777777778,42.994582328295564,320,5806,8446],[386,515,299,48.20384757886041,33.38888888888889,42.931096195505155,320,5812,8513],[387,532,281,48.130164020749504,32.83333333333333,42.93295473054666,320,5837,8576],[406,535,259,48.14003690491786,33.80555555555556,42.93303201687395,320,5844,8639],[365,562,273,48.10845568134517,32.52777777777778,42.905804386626066,320,5876,8696],[398,547,255,48.14729623085712,32.80555555555556,42.959949179033245,320,5905,8730],[405,523,272,48.153581306008824,33.22222222222222,42.945981509986815,320,5929,8789],[371,540,289,48.07035356260855,30.805555555555557,42.94249071192453,320,5929,8828],[357,566,277,48.04835877088904,31.944444444444443,42.91518303974585,337,5935,8886],[393,513,294,48.1023334274831,32.611111111111114,42.893661941150484,337,5946,8927],[394,519,287,48.17288226887703,32.27777777777778,42.94434264388569,337,5963,8949],[413,521,266,48.24960421575104,32.80555555555556,42.99370722019273,337,5985,8989],[400,519,281,48.23002874445181,32.83333333333333,42.97727930894008,337,5990,9050],[390,517,293,48.27387181052343,33.22222222222222,43.01483772880981,337,6027,9118],[402,509,289,48.211009021289954,33,42.96963828417949,337,6037,9142],[396,498,306,48.29909598300064,32.611111111111114,42.98704292181197,337,6046,9176],[379,550,271,48.18885596570785,31.694444444444443,42.953792933260026,337,6040,9241],[395,530,275,48.24305972312217,32.55555555555556,42.93384712246744,337,6057,9301],[381,534,285,48.30480187457565,32.58333333333333,43.005465788461045,352,6076,9359],[363,527,310,48.26528070807228,32.27777777777778,43.031780090118964,352,6084,9397],[397,542,261,48.21731483930351,32.72222222222222,42.98447362067302,352,6100,9443],[400,534,266,48.20724577955032,32.75,42.98027791097056,352,6118,9509],[393,539,268,48.14671682488256,31.75,42.977820231800756,352,6131,9598],[368,540,292,48.12419959023023,31.5,43.00047619753723,352,6148,9685],[393,532,275,48.07865764714662,32.19444444444444,42.915064129050066,352,6140,9762],[375,526,299,48.1012422772374,31.194444444444446,42.90766422232788,352,6154,9814],[388,525,287,48.151348871006874,31.555555555555554,42.92592449241956,352,6163,9886],[371,543,286,48.05631569296268,31.13888888888889,42.91157158236794,352,6166,9919],[408,493,299,48.041339372284476,32.05555555555556,42.88148443737616,368,6153,9953],[391,527,282,48.02116340135936,31.88888888888889,42.83108133886385,368,6141,9995],[358,557,285,47.964344774911574,30.305555555555557,42.824283135537215,368,6115,10069],[383,535,282,48.00421746432025,31.75,42.80663970521623,368,6098,10110],[390,541,269,48.004821262423825,31.11111111111111,42.808398255228965,368,6086,10161],[393,539,268,47.991280702094855,31.13888888888889,42.76455926869304,368,6067,10219],[396,514,290,48.134052734253395,32.83333333333333,42.82456765817114,368,6050,10271],[396,505,299,48.151031058430874,32.88888888888889,42.830359353779876,368,6041,10335],[380,539,281,48.161444217061295,32.611111111111114,42.840088777134426,368,6032,10417],[374,537,289,48.18380320806226,30.944444444444446,42.83598202062794,368,6018,10507],[381,540,279,48.155019198046794,32.111111111111114,42.8436243519096,385,6038,10567],[369,545,286,48.17400085498782,31.194444444444446,42.88741662952397,385,6055,10631],[351,544,305,48.031605152801255,29.916666666666668,42.8237733958037,385,6029,10719],[379,534,287,48.02782615492365,32.25,42.78985716463041,385,6017,10742],[369,534,297,48.098965841291026,31.944444444444443,42.83389052100109,385,5998,10791],[411,494,295,48.12774761605571,32.80555555555556,42.85293205068104,385,5971,10872],[357,545,298,48.14204200668368,31.36111111111111,42.84472417520126,385,5969,10954],[409,496,295,48.196409890466335,33.361111111111114,42.87790416422197,385,5984,11047],[378,510,312,48.25614862381994,32.111111111111114,42.891569856878306,385,5977,11118],[358,542,300,48.183329989284246,30.11111111111111,42.87379092062499,385,5958,11183],[359,593,248,48.07505875772828,31.222222222222225,42.84940232761698,400,5950,11227],[397,513,290,48.106652301779846,32.083333333333336,42.80537645989658,400,5955,11282],[364,543,293,48.07096513274358,31.555555555555554,42.85236787203946,400,5949,11347],[380,529,291,48.0754110984611,29.944444444444446,42.87529183163302,400,5928,11391],[379,526,295,48.091379145280435,31.027777777777775,42.89237889169593,400,5911,11445],[408,494,298,48.13978453572202,32.05555555555556,42.87082609501867,400,5896,11500],[381,534,285,48.176513776394266,31.805555555555554,42.87141422237432,400,5909,11554],[394,528,278,48.15860361135482,31,42.85952002576213,400,5907,11580],[357,562,281,48.10209291409392,30.527777777777775,42.832015654370345,400,5896,11607],[383,522,295,48.06474550159855,31.027777777777775,42.81177760294306,400,5900,11659],[407,505,288,48.16105551965737,32.19444444444444,42.86988118812544,413,5888,11698],[378,533,289,48.17340050563184,31.666666666666664,42.90129916901973,413,5895,11767],[390,543,267,48.153070272737025,32.77777777777778,42.86103911312566,413,5913,11850],[374,528,298,48.138581252344636,31.166666666666664,42.88078251880446,413,5894,11897],[390,522,288,48.22418040469995,31.833333333333336,42.997436454076706,413,5903,11935],[380,525,295,48.18687311211588,32.22222222222222,43.019148699888596,413,5897,11969],[358,536,306,48.102825613734844,31.444444444444446,42.98192654202759,413,5917,12008],[380,510,310,48.08375334198222,30.944444444444446,42.991847207239076,413,5899,12045],[382,519,299,48.110782526169,32.58333333333333,42.96207829291807,413,5888,12101],[383,499,318,48.14732249954504,32.388888888888886,42.964290885779484,413,5884,12167],[370,523,307,48.09561243166665,30.86111111111111,42.94125872325267,427,5882,12193],[378,531,291,48.09782884363362,31.055555555555554,42.969528054108544,427,5880,12225],[389,534,277,48.060580870368696,31.444444444444446,42.95747247116794,427,5870,12257],[350,561,289,47.920632960562955,30.138888888888886,42.892961282230424,427,5862,12275],[388,544,268,47.92123516523886,32.27777777777778,42.88563718273337,427,5888,12302],[377,545,278,47.85106565212683,30.777777777777775,42.87744066759164,427,5897,12340],[381,540,279,47.91964552630066,33.33333333333333,42.869217551968106,427,5874,12357],[378,521,301,47.91748505669465,30.944444444444446,42.877453231252986,427,5898,12390],[332,537,331,47.82854533827145,28.388888888888893,42.838448750693985,427,5893,12422],[364,535,301,47.76904640147857,31.027777777777775,42.767446495341076,427,5869,12485],[360,509,331,47.885657925608854,31.833333333333336,42.88328907854456,442,5849,12571],[390,509,301,47.85272679613173,30.5,42.92606692388265,442,5864,12637],[367,540,293,47.864820288142276,29.833333333333336,43.02026375807085,442,5857,12701],[389,510,301,47.943943153113366,32.5,43.121849971540456,442,5846,12734],[391,527,282,47.914880212691536,31.333333333333336,43.182967625974726,442,5842,12748],[409,490,301,47.998547473251826,31.791666666666668,43.23904698555938,442,5832,12768],[369,535,296,47.959075442590084,30.833333333333336,43.26572726434541,442,5846,12801],[361,547,292,47.953530849171294,30.625000000000004,43.35134511578793,442,5849,12825],[390,524,286,47.97145123863496,31.624999999999996,43.37886299979907,442,5829,12867],[386,533,281,47.94099612294369,31.458333333333332,43.40975731877217,442,5822,12888],[355,541,304,47.9143149130226,29.875,43.41607467640314,462,5808,12908],[344,555,301,47.94744219093113,30.916666666666664,43.47387225923425,462,5802,12942],[391,525,284,48.02763845228625,31.416666666666664,43.56715290178359,462,5792,12959],[355,540,305,48.00939283456395,30.333333333333336,43.551244277077,462,5782,12965],[410,515,275,48.095763610390414,32.83333333333333,43.630465322874215,462,5814,12975],[368,539,293,48.07526303504991,30.083333333333336,43.68075430295532,462,5796,12991],[370,513,317,48.1306772147484,30.416666666666664,43.73791106754836,462,5793,13014],[332,570,298,48.00922830977852,28.958333333333336,43.725459699425016,462,5782,13029],[392,504,304,48.02734062327871,30.375000000000004,43.77469938829604,462,5790,13054],[348,512,340,48.03035675209195,30.25,43.78422649485475,462,5786,13083],[392,512,296,48.09949253685278,32.25,43.79506675192883,484,5775,13114],[372,527,301,48.116107645915136,30.75,43.791829728517605,484,5776,13155],[400,507,293,48.16627787422556,32.083333333333336,43.83213751036544,484,5778,13200],[378,504,318,48.249218222134104,32.166666666666664,43.847989114301576,484,5779,13215],[388,553,259,48.24415119927063,31.291666666666668,43.82890266335725,484,5787,13243],[362,530,308,48.265315271118936,30,43.852711496622284,484,5771,13271],[374,527,299,48.24607707486471,30.333333333333336,43.85382884837537,484,5773,13283],[353,562,285,48.20962693222181,30,43.874735255107474,484,5775,13288],[403,519,278,48.19462139815547,31.333333333333336,43.884588552001006,484,5761,13300],[359,541,300,48.18833031412176,30.291666666666668,43.89471660404204,484,5778,13319],[354,534,312,48.22334199457691,29.5,44.00384984466739,503,5777,13336],[367,525,308,48.22313910125879,30.583333333333336,44.096630566021936,503,5785,13365],[379,527,294,48.24055243940607,31.583333333333336,44.1999392052455,503,5777,13385],[399,515,286,48.330279377168324,33.25,44.30383332347272,503,5789,13398],[347,570,283,48.27201482657618,28.916666666666668,44.37640520299045,503,5799,13398],[345,537,318,48.2475847733648,28.749999999999996,44.46844687678006,503,5803,13398],[371,536,293,48.26689579107694,30.916666666666664,44.571069020209194,503,5798,13398],[378,509,313,48.30079526070547,31.5,44.643761623725396,503,5830,13398],[377,523,300,48.320849439430425,31.416666666666664,44.715690159678786,503,5826,13398],[381,520,299,48.312232617190666,31.75,44.79784655782613,503,5822,13398],[375,524,301,48.34298514073012,31.25,44.86927687987599,528,5835,13398],[361,509,330,48.345683059769954,30.083333333333336,44.92557984223131,528,5829,13398],[370,524,306,48.41480514528663,30.833333333333336,45.05307757408753,528,5833,13398],[359,522,319,48.43953079729528,29.916666666666668,45.12890884073624,528,5843,13398],[375,547,278,48.45673173047661,31.25,45.176467721643036,528,5856,13398],[350,556,294,48.44722325567007,29.166666666666668,45.236626215021,528,5844,13398],[375,531,294,48.47708879218138,31.25,45.323657435096784,528,5840,13398],[378,524,298,48.549525085771805,31.5,45.43495821137504,528,5846,13398],[389,523,288,48.56651314254165,32.416666666666664,45.52640947513377,528,5836,13398],[398,511,291,48.57246215476991,33.166666666666664,45.58473892986384,528,5847,13398],[367,530,303,48.59108191268659,30.583333333333336,45.6293028152819,554,5814,13398]]],"late":[[48.333521842997484,30.93055555555556,44.57201477326809,70],[48.3315238219981,30.93055555555556,44.568320259587566,70],[48.32736805899876,30.92777777777778,44.55759720312179,70]],"saves":[{"version":4,"influence":false,"seed":20261224,"count":1200,"name":"同一座小镇","path":[["home","child","b1",null,[1],0],["home","child","b2",null,[1],0],["home","child","b3",null,[1],0],["home","child","b4",null,[1],0],["home","child","b5",null,[1],0],["home","child","b6",null,[1],0],["home","child","b7",null,[1],0],["home","child","b8",null,[1],0],["home","child","b9",null,[1],0],["home","child","b10",null,[1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["home","thread","th-home-study-1-start",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","thread","th-home-study-2-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["home","thread","th-home-study-3-00",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["library","thread","th-library-study-1-start",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","story","a01",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","story","a02",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","thread","th-library-adult-1-start",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","story","a03",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["home","thread","th-home-adult-1-start",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","story","a04",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["home","thread","th-home-adult-2-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","thread","th-home-adult-3-00",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","story","e01",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["home","thread","th-home-elder-1-start",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["home","thread","th-home-elder-2-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1],0],["library","game","library-0",null,[1,1],0],["library","practice","solo-library",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],1],["library","game","library-1",null,[1,1],0],["home","practice","solo-home",null,[1,1],1],["library","thread","th-library-elder-1-start",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["park","game","park-0",null,[1,1],0],["park","practice","solo-park",null,[1,1],1],["school","game","school-1",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],1],["park","game","park-1",null,[1,1],0],["library","practice","solo-library",null,[1,1],2],["school","game","school-0",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],2],["workshop","game","workshop-0",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["gym","game","gym-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],2],["gym","game","gym-1",null,[1,1],1],["park","practice","solo-park",null,[1,1],2],["home","game","home-0",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],2],["home","game","home-1",null,[1,1],2],["library","practice","solo-library",null,[1,1],0],["park","game","park-1",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],0],["school","game","school-0",null,[1,1],0],["home","practice","solo-home",null,[1,1],0],["workshop","game","workshop-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],0],["library","game","library-0",null,[1,1],0],["park","practice","solo-park",null,[1,1],0],["library","game","library-1",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],0],["park","game","park-0",null,[1,1],2],["library","practice","solo-library",null,[1,1],1],["school","game","school-1",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],1],["workshop","game","workshop-1",null,[1,1],0],["home","practice","solo-home",null,[1,1],1],["school","game","school-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],0],["park","practice","solo-park",null,[1,1],1],["gym","game","gym-0",null,[1,1],0],["workshop","practice","solo-workshop",null,[1,1],1],["gym","game","gym-1",null,[1,1],0],["library","practice","solo-library",null,[1,1],2],["home","game","home-0",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],2],["home","thread","th-home-elder-3-00",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["park","game","park-0",null,[1,1],0],["school","practice","solo-school",null,[1,1],2],["park","game","park-1",null,[1,1],0],["park","practice","solo-park",null,[1,1],2],["school","game","school-0",null,[1,1],0],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["gym","practice","solo-gym",null,[1],0],["home","practice","solo-home",null,[1],0],["school","practice","solo-school",null,[1],0],["park","practice","solo-park",null,[1],0],["workshop","practice","solo-workshop",null,[1],0],["library","practice","solo-library",null,[1],1],["gym","practice","solo-gym",null,[1],1],["home","practice","solo-home",null,[1],1],["school","practice","solo-school",null,[1],1],["park","practice","solo-park",null,[1],1],["workshop","practice","solo-workshop",null,[1],1],["library","practice","solo-library",null,[1],2],["gym","practice","solo-gym",null,[1],2],["home","practice","solo-home",null,[1],2],["school","practice","solo-school",null,[1],2],["park","practice","solo-park",null,[1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["home","story","e75",null,[1],0]],"at":null},{"version":4,"influence":false,"seed":20261224,"count":1200,"name":"同一座小镇","path":[["home","child","b1",null,[1],0],["home","child","b2",null,[1],0],["home","child","b3",null,[1],0],["home","child","b4",null,[1],0],["home","child","b5",null,[1],0],["home","child","b6",null,[1],0],["home","child","b7",null,[1],0],["home","child","b8",null,[1],0],["home","child","b9",null,[1],0],["home","child","b10",null,[1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["home","thread","th-home-study-1-start",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","thread","th-home-study-2-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["home","thread","th-home-study-3-00",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["library","thread","th-library-study-1-start",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","story","a01",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","story","a02",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","thread","th-library-adult-1-start",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","story","a03",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["home","thread","th-home-adult-1-start",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","story","a04",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["home","thread","th-home-adult-2-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","thread","th-home-adult-3-00",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","story","e01",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["home","thread","th-home-elder-1-start",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["home","thread","th-home-elder-2-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1],0],["library","game","library-0",null,[1,1],1],["library","practice","solo-library",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],1],["library","game","library-1",null,[1,1],1],["home","practice","solo-home",null,[1,1],1],["library","thread","th-library-elder-1-start",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["park","game","park-0",null,[1,1],1],["park","practice","solo-park",null,[1,1],1],["school","game","school-1",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],1],["park","game","park-1",null,[1,1],1],["library","practice","solo-library",null,[1,1],2],["school","game","school-0",null,[1,1],0],["gym","practice","solo-gym",null,[1,1],2],["workshop","game","workshop-0",null,[1,1],1],["home","practice","solo-home",null,[1,1],2],["gym","game","gym-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],2],["gym","game","gym-1",null,[1,1],2],["park","practice","solo-park",null,[1,1],2],["home","game","home-0",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],2],["home","game","home-1",null,[1,1],0],["library","practice","solo-library",null,[1,1],0],["park","game","park-1",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],0],["school","game","school-0",null,[1,1],1],["home","practice","solo-home",null,[1,1],0],["workshop","game","workshop-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],0],["library","game","library-0",null,[1,1],1],["park","practice","solo-park",null,[1,1],0],["library","game","library-1",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],0],["park","game","park-0",null,[1,1],0],["library","practice","solo-library",null,[1,1],1],["school","game","school-1",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],1],["workshop","game","workshop-1",null,[1,1],1],["home","practice","solo-home",null,[1,1],1],["school","game","school-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],1],["park","practice","solo-park",null,[1,1],1],["gym","game","gym-0",null,[1,1],1],["workshop","practice","solo-workshop",null,[1,1],1],["gym","game","gym-1",null,[1,1],1],["library","practice","solo-library",null,[1,1],2],["home","game","home-0",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],2],["home","thread","th-home-elder-3-00",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["park","game","park-0",null,[1,1],1],["school","practice","solo-school",null,[1,1],2],["park","game","park-1",null,[1,1],1],["park","practice","solo-park",null,[1,1],2],["school","game","school-0",null,[1,1],1],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["gym","practice","solo-gym",null,[1],0],["home","practice","solo-home",null,[1],0],["school","practice","solo-school",null,[1],0],["park","practice","solo-park",null,[1],0],["workshop","practice","solo-workshop",null,[1],0],["library","practice","solo-library",null,[1],1],["gym","practice","solo-gym",null,[1],1],["home","practice","solo-home",null,[1],1],["school","practice","solo-school",null,[1],1],["park","practice","solo-park",null,[1],1],["workshop","practice","solo-workshop",null,[1],1],["library","practice","solo-library",null,[1],2],["gym","practice","solo-gym",null,[1],2],["home","practice","solo-home",null,[1],2],["school","practice","solo-school",null,[1],2],["park","practice","solo-park",null,[1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["home","story","e75",null,[1],0]],"at":null},{"version":4,"influence":false,"seed":20261224,"count":1200,"name":"同一座小镇","path":[["home","child","b1",null,[1],0],["home","child","b2",null,[1],0],["home","child","b3",null,[1],0],["home","child","b4",null,[1],0],["home","child","b5",null,[1],0],["home","child","b6",null,[1],0],["home","child","b7",null,[1],0],["home","child","b8",null,[1],0],["home","child","b9",null,[1],0],["home","child","b10",null,[1],0],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["home","thread","th-home-study-1-start",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","thread","th-home-study-2-0",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],0],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["home","thread","th-home-study-3-00",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["library","thread","th-library-study-1-start",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","story","a01",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","story","a02",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["library","thread","th-library-adult-1-start",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","story","a03",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["home","thread","th-home-adult-1-start",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],0],["park","story","a04",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["home","thread","th-home-adult-2-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["park","game","park-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","thread","th-home-adult-3-00",null,[1,1,1],0],["park","game","park-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],0],["school","practice","solo-school",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],1],["gym","game","gym-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","story","e01",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["park","practice","solo-park",null,[1,1,1],2],["home","thread","th-home-elder-1-start",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["gym","game","gym-0",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],1],["workshop","practice","solo-workshop",null,[1,1,1],1],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],1],["home","practice","solo-home",null,[1,1,1],2],["library","game","library-1",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],1],["school","practice","solo-school",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["home","game","home-0",null,[1,1,1],1],["library","practice","solo-library",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["home","thread","th-home-elder-2-0",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["school","game","school-1",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],0],["workshop","practice","solo-workshop",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],1],["home","game","home-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],1],["park","game","park-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],1],["workshop","game","workshop-0",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],1],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],1],["library","game","library-1",null,[1,1,1],2],["park","game","park-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],1],["gym","practice","solo-gym",null,[1,1,1],2],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],0],["home","practice","solo-home",null,[1,1,1],2],["gym","game","gym-0",null,[1,1,1],2],["park","game","park-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],2],["gym","game","gym-1",null,[1,1,1],0],["workshop","game","workshop-0",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],0],["home","game","home-1",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1,1],2],["library","game","library-0",null,[1,1,1],2],["school","game","school-1",null,[1,1,1],2],["library","practice","solo-library",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["home","game","home-0",null,[1,1,1],2],["gym","practice","solo-gym",null,[1,1,1],0],["school","game","school-0",null,[1,1,1],2],["workshop","game","workshop-0",null,[1,1,1],2],["home","practice","solo-home",null,[1,1,1],0],["library","game","library-1",null,[1,1,1],0],["gym","game","gym-0",null,[1,1,1],2],["school","practice","solo-school",null,[1,1,1],0],["gym","game","gym-1",null,[1,1,1],2],["home","game","home-1",null,[1,1,1],2],["park","practice","solo-park",null,[1,1,1],0],["workshop","game","workshop-1",null,[1,1,1],2],["school","game","school-0",null,[1,1,1],2],["workshop","practice","solo-workshop",null,[1,1],0],["library","game","library-0",null,[1,1],2],["library","practice","solo-library",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],1],["library","game","library-1",null,[1,1],2],["home","practice","solo-home",null,[1,1],1],["library","thread","th-library-elder-1-start",null,[1,1],0],["school","practice","solo-school",null,[1,1],1],["park","game","park-0",null,[1,1],2],["park","practice","solo-park",null,[1,1],1],["school","game","school-1",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],1],["park","game","park-1",null,[1,1],2],["library","practice","solo-library",null,[1,1],2],["school","game","school-0",null,[1,1],1],["gym","practice","solo-gym",null,[1,1],2],["workshop","game","workshop-0",null,[1,1],2],["home","practice","solo-home",null,[1,1],2],["gym","game","gym-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],2],["gym","game","gym-1",null,[1,1],0],["park","practice","solo-park",null,[1,1],2],["home","game","home-0",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],2],["home","game","home-1",null,[1,1],1],["library","practice","solo-library",null,[1,1],0],["park","game","park-1",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],0],["school","game","school-0",null,[1,1],2],["home","practice","solo-home",null,[1,1],0],["workshop","game","workshop-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],0],["library","game","library-0",null,[1,1],2],["park","practice","solo-park",null,[1,1],0],["library","game","library-1",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],0],["park","game","park-0",null,[1,1],1],["library","practice","solo-library",null,[1,1],1],["school","game","school-1",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],1],["workshop","game","workshop-1",null,[1,1],2],["home","practice","solo-home",null,[1,1],1],["school","game","school-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],1],["workshop","game","workshop-0",null,[1,1],2],["park","practice","solo-park",null,[1,1],1],["gym","game","gym-0",null,[1,1],2],["workshop","practice","solo-workshop",null,[1,1],1],["gym","game","gym-1",null,[1,1],2],["library","practice","solo-library",null,[1,1],2],["home","game","home-0",null,[1,1],2],["gym","practice","solo-gym",null,[1,1],2],["home","thread","th-home-elder-3-00",null,[1,1],0],["home","practice","solo-home",null,[1,1],2],["park","game","park-0",null,[1,1],2],["school","practice","solo-school",null,[1,1],2],["park","game","park-1",null,[1,1],2],["park","practice","solo-park",null,[1,1],2],["school","game","school-0",null,[1,1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["gym","practice","solo-gym",null,[1],0],["home","practice","solo-home",null,[1],0],["school","practice","solo-school",null,[1],0],["park","practice","solo-park",null,[1],0],["workshop","practice","solo-workshop",null,[1],0],["library","practice","solo-library",null,[1],1],["gym","practice","solo-gym",null,[1],1],["home","practice","solo-home",null,[1],1],["school","practice","solo-school",null,[1],1],["park","practice","solo-park",null,[1],1],["workshop","practice","solo-workshop",null,[1],1],["library","practice","solo-library",null,[1],2],["gym","practice","solo-gym",null,[1],2],["home","practice","solo-home",null,[1],2],["school","practice","solo-school",null,[1],2],["park","practice","solo-park",null,[1],2],["workshop","practice","solo-workshop",null,[1],2],["library","practice","solo-library",null,[1],0],["home","story","e75",null,[1],0]],"at":null}]}};
 function create({modal,link,I,attr,fmt}){
   if(!data)return {button:'',handlers:{}};
   let r=300,mode='on',average=false;
   const routes=['合作','争取','守成'];
   const peak=data.on.series.reduce((best,d,i)=>d[0]>data.on.series[best][0]?i:best,0)+1;
   const labels=['末场合作人数','末场争取人数','末场守成人数','公共互信','整轮合作率','人均资源','累计完工','熟人关系（对）','转述总人次'];
   const lateLabels=['平均互信','平均合作率','平均资源','新增完工'];
   const find=id=>document.getElementById('paired-'+id);
   const head=`<thead><tr><th>玩家倾向</th>${routes.map(a=>'<th scope="col">'+a+'</th>').join('')}</tr></thead>`;
   function table(){
     const group=data[mode],rows=average?group.late:group.rows.map(line=>line[r-1]);
     const number=(x,i)=>i===4?x.toFixed(2)+'%':i===3||i===5?x.toFixed(2):fmt(x);
     return `<table class="pairTable" aria-label="合作、争取与守成三条人生">${head}<tbody>${(average?lateLabels:labels).map((name,k)=>`<tr><th scope="row">${name}</th>${rows.map(row=>'<td>'+number(row[k],average?k+3:k)+'</td>').join('')}</tr>`).join('')}</tbody></table>`;
   }
   function paint(){
     const host=find('plot');if(!host)return;
     const width=Math.max(195,host.clientWidth),height=180,x=i=>29+(width-47)*(i-1)/299;
     const high=Math.ceil(data.on.series[peak-1][0]/50)*50,y=n=>height-26-(height-41)*n/high;
     const plot=(k,i)=>`<path class="paired-${k}" d="M${data[k].series.map((d,j)=>x(j+1).toFixed(1)+','+y(d[i]).toFixed(1)).join(' L')}" fill="none" stroke-width="${k==='on'?1.7:1.4}" />`;
     const q=r-1,[a,b]=data.on.series[q],c=data.off.series[q][0];
     host.innerHTML=`<svg width="100%" height="${height}" role="img" aria-label="三线行动不同的居民。第 ${r} 回合，开启 ${a} 人，关闭 ${c} 人。">
       ${[0,50,100,150,200,250].filter(v=>v<=high).map(v=>`<path d="M28,${y(v)}H${width-15}" stroke="#e1e6dd"/><text x="22" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
       ${(width<390?[1,100,200,300]:[1,50,100,150,200,250,300]).map(i=>`<text x="${x(i)}" y="${height-6}" text-anchor="middle">${i}</text>`).join('')}
       ${plot('on',0)}${plot('off',0)}
       <path d="M${x(r)},15V${y(0)}" stroke="#6a786e" stroke-dasharray="3 4"/>
       <circle cx="${x(r)}" cy="${y(a)}" r="4.2" fill="#177359"/><circle cx="${x(r)}" cy="${y(c)}" r="3.7" fill="#ac5626"/>
       <text x="${x(peak)}" y="${y(data.on.series[peak-1][0])-9}" text-anchor="middle">峰值 ${data.on.series[peak-1][0]}</text></svg>`;
     find('at').textContent='第 '+r+' 回合';
     find('r').value=String(r);
     find('r').setAttribute('aria-valuetext',find('at').textContent);
     find('legend').innerHTML=`<span>开启 ${a} 人</span><span>关闭 ${c} 人</span><span>人间篇 ${data.old[q]} 人</span>`;
     find('remote').textContent='开启时，有 '+b+' 位行动不同的居民，在三条人生的 300 回合里都没和玩家同场。';
     find('table').innerHTML=table();
     for(const el of document.querySelectorAll('#paired-controls button'))el.setAttribute('aria-pressed',String(el.dataset.v===mode||el.dataset.v===(average?'avg':'now')));
     find('table-caption').textContent=(mode==='on'?'开启':'关闭')+'关系对决策的影响 · '+(average?'第 271–300 回合':'第 '+r+' 回合');
   }
   function compare(){
     modal('相同起点，三种人生',`<div class="pairView"><p class="hint">实验小镇 ${data.seed} · 1,200 位居民 · 同一份日程 · 496 场邀约。每种人生以 80% 概率选择偏好的做法。查看对照不会改变你的人生。</p>
       <div class="titleLine"><h3>三条人生里，末场行动不同的居民</h3><label for="paired-r" id="paired-at"></label></div>
       <div class="paired-legend" id="paired-legend"></div>
       <div id="paired-plot"></div>
       <input type="range" aria-label="选择回合" min="1" max="300" value="${r}" step="1" id="paired-r">
       <div class="qxTools">${[[1,'初生'],[peak,'人数峰值'],[279,'最后一次邀约'],[300,'终章']].map(([v,t])=>link('pairedGo',t,v)).join('')}</div>
       <p id="paired-remote" aria-live="polite"></p>
       <div id="paired-controls">${[['on','开启'],['off','关闭'],['now','选中回合'],['avg','末 30 回合']].map(([v,t])=>`<button ${attr('pairedMode',v)}>${t}</button>`).join('')}</div>
       <h3 id="paired-table-caption"></h3><div id="paired-table"></div>
       <details><summary>${data.runs} 个起点与统计口径</summary>
         <p>每个起点按相同的居民、关系、职业、排班、个人日程和世界随机数模拟六次。三种倾向各运行两次。关闭时，居民仍会见面、学习、传话，熟人的选择和转述不再直接进入自己的决策。</p>
         <p>逐一比对同一居民在三条人生里每回合最后一次选择，至少一条不一样就计一人。换代时计离开者最后的行动。末场有差异的人数，开启时为 ${data.on.range.join('–')} 人，关闭时为 ${data.off.range.join('–')} 人。人间篇的数值仅供参考，职业等规则也有变化。</p>
         <p>整轮合作率计入当轮全部居民行动，末期均值给每回合相同权重。转述按收到消息的人次累加，居民听过之后仍可能保持原有做法。同桌人选和后续公共工程也可能变化。</p>
       </details>
       <details><summary>下载当前开关下的三份实验存档</summary><p>先在游戏设置中导出自己的人生，再导入要查看的结局。可以从手记中回到任意一场重选。</p>
       <div class="qxTools">${routes.map((t,i)=>link('pairedSave',I('export',15)+t,i)).join('')}</div></details></div>`,true);
     find('r').oninput=e=>go(+e.target.value);paint();
   }
   function go(v){r=+v;average=false;paint()}
   function pairedMode(v){if(v==='on'||v==='off')mode=v;else average=v==='avg';paint()}
   function pairedSave(v){
     const d=data[mode].saves[+v],a=document.createElement('a');
     const url=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));
     a.download='青溪篇-'+(mode==='on'?'开启':'关闭')+'-'+routes[+v]+'-'+data.seed+'.json';a.href=url;a.click();
     setTimeout(()=>URL.revokeObjectURL(url),3000);
   }
   window.addEventListener('resize',()=>{if(find('plot')?.offsetWidth)paint()});
   return {button:link('compare',I('chart',16)+'三种人生对照','','secondary'),handlers:{compare,pairedGo:go,pairedMode,pairedSave}};
 }
 globalThis.PairedLives={create};
})();

;
(() => {
'use strict';
const $=s=>document.querySelector(s), el=$('#app'), dialog=$('#sheet');
const {stats,kinds,actions,chapters,tracks,flags}=Life;
const icons={
 play:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
 book:'M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 people:'M16 21v-2q0-5-7-5t-7 5v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM17 4q5 3 0 7m1 4q4 1 4 6',
 town:'M2 21h20M4 21V10l5-4 5 4v11m0-9h6v9M9 21v-6m7-7V3h4v6',
 save:'M5 18a5 5 0 0 1 0-10 7 7 0 0 1 13 1 5 5 0 0 1 1 9m-11-3 3 3 5-6',
 audio:'M11 5 6 9H2v6h4l5 4ZM15 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M11 5 6 9H2v6h4l5 4ZM16 10l5 5m0-5-5 5',
 settings:'M9 5l1-3h4l1 3 2 1 3-.4 2 3.5-2 2v2l2 2-2 3.4-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5L7 6zM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0Z',
 right:'m9 5 7 7-7 7', left:'m15 5-7 7 7 7', fast:'m3 5 9 7-9 7zm10 0 9 7-9 7z',
 leaf:'M12 21v-5Q12 9 3 9q0 7 9 7M12 15Q10 4 21 3q0 10-9 10M6 21h12',
 school:'m2 8 10-5 10 5-10 5zM5 10v6q7 5 14 0v-6m3-2v8',
 work:'M3 7h18v13H3zM9 7V4h6v3M3 11q9 4 18 0M12 12v3',
 sunset:'M2 17h20m-17 4h14M6 17a6 6 0 0 1 12 0M12 3v4M3 9l2 2m16-2-2 2',
 pin:'M19.5 10C19.5 16 12 22 12 22S4.5 16 4.5 10a7.5 7.5 0 1 1 15 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 edit:'m14 5 5 5M4 20l5-1L21 7l-4-4L5 15Z',
 fork:'M12 21v-7q0-7-8-7m0 0 4-4M4 7l4 4m4 3q0-7 8-7m0 0-4-4m4 4-4 4',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.2',
 check:'m4 12 5 5 11-11', close:'m6 6 12 12m0-12L6 18',
 health:'M20 5q-4-4-8 1-4-5-8-1-5 6 8 16Q25 11 20 5Zm-17 7h5l2-3 3 6 2-3h6',
 energy:'M14 2 4 14h7l-1 8 10-12h-7Z',
 mood:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 14q4 5 8 0M9 9v1m6-1v1',
 family:'M20 5q-4-4-8 1-4-5-8-1-5 6 8 16Q25 11 20 5Z',
 skill:'M15 3a6 6 0 0 0-6 8L3 17q-2 3 2 4l8-7a6 6 0 0 0 8-7l-5 4-3-4 4-4z',
 art:'M13 22a10 10 0 1 1 9-11c0 5-8 2-8 5s4 5-1 6M7 10v.4M11 6v.4M17 8v.4M7 15v.4',
 nerve:'M6 21V4q4-2 7 0t7 0v10q-4 2-7 0t-7 0',
 money:'M16 14c0-4-13-4-13 0s13 4 13 0v4c0 4-13 4-13 0v-4M9 10V6c0-4 12-4 12 0S9 10 9 6m12 0v9l-2 2m2-7-3 2',
 freedom:'m2 10 20-7-8 18-4-7Zm8 4L22 3M10 14v6l3-2',
 meaning:'m12 2 3 7 7 .5-5.5 5 1.5 7-6-4-6 4 1.5-7L2 9.5 9 9Z',
 time:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM12 6v6l4 2',
 undo:'M4 10h10a6 6 0 1 1 0 12H8M4 10l5-5m-5 5 5 5',
 chart:'M4 20V9m8 11V4m8 16v-8',
 pen:'M3 21q6-10 17-17M7 16Q5 5 21 2q-1 9-6 12h-4l2 2-6 1Z',
 export:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
 flip:'M3 8h18l-4-4M21 16H3l4 4',
 spark:'M10 3q0 9 8 10-8 1-8 9-1-8-8-9 7-1 8-10m9-2v6m-3-3h6',
 calendar:'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18M8 15h1m5 0h1'
};
icons.home='M3 11l9-8 9 8M5 10v10h14V10m-9 10v-6h4v6';icons.social=icons.people;icons.mind=icons.book;
const I=(id,size=18)=>`<svg class="icon i-${id}" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="${icons[id]}"/></svg>`;
const escapeHtml=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const attr=(k,v='')=>`data-do="${k}" data-v="${v}"`;
const link=(k,t,v='',cls='link')=>`<button ${attr(k,v)} class="${cls}">${t}</button>`;
const tiny=(k,ic,title,v='')=>`<button ${attr(k,v)} title="${title}" aria-label="${title}" class="tiny">${I(ic,20)}</button>`;
const face=(j,size=52)=>`<span aria-hidden="true" class="face" style="--x:${j%5*25}%;--y:${Math.floor(j/5)*25}%;--d:${size}px"></span>`;
const avatar=n=>n.kin?[n.age<48?10:n.age<65?16:20,n.age<48?11:n.age<65?17:21,20][n.id]:n.age<6?1:n.age<13?[3,2,3,4][n.id%4]:n.age<23?[5,6,7,8,9][n.id%5]:n.age<46?[11,10,12,13,12][n.id%5]:n.age<60?[15,16,17,18,19][n.id%5]:[21,20,23,24,23][n.id%5];
const pic=j=>`<i aria-hidden="true" class="pic" style="--x:${(j%4)*100/3}%;--y:${Math.floor(j/4)*100/3}%"></i>`;
const signed=n=>n>0?'+'+n:String(n);
const fmt=n=>n.toLocaleString('zh-CN');
const age=a=>a<1&&a>0?Math.floor(a*12)+' 个月':Math.floor(a+1e-6)+' 岁';
const key='fusheng300.v4';
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let g, saved=true, timer, tab='play', historyFilter=-1, friendFilter='all', transition=0;
function notice(t){
  clearTimeout(timer);$('#toast').textContent=t;$('#toast').classList.add('show');
  timer=setTimeout(()=>$('#toast').classList.remove('show'),2700);
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(g.serialize()));saved=true}
  catch{saved=false;notice('浏览器无法自动保存，请在设置里导出存档。')}
}
function modal(title,html,wide=false){
  dialog.className=wide?'wide':'';
  dialog.innerHTML=`<div class="dialogHead"><h2 id="sheetTitle">${title}</h2>${tiny('close','close','关闭')}</div><div class="dialogBody">${html}</div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;dialog.querySelector('button').focus({preventScroll:true});
}
function header(){
  $('#nav').innerHTML=[['play','play','人生旅程'],['friends','people','相识的人'],['town','town','小镇动态'],['history','book','人生手记']].map(([k,i,t])=>
    `<button ${attr('tab',k)} ${tab===k?'aria-current="page"':''}>${I(i,19)}${t}</button>`).join('');
  $('#tools').innerHTML=`<button class="saved" data-do="settings">${I('save',17)}${saved?'已自动保存':'仅本次有效'}</button>${tiny('settings','settings','游戏设置')}`;
}
function timing(){
  const st=g.stage;
  return `<div class="timeline"><div class="round">${I('calendar',19)}<span>第 <b>${g.round}</b> <em>/ 300</em> 回合</span></div>
    <ol>${chapters.map((ch,i)=>`<li class="${i<st?'past':i===st?'now':''}"><span>${I(i<st?'check':['leaf','school','work','sunset'][i],17)}</span>${ch}</li>`).join('')}</ol>
    ${link('skip',I('fast',16)+'时光快进','','skip')}</div>`;
}
function sceneArt(){
  const k=g.scene.kind,r=g.round;
  if(r<3)return 'dawn';
  if(k==='nature'||(r<11&&k==='community'))return 'park';
  if(r<11)return 'toys';
  if(k==='travel')return 'train';
  if(k==='art')return 'studio';
  if(k==='family'||k==='home'||k==='care')return r<100?'toys':'dusk';
  if(k==='school')return r<44?'classroom':'college';
  if(k==='love')return 'park';
  return r<100?'college':r<200?'city':'dusk';
}
const spec=k=>Tables.rules[k],movesOf=k=>spec(k).moves;
const pc=p=>(100*p).toFixed(1)+'%';
const actName=(h,i)=>movesOf(h.rule)[i];
const lastMeet=n=>{
  const m=n.repeatMemory||n.memory;
  if(!m)return '';
  const moves=movesOf(m.rule);
  return '第 '+m.round+' 回合 · 你'+moves[m.player]+'，对方'+moves[m.move];
};
const vname=(v,r=g.round)=>Places.name(v,r);
const spot=v=>`<span class="placepic art-${v}" aria-hidden="true"></span>`;
const choiceName=h=>h.mode==='game'?spec(h.rule).name:Life.modes[h.mode];
const formatName=n=>n.kin?n.role:n.name;
const abilityText=a=>a.mail?'街坊的来信':stats[a.stat][0]+' '+a.current+' / '+a.min+(a.advanced?' · 本地练习 '+a.practice+' / 3 次':'');
function daybar(){
  if(g.round<=10)return '';
  return `<section class="daybar" aria-label="今天的行程"><div class="dayline"><div><b>第 ${g.part} / ${g.total} 站</b><span>可用精力 ${g.remaining} / ${g.budget}</span></div>
  ${link('plan',I('energy',16)+'分配精力'+I('right',13))}</div>
  <div class="stages" style="--n:${g.total}">${g.plan.map((v,j)=>{
    const h=g.pending[j],here=j===g.part-1;
    return `<button class="${h?'paid':here?'live':''}" ${h?attr('entry',entryKey(h)):attr('plan')}><span>${h?I('check',13):j+1+' · '}${h?vname(h.venue):here&&g.venue?vname(g.venue):here?'选去处':'待安排'}</span>${costBadge(v)}</button>`;
  }).join('')}</div></section>`;
}
function boost(){
  return `<div class="effort"><span>投入精力</span><div class="levels">${[1,2,3].map(v=>`<button ${attr('effort',v)} aria-label="投入 ${v} 点" aria-pressed="${v===g.effort}" ${v>g.maxEffort?'disabled':''}>${v}</button>`).join('')}</div>
   <small>${g.mode==='game'?'回报 ×'+Tables.weight(g.effort):g.mode==='practice'?['按日常节奏','用点心','专心投入'][g.effort-1]:'留给这件事的时间'} · 余 ${g.reserve} 点休息</small></div>`;
}
function plan(){
  modal('这一天的精力',`<p>共有 ${g.budget} 点。每站先留 1 点，可以把剩下的加在喜欢的事情上。完成一站后，也可以提早收工。</p>
  <div class="ledger">${g.plan.map((n,i)=>{
    const h=g.pending[i],here=i===g.part-1;
    return `<div class="assign"><div><b>第 ${i+1} 站 · ${h?vname(h.venue):here&&g.venue?vname(g.venue):'待安排'}</b><small>${h?h.label:here&&g.scene?g.scene.title:'可在出发前再选'}</small></div>
    <div class="levels">${[1,2,3].map(v=>`<button ${attr('assign',i+'-'+v)} aria-label="第 ${i+1} 站投入 ${v} 点" aria-pressed="${v===n}" ${h||v>n+g.reserve?'disabled':''}>${v}</button>`).join('')}</div></div>`;
  }).join('')}</div>
  <div class="inset"><b>余下 ${g.reserve} 点 · 轮末恢复 ${+(g.reserve*.4).toFixed(1)} 精力</b><p>每多投入 1 点，独处活动的首项收获增加 0.7，其他活动的对应能力增加 0.4。除了直接恢复精力的活动，额外投入也会消耗 0.4 长期精力。参加邀约时，每点额外投入会让基础回报和风险增加 25%。</p></div>
  ${buttons(secondary('unplan','恢复默认')+primary('close','按此安排'))}`);
}
function townChoices(){
  const s=g.story;
  return `<div class="destTop"><div><h1>今天，去哪里？</h1><p>点地点安排活动。${Places.keys.some(v=>!g.used.includes(v)&&g.say(v))?'点故事名看剧情。':''}今天还可以去 ${g.total-g.used.length} 处。</p></div>${link('habits',I('leaf',16)+'我的养成','','secondary')}</div>
    <div class="places">${Places.keys.map(v=>{
      const n=g.used.indexOf(v),seen=n>=0,story=g.say(v);
      return `<div class="placeChoice"><button class="destination ${seen?'visited':''}" ${seen?attr('entry',entryKey(g.pending[n])):attr('visit',v)}>
         ${spot(v)}<span class="placeBody"><strong>${vname(v)} ${seen?I('check',16):I('right',16)}</strong>
         <small>${seen?'已到访 · '+g.pending[n].label:Places.map[v].blurb}</small></span>
         </button>${!seen&&story?`<button class="storyTag" ${attr('thread',v)} aria-label="在${vname(v)}读${story.title}">${g.threadLog[story.thread]?'续 · ':''}${story.title}</button>`:''}</div>`;
    }).join('')}</div>
    ${g.available.includes(s.venue)?`<button class="noteLink" ${attr('daily')}><span class="noteIcon">${I('book',21)}</span><span><small>${s.need?'往事回响':s.letter?'人间小事':'今天的故事'} · ${vname(s.venue)}</small><strong>${s.title}</strong></span><span class="noteGo">去看看 ${I('right',15)}</span></button>`:''}
    ${restButton()}`;
}
function restButton(){
  return g.pending.length?`<div class="finishLine"><span>剩下的时间可以歇一歇</span>${link('finish',I('home',17)+'结束今天','','secondary')}</div>`:'';
}
function tabs(){
  if(g.required)return '';
  const t=g.say(g.venue),list=[['practice','自己做点事']];
  if(t)list.push(['thread',g.threadLog[t.thread]?'故事后续':'遇见一个人']);
  if(g.story.venue===g.venue)list.push(['story','今天的故事']);
  list.push(['game','伙伴邀约']);
  return `<div class="goRow">${link('map',I('left',16)+'换个地方')}<span>${g.stageNote} · ${vname(g.venue)}</span></div>
  <div class="activityTabs">${list.map(([k,t])=>`<button ${attr('mode',k)} aria-pressed="${g.mode===k}">${t}</button>`).join('')}</div>`;
}
function story(){
  const s=g.scene,r=g.round,child=r<=10,game=g.mode==='game',solo=g.mode==='practice';
  const who=g.cast[0]&&!game?(g.cast[0].kin?formatName(g.cast[0]):g.cast[0].name+' · '+g.cast[0].role):'';
  const tag=child?(r===1?'初生':'童年 · '+age(g.age))+'　和'+who+'在一起':solo?'独处 · 累计 '+Places.times(g,g.venue)+' 次':game?vname(g.venue)+' · '+spec(g.rule).name:(g.required?'人生节点':s.need?'往事回响':vname(g.venue))+(who?'　'+who:'');
  const stage=peopleView.scene(s,tag);if(stage)return stage;
  const art=child?(r===1?'dawn':r===7?'park':''):g.mode==='story'&&!s.letter&&['travel','work','love'].includes(s.kind)?sceneArt():'';
  return `<section class="hero ${art||'fullPlace art-'+g.venue} ${child?'growing':'inPlace'}" aria-label="当前故事"><div class="story">
    <div class="eyebrow">${I(child?'leaf':'pin',17)}${tag}</div><h1>${s.title}</h1><p>${g.text}</p>
    ${game?`<div class="storylinks">${link('mode',I('flip',14)+'其他邀约','game','swap')}${g.rule!=='split'?link('invite',I('people',16)+'邀熟人','','swap'):''}</div>`:''}
    </div></section>`;
}
function showInvites(){
  const v=g.venue;
  modal(vname(v)+' · 伙伴邀约',`<p>根据自己想做的事来选。练过的本领会给你新的办法。想安静一会儿，随时可以回去做自己的事。</p>
    <div class="requests">${g.invites(v).map(a=>`<button ${attr('take',a.id)} class="request" ${a.locked?'disabled':''}>
      <span><strong>${a.title}</strong><small>${a.mail?'街坊来信 · ':''}${spec(a.rule).name}</small></span>${a.locked?'待解锁':I('right',18)}
      ${a.mail?'':`<span class="reqSkill ${a.training?'ready':''}">${abilityText(a)} · ${a.training?'能用「'+a.special+'」':a.advanced?'多练习就能接下委托':'达标可用「'+a.special+'」'}</span>`}</button>`).join('')}</div>
    ${buttons(secondary('habits','查看练习进度')+primary('close','回到这里'))}`);
}
function options(){
  const child=g.mode==='child',game=g.mode==='game',solo=g.mode==='practice',cs=g.choices;
  const icons={science:8,craft:9,arts:7,self:5,team:10},s=g.scene;
  if(solo)return `<section class="decision solo"><div class="titleLine"><h2>${I('leaf',20)}留给自己的时间</h2>${link('habits','练习进度'+I('right',16))}</div>
    ${boost()}<div class="soloList">${cs.map((c,i)=>{
       const a=s.items[i],mods=g.impact(c).delta;
       return `<button class="soloRow" ${attr('choose',i)}>${pic(icons[c[4]])}<span class="soloBody"><span class="activityName"><strong>${a.label}</strong>
        <small>${a.badge?'这次能收获「'+a.badge+'」':a.count?'已练 '+a.count+' 次':a.nextMilestone+' 次获得心得'}</small></span>
        <span class="intro">${a.intro}</span><span class="mods">${changes(mods)||'保持现状'}</span></span>${I('right',17)}</button>`
    }).join('')}</div>
    <div class="pathways">${g.invites(g.venue).filter(x=>x.advanced).map(a=>`<b>${a.locked?'接下来的机会':'已学会的新办法'} · ${a.title}</b><span>${abilityText(a)}</span>`).join('')}${link('mode','查看邀约'+I('right',14),'game')}</div></section>`;
  const special=game&&g.rule==='repeat'&&g.cast[0]?.repeatMemory;
  const heading=child?(g.round===1?'听见她的声音':'这一次，你想……'):game?'如何回应':'你想怎么做？';
  return `<section class="decision ${child||s.letter||s.civic||s.thread?'gentle':''}"><div class="titleLine"><h2>${I(child?'leaf':'fork',20)}${heading}</h2>
    ${game?link('matrix','收益与概率'+I('chart',17)):child?link('guide','怎么玩'+I('info',15)):g.cast.length?link('person',formatName(g.cast[0])+'的小传'+I('right',16),g.cast[0].id):''}</div>
    ${game?`<p class="rulehint">${spec(g.rule).hint}</p>`:''}
    ${special?`<p class="memory">上一次的约定　${lastMeet(g.cast[0])}</p>`:''}
    ${game&&!s.mail?`<div class="pathways"><b>${abilityText(s)}</b><span>${g.training?'可以「'+s.special+'」。'+Places.lesson(g.training):'练习后能用「'+s.special+'」。'}</span></div>`:''}
    ${game?civicNote():''}${child?'':boost()}
    <div class="options ${cs.length===3?'trio':''}">${cs.map((c,i)=>{
       const [label,,act,d,t]=c,extra=g.training?.move===act||c.unlocked;
       const pay=game?g.preview(i).map(row=>row.pay[0]):[];
       return `<button class="option opt${i} ${extra?'skilled':''}" ${attr('choose',i)}>${child?'':pic(icons[t])}<span class="opbody"><strong>${label}</strong>
       ${game?`<span class="method">${extra?'本领 · ':''}${spec(g.rule).moves[act]}</span><span class="mods">${changes(d)}</span><span class="swing">回报 ${signed(Math.min(...pay))}${Math.min(...pay)!==Math.max(...pay)?' 至 '+signed(Math.max(...pay)):''}</span>`:child||s.letter||s.civic||s.thread?'':`${extra?'<small>因经历开启</small>':''}<span class="mods">${changes(g.impact(c).delta)||'保持现状'}</span>`}</span>${I('right',16)}</button>`;
    }).join('')}</div>
    ${game?`<div class="under"><small>赴约耗 0.4 精力。回报 × 0.4 计入${stats[g.payStat][0]}，基础变化另计。</small>${link('climate',I('town',14)+climateText(g.outlook)+I('info',13))}</div>`:''}</section>`;
}
function recap(){
  const h=g.latest;if(!h)return '';
  const mark=h.introduced?peopleView.introduced(h):h.badge?'收获「'+h.badge+'」':h.mode==='game'?h.moves.map((a,i)=>h.actors[i].name+' · '+actName(h,a)).join('，')+'　回报 '+signed(h.outcome.pay[0]):'';
  return `<button class="recap" ${attr('entry',entryKey(h))}><span class="recent">${I('pen',17)}${h.r===g.round?'刚刚':'上一页'}</span><span><b>${h.label}</b>　${h.result||h.response}<em>${mark?'　'+mark:''}</em></span>${I('right',16)}</button>`;
}
function albums(){
  const r=g.round,h=g.latest;
  return `<aside class="album"><section class="card status">
    <div class="profile">${face(g.age<1?0:g.age<5?1:3,59)}<div><h2>${escapeHtml(g.name)}${tiny('edit','edit','修改名字')}</h2><p>${age(g.age)} · 初识世界</p></div></div>
    <div class="titleLine"><h2>陪你长大的人</h2></div>
    <div class="relatives">${[0,1,2].map(id=>{
      const n=g.world.byId.get(id);
      return peopleView.home(n);
    }).join('')}</div>
    <div class="shade"><h3>${I('book',18)}童年小册</h3><p>${r===1?'最初的十页，记下你怎样一点点认识这个世界。':r<=3?'软垫旁有一只布兔。两只耳朵，用的不是同一块布。':g.keepsake.text}</p>
    ${link('tab','翻开手记'+I('right',14),'history')}</div>
    ${link('metrics','看看成长变化'+I('chart',16))}</section></aside>`;
}
function play(){
  const child=g.mode==='child',map=g.mode==='map';
  const body=map?recap()+townChoices():tabs()+story()+recap()+options()+(g.mode==='game'?cast():'')+(child?'':restButton());
  return timing()+`<div class="board"><div class="column">${daybar()}${body}</div>${child?albums():sidebar()}</div>`;
}

function changes(delta,cap=15){
  return Object.entries(delta).filter(([,v])=>v).slice(0,cap).map(([k,v])=>`<span class="mod ${v<0?'minus':''}">${stats[k][0]} ${signed(v)}</span>`).join('');
}
function chooseEffort(v){
  g.setEffort(+v);save();render(false);
}
function costBadge(v){
  return `<span class="effort-dots" aria-label="${v} 点精力">${I('energy',14)}${v}</span>`;
}

function civicNote(){
  if(g.rule!=='commons'&&g.rule!=='volunteer')return '';
  const groups=[...new Set(g.cast.map(n=>n.group))];
  return `<div class="buildNote">${I('town',16)}<span>这场的投入会计入街坊工程</span>
    ${groups.map(j=>{const p=g.world.groups[j].project;return link('hood',(j+1)+' 街 · '+p.name+' '+p.progress.toFixed(1)+' / '+p.target.toFixed(1),j)}).join('')}</div>`;
}
function projected(rows){
  const diff=Object.entries(stats).map(([k,[name]])=>{
    const xs=rows.map(row=>row.delta[k]||0),lo=Math.min(...xs),hi=Math.max(...xs);
    return lo===hi&&hi===0?'':name+' '+signed(lo)+(lo===hi?'':' 至 '+signed(hi));
  }).filter(Boolean);
  return diff.join('，')||'无变化';
}

function matrix(){
  const rule=spec(g.rule),moves=rule.moves;
  modal(rule.name+' · 收益与概率',`<p>${rule.hint}</p>
    <p class="hint">规则按 1 点投入说明。下方为当前 ${g.effort} 点投入的实际回报。你的回报乘 ${0.4} 后计入${stats[g.payStat][0]}，再计入选择、投入和赴约的 0.4 精力开销。轮末另计生活与休息。${Places.lesson(g.training)}</p>
    <div class="risk-people">${g.cast.map(n=>`<div><strong>${n.name}</strong><span>${g.odds(n.id).map((p,i)=>moves[i]+' '+pc(p)).join('　')}</span></div>`).join('')}</div>
    <p class="hint">伙伴根据自己的能力、过往经验和处境决定，也会随机探索。以下按这些概率计算，查看不会改变出手。</p>
    ${g.choices.map((c,i)=>{
      const rows=g.preview(i);
      const ev=rows.reduce((n,x)=>n+x.p*x.pay[0],0);
      const risk=rows.filter(x=>x.pay[0]<0).reduce((n,x)=>n+x.p,0);
      const reward=x=>x.pay.map(signed).join(' / ');
      return `<details class="payoff" ${rows.length<=3?'open':''}><summary><b>${c[0]}</b>　期望 ${ev.toFixed(2)} · 亏损概率 ${pc(risk)}</summary>
        <div class="paytable"><span>对手按上方顺序</span><span>概率</span><span>你 / 对手</span>
          ${rows.map(x=>`<span>${x.moves.map(a=>moves[a]).join(' · ')||'独自选择'}</span><span>${pc(x.p)}</span><span>${reward(x)}</span>`).join('')}</div>
        <div class="changesForecast">出手后可能的变化 · ${projected(rows)}</div></details>`;
    }).join('')}
    <p class="hint">期望与亏损概率只计算本场回报。指标变化范围还包含基础值、精力和能力修正。高于 65 的指标增长放缓，低于 30 的指标损失减轻。</p>${buttons(primary('close','回到故事'))}`,true);
}
function invite(){
  const friends=g.world.npcs.filter(n=>g.canInvite(n.id)).sort((a,b)=>b.met-a.met||b.bond-a.bond);
  modal('邀请一位熟人',`<p>邀请熟人，或请他介绍一位关系亲近的朋友来。受邀者会成为第一位伙伴。重复互惠会记住彼此上次的承诺。</p>
     ${friends.length?`<label>可以相约的居民<select id="oldFriends">${friends.map(n=>`<option value="${n.id}" ${g.cast[0]?.id===n.id?'selected':''}>${n.name} · ${n.age} 岁 · ${n.met?'关系 '+Math.round(n.bond):'请'+g.introducer(n.id).name+'介绍'} · 第 ${n.group+1} 街坊</option>`).join('')}</select></label>`:'<p class="hint">暂时没有能赴约的熟人，先和在场的人认识一下吧。</p>'}
     ${buttons(secondary('inviteNow','由小镇安排','auto')+(friends.length?primary('inviteNow','请对方来','chosen'):primary('close','返回')))}`);
}
function inviteNow(id){
  if(id==='chosen')id=$('#oldFriends').value;
  g.visit(g.venue,'game',g.scene.id,id==='auto'?null:+id);
  dialog.close();tab='play';save();render();notice('本场与'+g.cast[0].name+'相遇');
}
function person(n,brief=false){
  return `<button class="person" ${attr('person',n.id)}>${face(avatar(n),brief?48:52)}
    <span class="identity"><strong>${n.kin?n.role:n.name}</strong><small>${n.kin?n.name:n.role} · ${n.age} 岁</small></span>
    <span class="bond" title="关系">${I('family',14)}${Math.round(n.bond)}</span>
    ${brief?'':`<span class="thought">${n.departed?'第 '+n.departureRound+' 回合离开小镇':n.signal}</span>`}</button>`;
}
function cast(){
  return `<section class="cast"><div class="titleLine"><h2>${I('people',21)}此刻在场</h2>${link('tab','全部关系'+I('right',14),'friends')}</div>
    <div class="people parties" style="--size:${g.cast.length||1}">${g.cast.map(n=>person(n)).join('')}</div></section>`;
}
function spark(key,series){
  const pts=series.map((v,i)=>(i*160/Math.max(1,series.length-1)).toFixed(2)+','+(35-v*.33).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 160 37" class="sparkline" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${stats[key][2]}" stroke-width="2" stroke-linejoin="round"/></svg>`;
}
function sidebar(){
  const a=g.age,idx=a<1?0:a<5?1:a<12?3:a<22?7:a<45?12:a<60?17:21;
  const last=g.latest;
  return `<aside><section class="card status">
  <div class="profile">${face(idx,62)}<div><h2>${escapeHtml(g.name)}${tiny('edit','edit','修改名字')}</h2><p>${age(a)}<span>·</span>${['初生期','求学期','成年期','晚年期'][g.stage]}</p></div>${link('metrics',I('chart',17)+' 走势','','trend')}</div>
  <div class="titleLine"><h2>人生指标</h2>${tiny('metrics','info','查看指标说明与成长走势')}</div>
  <div class="statbox">${Object.entries(stats).map(([k,[name,,color]])=>{
    const v=g.stats[k], ch=(g.pending.length?last:g.history.at(-1))?.delta[k];
    return `<button class="stat" ${attr('metrics',k)} style="--col:${color}">${I(k,17)}${name}<span class="track"><i style="width:${v}%"></i></span><b>${v}</b>${ch?`<em class="${ch<0?'minus':''}">${signed(ch)}</em>`:''}</button>`;
  }).join('')}</div></section>
  <button class="card townMini city" ${attr('tab','town')}><h2>${I('town',20)}小镇生活${I('right',15)}</h2><span>${fmt(g.count)} 位居民</span><small>互信度 ${Math.round(g.world.trust)} 分</small></button>${peopleView.brief()}</aside>`;
}

function meter(label,v,max,color,display=v){
  return `<div class="meter"><span>${label}</span><i><i style="width:${100*v/Math.max(max,1)}%;background:${color}"></i></i><b>${display}</b></div>`;
}
function metrics(focus=''){
  return `<div class="miniStats">${Object.entries(stats).map(([k,[title,start,color,desc]])=>{
    const values=[start,...g.history.map(h=>h.stats[k]),...(g.pending.length?[g.stats[k]]:[])];
    return `<div class="tile ${k===focus?'focused':''}"><h3><span style="color:${color}">${I(k)}</span>${title}<b>${g.stats[k]}</b></h3><small>${desc}</small>${spark(k,values)}<div class="row"><small>起点 ${start}</small><small>峰值 ${Math.max(...values)}</small></div></div>`;
  }).join('')}</div>`
}
function interests(){
  return `<div class="tags">${g.leading.map(k=>`<span>${tracks[k]} ${g.tracks[k]}</span>`).join('')}</div>`;
}
function pageTitle(t,sub,art){
  return `<div class="backdrop ${art}"><h1>${t}</h1><p>${sub}</p>${link('tab',I('left',14)+'返回人生旅程','play','swap')}</div>`;
}
function filters(data,match,fn){
  return `<div class="filters">${Object.entries(data).map(([k,v])=>link(fn,v,k,''+(k===String(match)?'active':'filter'))).join('')}</div>`;
}
const entryKey=h=>h.r+'-'+h.part;
function listEntry(h,single=false){
  const brief=h.r<=10?'童年':single?'第 '+h.part+' 站':h.games.length+' 站';
  return `<button class="entry" ${attr('entry',single?entryKey(h):h.r)}><span><b>第 ${h.r} 回合</b><small>${age(h.age)} · ${brief}</small></span>
    <span><strong>${h.title} <em>· ${h.label}</em></strong><small>${single?choiceName(h)+'　'+(h.response||h.result):h.games.map(e=>e.title).join(' · ')}</small></span>${I('right',16)}</button>`;
}
function historyView(){
  const top=g.pending.find(a=>a.mode==='story')||g.pending[0];
  const all=g.pending.length?g.history.concat({...top,important:g.pending.some(a=>a.important),games:g.pending}):g.history;
  const list=all.filter(h=>historyFilter===-1||Life.when(h.r)===historyFilter||historyFilter===4&&h.important).reverse();
  return pageTitle('人生手记','记下了 '+g.gameLog.length+' 件事。翻到任意一页，可以从那里重新走。','studio')+
    filters({all:'全部',b0:chapters[0],b1:chapters[1],b2:chapters[2],b3:chapters[3],b4:'节点与回响'},historyFilter<0?'all':'b'+historyFilter,'hf')+
    `<div class="entries">${list.map(h=>listEntry(h)).join('')||'<p class="empty">这一页还空着，往后的选择会写在这里。</p>'}</div>`;
}
function locate(v){
  const [r,selected]=String(v).split('-').map(Number);
  const day=g.history[r-1],games=day?.games||g.pending,part=selected||day?.part||games.find(h=>h.mode==='story')?.part||1;
  return {r,part,day,games,h:games[part-1]};
}
function showEntry(v){
  const {r,part,day,games,h}=locate(v);
  const group=h.mode==='game',child=h.mode==='child';
  modal('第 '+r+' 回合 · '+age(h.age),`<div class="filters parts">${games.map((a,i)=>link('entry',(i+1)+' · '+(r<=10?a.title:vname(a.venue,r)),entryKey(a),i===part-1?'active':'filter')).join('')}</div>
    <h3>${choiceName(h)} · ${h.title}</h3><p>${h.text}</p>
    <div class="inset"><h3>${h.label}　${child?'':costBadge(h.effort)}</h3><p>${h.result}${h.response}</p>${peopleView.log(h)}
    ${h.badge?`<div class="badgeLine">${I('leaf',16)} 新心得 · ${h.badge}</div>`:''}
    ${child?'':`<div class="mods">${changes(h.delta)||'指标维持不变'}</div>`}</div>
    ${group?`<div class="row"><h3>一起揭晓</h3><strong>你的回报 ${signed(h.outcome.pay[0])}</strong></div>
    ${h.outcome.bonus?.some(v=>v)?`<p class="hint">「${h.training.special}」带来的额外收获已计入回报。你和伙伴分别增加 ${h.outcome.bonus.map(signed).join(' / ')}。</p>`:''}`:''}
    ${h.actors.map((n,i)=>`<button class="row actor" ${attr('person',n.id)}>${face(avatar(n),38)}<span>${n.name}<small>${n.role}</small></span>
      <span>${group?actName(h,h.moves[i])+'　回报 '+signed(h.outcome.pay[i+1]):'查看小传'}${group?`<small>关系 ${signed(h.bonds[i])}</small>`:''}</span></button>`).join('')}
    ${h.works.length?`<p class="buildNote">你贡献的工时　${h.works.map(o=>link('hood',(o.group+1)+' 街 · '+o.name+' +'+o.work.toFixed(2),o.group)).join('')}</p>`:''}
    ${h.source?`<p class="hint">故事灵感 · ${h.source}</p>`:''}
    ${h.books?.length?`<p class="hint">读过的书 · ${h.books.map(b=>b.title).join('、')}</p>`:''}
    <details><summary>${child?'这件事留下的变化':'查看指标变化来源'}</summary>
    ${group?`<p class="hint">赴约本身耗 0.4 精力，回报 × ${h.rate} 计入${stats[h.payStat][0]}。${h.climate?'街坊动向为「'+climateText(h.climate)+'」。':''}</p>`:''}
    ${[['选择',h.effects],['互动及街坊',h.social],['高位递减与低位缓冲',h.adaptation],['额外投入',h.focusEffects]].map(([label,d])=>Object.keys(d).length?`<div class="mods">${label}　${changes(d)}</div>`:'').join('')}</details>
    ${day&&!child?`<details><summary>整轮共 ${games.length} 站，休息 ${day.unused} 点</summary><p>生活与休息</p><div class="mods">${changes(day.rest)||'没有额外变化'}</div><p>本轮合计</p><div class="mods">${changes(day.delta)}</div></details>`:''}
    <div class="foot">${secondary('rewind',I('undo',16)+'从这里重选',entryKey(h))}${primary('close','合上手记')}</div>`);
}
function habits(){
  const n=Object.values(g.habits).reduce((s,a)=>s+a,0);
  modal('我的养成',`<p>留给自己的时间共 ${n} 次，收获了 ${g.badges.length} 份心得。每项练习第 3、8、16 次会留下不同心得。每个地点都有一件进阶委托，需要在这里练习至少 3 次，并达到相应能力。</p>
    ${Places.keys.map(v=>{
      const list=Practice.list(v,Math.max(11,Math.min(g.round,300)),g.habits),a=Places.describe(g,v)[2];
      return `<section class="habitBlock"><div class="row"><h3>${vname(v)}</h3>${g.available.includes(v)&&!g.required?link('visit','去这里'+I('right',15),v):''}</div>
      ${list.map(o=>`<div class="row"><span>${o.label}<small>${g.badges.filter(x=>x.id===o.id).map(x=>x.name).join(' · ')||' '}</small></span><span>${o.count} 次<small>${o.nextMilestone?'下一份在 '+o.nextMilestone+' 次':'已集齐心得'}</small></span></div>`).join('')}
      <p class="hint">${a.locked?'还在准备':'已解锁'} · ${a.title}　${abilityText(a)}</p></section>`;
    }).join('')}
    ${buttons(secondary('books','故事里的书')+primary('close','合上'))}`);
}
function books(){
  const authors=[...Letters.books,...Threads.books,...Object.values(Practice.books)];
  modal('故事里的书',`<p>书里的一个小动作，一种相处的办法，变成了小镇里另外一些人的故事。</p>
    <div class="shelf"><h3>家里最初的十页</h3><p>蒙台梭利《蒙台梭利教育法》、丰子恺《缘缘堂随笔》、鲁迅《朝花夕拾》。大人怎样等孩子把话说完，怎样把小勺留在他够得着的地方。</p>
    ${authors.map(b=>`<h3>${b.title} ${b.author?`<small>${b.author}</small>`:''}</h3><p>${b.chapter||'图书馆 · 独自阅读'}${b.blurb?'　'+b.blurb:''}</p>`).join('')}</div>
    ${buttons(primary('close','合上书'))}`);
}
function activitySummary(){
  const rows=g.gameLog,solo=rows.filter(a=>a.mode==='practice'),shared=rows.filter(a=>a.mode==='game');
  const times=Places.keys.map(v=>[v,rows.filter(h=>h.r>10&&h.venue===v).length]).sort((a,b)=>b[1]-a[1]);
  const items=Practice.all.filter(a=>g.habits[a.id]).sort((a,b)=>g.habits[b.id]-g.habits[a.id]);
  return `<div class="keepsakes"><section class="card"><h2>${I('book')}${g.keepsake.title}</h2><p>${g.keepsake.text}</p>${link('entry','翻到入学前一天'+I('right',14),10)}</section>
    <section class="card"><h2>${I('leaf')}那些留给自己的时间</h2>
    <p>你常去${vname(times[0][0])}，一共 ${times[0][1]} 次。${items.length?'你给自己留了 '+solo.length+' 段练习时间，最常做的是「'+items[0].label+'」，共 '+g.habits[items[0].id]+' 次。':'你的日程里装满了人与人之间的事。'}你参加了 ${shared.length} 次伙伴邀约。</p>
    ${link('habits','我的 '+g.badges.length+' 份心得'+I('right',14))}</section></div>`;
}

function friendsView(){
  const people=Society.friends(g.world,Infinity);
  const filtered=people.filter(n=>friendFilter==='all'||(friendFilter==='kin'?n.kin:friendFilter==='old'?n.departed:n.met>1&&!n.departed));
  return pageTitle('相识的人','这一路，你已和 '+people.length+' 个人有过交集。','park')+
    filters({all:'所有人',kin:'家人',again:'常见面',old:'已离开小镇'},friendFilter,'ff')+
    `<div class="people roster">${filtered.map(x=>person(x,true)).join('')||'<p class="empty">还没有这样的相遇。</p>'}</div>`;
}
function showPerson(id){
  const attendee=!g.done&&g.cast.find(n=>n.id===id);
  const n=attendee||Society.friends(g.world,Infinity).find(x=>x.id===id)||Society.neighborhood(g.world,g.world.byId.get(id).group).find(x=>x.id===id);
  const seen=g.gameLog.filter(h=>h.actors.some(x=>x.id===id)).reverse();
  const raw=g.world.byId.get(id),last=raw?.lastTransition;
  const table=last&&seen.find(h=>h.mode==='game'&&h.r===last.round&&h.part===last.part);
  const lastTable=last?.opponents.map(other=>{
    if(other===-1)return table?'你 · '+actName(table,table.action):'你';
    const o=g.world.byId.get(other);
    if(o)return o.name+' · '+movesOf(o.lastRule)[o.lastMove];
    const left=g.world.departures.find(x=>x.id===other);
    return (left?.name||'居民 '+other)+'（已离镇）';
  }).join('，');
  modal('人物小传',`<div class="row portrait">${face(avatar(n),75)}<div><h2>${n.name}</h2><p>${n.role} · ${n.age} 岁 · ${n.trait}</p></div></div>
    <p class="inset">${n.departed?'在第 '+n.departureRound+' 回合离开了小镇。':g.round<=10&&n.kin?(n.id===0?'她认识你在找人的声音，也知道你什么时候想安静。':n.id===1?'在你够不到的地方，他会伸一只手过来。':'外婆的布袋里收着许多往事。'):g.mode==='game'&&attendee?Society.reason(g.world,id,g.rule,{round:g.round,venue:g.venue}):n.signal}</p>
    ${peopleView.profile(n)}
    ${n.stats?`<div class="titleLine"><h3>现在的样子</h3><span>常去${vname(n.interest)}</span></div><div class="npcValues">${Object.entries(n.stats).map(([k,x])=>meter(stats[k][0],x,100,stats[k][2],Math.round(x))).join('')}</div>`:''}
    <div class="tags"><span>关系 ${n.bond}</span><span>相遇 ${seen.length} 次</span><span>学习 ${n.updates} 次</span><span>资源 ${n.wealth}</span></div>
    ${attendee&&g.mode==='game'?`<h3>此刻的选择倾向</h3>${g.odds(id).map((p,i)=>meter(movesOf(g.rule)[i],p,1,colors[i],pc(p))).join('')}<small>根据六项能力、过往经验和探索概率估算，双方出手后才知道结果。</small>`:''}
    ${g.canInvite(id)&&g.cast[0]?.id!==id?buttons(primary('inviteNow',g.introducer(id)?'请'+g.introducer(id).name+'介绍':'邀请来本场',id)):''}
    ${last&&g.round>10?`<details><summary>最近一次学习</summary><p>第 ${last.round} 回合 · 第 ${last.part} 场，参加「${spec(last.rule).name}」，选择${movesOf(last.rule)[last.action]}。回报为 ${signed(last.net)}，考虑性格和资源后，学习奖励为 ${last.reward.toFixed(2)}。</p><p>对此行动的价值估计从 ${last.before.toFixed(2)} 变成 ${last.after.toFixed(2)}。${last.terminal?'这是最后一场，不再计入未来收益。':''}</p>
      <p>同桌的人　${lastTable}</p>
      <p class="priorOdds">出手前　${last.odds.map((p,i)=>movesOf(last.rule)[i]+' '+pc(p)).join(' · ')}</p><small>状态 ${last.state} → ${last.nextState}　学习率 ${last.alpha} · 折扣因子 ${last.gamma}</small></details>`:''}
    ${n.departed?'':link('hood',I('town',16)+'第 '+(n.group+1)+' 街坊 · 查看现在的邻居',n.group)}
    <h3 class="metTitle">共同经历</h3><div class="entries">${seen.map(h=>listEntry(h,true)).join('')||'<p class="hint">你们的故事刚刚开始。</p>'}</div>`);
}
const colors=['#579b83','#d89458','#7998b9','#a28bb2'];
function ratios(rates){
  return actions.map((name,i)=>meter(name,rates[i],1,colors[i],(rates[i]*100).toFixed(1)+'%')).join('');
}
function townView(){
  const s=Society.inspect(g.world),prev=g.latest;
  return pageTitle('小镇动态','每个时段，'+fmt(g.count)+' 位居民都在各自生活。这里记着每一代人留下的变化。','city')+
    `<div class="pairLaunch"><span>相同的起点，熟人的做法会改变谁的决定？</span>${paired.button}</div>`+peopleView.dash()+`<div class="grid2 panels liveTown"><section class="card"><h2>${I('chart')}${prev?'第 '+prev.r+' 回合 · 第 '+(g.world.part||Pace.total(prev.r))+' 时段':'小镇还在苏醒'}</h2>
    ${prev?ratios(s.rates):'<p>第一场结束，就能看到所有居民的选择。</p>'}
    ${meter('公共互信',s.trust,100,'#648d66',s.trust.toFixed(1))}
    <p class="hint">这里是最近一场的全镇行动。不同街坊进行的博弈可以不同，三类代表相应的行动倾向。</p></section>
    <section class="card"><h2>${I('spark')}每个人怎样学习</h2>
    <p>你读书或休息时，居民也在街坊里相处。接受伙伴邀约后，他们可以和你一起做事。每人结合六项能力和以往的经验作决定，也会保留一点探索的可能。</p>
    <div class="tags"><span>累计 ${fmt(s.games)} 场</span><span>学习 ${fmt(s.updates)} 次</span></div>
    <details><summary>个体 Q-learning</summary><p>每人有 ${fmt(s.stateCount)} 种处境、3 个行动。学习率 ${s.alpha}，折扣因子 ${s.gamma}。探索概率由 28% 向 6% 递减，当前平均 ${pc(s.epsilon)}。点街坊里的居民可看最近一次更新。</p></details></section></div>`+townMap()+Chronicle.html(g);
}
function ending(){
  const people=Society.friends(g.world,Infinity).filter(n=>n.met>Number(n.kin));
  const most=[...people].sort((a,b)=>b.met-Number(b.kin)-a.met+Number(a.kin))[0];
  const log=g.gameLog,played=log.filter(h=>h.mode==='game'),end=g.history.at(-1),frequent=Object.keys(tracks).sort((a,b)=>g.tracks[b]-g.tracks[a])[0];
  const rounds=new Map();
  for(const h of log)for(const p of h.actors){if(!rounds.has(p.id))rounds.set(p.id,new Set());rounds.get(p.id).add(h.r)}
  return `<div class="backdrop dusk end"><div class="eyebrow">第 300 回合 · 90 岁</div><h1>${escapeHtml(g.name)}的人生长卷</h1><p>${end.result}</p></div>
    <div class="report"><div class="titleLine"><h2>${I('book')}走过三百回合，记下 ${fmt(log.length)} 件事</h2>${link('tab','翻开手记'+I('right',14),'history')}</div>
    <p>这些年你遇到了 ${people.length} 个人。${most.name} 参与了其中 ${most.met-Number(most.kin)} 场，陪你度过了 ${rounds.get(most.id).size} 个回合。你常选的是「${tracks[frequent]}」，也曾给自己留出 ${g.history.reduce((s,h)=>s+h.unused,0)} 点精力休息。</p>
    <div class="milestones">${[100,110,125,140].map(r=>{const h=g.history[r-1];return link('entry',`<small>${age(h.age)} · ${h.title}</small><b>${h.label}</b>`,r,'tile')}).join('')}</div>
    ${activitySummary()}
    ${peopleView.dash()}${paired.button}
    ${Chronicle.html(g)}
    <div class="titleLine"><h2>${I('chart')}十二项人生指标</h2><span>从初生到今天</span></div>
    ${metrics()}
    <div class="grid2 panels afterword">
      <section class="card"><h2>${I('people')}伙伴邀约中的选择</h2>${played.length?ratios(actions.map((_,a)=>played.filter(h=>h.action===a).length/played.length)):'<p>这一生，你没有参加需要同时作决定的邀约。</p>'}
      <p>同场的人中，有 ${[...rounds.values()].filter(s=>s.size>=2).length} 人与你在不同回合重逢。</p></section>
      <section class="card"><h2>${I('leaf')}这些年的心力</h2>${interests()}
      <p>以上是你在每种方向投入的次数。每个街坊里也有属于他们的经历。</p>${link('tab','看看小镇里的每个人'+I('right',14),'town')}</section></div>
    <div class="foot">${secondary('export',I('export')+'保存这段人生')}${primary('new','再过一生')}</div></div>`;
}
function render(top=true){
  header();el.innerHTML=tab==='play'?(g.done?ending():play()):tab==='friends'?friendsView():tab==='history'?historyView():townView();
  Chronicle.bind(g);
  // 亮牌时短暂锁住新场次的行动按钮，避免双击直接走过下一场。
  const remaining=transition-performance.now();
  if(remaining>0){
    const next=el.querySelectorAll('[data-do="choose"]');
    next.forEach(b=>b.disabled=true);
    setTimeout(()=>next.forEach(b=>b.disabled=false),Math.ceil(remaining));
  }
  if(top)window.scrollTo(0,0);
}
const stops=Life.milestones;
const buttons=(body)=>`<div class="foot">${body}</div>`;
const primary=(k,t,v='')=>link(k,t,v,'primary');
const secondary=(k,t,v='')=>link(k,t,v,'secondary');
function settings(){
  modal('游戏设置',`<p>${escapeHtml(g.name)} · ${age(g.age)} · 已走过 ${g.history.length} 回合</p>
    <small>小镇编号 ${g.seed}　居民 ${fmt(g.count)} 人　${saved?'当前浏览器自动保存':'浏览器未能自动保存'}</small>
    <div class="grid2">${secondary('edit',I('edit',16)+'修改名字')}${secondary('guide',I('book',16)+'玩法说明')}${secondary('export',I('export',16)+'导出存档')}${secondary('import','导入存档')}</div>
    <div class="shareBox">${secondary('shareGame','分享游戏链接')}<small>只分享游戏网址。进度保存在这个浏览器里，换设备前请导出存档。</small></div>
    <div class="foot">${link('habits','我的养成')}
    ${link('books','故事里的书')}</div><p class="hint">在 iPhone 上可以用 Safari 的分享菜单将游戏添加到主屏幕。</p>
    ${buttons(secondary('new','重新开始')+primary('close','继续游戏'))}`);
}
function guide(){
  modal('在小镇生活',`<h3>从家人身边开始</h3><p>最初十个回合，你可以靠近，也可以等一等。家人会照顾你。翻开手记，可以读到往事。</p>
    <h3>去哪里，由你安排</h3><p>第 11 回合起，点开一处地点，选一件想做的事。直接点插画上的故事名，就能遇见故事里的人。还没行动前可以随时换地点。每轮最多去三个不同的地方，做完一件事就能提前休息。第 250 回合起最多两处，第 280 回合起一处。</p>
    <h3>先练习，再用得上</h3><p>读书、运动、做手工都可以独自完成。例如，学识达到 21，就能在图书馆与伙伴交叉核对地图。练习次数和本领达到要求，还能接下新委托。「我的养成」里可以查具体条件。</p>
    <h3>相处，也要留余地</h3><p>「遇见一个人」有连续的三段故事，下次再来可以看到选择的后续。「伙伴邀约」才需要判断别人的行动。居民会根据自己的状态和共同经历作决定。点人物头像就能看见。</p>
    <h3>谁认识谁</h3><p>小镇动态里有职业名册和亲友图。加班会改变家里谁来陪你，也会让居民更难碰面。伙伴邀约里的做法可能被带回家，之后每回合最多传给下一层熟人。听到的人会自己权衡。熟人也可以介绍新朋友给你。</p>
    <h3>留点力气</h3><p>每站可以投入 1 到 3 点。每场伙伴邀约另耗 0.4 长期精力。轮末每一点没用的精力可恢复 0.4 长期精力。高于 65 的指标增长放缓，低于 30 的指标损失减小。生活开销和休息在轮末统一结算。</p>
    <p>工作、婚恋、住房、旅行、退休和人生终章会等你自己做决定。三百回合写完这一生，不评输赢。</p>
    ${buttons(secondary('books','故事里的书')+primary('close','继续生活'))}`);
}
function fast(){
  transition=0;
  const end=nextStop();
  if(end===g.round){modal('该由你决定了',`<p>「${g.scene.title}」是这段人生的重要时刻。做出选择后可以继续快进。</p>${buttons(primary('close','回到这一刻'))}`);return}
  const childhood=g.round<=10;
  const steps=Array.from(new Set([g.round+1,11,g.round+10,end])).filter(x=>x>g.round&&x<=end).sort((a,b)=>a-b);
  modal('时光快进',`<p>${childhood?'可以直接去入学那一天。前十回合的选择会写进手记，随时可重选。':'自动完成当前安排，接下来会根据你的偏好选择生活、练习或邀约。'}到工作、婚恋、住房、旅行、退休和终章时，会停下来等你。</p>
    <label>安排方式<select id="policy"><option value="mix">故事、练习和朋友兼顾</option><option value="solo">空闲时只自己练习</option><option value="social">多与人来往</option>${actions.map(a=>`<option value="${a}">邀约时倾向${a}</option>`).join('')}${Object.entries(tracks).map(([k,t])=>`<option value="${k}">优先${t}</option>`).join('')}</select></label>
    <label>快进到<select id="until">${steps.map(x=>`<option value="${x}" ${childhood&&x===11?'selected':''}>${x===11?'开始上学':x===end?'下一个人生节点':x===g.round+1?'完成本轮':'十回合后'} · 第 ${x} 回合</option>`).join('')}</select></label>
    ${buttons(secondary('close','取消')+primary('advance','开始快进'))}`);
}

function newLife(){
  modal('再过一生',`<label>你的名字<input id="name" value="${escapeHtml(g.name)}" maxlength="12"></label>
    <label>常住人口<select id="count">${[30,300,1200,3000].map(n=>`<option value="${n}" ${g.count===n?'selected':''}>${fmt(n)} 人</option>`).join('')}</select></label>
    <label>小镇编号<input type="number" id="seed" min="0" max="4294967295" value="${randomSeed()}"></label><small>同一人口与编号会重现相同的起点。当前编号为 ${g.seed}。</small>
    <p class="hint">开始后会替换本地进度。你可以先导出现在的存档。</p>
    ${buttons(secondary('export','导出当前存档')+primary('start','开始新人生'))}`);
}
function nextStop(){return stops.find(r=>r>g.round||r===g.round&&g.part===1)}
function advance(){
  const end=Math.min(+$('#until').value,nextStop()),policy=$('#policy').value,from=g.history.length;
  while(g.round<end)g.auto(policy);
  commit();notice('已走过 '+(g.history.length-from)+' 回合，详情已写进人生手记。');
}
function commit(){
  dialog.close();historyFilter=-1;friendFilter='all';tab='play';save();render();
}
function exportSave(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(g.serialize())],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;a.download='青溪篇-'+g.seed+'-'+g.history.length+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
let incoming;
$('#importFile').onchange=async(e)=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    if(f.size>240000)throw Error('无效文件');
    incoming=Life.load(JSON.parse(await f.text()));
    modal('导入存档',`<p>要用「${escapeHtml(incoming.name)}」的第 ${incoming.history.length} 回合存档替换当前进度吗？</p>${buttons(secondary('close','取消')+primary('confirmImport','替换进度'))}`);
  }catch{modal('未能导入',`<p>存档无效或版本不匹配。原版存档请在旧版游戏中导入，当前进度已保留。</p>${buttons(primary('close','关闭'))}`)}
};
const handlers={
  close:()=>dialog.close(),
  tab(v){dialog.close();tab=v;friendFilter='all';historyFilter=-1;render()},
  choose(v){
    if(g.done)return;
    transition=performance.now()+170;
    $('#toast').classList.remove('show');
    g.play(+v);commit();
    if(!g.done&&g.part===1&&[250,280].includes(g.round))notice('第 '+g.round+' 回合起，每轮最多 '+g.total+' 站。');
  },
  plan,effort:chooseEffort,matrix,invite,inviteNow,
  assign(v){const [i,n]=v.split('-').map(Number),a=g.plan.slice();a[i]=n;g.setPlan(a);save();render(false);plan()},
  unplan(){g.setPlan(g.plan.map((n,i)=>i<g.pending.length?n:1));save();render(false);plan()},
  metrics(v){modal('我的人生指标',`<p class="hint">走势从最初延伸到现在，指标上限为 100。每次行动都会积累经验，近来的选择会改变后续的机会。</p>${interests()}${metrics(v)}`,true)},
  map(){g.map();commit()},
  visit(v){g.visit(v);commit()},
  thread(v){g.visit(v,'thread');commit()},
  daily(){g.visit(g.story.venue,'story');commit()},
  mode(v){if(v==='game')return showInvites();g.visit(g.venue,v);commit()},
  take(v){try{g.visit(g.venue,'game',v);commit()}catch(e){notice(e.message);dialog.close()}},
  finish(){g.endDay();commit()},
  habits,books,
  ff(v){friendFilter=v;render(false)}, hf(v){historyFilter=v==='all'?-1:+v.slice(1);render(false)},
  person:v=>showPerson(+v),entry:showEntry,
  rewind(v){const {h}=locate(v);modal('重回第 '+h.r+' 回合 · 第 '+h.part+' 场',`<p>将回到「${h.title}」做选择之前。此后发生的故事和居民学到的经验都会随时间回退。</p>${buttons(secondary('export','先导出当前存档')+primary('confirmRewind','确认回到这里',v))}`)},
  confirmRewind(v){const {r,part}=locate(v);g=g.rewind(r,part);transition=0;commit()},
  climate:showClimate,hood:v=>neighborhood(+v),
  async shareGame(){
    const url=new URL('./',location.href).href;
    if(navigator.share){
      try{await navigator.share({title:'浮生三百 · 青溪篇',url});return}
      catch(e){if(e.name==='AbortError')return}
    }
    try{await navigator.clipboard.writeText(url);dialog.close();notice('游戏链接已经复制');return}catch{}
    modal('分享游戏链接','<p>长按网址复制。链接里不包含个人存档。</p><label>游戏网址<input id="shareURL" readonly value="'+escapeHtml(url)+'"></label>'+buttons(primary('close','返回游戏')));
    document.getElementById('shareURL').select();
  },
  settings,guide,skip:fast,advance,new:newLife,export:exportSave,
  import(){ $('#importFile').click() },
  confirmImport(){g=incoming;incoming=null;commit()},
  edit(){modal('修改名字',`<label>你的名字<input id="name" maxlength="12" value="${escapeHtml(g.name)}"></label>${buttons(secondary('close','取消')+primary('rename','保存'))}`);$('#name').select()},
  rename(){const n=$('#name');if(!n.value.trim()){n.focus();return}g.name=n.value.trim();dialog.close();save();render(false)},
  start(){
    const n=$('#name'),seed=$('#seed');
    if(!n.value.trim()){n.focus();return}
    seed.required=true;
    if(!seed.reportValidity())return;
    g=new Life(+seed.value,+$('#count').value,n.value.trim());commit();
  }
};
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-do]');
  if(b&&!b.disabled){handlers[b.dataset.do](b.dataset.v);return}
  if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='name'&&!e.isComposing&&$('#sheet [data-do="rename"]')) handlers.rename();
});
function begin(){
  let file=null;
  try{file=localStorage.getItem(key)}catch{saved=false}
  if(file){
    try{g=Life.load(JSON.parse(file))}
    catch{notice('旧存档无法读取，已开启新的旅程。')}
  }
  if(!g){g=new Life(randomSeed());if(!file)save();else saved=false}
  render();
}


// 街坊图按住址排列。颜色只标示已结算的行动。
function climateText(c){
  return c.title+(c.bonus?' · '+actions[c.action]+'时'+stats[c.bonus][0]+' +0.5':'');
}
function showClimate(){
  const c=g.outlook;
  modal('街坊的影响',`<h3>${climateText(c)}</h3><p>${c.reason}</p>
  <p class="hint">取在场居民所属街坊上一场的平均行动比例。街坊加成会计入互动变化。</p>${ratios(c.rates)}
  <div class="tags">${c.groups.map(i=>secondary('hood','第 '+(i+1)+' 街坊',i)).join('')}</div>
  <details><summary>街坊如何影响你</summary><p>先看争取是否达到 28%，此时守成加半点心情。否则，合作达到 58% 时合作加半点精力。若前两项都未达到，守成达到 29% 时争取加半点勇气。每轮只触发一种。你与居民的关系变化也会传回他们的街坊，改变互信度。</p></details>`);
}
function townMap(){
  const w=g.world;
  const nearby=g.done?[]:g.outlook?.groups||g.cast.map(n=>n.group);
  return `<section class="card district">
    <h2>${I('town')}街坊里的人</h2>
    <p class="hint">每个小点代表一位居民，绿色边框标出在场人物的街坊。点开任意一组，就能看见大家各自的经历。</p>
    <div class="legend">${[...actions,'尚未行动'].map((a,i)=>`<span><i style="background:${colors[i]}"></i>${a}</span>`).join('')}</div>
    <div class="neighborhoods">${w.groups.map((group,i)=>{
      const dots=w.npcs.slice(12*i,12*i+12).map(n=>`<i style="background:${colors[n.updates?n.lastMove:3]}"></i>`).join('');
      const label='第 '+(i+1)+' 街坊 · 互信 '+group.trust.toFixed(1);
      return `<button ${attr('hood',i)} aria-label="${label}" title="${label}" class="${nearby.includes(i)?'nearby':''}">${dots}</button>`;
    }).join('')}</div></section>`;
}
function neighborhood(i){
  const group=g.world.groups[i];
  const here=Society.neighborhood(g.world,i);
  const p=group.project;
  const progress=`<div class="inset works"><h3>${I('town')}第 ${p.cycle} 期 · ${p.name}</h3>
    ${meter('准备进度',Math.min(p.target,p.progress),p.target,'#568c79',p.progress.toFixed(1)+' / '+p.target.toFixed(1))}
    <small>居民 ${p.npcContribution.toFixed(2)} 工时　你 ${p.playerContribution.toFixed(2)} 工时　上期结余 ${p.carried.toFixed(2)} 工时</small>
    <p>每 10 回合评估一次。投入公共品或主动承担志愿工作会增加工时。你的工时随投入放大，按本轮场数折算，在同场街坊间均分。</p>
    <details><summary>已建成 ${p.completed} 期 · 延期 ${p.delayed} 期</summary>
    <p>书屋能鼓励参与公共事务，照护站能减轻生活负担，共享工坊使有收获的居民积累更多资源。设施逐期老化。延期时可将四分之一准备工作带入下一期。</p>
    ${p.assets.map((x,j)=>meter(['书屋','照护站','工坊'][j]+'效用',x,3,colors[j],x.toFixed(2))).join('')}
    ${p.history.slice().reverse().map(a=>`<div class="row"><span>第 ${a.round} 回合 · ${a.name}</span><span>${a.progress.toFixed(1)} / ${a.target.toFixed(1)} · ${a.status==='completed'?'建成':'延期'}</span></div>`).join('')}</details></div>`;
  modal('第 '+(i+1)+' 街坊 · 互信 '+group.trust.toFixed(1),`<p class="hint">${g.world.games?'上场行动与当前居民':'大家还没开始第一次行动。'}</p>${g.world.games?ratios(group.rates):''}<div class="residents">${here.map(n=>`<button ${attr('person',n.id)} class="row">${face(avatar(n),37)}<b>${n.name}</b><small>${n.age} 岁</small><span style="color:${colors[n.updates?n.lastMove:3]}">${n.updates?actions[n.lastMove]:'初来'}</span></button>`).join('')}</div>${progress}`,true);
}
const peopleView=People.create({get:()=>g,modal,attr,link,avatar,face,I,fmt,escapeHtml});
const paired=PairedLives.create({modal,attr,link,I,fmt});
Object.assign(handlers,peopleView.handlers,paired.handlers);
begin();
})();

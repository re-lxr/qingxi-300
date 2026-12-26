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
    if(w.dynamic&&n.vocation&&Object.hasOwn(byCode,n.vocation))return byCode[n.vocation];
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
    if(n.arrived)origin='从邻镇搬来，在桥边车站下车，慢慢认熟了这条路。';
    if(isFarmer)origin='刚从河湾村搬来，租下镇东的一小片菜地，正学着认街坊。';
    n.career={personId:n.id,school,origin,migrant:migrant||isFarmer||!!n.arrived,firstArrivalRound:n.arrived||(isFarmer?1:fresh?round:0),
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
      const dt=w.dynamic?Society.ageAtRound(Math.min(round+1,300))-Society.ageAtRound(round):1;
      const money=w.dynamic?dt*(j.kind==='retired'?.59:working?8*j.pay+(j.late?.46:0):j.kind==='student'&&n.age>=18?.64:0):
       j.kind==='retired'?.14:working?j.pay+(j.late?.12:0):j.kind==='student'&&j.onDuty?-.04:0;
      const fatigue=j.kind==='child'?.3:j.kind==='retired'?.28:j.kind==='student'?(j.onDuty?-.12:.4):working?-j.effort-(j.late?.62:0):.65;
      const beforeEnergy=n.stats?.energy??0,beforeWealth=n.wealth;
      if(n.stats)n.stats.energy=clamp(beforeEnergy+fatigue);n.wealth=w.dynamic?Math.max(0,n.wealth+money):clamp(n.wealth+money);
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
  function resettle(w,r){
    const next=Math.min(300,r+1);
    for(const n of w.npcs)if(!n.career){arrived(w,n,next);plan(w,n,next)}
    summarize(w);roster.set(w,w.npcs.slice());
  }
  globalThis.Careers={init,finish,profile,resettle,catalogue:[...catalogue,mayor],kindOf};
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
     const a=w.dynamic?w.byId.get(e.a):w.npcs[e.i],b=w.dynamic?w.byId.get(e.b):w.npcs[e.j];
     if(a?.id===e.a&&b?.id===e.b){
       e.i=a.slot;e.j=b.slot;
       if(!e.former&&((e.kind==='colleague'&&(a.job.kind!=='work'||b.job.kind!=='work'||a.job.site!==e.site||b.job.site!==e.site))||
          e.kind==='classmate'&&(a.job.kind!=='student'||b.job.kind!=='student'))){
         e.former=true;e.toA=e.toB=e.kind==='classmate'?'老同学':'老同事';
       }
       if(!(e.former&&e.closeness<=.12)){
         graph.edges[kept++]=e;continue;
       }
     }
     graph.ended++;
     if(a?.id===e.a)a.links.splice(a.links.indexOf(e),1);
     if(b?.id===e.b)b.links.splice(b.links.indexOf(e),1);
   }
   graph.edges.length=kept;
   for(const n of w.npcs)if(!n.social)allocate(n);
   for(const n of w.npcs){
     if(!w.dynamic&&r>0&&!n.updates&&!n.kin&&n.age<3&&!n.links.length)family(w,n,r);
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
 function relative(w,a,b,r,role,rev){
   if(!a||!b)return;
   const edge=a.links.find(e=>other(e,a.id)===b.id);
   if(!edge){link(w,a,b,'kin',r,role,rev);return}
   if(edge.kind==='kin')return;
   edge.former=false;edge.kind='kin';edge.closeness=Math.max(.86,edge.closeness);
   edge.toA=edge.a===a.id?rev:role;edge.toB=edge.a===a.id?role:rev;
 }
 globalThis.Bonds=Object.freeze({init,relative,introduce,update,retire,witness,summary,related,types});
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
      // 在 30 人调试镇保留两个学龄相同的孩子；旧版种子的重演不改年龄。
      if(options.serial&&count===30&&[5,10,15].includes(i))age=(i===15?1:0)+age%1;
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
      const group=w.groups[j],p=group.project,success=(!w.dynamic||group.size>0)&&p.progress+1e-9>=p.target,before=p.assets.slice();
      // Completed facilities need maintenance. The following ten rounds use this stock.
      p.assets=p.assets.map(a=>a*.88);
      if(success){p.assets[p.type]=Math.min(3,p.assets[p.type]+1);p.completed++}else p.delayed++;
      const record={round,cycle:p.cycle,name:p.name,type:p.type,status:success?'completed':'delayed',progress:p.progress,target:p.target,carried:p.carried||0,
        npcContribution:p.npcContribution,playerContribution:p.playerContribution,opportunities:p.opportunities,assetsBefore:before,assetsAfter:p.assets.slice()};
      p.last=record;p.history.push(record);events.push({...record,group:j});
      // Failures retain a quarter of their work, so an unlucky period is not a permanent trap.
      if(round<300){
        const carried=success?0:Math.min(p.progress*.25,p.target*.25);
        p.cycle++;p.type=(j+p.cycle-1)%3;p.name=PROJECTS[p.type];p.target=(w.dynamic?Math.max(1,group.size):Math.min(12,w.count-j*12))*[1.10,.95,1.20][p.type];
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
    if(kind==='love'&&(age<18||n.age<18||n.kin||n.playerKin||n.spouse!=null))return false;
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
    const span=ageAtRound(Math.min(round+1,300))-ageAtRound(round),elapsedYears=end?span:0;
    const direct=new Set(ids),decisions=new Int8Array(w.count),states=new Uint16Array(w.count),probabilities=new Array(w.count),contexts=new Array(w.count);
    const total=[0,0,0],groupMoves=w.groups.map(()=>[0,0,0]);
    // A neighbourhood keeps a game for four encounters, then rotates through all mechanisms.
    const background=w.groups.map((_,i)=>RULES[(Math.floor(w.games/4)+i)%RULES.length]);
    const rules=w.npcs.map(n=>direct.has(n.id)?c.rule:background[n.group]);
    const cohorts=w.dynamic?w.groups.map(()=>[]):null;
    if(cohorts)for(const person of w.npcs)cohorts[person.group].push(person);
    const batches=[];
    for(let j=0;j<w.groups.length;j++){
      const group=(cohorts?cohorts[j]:w.npcs.slice(j*12,j*12+12)).filter(n=>!direct.has(n.id)),rule=background[j];
      const size=['split','stag','chicken','repeat'].includes(rule)?2:4;
      for(let start=0;start<group.length;){
        const left=group.length-start;
        // Three people share a commons game instead of leaving a lone player in a pair game.
        const count=size===2&&left===3?3:size===4&&left===5?3:Math.min(size,left);
        const batch=group.slice(start,start+count),actualRule=size===2&&count===3?'commons':rule;
        start+=count;batches.push({batch,rule:batch.length===1&&w.dynamic||batch.some(n=>n.age<6)?'story':actualRule});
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
      if(!size)continue;
      let payoff=0,harmed=0;
      if(cohorts)for(const n of cohorts[j]){payoff+=net[n.slot];if(net[n.slot]<0)harmed++}
      else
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
      n.wealth=w.dynamic?(n.age<18?n.wealth:Math.max(0,n.wealth+(.28*pay-.15+service)*span/c.total)):clamp(n.wealth+.28*pay-.02*(n.wealth-40)-.1+service,0,100);
      grow(n,a,pay,contexts[i].venue,c.total,elapsedYears);
      n.actualAge+=elapsedYears;if(w.dynamic&&Math.abs(n.actualAge-Math.round(n.actualAge))<1e-8)n.actualAge=Math.round(n.actualAge);n.age=Math.floor(n.actualAge+1e-8);n.stage=stageOf(n.actualAge+1e-8);n.role=ROLES[n.stage];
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
    if(end&&!w.dynamic)for(let i=0;i<w.count;i++){
      const n=w.npcs[i];if(n.actualAge<96)continue;
      const departed={...publicPerson(n),round,departureRound:round,departed:true,reason:'在高龄时离开了社区'};
      departures.push(departed);if(n.met)w.departures.push(departed);
      w.byId.delete(n.id);const newborn=makePerson(w,i,random(w)*2,false);w.npcs[i]=newborn;w.byId.set(newborn.id,newborn);w.generations++;
    }
    if(end){Careers.finish(w,round);if(!w.dynamic)Bonds.retire(w,round)}
    w.part=end?0:c.part;w.roundTotal=end?0:c.total;if(end)w.round=round;
    w.games++;w.updates+=w.count;w.interactionCount+=members.length;w.totalReward=rewardSum;w.actionCounts=total;
    w.rates=total.map(v=>v/w.count);w.lifetimeActions=w.lifetimeActions.map((v,i)=>v+total[i]);
    w.trust=w.groups.reduce((a,g,i)=>a+g.trust*(w.dynamic?g.size:Math.min(12,w.count-i*12)),0)/w.count;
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
    return (w.dynamic?w.npcs.filter(n=>n.group===index):w.npcs.slice(index*12,index*12+12)).map(n=>publicPerson(n));
  }
  root.Society = { create, makePerson, publicPerson, cast, canMeet, greet, odds, reason, step, inspect, projects, friends, neighborhood, ageAtRound, ACTIONS, KINDS, RULES, STATE_COUNT, STAT_NAMES, VENUES };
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

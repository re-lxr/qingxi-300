/* 剧情回响。只读取实际经历，不改变选择顺序、数值、人物或随机数。 */
(() => {
  'use strict';
  const owns=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
  const latest=(g,id)=>{
    for(let i=(g.pending||[]).length-1;i>=0;i--)if(g.pending[i].id===id)return g.pending[i];
    for(let i=(g.history||[]).length-1;i>=0;i--){
      const games=g.history[i].games||[g.history[i]];
      for(let j=games.length-1;j>=0;j--)if(games[j].id===id)return games[j];
    }
    return null;
  };
  const chosen=(g,id)=>{
    const h=latest(g,id);
    if(h){
      const original=[...(globalThis.SCHOOL||[]),...(globalThis.ADULT||[]),...(globalThis.ELDER||[])].find(s=>s.id===id);
      if(original&&h.label){
        const index=original.choices.findIndex(c=>c[0]===h.label);
        return index>=0?index:undefined;
      }
      return h.index;
    }
    return owns(g.memories,id)?g.memories[id]:undefined;
  };
  const recall=(g,id,lines)=>{
    const i=chosen(g,id);return i===undefined?'':lines[i]||'';
  };
  const dwelling=g=>g.flags?.includes('own')?'那把终于属于自己的钥匙':g.flags?.includes('rent')?'续租时写下的名字':'这些年住过的地方';
  const relationship=g=>{
    const f=g.family||{},n=g.world?.byId?.get(f.partner);
    if(f.status==='married'&&n)return '你和'+n.name+'已经把日子过在一起。';
    if(f.status==='engaged'&&n)return '你和'+n.name+'正在商量婚后的安排。';
    if(f.status==='dating'&&n)return '你和'+n.name+'仍在慢慢认识彼此。';
    if(f.status==='separated')return '分开以后，你在重新安排自己的日常。';
    if(f.status==='absent')return '有些人已经离开了小镇，你仍记得一起过的日子。';
    return g.flags?.includes('solo')?'你曾给独处留出位置，如今也想继续认真过自己的生活。':'';
  };
  const biscuit=g=>{
    const h=g.threadLog?.['home-study'];
    if(!h?.length)return '';
    if(h.length<3)return '你想起小时候与外婆打开过的蓝铁盒，后来还没有一起做完那一炉饼。';
    return h[2]===0?'你想起与外婆坐在桌边慢慢吃的芝麻饼。她挑走了你按得有些歪的那一块。':'你想起外婆带你敲开邻居家的门，纸包上写着芝麻和面粉，回家还留了两块饼。';
  };
  function weave(g,source,choices,lead){
    if(!source||!Array.isArray(choices))return {s:source,cs:choices};
    let text=source.text,title=source.title;
    const cs=choices.map(c=>Object.assign(c.slice(),c));
    const f=g.family||{},active=['dating','engaged','married'].includes(f.status)&&g.world?.byId?.has(f.partner);
    const withPartner=active&&lead?.id===f.partner;
    const before=prefix=>{if(prefix)text=prefix+text};
    const replace=(body,labels,results)=>{
      text=body;
      if(labels)cs.forEach((c,i)=>{if(labels[i])c[0]=labels[i]});
      if(results)cs.forEach((c,i)=>{if(results[i])c[1]=results[i]});
    };
    const from=(id,lines)=>recall(g,id,lines);
    switch(source.id){
      case 's32':before(from('s01',['刚入学时，你把名字说得很轻，如今已经有人一听就认得。','你还记得第一张能看见树梢的课桌。','最初只敢听别人讲话的你，如今也有了想留给未来的话。','当年画下的同学名字，如今已经能连成好几段故事。']));break;
      case 's33':before(from('s32',['那封写着朋友祝愿的信已经封好，这次只需收拾眼前的抽屉。','写着大胆愿望的信已经封好，你在盒子上认真写下自己的名字。','刚写完天气与小路，你才发现抽屉里也留着这些日子的痕迹。','未来的几条路还在信封里，眼下先要走出这间教室。']));break;
      case 's34':before(from('s33',['分送材料时互道的祝愿还记得，新课本已经抱到了胸前。','纪念册放在书架上，新课本一摞上去，你才发觉这一年真的换了样子。','你轻装离开了旧教室，新的书包却很快又装满了。']));break;
      case 's39':before(from('s11',['小时候你曾把硬币换成大家分着吃的点心，现在要算的却是一周午饭。','你记得举着纸风车一路跑的快乐，也记得之后需要重新攒钱。','小时候你曾把硬币原样带回家，这次午饭的花费却绕不过去。','自己折风车时省下过几枚硬币，这一次你也想看看花费能怎样安排。']));break;
      case 's40':before(from('s02',['你想起共用短铅笔时约好的一人一行。如今要分配的是几个人的时间。','你想起自己攥着短铅笔先画完的那一页，也记得旁边那张慢慢移开的纸。','等铅笔空下来时，你曾错过最后一道题。这次你想早点把分工说清。','小时候那张借用小票曾让大家轮到铅笔，你想看看同样的办法能不能安排进度。']));break;
      case 's51':before(from('s08',['互相讲错题时，你曾发现自己漏看了一句话。这次你想再核对一遍。','第一次追问红圈的理由时，你的脸很热。现在举手之前，仍要先吸一口气。','那张没弄懂就收好的错题纸，你还记得。这次又到了可以问出口的时候。']));break;
      case 's62':before(from('s59',['毕业照里每个人都拿着自己的东西，你看着那些不同的轮廓，想起还有话没说。','照片里留下了你坚持带着的旧本子，今天也想留下一句自己的话。','合照与个人照都拍好了，接下来有些话要在人群中说，有些适合散场以后。','共同画出的背景已经收起，每一处小物件还让你想起一个人。']));break;
      case 's63':before(from('s62',['那件小事讲完以后，几个人仍在走廊上笑着回味。','感激和遗憾都说了一点，走出门时，你不用再把它们全藏在心里。','你已经向几个人小声道别，走廊里的脚步开始往不同方向去。']));break;
      case 's64':before(from('s63',['交换过的路线装进口袋，你开始认真挑自己的下一步。','你写下的小行动到了可以开始的时候，介绍单上的几条路都需要亲自试。','过渡的假期快结束了，你带着休息过的精神来看新的安排。','学习档案摊在一旁，你一边翻旧页，一边看眼前的几份介绍。']));break;
      case 's88':before(from('s64',['这些年学习小组里听来的意见，有几条真的留在了作品的改动上。','当初认真追问的那个问题，如今已经留下了一叠尝试的痕迹。','从独立生活的本领开始学起，你现在也有了能向别人展示的东西。','最初连接几种兴趣的小计划，后来长成了这些不尽相同的作品。']));break;
      case 's89':before(from('s88',['朋友记住的长处帮你排好了作品，告别之前，你想再听听彼此的打算。','作品集的第一页放着你的偏爱，下一段生活也要慢慢排出自己的顺序。','你已经挑好了最可靠的作品，临走前还想给尚未成形的念头留点位置。','失败和修正都编进了作品集，里面的问号也会跟你走进下一段生活。']));break;
      case 'a01':before(from('s89',['你与同学约好继续分享近况，第一封消息可以从这张招聘简章写起。','告别时写下的主动目标还在，现在到了把它放进真实日程的时候。','你决定先顾好吃饭与睡眠，挑工作时也会认真看一眼上班时间。','那本生活手册放在包里，尚未懂得的几页很快就会遇见具体的问题。']));break;
      case 'a02':
        if(active)replace(relationship(g)+'朋友的小聚快结束了，谈起初次愿意再见面时的心情，你开始重新想，亲密关系在如今的生活里占多少位置。',['继续慢慢认识','主动安排一段相处','给彼此留出独处'],['你把还想了解的事说给对方听，约好另找一个有空的下午。','你提出一个新的周末安排，也给对方留下调整的余地。','你坦诚说出需要独处的时段，眼前这句话留给日常慢慢磨合。']);
        else before(from('a01',['同事的名字已经能叫出口，你也开始给工作以外的相识留时间。','新岗位的事情渐渐上手，这一次，你想先放下工作听听别人说话。','试错的日子有忙有闲，你开始想，空出来的周末愿意与谁分享。']));
        break;
      case 'a03':
        before(relationship(g));
        if(g.journal?.some(e=>e.area==='market'&&e.key))text+='想起账本里已经作出的安排，你又核对了一遍手头能用的积蓄。';
        break;
      case 'a04':before(from('a03',['买房后的开销已经列进日历，这趟出行的预算也要一起算进去。','续租后少了搬家的折腾，你终于有空摊开地图。','旧屋一点点修起来，你也想给修缮之外的生活留几天时间。']));break;
      case 'a05':
        if(!active&&['separated','absent'].includes(f.status)){
          title='那顿饭后来怎样';
          replace(relationship(g)+'翻到旧日的约饭消息，你发现自己仍记得那次等待。{n}坐在旁边，问你愿不愿意讲讲现在的感受。',['慢慢说出当时的失落','给今后的约定写条提醒','收起消息，先吃晚饭'],['你把那份失落说清楚，也发现现在已经能安静地讲完。','你写下无法赴约时早点说明，把旧事里学到的办法留给今后。','你收起旧消息，吃完自己的饭，给这件往事留出一点距离。']);
        }else replace((active?relationship(g):'上次小聚后，你们约好再见。')+'今晚约饭的人正是{n}。你到店后等了很久，才收到一句临时被事情绊住的解释。饭菜需要重新热，关于约定的话也需要认真说一说。');
        break;
      case 'a06':
        if(!active&&['separated','absent'].includes(f.status)){
          title='重新摊开的日历';
          replace(relationship(g)+'原来留给相处的周末空了下来。{n}问你愿不愿意与朋友出门，你也想保留一个安静的下午。',['一起商量可用的时间','先守住已经答应的安排','这次多陪朋友一些'],['你在日历上给朋友和独处都留了一块地方，空白开始有了自己的次序。','你说明早先答应过的事，另约一个真正能空下来的晚上。','你把个人计划稍往后挪，去赴朋友的约，也记得以后补回休息。']);
        }else before(from('a05',['那顿迟来的饭，你们先听完了彼此的感受。现在又有一件日常小事要商量。','上回约好有变动就提前说明，这次两本日历一摊开，约定就有了用处。','上回各自缓一缓以后，你们终于挑了个平静的时刻谈下一次见面。']));
        break;
      case 'a07':
        if(active)replace('从前你曾想多留一些独处时间，如今生活有了新的安排。'+relationship(g)+'{n}问起你的近况，你想让谈话从自己的日常说起。',['说说最近的快乐','说明现在的安排','今晚先不多聊'],['你讲起最近一起做过的事，也讲自己仍喜欢的日常。','你说明哪些安排已经谈好、哪些仍需慢慢商量，请对方先听你的想法。','你轻轻收住话题，回家给自己认真做了一顿饭。']);
        break;
      case 'a08':before(from('a07',['你曾向亲友讲起独处时的快乐，这次也看到一人生活需要怎样的照应。','说清自己的边界以后，你也想把愿意提供的帮助说得一样具体。','上次匆匆带过的感情话题还记得，这一回朋友问的是一件真正需要搭手的小事。']));break;
      case 'a09':before(from('a03',['挑房时，你最喜欢窗边的光。这场雨让你第一次仔细查看窗框。','', '合买时写清了使用约定，眼下还要一起补上维修分工。']));break;
      case 'a10':before(from('a09',['检查过的窗边已经收拾干净，朋友进门时，终于能把外套安心放下。','你学着处理过的小问题留在笔记里，今天工具收好，桌面腾出来切水果。','挪开的物品已经归位，意外开销留在账本上，今天你打算简单招待。']));break;
      case 'a11':before(from('a03',['','当初看重的近处早餐店还在，新的租约却让你再算一遍路途。','']));break;
      case 'a12':before(from('a11',['合租约定写好后，窗边也留出了各自可以照料的小地方。','搬近工作以后，你多了几分钟给窗台浇水。','续下熟悉的房间以后，窗边那点绿意也跟着又过了一季。']));break;
      case 'a13':
        if(chosen(g,'a04')===1)replace('你独自出发后，在车站遇到同路的{n}。班车临时改了行程，对方找来几种替代方案，愿意交换消息。你们各有目的地，要先说清是否同行。',['和同路人交换方案','探访陌生的小镇','留在近处休整'],['你们找出都能接受的一小段路线，说好到下一站再各自决定，途中多聊了一阵。',null,null]);
        else before(from('a04',['出发前你们各自说过期待，临时改线时，正好把那些话重新拿出来商量。','','']));
        break;
      case 'a14':before(from('a13',['临时商量出的路线也留了几张照片，你记得路上慢慢聊过的话。','那条没在原计划里的小街写进了游记，整理行李时，你又翻到那一页。','车站旁慢慢吃完的午饭，如今回想起来，反而比匆忙赶路更清楚。']));break;
      case 'a15':before(from('a04',['','','你留在本地的假期开始了，关掉工作提醒以后，回家的路也可以多走一个弯。']));break;
      case 'a16':before(from('a15',['和街坊聊过以后，熟悉店铺多了几个能叫出来的名字。','那张标着树荫与面店的私人地图放在桌上，假期留下了自己的足迹。','带出门很久的书已经读完，你才发现休息也能留下具体的记忆。']));break;
      case 'a20':
        if(f.pendingChild)before('你们刚把迎接孩子前要做的事列进日历，今晚本想一起核对。');
        else if(f.children?.some(c=>(g.age??Society.ageAtRound(g.round))-c.bornAge<6))before('家里有个还很小的孩子，晚上留给陪伴和休息的时间已经不多。');
        break;
      case 'a24':
        if(!withPartner)replace('你记得与一位朋友初次相识的日子，朋友却像往常一样度过。和{n}聊起时，你才发现自己已经为这件小事想了一个下午。');
        else before(f.status==='married'?'成家以后，日历里多了共同的安排，也多了各自在意的日子。':'相处久了，你开始记得一些只有两个人在意的小日子。');
        break;
      case 'a31':before(from('s39',['上学时安排午餐预算的那份认真，如今又要用在整个月的账本上。','午餐预算曾让你看清自己的偏好，眼下你想再看看钱到底花在了哪里。','从前只算几顿午饭，现在的账本里多了房租、往来和临时支出。']));if(g.journal?.some(e=>e.area==='market'&&e.key))text+='你把投资和借还款也单独列出，先分清已经花掉的钱和暂时不能动的钱。';break;
      case 'a37':before(from('s06',['小时候你曾蹲下来重画球场边界，如今要让出的空间更大，等着说话的人也更多。','你记得曾争到一个比分，也记得下一次传球时的沉默。这次想先听清大家在意什么。','那次你把球踢回去，争执暂时停了。眼前这块广场却需要一个能继续用下去的安排。','小时候试过两种球场大小，这次你也想让大家亲眼看一看不同安排。']));break;
      case 'a43':{
        const child=f.children?.find(c=>(g.age??Society.ageAtRound(g.round))-c.bornAge<6);
        if(child)text='家里的'+child.name+'还小，每天的照料需要有人接手。'+relationship(g)+'{n}帮着整理能搭手的时段。你想把日常照料、临时帮助和自己的工作分别排清楚。';
        else before(relationship(g));
        break;
      }
      case 'a90':before(relationship(g));break;
      case 'a63':before(from('s51',['你想起以前核对板书时的迟疑，这次也想把还没懂的地方问清楚。','当年举手追问的感觉还记得，现在轮到你把自己的疑问认真说完。','上学时你曾把疑问留到课后，终于听到更细致的解释。这次也想给谈话留一点不匆忙的时间。']));break;
      case 'a69':before(from('a05',['上回迟到之后，你们认真谈过等待的感受。这次你发现，说明自己的变动同样需要勇气。','你曾和人约定临时有变就提前说明，今天轮到自己守住这句话。','那次等待以后，你知道暂时分开也需要把话讲清。']));break;
      case 'a91':
        text='亲友家的孩子突然问了一个你答不上来的问题，{n}笑着等你回应。你翻着脑海里模糊的知识，想起小时候把发现讲给外婆听的下午。';
        if(g.child?.[8]===0)text+='有些问题她也答不准，于是写下一个问号，留着以后再看。';
        if(f.children?.length){
          const child=f.children.find(c=>{const age=(g.age??Society.ageAtRound(g.round))-c.bornAge;return age>=4&&age<18});
          if(child)before('听见这个问题，你想起'+child.name+'最近也常把一句话问到底。');
        }
        break;
      case 'a94':case 'e13':case 'e77':before(biscuit(g));break;
      case 'a103':before(from('s23',['小时候等种子发芽时，你曾和别人一起查看泥土。这回你也想先找找原因。','小时候你另种了一杯做比较，把两份种子摆在一起。今天又想起了当时那个办法。','小时候曾把一盆没发芽的土留在窗边，今天又看见相似的安静。']));break;
      case 'e01':
        before(from('a01',['第一张工牌上还不熟悉的名字，后来陪你过了这么多年。','当年投向陌生岗位的那封信，你仍记得反复修改的晚上。','从短期工作起步的日子已经很远，如今你又面对一段需要自己安排的时间。']));
        if(f.children?.length)text+='家里也有了下一代自己的日程，你想问问他们忙什么，再安排自己的星期一。';
        break;
      case 'e09':if(g.flags?.includes('away'))cs[1][1]='你亲手串起几段新的交通，过去出发时学会的小办法又有了用处。';break;
      case 'e16':before(from('a01',['第一张工牌曾挂在胸前，如今你在衣袋里重新摸到那一小块硬边。','你还记得开始做陌生工作时怎样收拾衣领，如今旧衣服叠在手边。','最初工作不固定，你渐渐有了自己做事的节奏，也留下了这些旧物。']));break;
      case 'e24':
        if(active)replace(relationship(g)+'路过换了招牌的咖啡馆，{n}问你，这些年对陪伴的期待有什么变化。你想起初次相识时在意的事，也想起后来真正一起处理的日常。',f.status==='married'?['说说如今在意的小事','为共同生活留一个新安排','写下初次相识的心情']:null,f.status==='married'?['你说起习以为常的一句问候，才发现它已经陪着你们过了很多年。','你提出一个双方可以商量的小安排，让未来的日历继续有可期待的一格。','你把初次相识时的心情写下，留给有空时一起翻看。']:null);
        else before(relationship(g));
        break;
      case 'e25':replace('多年前你决定先留一些时间给自己。'+(active?relationship(g):'这些年，朋友、兴趣与安静的日常各自有了位置。')+'{n}来访时，看见那张小桌仍放着你的书和手作。你想决定今天怎样使用它。');break;
      case 'e26':before(from('e01',['退休后慢慢吃早茶的日子还记得，如今你也想把出门的次数安排得轻松些。','退休后接过的小项目给过你兴致，眼下你需要重新看一看能投入多少力气。','你曾给空下来的星期一留白，如今这种留白变得更需要认真安排。']));break;
      case 'e44':before(from('s59',['那张人人带着不同物件的毕业照，也在待整理的照片里。','坚持带进镜头的旧本子，如今在照片上比人还容易辨认。','统一的合照与个人照并排放着，记下了同一天不同的心情。','当年一同画出的背景仍在照片里，你还认得几件物品的来历。']));break;
      case 'e49':before('看着修缮单，你又想起'+dwelling(g)+'。');break;
      case 'e51':before(from('e26',['你曾把几件琐事交给熟人分担，现在又想把经常要用的东西放近一点。','把时间留给最在意的事以后，你也想让屋里的摆放顺着这样的日程。','给本周留过的空白让你轻松了一些，今天准备从窗边的一小处开始调整。']));break;
      case 'e73':before(from('a14',['当年与朋友交换见闻的那个晚上，后来偶尔还会被人提起。','当年整理的旅行手册翻到了旧路线，车票就在两页之间。','你只留下几件旅行的纪念物，这张票根就是其中之一。']));break;
      case 'e74':before(from('a15',['沿途的小店与街坊聊过的故事，如今都能落在地图上的某一个转角。','当年你画过自己的地图，树荫和面店的记号，如今又添了些新的。','那个读完书的下午还记得，你想给地图上的那处座位画一个小点。']));break;
      case 'e75':{
        const childhood=g.child?.[9]===0?'从自己收好书包的那一天':g.child?.[9]===1?'从和爸爸画出回家路线的那一天':'从有人等你说完担心的那一天';
        const home=g.flags?.includes('own')?'你拿过自己的钥匙，也修补过日常的缺口。':g.flags?.includes('rent')?'你给租住的地方添过自己的气息，也把相熟的街巷过成了家。':'';
        const kids=f.children?.length?'孩子有了自己的名字和成长的日程，你留下了陪伴，也学过松手。':f.childChoice==='no'?'你们曾认真讨论怎样分配生活，把时间留给了各自在意的事。':'';
        const events=(g.journal||[]).filter(e=>e.area==='market'&&e.key);
        text='第三百回合的光落在窗台上。'+childhood+'起，一次次选择慢慢写到了这里。'+home+relationship(g)+kids+(events.length?'账本上也有过投入、等待与取舍，那些数字旁边如今都跟着具体的人和事。':'')+'{n}陪你翻到还没有写满的一页。最后一句，你想留给谁？';
        break;
      }
      case 'e80':before(from('s13',['小时候你也曾和人一起试飞纸飞机，记得它忽然拐弯落下的样子。','小时候你也曾想让自己的飞机飞得更远，如今看见纸尖，仍会先看一眼风向。','小时候你曾保留熟悉的折法，看自己的纸飞机平稳落地。眼前这架也许有它自己的好去处。']));break;
    }
    // 几件常常重来的难题，会记得上回是怎样处理的。
    const revisits={
      a17:[
        '上次你们把各自的劳动写清楚，后来的人也能照着认领。这回新项目多了两位中途加入的伙伴，{n}问名单该怎样补，明早就要提交。',
        '上次你为自己的贡献作了说明，这回项目结束时，又有一份不够清楚的名单。{n}拿来讨论，你想先把共同做过的部分核实一遍。',
        '上次你先收下自己的工作记录。这回汇报又要提交，{n}说现在仍来得及补上说明。你想决定哪些事今天就说清。'
      ],
      a20:[
        '上次你赶着交出必要资料，回到饭桌时饭菜已经温凉。今晚{n}又发来工作消息，你需要分清究竟急在哪里，再决定怎样安排。',
        '你曾明确说明休息时段，今晚新来的同事还不熟悉约定。{n}发来的消息停在屏幕上，你想把边界讲得具体些。',
        '上次你把消息留到第二天，工作也继续做了下去。今天同样的提醒又亮起来，{n}问能否现在回复，你需要再判断一次。'
      ],
      a31:[
        '和朋友交换过的省心办法，有几条已经用进日常。这个月又多了新的支出，{n}来商量聚会，你想再把账目摊开看一遍。',
        '上回你给喜欢的事留了专门的预算，这个月临时花销却多了一些。{n}来商量聚会时，你想先弄清哪些钱还能安排。',
        '上回把购物清单放过一晚，确实留下了几笔没有花的钱。新的账单到了，{n}问起聚会，你也想看看如今更在意什么。'
      ],
      a103:[
        '上回和{n}比对过光照与浇水，你留下了一份小记录。又一盆新种子迟迟没有动静，旧记录可以借鉴，也需要重新看看这次的泥土。',
        '你曾只改一个条件观察变化，这次又遇到一盆迟迟不发芽的种子。{n}带来自己的记录，你想看看上次的办法还能怎样改。',
        '上回你按原来的节奏照料，把注意力也分给了别的事。眼下另一盆种子又在等，{n}的绿芽已经冒出来，你想重新决定怎么照看。'
      ]
    };
    const prior=latest(g,source.id);
    if(prior&&revisits[source.id])text=revisits[source.id][chosen(g,source.id)]||text;
    // 旧的开放场景可以重访，入口不再把每次来访都说成第一次。
    if(latest(g,source.id)&&!source.thread&&!source.letter&&!source.at){
      text=text.replaceAll('第一次','这一次');
      cs.forEach(c=>{c[1]=c[1].replaceAll('第一次','这一次')});
    }
    return {s:{...source,title,text},cs};
  }
  globalThis.Continuity=Object.freeze({weave});
})();

;
/* 青溪账房。股票价格来自同一座镇子的项目、职业和来往，金额是游戏中的积蓄单位。 */
(() => {
  'use strict';
  const round = n => Math.round((n + Number.EPSILON) * 10) / 10;
  const bound = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const spec = [
    {id:'bridge',name:'桥头修造社',sectors:['craft','industry','utility'],venue:'workshop',base:3.2,work:'为邻里设施修补桌椅和设备',color:'#c48d55'},
    {id:'harvest',name:'河湾菜篮',sectors:['agriculture','food','transport'],venue:'park',base:4.1,work:'把菜地和果园的收成交到街坊手里',color:'#789368'},
    {id:'lamp',name:'青灯书印',sectors:['culture','library','education'],venue:'library',base:2.8,work:'印制社区刊物并给书屋供书',color:'#7393ad'}
  ];
  const fmt = n => round(n).toFixed(1);
  const say = (g,title,text) => g.note?.('market',title,text);
  const assets = g => g.market.stocks.reduce((v,s) => v+s.price*s.qty,0);
  const debt = g => round(g.market.loans.reduce((v,l) => v+l.balance,0));
  const depositValue = g => round(g.market.deposits.reduce((v,d)=>v+d.principal,0));
  const credit = (g,value) => {
    value = round(value);
    const cash = round(Math.min(100-g.stats.money,value));
    if(cash>0)g.adjust({money:cash});
    g.market.reserve=round(g.market.reserve+value-cash);
    return value>cash?'积蓄已满，多出的 '+fmt(value-cash)+' 留在账房待取。':'';
  };
  const init = g => g.market={opened:false,stocks:[],deposits:[],loans:[],reserve:0,realized:0,nextId:1,log:[],round:0};
  function director(g,s,exclude=[]){
    return g.world.npcs.filter(n=>!n.kin&&n.age>=22&&n.age<60&&!exclude.includes(n.id)).sort((a,b)=>{
      const score=n=>(spec.find(x=>x.id===s.id).sectors.includes(n.job.sector)?1000:0)+(n.group===s.group?80:0)+(n.met?8:0)+hash(g.seed+':director:'+s.id+':'+n.id)%100/100;
      return score(b)-score(a)||a.id-b.id;
    })[0]||null;
  }
  function open(g){
    const used=[];
    g.market.opened=true;
    g.market.stocks=spec.map(d=>{
      const s={...d,directorId:null,directorName:'暂无经办人',jobCode:null,group:0,qty:0,cost:0,price:d.base,previous:d.base,series:[d.base],news:[],supportUntil:0,realized:0};
      const n=director(g,s,used);
      if(n){used.push(n.id);s.directorId=n.id;s.directorName=n.name;s.jobCode=n.job.code;s.group=n.group;}
      s.news.push({r:g.world.dynamic?g.history.length:99,text:n?n.name+'在'+n.job.site+'工作，今天第一次把这家股社的账本带来了。买入后留意地图上的街坊来信。':'小镇正在寻找能接手股社事务的人，暂缓交易。'});
      return s;
    });
  }
  function news(s,r,text){s.news.push({r,text});if(s.news.length>12)s.news.shift();}
  function finish(g){
    const m=g.market;
    if(!m||m.round>=g.round)return;
    m.round=g.round;
    if(!g.world.dynamic&&g.round===99){open(g);return;}
    if(!g.world.dynamic&&g.round<100)return;
    if(!m.opened)open(g);
    for(const s of m.stocks){
      let n=g.world.byId.get(s.directorId),handover=false;
      if(!n||n.age>=60){
        const old=s.directorName,next=director(g,s,m.stocks.filter(x=>x!==s).map(x=>x.directorId));
        if(next){n=next;handover=true;s.directorId=n.id;s.directorName=n.name;s.jobCode=n.job.code;news(s,g.round,old==='暂无经办人'?n.name+'接下了'+s.name+'的账本。':old+'交出了股社账本，'+n.name+'接手供货和对账。旧股份仍然有效。');}
        else {if(s.directorId!==null)news(s,g.round,old+'暂别了股社。尚未找到接手的人，交易暂停，已有股份保留。');s.directorId=null;s.previous=s.price;s.series.push(s.price);if(s.series.length>40)s.series.shift();continue;}
      }
      const group=g.world.groups[s.group],p=group.project,event=p.last?.round===g.round?p.last:null;
      const trade=(hash(g.seed+':market:'+s.id+':'+g.round)%2001/1000-1)*.025;
      const cooperation=(group.rates[0]-.33)*.026;
      const project=event?(event.status==='completed'?.055:-.045):0;
      const profession=spec.find(x=>x.id===s.id).sectors.includes(n.job.sector)?.006:-.006;
      const orders=g.round<=s.supportUntil?.014:0;
      const visits=(g.pending||[]).filter(h=>h.mode==='game'&&h.actors?.some(a=>a.group===s.group));
      const ties=visits.reduce((v,h)=>v+(h.action===0?.009:h.action===1?-.007:.002),0);
      const reversion=(s.base-s.price)/s.base*.009;
      const impact=s.orderEffect?.values[g.round-s.orderEffect.r]||0;
      const change=bound(trade+cooperation+project+profession+orders+ties+reversion+impact-(handover?.018:0),-.12,.12);
      s.previous=s.price;s.price=Math.round(bound(s.price*(1+change),.5,20)*100)/100;
      s.series.push(s.price);if(s.series.length>40)s.series.shift();
      if(s.orderEffect?.r===g.round||impact)news(s,g.round,'「'+s.orderEffect.title+'」里你决定'+s.orderEffect.choice+'。'+(impact?'本轮订单预期对涨跌幅贡献 '+(impact>0?'+':'')+(impact*100).toFixed(1)+' 个百分点，其他因素也会影响收盘价。':'这次交给经办人处理，订单预期维持原样。'));
      if(event)news(s,g.round,n.name+'带来第 '+(s.group+1)+' 街坊的消息，'+event.name+(event.status==='completed'?'按期完工，交货预期改善。':'延期验收，订货款要再等一阵。')+'股价由 '+s.previous.toFixed(2)+' 变为 '+s.price.toFixed(2)+'，也包含当期供求变化。');
      else if(n.job.code!==s.jobCode){news(s,g.round,n.name+'转做'+n.job.title+'，股社正重新安排供货。股价 '+s.price.toFixed(2)+'。');s.jobCode=n.job.code;}
      else if(visits.length)news(s,g.round,'你今天在第 '+(s.group+1)+' 街坊的来往也影响了合作预期。'+n.name+'把新的交货报价写为每股 '+s.price.toFixed(2)+'。');
      else if(g.round%4===0)news(s,g.round,n.name+'核对了本期订单，'+(group.rates[0]>=.4?'街坊分工较顺畅':'街坊仍在协调分工')+'。'+s.name+'本轮收盘 '+s.price.toFixed(2)+'。');
    }
    for(const d of m.deposits.filter(d=>d.matures<=g.round)){
      const text=credit(g,d.principal+d.interest);m.realized=round(m.realized+d.interest);
      say(g,'那张存单到期了','第 '+d.opened+' 回合存下的 '+fmt(d.principal)+' 已连同 '+fmt(d.interest)+' 利息入账。'+text);
    }
    m.deposits=m.deposits.filter(d=>d.matures>g.round);
    for(const l of m.loans.filter(l=>l.balance>0)){
      if(l.due-g.round===2)say(g,'还款的日子快到了',l.name+'的借条还剩两回合到期，应还 '+fmt(l.balance)+'。你可以提前还款，也可以等到期时再处理。');
      if(g.round===l.due)say(g,'借条到了约定的日子',l.name+'的 '+fmt(l.balance)+' 仍待归还。从下一回合起会产生有限的逾期费用，相关关系也会受影响。');
      if(g.round>l.due){
        const fee=round(Math.min(.2,Math.floor(l.principal*2.5)/10-l.penalty));
        if(fee>0){l.balance=round(l.balance+fee);l.penalty=round(l.penalty+fee);}
        const n=g.world.byId.get(l.personId);
        if((g.round-l.due)%3===1&&n){n.bond=bound(n.bond-1,-100,100);n.signal='那笔借款过了约好的日子，我希望能把还款安排谈清楚。';}
        if(g.round===l.due+1)say(g,'一张尚未结清的借条',l.name+'的款项已经逾期。你可以先还一部分。逾期费用每回合最多 0.2，累计不超过本金的四分之一。');
      }
      if(!g.world.byId.has(l.personId)&&!l.estate){l.estate=true;say(g,'账房收到了委托',l.name+'已离开小镇，未清的借条交由账房代收。名字和原先约定都保留在账上。');}
    }
  }
  const action=(key,label,detail,disabled)=>({key,label,detail,...disabled?{disabled}:{}});
  const disabled=g=>g.done?'这段人生已结束':g.round<100?'成年后开放':!g.market?.opened?'账房还在准备':null;
  function view(g){
    const m=g.market,globalBlock=disabled(g),cash=g.stats.money;
    if(!m?.opened)return {title:'青溪账房',subtitle:'成年以后，积蓄开始有了更多去处',body:'第 100 回合起，可以用当前积蓄持有小镇股社的股份、办理定期存单，也可以和认识的人商量借款。',metrics:[['当前积蓄',fmt(cash)]],sections:[],actions:[],cash,portfolio:0,depositValue:0,debt:0,reserve:0,net:cash,realized:0};
    const sections=m.stocks.map(s=>{
      const n=g.world.byId.get(s.directorId),block=globalBlock||(!n?'等待经办人接手':null),acts=[];
      for(const q of [1,3,5]){
        const pay=round(s.price*q+Math.max(.1,s.price*q*.01));
        acts.push(action('buy-'+s.id+'-'+q,'买入 '+q+' 股','支付 '+fmt(pay)+' 积蓄，含交易费',block||(cash+1e-7<pay?'积蓄不足':null)));
      }
      for(const q of [1,3,5].filter(q=>q<=s.qty)){
        const receive=round(Math.max(0,s.price*q-Math.max(.1,s.price*q*.01)));
        acts.push(action('sell-'+s.id+'-'+q,'卖出 '+q+' 股','到账 '+fmt(receive)+'，超出积蓄上限的部分留在账房',block));
      }
      acts.push(action('visit-'+s.id,'去核对这家的订单','消耗 1 精力，认识经办人并协助未来三回合的交货',block||(g.stats.energy<1?'先休息一下':null)));
      const change=s.previous?(s.price/s.previous-1)*100:0;
      return {kind:'stock',key:'stock-'+s.id,title:s.name,subtitle:'第 '+(s.group+1)+' 街坊 · '+s.directorName+(n?' · '+n.job.title:''),personId:n?.id??null,body:'第 '+(s.group+1)+' 街坊 · '+s.work+'。 '+s.news.at(-1).text,metrics:[['每股',s.price.toFixed(2)],['本轮',(change>=0?'+':'')+change.toFixed(1)+'%'],['持有',s.qty+' 股'],['持仓成本',fmt(s.cost)],['账面盈亏',fmt(s.price*s.qty-s.cost)]],series:s.series.slice(),color:s.color,news:s.news.map(e=>({...e})),price:s.price,qty:s.qty,actions:acts};
    });
    sections.push({kind:'deposit',key:'deposit',title:'一张定期存单',subtitle:'存 12 回合，到期本息合计为本金的 104%',body:'存期内不能用于日常开销。提前支取会扣除 0.5，尚未产生的利息不计入净资产。',metrics:[['存入本金',fmt(depositValue(g))]],actions:[10,20,40].map(q=>action('deposit-'+q,'存入 '+q,'第 '+(g.round+12)+' 回合到期，利息 '+fmt(q*.04),globalBlock||(g.round+12>300?'剩余人生回合不足一个存期':m.deposits.length>=3?'已有三张存单，等一张到期':cash<q?'积蓄不足':null))),items:m.deposits.map(d=>({id:d.id,principal:d.principal,matures:d.matures}))});
    for(const d of m.deposits)sections.push({kind:'deposit',key:'term-'+d.id,title:'第 '+d.opened+' 回合的存单',subtitle:'第 '+d.matures+' 回合到期',body:'本金 '+fmt(d.principal)+'，到期利息 '+fmt(d.interest)+'。',metrics:[],actions:[action('redeem-'+d.id,'提前支取','收回 '+fmt(d.principal-.5)+'，扣除 0.5 提前支取费用',globalBlock)]});
    const active=m.loans.filter(l=>l.balance>0);
    for(const l of active){
      const overdue=g.round>l.due;
      sections.push({kind:'loan',key:'loan-'+l.id,title:'向'+l.name+'借的款',subtitle:l.estate?'由账房代收，原约定继续有效':overdue?'已超过约定时间':'第 '+l.due+' 回合到期',personId:g.world.byId.has(l.personId)?l.personId:null,body:'借入 '+fmt(l.principal)+'，固定利息 '+fmt(l.interest)+'，已还 '+fmt(l.paid)+'，累计逾期费 '+fmt(l.penalty)+'。逾期费累计最多为本金的四分之一。',metrics:[['尚欠',fmt(l.balance)]],actions:[action('repay-'+l.id,'全部还清','支付 '+fmt(l.balance),globalBlock||(cash<l.balance?'积蓄不足，可以先还一部分':null)),...l.balance>5?[action('part-'+l.id,'先还 5','还款先冲减尚欠金额，原到期日保留',globalBlock||(cash<5?'积蓄不足':null))]:[]]});
    }
    const lenders=g.world.npcs.filter(n=>n.age>=18&&n.met>0&&n.bond>=0).sort((a,b)=>b.bond-a.bond||a.id-b.id).slice(0,4);
    for(const n of lenders){
      const rate=n.kin?.04:n.bond>=15?.06:.1;
      sections.push({kind:'loan',key:'lender-'+n.id,title:'和'+n.name+'商量周转',subtitle:(n.kin?n.kinRole+' · ':'')+n.job.title,personId:n.id,body:n.kin?'家人愿意谈一谈用途，也会留出自己的生活费。借条仍会写清楚。':'你们曾经见过面。对方会看关系和自己的余钱，再决定能不能借给你。',metrics:[],actions:[5,10,20].map(q=>action('borrow-'+n.id+'-'+q,'借 '+q,'12 回合后还 '+fmt(q+round(q*rate))+'，固定利息 '+fmt(q*rate),globalBlock||(g.round+12>300?'已接近终章，暂停新增借款':active.length>=2?'先处理已有的两张借条':active.some(l=>l.personId===n.id)?'这位熟人的借条尚未结清':n.wealth<q+10?'对方还要留生活费':100-cash<q?'手头积蓄加上这笔借款会超过 100':null)))});
    }
    if(!lenders.length)sections.push({kind:'loan',key:'no-lenders',title:'先认识愿意谈的人',subtitle:'借款需要一次真实的相识',body:'走访成年居民，留下好好相处的经历，再回来看看有没有人愿意帮忙周转。',metrics:[],actions:[]});
    const inherited=g.economy?g.economy.loans.filter(l=>l.lender===-1&&l.balance>0).reduce((p,l)=>p+l.balance,0):0;
    const portfolio=round(assets(g)),owed=debt(g),terms=depositValue(g),net=round(cash+portfolio+terms+m.reserve-owed+inherited);
    sections.unshift({kind:'account',key:'account',title:'留在账房的钱',subtitle:'卖股与到期存单的入账凭据',body:'积蓄上限为 100。超出的交易收入留在这里，可以等日常花费后取回。待取款不计利息。',metrics:[['待取',fmt(m.reserve)]],actions:[action('withdraw','取回待取款','本次可取 '+fmt(Math.min(m.reserve,100-cash)),globalBlock||(!m.reserve?'暂时没有待取款':cash>=100?'积蓄已经满了':null))]});
    return {title:'青溪账房',subtitle:'积蓄连着一个个具体的人',body:'这里使用游戏积蓄和虚构股社。每回合可办一件账房事务。买卖在当下报价成交，回合结束后按小镇的新情况收盘。股份有涨跌，借款需要归还。',metrics:[['可用积蓄',fmt(cash)],['持股市值',fmt(portfolio)],['存单本金',fmt(terms)],['尚欠借款',fmt(owed)],...(inherited?[['承接债权',fmt(inherited)]]:[]),['净资产',fmt(net)],['已兑现投资收益',fmt(m.realized)]],sections,actions:[],cash,portfolio,depositValue:terms,debt:owed,inherited,reserve:m.reserve,net,realized:m.realized};
  }
  function act(g,key){
    if(typeof key!=='string')throw Error('账房事务无效');
    const v=view(g),choice=v.sections.flatMap(s=>s.actions||[]).concat(v.actions||[]).find(a=>a.key===key);
    if(!choice)throw Error('没有这项账房事务');
    if(choice.disabled)throw Error(choice.disabled);
    const m=g.market,bits=key.split('-'),kind=bits[0],s=m.stocks.find(s=>s.id===bits[1]);
    let title=choice.label,text='';
    if(kind==='buy'||kind==='sell'){
      const q=Number(bits[2]),gross=s.price*q,fee=Math.max(.1,gross*.01),amount=round(Math.max(0,gross+(kind==='buy'?fee:-fee)));
      if(kind==='buy'){g.adjust({money:-amount});s.qty+=q;s.cost=round(s.cost+amount);text='你用 '+fmt(amount)+' 积蓄买入了'+s.name+'的 '+q+' 股。'+s.directorName+'经营的生意，从此也出现在你的账本上。';}
      else {const cost=q===s.qty?s.cost:round(s.cost*q/s.qty);s.qty-=q;s.cost=round(s.cost-cost);s.realized=round(s.realized+amount-cost);m.realized=round(m.realized+amount-cost);text='卖出'+s.name+'的 '+q+' 股，收回 '+fmt(amount)+'，这部分已兑现盈亏为 '+fmt(amount-cost)+'。'+credit(g,amount);}
      if(g.world.byId.has(s.directorId))Society.greet(g.world,[s.directorId],{round:g.round,bond:0});
    }else if(kind==='visit'){
      const n=g.world.byId.get(s.directorId);g.adjust({energy:-1,mind:.3});Society.greet(g.world,[n.id],{round:g.round,bond:1});
      s.supportUntil=g.round+2;text='你和'+n.name+'坐在'+n.job.site+'核对了订单。本回合起的三个回合，少走弯路的交货安排会略微改善股社经营预期，最终价格仍受街坊和供求影响。';news(s,g.round,text);title='账本后面的那个人';
    }else if(kind==='deposit'){
      const principal=Number(bits[1]),d={id:m.nextId++,principal,interest:round(principal*.04),opened:g.round,matures:g.round+12};g.adjust({money:-principal});m.deposits.push(d);text='你把 '+fmt(principal)+' 存下，存单上写着第 '+d.matures+' 回合到期。预留的日常积蓄还在口袋里。';
    }else if(kind==='redeem'){
      const d=m.deposits.find(d=>d.id===Number(bits[1]));m.deposits=m.deposits.filter(x=>x!==d);m.realized=round(m.realized-.5);text='这次提前收回 '+fmt(d.principal-.5)+'。账房扣了 0.5 提前支取费。'+credit(g,d.principal-.5);
    }else if(kind==='withdraw'){
      const amount=round(Math.min(m.reserve,100-g.stats.money));m.reserve=round(m.reserve-amount);g.adjust({money:amount});text='你取回了 '+fmt(amount)+'，可以用在接下来的日子里。';
    }else if(kind==='borrow'){
      const n=g.world.byId.get(Number(bits[1])),principal=Number(bits[2]),rate=n.kin?.04:n.bond>=15?.06:.1,interest=round(principal*rate);
      const l={id:m.nextId++,personId:n.id,name:n.name,principal,interest,balance:round(principal+interest),opened:g.round,due:g.round+12,paid:0,penalty:0,estate:false};
      n.wealth-=principal;g.adjust({money:principal});m.loans.push(l);text=n.name+'从自己的余钱里拿出 '+fmt(principal)+'。你们约好第 '+l.due+' 回合还 '+fmt(l.balance)+'。对方把写着日期的那一角折好，留在账本里。';
    }else if(kind==='repay'||kind==='part'){
      const l=m.loans.find(l=>l.id===Number(bits[1])),amount=kind==='part'?5:l.balance,n=g.world.byId.get(l.personId);g.adjust({money:-amount});l.balance=round(l.balance-amount);l.paid=round(l.paid+amount);
      if(n){const receive=g.world.dynamic?amount:Math.min(amount,100-n.wealth);n.wealth+=receive;l.creditorReserve=round((l.creditorReserve||0)+amount-receive);if(!l.balance)Society.greet(g.world,[n.id],{round:g.round,bond:g.round<=l.due?2:1});}
      else l.creditorReserve=round((l.creditorReserve||0)+amount);
      text=l.balance?'你归还了 '+fmt(amount)+'，'+l.name+'名下还剩 '+fmt(l.balance)+'。原先约好的日期仍然留在借条上。':'你归还了最后的 '+fmt(amount)+'。'+(l.estate?'账房代为收讫，':l.name+'收起借条，')+'这一次周转终于有了交代。';
    }else throw Error('账房事务无效');
    m.log.push({r:g.round,key,title,text});
    return {title,text};
  }
  globalThis.Market={init,open,finish,view,act};
})();

;
/* 家庭沿用真实居民身份，孩子在家庭成员表中随人生时钟成长。 */
(() => {
  'use strict';
  const clamp=n=>Math.max(0,Math.min(100,Math.round(n*10)/10));
  const activeStatus=['dating','engaged','married'];
  const names=['禾禾','知秋','小溪'];
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
  const person=g=>g.world.byId.get(g.family.partner);
  const childAge=(g,c)=>Math.max(0,Society.ageAtRound(Math.min(g.round,300))-c.bornAge);
  const alivePartner=g=>{const n=person(g);return !!n&&!n.kin&&n.age>=18&&g.age>=18};
  const roundAge=g=>Society.ageAtRound(Math.min(g.round+1,300));
  const note=(g,title,text)=>{g.family.last={r:g.round,title,text};g.note('family',title,text)};
  const adjust=(g,d)=>g.adjust(d);
  const familiar=g=>g.threadLog['home-study']?.length?'你想起当年与外婆一起翻过的蓝铁饼盒，后来才懂得，留下来的东西需要有人接着照看。':g.child[9]===1?'小时候，爸爸陪你认过回家的路。现在你也想把一条能回来的路留给家人。':'你想起小时候家人摊在餐桌上的班表。照顾一个人，总要把时间腾出来。';
  const residence=g=>g.flags.includes('own')?'你们在自己的屋里腾出一角，把两个人常用的东西都摆在顺手的地方。':g.flags.includes('rent')?'租来的房间也渐渐有了两个人的样子。下回续约前，你们说好一起算一算房租。':'住房安排还没定下，你们把居住开销也放进讨论。';
  const finance=g=>g.market?.loans?.some(l=>l.balance>0)?'借来的钱尚未还清，你们把还款日圈在了日历上。':'';
  const partnerText=g=>{
    const n=person(g),f=g.family;
    if(!n)return f.partnerName?f.partnerName+'已经离开小镇，往事仍按原来的名字保留。':'';
    return n.name+'如今是'+n.job.title+'，'+n.job.shift+'。'+(n.job.late?'这一轮轮到加班，晚饭要晚一些。':n.age>=60?'退休后的空闲多了，也需要慢慢安排体力。':'今天可以按平常的节奏回家。');
  };
  function init(g){
    g.family={status:'single',partner:null,partnerName:'',bond:0,active:false,datingAt:null,engagedAt:null,marriedAt:null,
      introductions:0,initialChoice:false,workSplit:'shared',childChoice:'undecided',pendingChild:null,children:[],
      last:null,flags:{},apart:[],agreements:0,keptPromises:0,openEvent:null};
  }
  function bind(g,n,title,text){
    const f=g.family;
    f.partner=n.id;f.partnerName=n.name;f.status='dating';f.datingAt=g.round;f.engagedAt=null;f.marriedAt=null;
    f.bond=35;f.agreements=0;f.childChoice='undecided';f.keptPromises=0;f.workSplit='shared';
    if(title)note(g,title,text);
  }
  function candidates(g){
    const f=g.family,former=new Set(f.apart.map(a=>a.id));
    return g.world.npcs.filter(n=>!n.kin&&n.age>=18&&(!g.world.dynamic||Lineages.eligible(g,n))&&Math.abs(n.age-g.age)<=12&&!former.has(n.id))
      .sort((a,b)=>((b.met>0?25:0)+b.bond*.4-Math.abs(b.age-g.age)*2+(hash(g.seed+'family'+b.id)%100)/100)-
        ((a.met>0?25:0)+a.bond*.4-Math.abs(a.age-g.age)*2+(hash(g.seed+'family'+a.id)%100)/100));
  }
  function ready(g){return g.round>=111||g.memories.a02!==undefined||g.pending.some(h=>h.id==='a02')}
  function dueEvent(g,c,stage,title,text){
    if(c.stages.includes(stage))return;
    c.stages.push(stage);c.event=stage;
    note(g,title,text);
  }
  function observe(g){
    const f=g.family;
    if(!f)return;
    if(!f.initialChoice&&g.flags.some(k=>k==='date'||k==='solo')){
      f.initialChoice=true;
      const n=g.world.byId.get(g.anchors.date);
      if(g.flags.includes('date')&&n&&!n.kin&&n.age>=18&&g.age>=18&&!f.active){
        bind(g,n,'散步的约定',n.name+'成了与你继续相处的人。接下来的约会、共同生活和是否结婚，都可以在「家里的事」里慢慢决定。');
      }else if(g.flags.includes('solo')&&!f.active){
        note(g,'周末留给自己','你保留了独处的安排。以后想重新认识谁，也可以在「家里的事」里发出邀请。');
      }
    }
  }
  function finish(g){
    const f=g.family;
    if(!f)return;
    observe(g);
    const n=person(g);
    if(activeStatus.includes(f.status)&&!alivePartner(g)){
      const prior=f.status;
      f.apart.push({id:f.partner,name:f.partnerName,r:g.round,reason:'离镇',status:prior});f.status='absent';
      note(g,'名字留在旧页上',f.partnerName+'在高龄时离开了社区。你留下彼此的照片，原来的关系也留在这一页。'+(f.children.length?'孩子仍是家人，接下来的日子继续。':''));
    }
    // 主剧情里真的发生过的沟通，也留在同一段关系里。
    if(activeStatus.includes(f.status)&&n)for(const h of g.pending){
      if(!['a05','a06'].includes(h.id)||h.actors?.[0]?.id!==n.id||f.flags['story-'+h.id])continue;
      f.flags['story-'+h.id]=true;
      const change=(h.id==='a05'?[3,3,1]:[3,2,2])[h.index]||0;
      f.bond=clamp(f.bond+change);f.agreements++;
      note(g,'日历上多了一行字','第'+g.round+'回合，你与'+n.name+'选择「'+h.label+'」。'+h.result+' 这次谈话也留在了两个人的相处记录里。');g.journal.at(-1).quiet=true;
    }
    // 只有玩家主动开启家庭玩法后，才加入家庭支出和相处变化。
    if(!f.active)return;
    if(activeStatus.includes(f.status)&&n){
      if(g.round%4===0)f.bond=clamp(f.bond-(n.job.late?1.2:.5));
      if(f.status==='married'&&g.round%8===0){
        adjust(g,{family:f.bond>=45?.5:-.4,energy:n.job.late&&f.workSplit==='shared'?-.3:0});
        if(f.bond<35&&!f.flags.strained){f.flags.strained=true;note(g,'厨房里没说完的话',n.name+'把洗好的碗放下，说最近总像在各过各的。你们还可以坐下来谈谈，也可以承认需要改变相处方式。');}
        if(f.bond>=50)f.flags.strained=false;
      }
    }
    if(f.pendingChild&&g.round>=f.pendingChild.due){
      const p=f.pendingChild,number=f.children.length+1;
      const c={id:'household-'+g.seed+'-'+number,name:number===1?'小芽':'小果',named:false,born:g.round,bornAge:roundAge(g),
        parents:[g.name,p.partnerName],parentId:p.partnerId,closeness:55,learning:15,autonomy:20,stages:[],event:null,visits:0,interests:['读书','手作','画画'][(hash(g.seed+'child'+number)%3)]};
      f.children.push(c);f.pendingChild=null;f.childChoice='welcomed';
      adjust(g,{family:3,mood:2,energy:-3});
      note(g,'一声新的啼哭','准备的日子一天天过去，宝宝出生了。你暂时叫孩子「'+c.name+'」。'+(f.partner===p.partnerId&&f.status==='married'&&alivePartner(g)?p.partnerName+'和你轮流照看，先把今晚怎么休息安排好。':g.world.byId.has(p.partnerId)?'你和'+p.partnerName+'按照先前的约定继续商量孩子的照护，彼此的生活已另有安排。':'你重新联系可信赖的亲友，商量怎样一起帮忙照料。')+'入学前可以另选名字，也可以沿用家里的小名。'+familiar(g));
    }
    const ageNow=roundAge(g);
    for(const c of f.children){
      const a=Math.max(0,ageNow-c.bornAge);
      if(a<18){
        const needed=a<6?.4:.3,paid=Math.min(g.stats.money,needed);
        adjust(g,{money:-paid,energy:a<6?-.2:0,family:paid<needed?-.3:0});
        if(paid<needed&&!c.shortage){c.shortage=true;note(g,'把这周的开支重新排一排',c.name+'的生活费这轮还差'+(needed-paid).toFixed(1)+'份。你们先用手头已有的东西照料孩子，积蓄没有被扣成负数。下次可以调整投资和还款，或找熟人商量周转。');}
        if(paid===needed)c.shortage=false;
        c.learning=clamp(c.learning+.12);c.autonomy=clamp(c.autonomy+.15);
      }else c.autonomy=clamp(c.autonomy+.1);
      if(g.round%6===0)c.closeness=clamp(c.closeness-.4);
      if(a>=6&&!c.named)c.named=true;
      if(a>=6)dueEvent(g,c,'school',c.name+'的第一只书包',c.name+'把书包摆在门边，问明天放学谁来接。'+familiar(g)+'你可以和孩子一起认路，也可以请家人商量接送。');
      if(a>=12)dueEvent(g,c,'teen',c.name+'关上了房门',c.name+'想把更多时间留给'+c.interests+'，又担心功课落下。小时候你也曾在别人的期待和自己的想法之间犹豫，现在轮到你学着听完。');
      if(a>=18)dueEvent(g,c,'adult','给'+c.name+'留一把钥匙',c.name+'想把'+c.interests+'继续学下去，也想试着自己安排生活。你可以支持具体的计划，或者一起列出独立生活的开销。家里的钥匙仍有一把属于孩子。');
      if(a>=35)dueEvent(g,c,'middle',c.name+'带回另一张班表',c.name+'也有了自己的工作和责任。你们聊到当年接送、饭钱和那只书包，才发现许多小事一直记着。');
      if(a>=60)dueEvent(g,c,'later',c.name+'也到了慢下来的年纪',c.name+'也开始安排退休后的生活。你们散步时走得慢些，谈起年轻时坚持过的事。');
    }
    if(f.status==='married'&&g.round>=200&&!f.flags.retirement){
      f.flags.retirement=true;note(g,'两个人的退休日程',f.partnerName+'把日历翻到新的月份。'+(f.children.length?'孩子渐渐有了自己的安排，':'这些年你们为彼此保留了许多时间，')+'接下来可以重新商量怎样花钱、出门和照顾身体。'+(f.childChoice==='no'?'你们记得当年共同决定'+(f.children.length?'不再生育':'不育')+'，往后的陪伴也继续由自己安排。':''));
    }
    if(g.round===300&&!f.flags.ending){
      f.flags.ending=true;
      note(g,'这一桌留下的人',ending(g));
    }
  }
  function ending(g){
    const f=g.family,parts=[];
    if(f.status==='married')parts.push('从第'+f.marriedAt+'回合起，你和'+f.partnerName+'共同生活，认真谈过'+f.agreements+'次日常的安排。');
    else if(f.status==='engaged'||f.status==='dating')parts.push('你和'+f.partnerName+'保留了继续相处的方式，把关系放在适合自己的位置。');
    else if(f.apart.length)parts.push('有些人后来走向了别处，你仍记得与他们同行的一段。');
    else parts.push('你把许多时间留给自己，也为喜欢的人和事留出位置。');
    if(f.children.length)parts.push(f.children.map(c=>c.name+'已经'+Math.floor(childAge(g,c))+'岁'+(c.closeness>=60?'，仍愿意说说近况':c.closeness>=35?'，彼此保留着联系':'，你们也留下了尚未说开的话')).join('。')+'。');
    else if(f.childChoice==='no')parts.push('决定不要孩子以后，你们把照顾与好奇留给了更广的生活。');
    parts.push(f.children.length?'窗边还压着孩子小时候画的画。':'这晚你留了盏灯，挑了一页喜欢的日子，又读了一遍。');
    return parts.join('');
  }
  function view(g){
    const f=g.family,n=person(g),a=[],status={single:'独自生活',dating:'正在相处',engaged:'约定结婚',married:'共同生活',separated:'各自生活',absent:'旧人留在回忆里'};
    const add=(key,label,detail,disabled)=>a.push({key,label,detail,...(disabled?{disabled}:{})});
    const pay=v=>g.stats.money+1e-8<v?'需要'+v+'份积蓄，现有'+g.stats.money.toFixed(1)+'份':undefined;
    const available=g.round>=100&&!g.done;
    const finished=g.done?'人生已走到终章，可以回看家庭的故事。':!available?'成年以后可以自己安排亲密关系和家庭生活。':undefined;
    const delay=!ready(g)?'第110回合会先谈一谈你对亲密关系的打算。':undefined;
    if(available){
      if(!activeStatus.includes(f.status)){
        const c=candidates(g)[0];
        add('introduce',f.status==='single'?'请朋友介绍一个人':'重新认识一个人',c?'朋友提到了'+c.name+'，'+c.age+'岁，在'+c.job.site+'做'+c.job.title+'。先一起散步，花1份积蓄和1点精力。':'暂时还没有年龄相近、可以相约的居民。',delay||(!c?'暂时没有合适的人':pay(1)));
        add('self','把这个周末留给自己','去河边走一走，整理自己的打算。心情+1，自由+1。',delay);
      }else if(!alivePartner(g)){
        add('remember','把共同的记忆收好','这位居民已离镇，这段关系会按原来的姓名留在手记中。');
      }else {
        add('listen','坐下来好好说话',n.name+'今天'+(n.job.late?'加班回来有些累，先听对方说完。':'有时间说说近况。')+'相处+6，精力−1，亲情+1。');
        add('walk','约一次只属于彼此的散步','花1份积蓄，精力−1，心情+1，相处+5。'+(f.bond<40?'先把最近疏远的原因说开，会更有帮助。':''),pay(1));
        add('schedule','一起重排家务与班表','把'+n.job.shift+'和你的日程放在一起，重新分担家务。精力−1，相处+5，以后忙碌时轮流补位。');
        add('space','给彼此一些自己的时间','自由+1，心情+0.5。对方愿意留白时相处+2，否则先记下一件以后要聊的事。');
        if(f.status==='dating')add('propose','认真谈谈是否结婚','先聊住处、开支与各自的自由。双方愿意后才进入婚约。需要相识满4回合、相处值达到50、人物关系达到6。',g.round-f.datingAt<4?'再相处几回合，先认识彼此的日常。':f.bond<50?'再相处一阵。散步、聊天都可以增进感情。':n.bond<6?'目前关系 '+n.bond.toFixed(1)+'，试试一起散步或聊聊。':undefined);
        if(f.status==='engaged'){
          add('weddingSmall','把婚礼办在家里','花4份积蓄，请亲近的人吃顿饭。双方共同确认，亲情+3，充实+2。',pay(4));
          add('weddingTown','在街坊院子里办婚礼','花12份积蓄，请熟悉的邻居来坐坐。亲情+3，人缘+2。',pay(12));
          add('postpone','先把婚期缓一缓','一起承认眼下还需要准备，回到相处阶段。保留已建立的信任。');
        }
        if(f.status==='married'){
          if(!f.pendingChild&&f.children.length<2){
            const ageStop=g.age>=50||n.age>=50;
            add('childPlan',f.children.length?'讨论再迎接一个孩子':'商量是否要孩子','一起确认抚养意愿和预算。预留6份积蓄，准备3回合后出生。幼儿每回合花0.4份，学龄期0.3份，成年后停止扣费。',ageStop?'这一阶段先照顾已有的家人，也可以把经验传给镇上的晚辈。':g.round-f.marriedAt<3?'先适应共同生活，婚后第3回合起可以商议。':f.bond<60?'先把相处和分工安排好，需要相处达到60。':pay(6));
            if(f.childChoice!=='no')add('childfree',f.children.length?'共同决定不再生育':'决定不要孩子',f.children.length?'把心力留给眼下的家人，暂不再迎接孩子。亲情+1，自由+1。以后仍能重新讨论。':'把是否要孩子认真说开，保留两个人的生活。亲情+1，自由+1。以后仍能重新讨论。');
          }
          if(f.pendingChild)add('prepareBaby','一起收拾孩子的小角落','翻看旧物，列好接下来的照护安排。花1份积蓄，亲情+1，相处+3。',pay(1));
        }
        add('separate','把分开的想法说清楚','结束伴侣关系。已有孩子的抚养与联系继续，待产安排也会保留。亲情−2，自由+2。');
      }
      for(const c of f.children){
        const age=childAge(g,c),tag=':'+c.id;
        if(!c.named&&age<6)for(const name of names.filter(name=>!f.children.some(x=>x!==c&&x.name===name)))add('name'+tag+':'+name,'给孩子取名「'+name+'」','把名字写进家庭记事，以后每次成长都会沿用它。');
        if(c.event){
          const details={school:['一起认回家的路','牵着'+c.name+'走过校门和河桥，听孩子说最担心的一段。'],teen:['听听孩子真正想做的事','让'+c.name+'把关于'+c.interests+'的想法讲完，一起商量可以尝试的第一步。'],adult:['支持孩子自己作决定','和'+c.name+'确认独立生活的计划，留一把钥匙，也尊重离家的决定。'],middle:['听孩子说说自己的日子','两代人的班表摊在一起，你们承认彼此都有忙不过来的时候。'],later:['一起慢慢走一段路','你和'+c.name+'走到旧河桥，聊起年轻时未曾问出口的话。']}[c.event];
          add('childListen'+tag,details[0],details[1]+' 精力−1，孩子亲近+5、自主+4。');
          add('childFund'+tag,age<18?'为孩子备好学习用品':'给孩子一份自主安排的支持','花3份积蓄，先听清计划再提供支持。孩子亲近+2、学识+5。',pay(3));
        }else add('childVisit'+tag,age<6?'陪'+c.name+'玩一会儿':age<18?'和'+c.name+'聊聊放学后的事':'给'+c.name+'写封信',age<18?'花1点精力，陪孩子做喜欢的事。孩子亲近+3、学识+1，亲情+0.5。':'花1点精力，听听孩子如今的生活。孩子亲近+3，亲情+0.5。');
      }
    }
    let body=activeStatus.includes(f.status)||f.status==='absent'?partnerText(g):f.status==='separated'?'你和'+f.partnerName+'已经选择各自生活。那些一起生活过的日子留在手记里。':'';
    if(!body)body=g.round<110?'你的人生还在慢慢展开。第110回合，会有人问起你对两个人生活的想法。':'一个人的日子同样可以认真安排。想认识谁的时候，门一直开着。';
    if(f.pendingChild)body+=' 你和'+f.pendingChild.partnerName+'在第'+f.pendingChild.started+'回合决定要孩子，预计第'+f.pendingChild.due+'回合结束时迎接新生命。';
    if(f.status==='married')body+=' '+residence(g)+' '+finance(g);
    const children=f.children.map(c=>({id:c.id,npcId:c.npcId,name:c.name,age:Math.floor(childAge(g,c)),closeness:c.closeness,learning:c.learning,autonomy:c.autonomy,interest:c.interests,event:c.event,independent:childAge(g,c)>=18,description:c.name+' · '+Math.floor(childAge(g,c))+'岁 · 喜欢'+c.interests+' · '+(childAge(g,c)>=18?'已独立生活':'一起住在家里')}));
    const dependents=children.filter(c=>c.age<18),expense=dependents.reduce((s,c)=>s+(c.age<6?.4:.3),0);
    return {title:'家与牵挂',subtitle:status[f.status]||'独自生活',body,metrics:[[activeStatus.includes(f.status)?'伴侣':f.partnerName?'曾经相伴':'伴侣',f.partnerName||'尚未相约'],['相处',f.partnerName?f.bond.toFixed(1):'—'],['孩子',String(f.children.length)],['每轮养育',expense.toFixed(1)+'份']],actions:a,children,
      last:f.last,ending:g.done?ending(g):null,pending:f.pendingChild,
      notice:finished||'每回合可做一件家庭决定。孩子属于家庭成员表，随人生时间成长，不占用小镇居民名额。'};
  }
  function conversation(g,n){
    const f=g.family,prev=g.journal.filter(e=>e.r>=f.datingAt&&e.key==='listen').length;
    const baby=f.children.find(c=>childAge(g,c)<6),grown=f.children.find(c=>childAge(g,c)>=18);
    const share=g.market.stocks.find(s=>s.qty>0);
    if(!prev)return n.name+'在纸上写下最怕错过的三件小事。你写到第二行，发现两个人都想留出一个不用赶时间的早晨。';
    if(prev===1)return '上回那张纸还夹在书里。'+n.name+'把两只闹钟都往后拨了一点。你们慢慢吃了顿早饭，才说起各自忙碌的那几天。';
    if(f.pendingChild)return '你把一个杯子挪远了些，试着单手盛汤。'+n.name+'接过汤勺，笑着说，到时另一个人就负责端碗吧。';
    if(baby&&prev%2)return baby.name+'睡着了。你和'+n.name+'把要说的话写在两张便条上，一起推过桌面。两张上写的都是「你先睡」。';
    if(grown&&prev%2)return '信里夹着'+grown.name+'最近拍的街景。'+n.name+'问，你还记得第一次带孩子走过河桥时，谁走在最前头吗？你们讲出了两个版本。';
    if(share&&prev%4===2)return '餐桌上放着'+share.name+'的账页。'+n.name+'指着经办人'+share.directorName+'的名字问起这门生意。你把手头的积蓄和还没变现的股份分开写给对方看。';
    if(n.job.late)return n.name+'加班回来，饭已经凉了。你们先热了一锅汤。今晚只说一件事，忙起来的时候，怎样让等着的人早些知道。';
    return [n.name+'在收拾衣服时翻出一张旧车票。你们沿着车票上的站名，一直聊到天色发白。','你先说了最近做得不太顺手的一件事。'+n.name+'刚要出主意，又停下来问了一句，你想让我帮忙，还是听你说完？','你们在窗边择菜，谁也没看钟。'+n.name+'把最嫩的一把叶子留下，说起小时候最盼着回家吃什么。','桌上有封写到一半的信。'+n.name+'读了开头，你顺着往下说。写完一看，倒像两个人合写的一篇日记。'][prev%4];
  }
  function act(g,key){
    const option=view(g).actions.find(a=>a.key===key);
    if(!option||option.disabled)throw Error(option?.disabled||'这件家庭安排现在还不能进行');
    const f=g.family,n=person(g);let title=option.label,text='';
    const greet=(bond=2)=>{if(n)Society.greet(g.world,[n.id],{round:g.round,bond})};
    const relation=d=>{f.bond=clamp(f.bond+d)};
    const receipt=(title,text)=>{f.active=true;f.last={r:g.round,title,text};return {title,text}};
    if(key==='introduce'){
      const other=candidates(g)[0];bind(g,other);f.introductions++;adjust(g,{money:-1,energy:-1});Society.greet(g.world,[other.id],{round:g.round,bond:2});
      return receipt('又一条可以走走的路','朋友把你介绍给'+other.name+'。'+other.job.site+'的工作刚告一段落，你们沿着河边慢慢走，先说各自平常怎么过日子。');
    }
    if(key==='self'){adjust(g,{mood:1,freedom:1});return receipt(title,'你在河边坐了一会儿，把最近想做的事记下来。日程里为自己留出一段，也让以后与别人相处更从容。')}
    if(key==='remember'){
      f.apart.push({id:f.partner,name:f.partnerName,r:g.round,reason:'离镇',status:f.status});f.status='absent';
      return receipt(title,'你把与'+f.partnerName+'有关的旧纸片放在一起。一个人的离开没有抹去曾经的相伴。');
    }
    if(key.startsWith('name:')){
      const [,id,name]=key.split(':'),c=f.children.find(c=>c.id===id);c.name=name;c.named=true;
      return receipt('名字写进了小册子','你把「'+name+'」写在新的一页。旧的几页是你的童年，往后又有了一段可以慢慢记录的日子。');
    }
    if(key.startsWith('childListen:')||key.startsWith('childFund:')||key.startsWith('childVisit:')){
      const [action,id]=key.split(':'),c=f.children.find(c=>c.id===id),age=childAge(g,c);
      if(action==='childFund'){adjust(g,{money:-3,family:.5});c.learning=clamp(c.learning+5);c.closeness=clamp(c.closeness+2);text='你先问'+c.name+'打算怎么用这份支持，再拿出3份积蓄。'+c.name+'认真把计划写在纸上，保留了自己安排的余地。';c.event=null}
      else if(action==='childListen'){adjust(g,{energy:-1,family:1});c.closeness=clamp(c.closeness+5);c.autonomy=clamp(c.autonomy+4);text=option.detail.split(' 精力')[0]+'你们约好，有变化可以重新商量。';c.event=null}
      else {adjust(g,{energy:-1,family:.5});c.closeness=clamp(c.closeness+3);if(age<18)c.learning=clamp(c.learning+1);c.visits++;text=age<6?c.name+'把一件小玩具递给你，你照着孩子的办法试了一遍。天快黑时，你们一起收好。':age<18?c.name+'说起今天与朋友做的事，你没有急着替孩子作决定。':c.name+'回信说起最近的一段见闻，你们约好有空再聊。';}
      return receipt(title,text);
    }
    switch(key){
      case 'listen':relation(6);adjust(g,{energy:-1,family:1});greet(3);f.agreements++;text=conversation(g,n);break;
      case 'walk':relation(5);adjust(g,{money:-1,energy:-1,mood:1});greet(2);f.keptPromises++;text='你按约来到河桥边，'+n.name+'也留出了这段时间。你们聊起最初那次散步，走得不远，话却比上回多了。';break;
      case 'schedule':relation(5);adjust(g,{energy:-1});greet(2);f.workSplit='flex';f.agreements++;text='你们把'+n.job.shift+'记在班表上，约好谁忙时另一人补位，有难处就提前说。'+familiar(g);break;
      case 'space':adjust(g,{freedom:1,mood:.5});if(n.lastMove===2||n.job.late){relation(2);text=n.name+'说正想留一点安静的时间。你们约好各自忙完后再碰面。'}else {text=n.name+'说自己原本想聊一聊。你解释了想独处的原因，并记下下次还要接着谈。'}break;
      case 'propose':
        f.agreements++;greet(2);
        if(n.stats.energy<24||n.lastMove===2&&n.bond<15){relation(1);text=n.name+'说愿意认真考虑，但眼下还想把工作和生活理顺。你们没有定下婚期，约好再相处一阵。';title='先让日子告诉你们';}
        else {f.status='engaged';f.engagedAt=g.round;relation(3);text='你把共同生活的想法说完，'+n.name+'也说出希望保留的时间和担心的开销。'+residence(g)+finance(g)+'两个人都点了头，婚约记在了这一回合。';title='两个人一起说愿意';}break;
      case 'weddingSmall':case 'weddingTown':
        adjust(g,{money:key==='weddingSmall'?-4:-12,family:3,...(key==='weddingSmall'?{meaning:2}:{social:2})});
        f.status='married';f.marriedAt=g.round;relation(8);greet(4);
        text=(key==='weddingSmall'?'你们在家里摆了一桌饭，把重要的人请到一起。':'你们请熟悉的街坊来到院子，邻居搬来椅子，一起吃了顿热饭。')+'你和'+n.name+'再次确认愿意共同生活，收好两个人的约定。'+residence(g);title='从此同桌吃饭';break;
      case 'postpone':f.status='dating';f.engagedAt=null;text='你们把准备中的婚期往后放，把还没谈清楚的安排写下来。'+n.name+'说可以慢慢来，日子还长。';break;
      case 'childPlan':
        if(n.stats.energy<25||n.lastMove===2&&f.bond<72){relation(1);f.agreements++;text=n.name+'说自己还需要一点准备时间。你们先把轮班、开支与谁来帮忙列清楚，今天没有扣款，也没有开始待产。';title='先把照护安排谈清楚';}
        else {adjust(g,{money:-6});f.pendingChild={started:g.round,due:g.round+3,partnerId:n.id,partnerName:n.name};f.childChoice='yes';f.agreements++;relation(2);text='你和'+n.name+'都确认想迎接一个孩子，拿出6份积蓄准备用品和照护。'+residence(g)+finance(g)+'接下来的三个回合留给准备，孩子出生后，生活费会随每回合结算。';title='给新生命留一个位置';}break;
      case 'childfree':f.childChoice='no';f.agreements++;adjust(g,{family:1,freedom:1});text='你们把各自的想法完整说过，决定眼下'+(f.children.length?'不再生育，把照护的心力留给已有的家人。':'不养育孩子。')+n.name+'把日历摊开，和你商量往后想去的地方、想照顾的人。';break;
      case 'prepareBaby':adjust(g,{money:-1,family:1});relation(3);text='你们清理出一角，把能继续用的旧物擦干净，也把夜里谁先起身的安排写好。'+familiar(g);break;
      case 'separate':
        f.apart.push({id:n.id,name:n.name,r:g.round,reason:'分开',status:f.status});f.status='separated';adjust(g,{family:-2,freedom:2});greet(-2);
        text='你和'+n.name+'把分开的决定认真说完，承认各自需要不同的生活。'+(f.children.length||f.pendingChild?'关于孩子的照护约定继续保留，家人与伴侣的关系也有了新的安排。':'共同走过的那些日子仍留在手记中。');break;
      default:throw Error('未知家庭决定');
    }
    return receipt(title,text);
  }
  globalThis.Family=Object.freeze({init,observe,finish,view,act,ending,childAge});
})();

;
/* 收盘后的委托在下一轮送到。即使隔日卖掉持股，昨天收到的邀约也还在。 */
(()=>{
'use strict';
const routes={
 bridge:{
  title:'长椅上少了一截的蓝漆',at:'workshop',
  open:'修造社送回一排长椅。最边上的一张，蓝漆只刷到一半。{n}领你绕到背后看，一行小字刻着十几个名字。重新打磨就会磨掉它们，明早街坊就来取椅子。',
  ends:[
   ['约街坊拓下老名字，再补漆','纸一张一张揭起来。最后一位来按纸角的老人说，还有个名字刻在椅子底下。','街坊拿着拓片回来，带来两张旧凳子的修补单。'],
   ['争取把刻字的木条换到椅背上','你画了两张草图，{n}提议把木条嵌进去，免得靠上去硌着。试做占了整整一个下午。','试做的椅背有人喜欢，也有人嫌工时太长。社里要重算报价。'],
   ['先交其余长椅，等刻字的人来','仓库少了一个空位。你把腾出来的时间写在取货单上，请来人自己选。','有人来认领那张椅子。分两趟运货多花了些工夫。']
  ],next:'翻过椅子才看见',question:'旧木条放在工作台上。一张磨软的砂纸压着便笺，问以后碰见带字的旧家具，能不能也留个底。',item:'木作的修补记录'
 },
 harvest:{
  title:'最后一筐青梅',at:'park',
  open:'早班车刚到，最底下一筐青梅被压出了一点黄。{n}掰开一颗给你看，熟得快，等不到明早的集市。树下还有人在问，今天的梅子怎么卖。',
  ends:[
   ['借街坊的大锅，一起熬梅酱','你们把来帮忙的名字写在瓶签背面。一直在搅锅的阿姨，给自己挑了最小的一瓶。','第一批梅酱卖完，空瓶带回了几张预订单。'],
   ['试着接下今晚的点心铺订单','对方先要半筐，第二天才肯定下一批。你和{n}赶在打烊前送到了后门。','点心铺想多订两筐，条件是每个早班都得有人接货。'],
   ['当面说明熟度，分小袋出售','一个赶车的人买了四颗。你把没卖完的数目写清楚，留在收摊的秤旁边。','小袋卖得慢，原本订好的货车先开走了。']
  ],next:'青梅落在秤盘上',question:'{n}从柜台底下拿出一本皱巴巴的旧账。上面记着每一筐到站的时间，空着的那格，是收货时果子的样子。',item:'下一季的收货日记'
 },
 lamp:{
  title:'印错一站的末班车',at:'library',
  open:'{n}把一沓新印的时刻表摊在窗台。末班车的终点印成了旧站名。河桥边的乘客常把这张纸折好夹进书里，今天下午就有人来领。',
  ends:[
   ['一起刻一枚改站名的小印章','红字落在旧站名旁边。一位常坐这趟车的读者说，这下连两站的关系也讲清了。','镇上又送来一批时刻表，想沿用那枚红印。'],
   ['争取重印，把两站之间的小路画上','你试着从桥边走到新站，发现一条雨天能躲檐下走的小路。重排版花去了半天。','雨天路线有人来问，重印的纸钱也到了结算日。'],
   ['停发这批，先把更正贴到站台','你们逐一数清了已领走的份数。最后一张更正贴挂在桥头，等风把浆糊吹干。','读者拿旧表回来换，下一批印件要往后排一排。']
  ],next:'被折过的那一页',question:'还回来的书里夹着一张旧时刻表。常折的地方已经磨白了。{n}想把以后的小纸张都做得更好读些。',item:'给下一期的校样'
 }
};
function overdue(g){
 const l=g.market.loans.find(l=>l.balance>0&&l.due-g.round<=3&&l.due>=g.round&&g.world.byId.has(l.personId));
 if(!l||g.seen.has('ledger-loan'))return null;
 const debt=l.balance.toFixed(1),detail=g.family.pendingChild?'家里还在给孩子腾地方，收据一半压在空纸箱下面。':g.family.children.length?'家里的开销已经多了几行。':'你把这几天的开销一笔笔加起来。';
 return {id:'ledger-loan',civic:true,dispatch:{loan:l.id},role:'出借人',lead:l.personId,venue:'home',kind:'community',title:'压在杯子底下的借条',
  text:'第 '+l.opened+' 回合，{n}借给你 '+l.principal+' 份积蓄。今早你又看到那张折过角的纸。'+detail+'开门前你看了一眼账，昨晚还欠 '+debt+'，约好第 '+l.due+' 回合归还。要不要把自己打算怎么还也讲一讲？',
  choices:[
   ['一起核对账上的余数','写着还款日的那张纸，今天有了两份。{n}也跟你讲起自己最近的用钱安排。',0,{social:1,energy:-1},'team'],
   ['把眼下的困难讲明白','对方停了一会儿，告诉你哪些钱自己也等着用。你们把原来约好的日期又念了一遍。',1,{nerve:1,mood:-.5},'self'],
   ['把自己的账先理清','你给每一笔开销画了个方框，打算想清楚再开口。原来的约定仍然算数。',2,{mind:1,energy:-.5},'science']
  ],source:'借款只在「投资与借款」中归还，交谈不会改变借据。'};
}
function get(g){
 const r=g.round;
 if(g.legacy||r<=100||r>=300||!g.market.opened||Life.milestones.includes(r)||ADULT.some(s=>s.after===r&&g.flags.includes(s.need)))return null;
 const loan=overdue(g);if(loan)return loan;
 for(const s of g.market.stocks){
   const d=routes[s.id],lead=g.world.byId.get(s.directorId);
   if(!d||!lead)continue;
   const prior=s.story,first=g.journal.find(h=>h.key?.startsWith('buy-'+s.id+'-'));
   if(!first||prior?.closed||!prior&&!s.qty)continue;
   const delay=r-(prior?.r??first.r);
   // 错过邀约后留出正常日程。逢集再递一次消息，后来不再拦下其他故事。
   if(!(prior?[4,5,10,18]:[1,2,6,12]).includes(delay))continue;
   const prefix=prior?'':(s.id==='lamp'?'小时候，爸爸的公交班表也曾贴在家里。':s.id==='bridge'&&g.flags.includes('own')?'修房子的旧围裙又派上了用场。':s.id==='harvest'&&g.threadLog['home-study']?.length===3?'院里甜丝丝的气味让你想起外婆的那炉芝麻饼。':'');
   const scene={id:'order-'+s.id+(prior?'-later':''),lead:lead.id,role:s.name+'经办人',civic:true,kind:'work',venue:d.at,
     dispatch:{id:s.id,later:!!prior},source:'股社委托 · '+s.name+'，第 '+(s.group+1)+' 街坊'};
   if(!prior)return {...scene,title:d.title,text:'买过'+s.name+'的股票后，你收到一张字迹潦草的便条。'+prefix+d.open,choices:d.ends.map(([label,result],i)=>[label,result,i,[{social:1,energy:-1},{skill:1,energy:-1},{freedom:1}][i],['team','craft','self'][i]])};
   const intro=prior.who===lead.id?'':prior.name+'经手的那笔生意，如今由{n}接手。';
   return {...scene,title:d.next,text:intro+d.ends[prior.choice][2]+d.question,choices:[
     ['请街坊把意见记在同一页','{n}在门边钉了本小册子。起初只有你写，隔天翻开时，已经有人把空着的几格补满了。',0,{meaning:1,social:1,energy:-1},'team'],
     ['试着整理一份能复用的样本','你把这次的来龙去脉写成「'+d.item+'」，请{n}在旁边补上忘写的那一笔。',1,{skill:1,mind:1,energy:-1},'craft'],
     ['留给经办人决定','{n}在那行字前画了一枚小小的圈。你们都还记得这件事，也都愿意让下一班人自己试一试。',2,{freedom:1,mood:1},'self']
   ]};
 }
 return null;
}
function accept(g,s,h){
 const order=s.dispatch;
 if(!order)return;
 if(order.loan){
   const l=g.market.loans.find(o=>o.id===order.loan);
   h.result+=l.balance>0?' 这次只谈了安排，还款仍要去钱庄办理。':' 你们对照钱庄的收条，把这一页合上了。';
   return;
 }
 const stock=g.market.stocks.find(o=>o.id===order.id);
 const a=h.actors[0];
 stock.story=order.later?{...stock.story,closed:true,last:h.index}:{r:g.round,who:a.id,name:a.name,choice:h.index};
 const effects=order.later?[[.009,.009],[.016,0],[0,0]]:[[.012,.006],[-.01,.03],[-.006,.004]];
 stock.orderEffect={r:g.round,values:effects[h.index],title:s.title,choice:h.label};
 h.result+=' '+['街坊的协作会影响接下来的订单。','试做和交付的进度会写进股社的报价。','股社记下了你的安排。'][h.index];
}
globalThis.Dispatch={get,accept};
})();

;
/* 青溪家谱保留每个编号，从出生、共同生活到离镇后的遗赠。 */
(()=>{
'use strict';
const number=x=>Math.round((Number(x)||0)*100)/100;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function draw(seed,r,key){let h=(seed^Math.imul(r+1,0x9e3779b1))>>>0;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^(h>>>16),0x7feb352d);return ((h^(h>>>15))>>>0)/4294967296}
const age=n=>Number.isFinite(n.actualAge)?n.actualAge:n.age;
const year=g=>Society.ageAtRound(Math.min(g.round+1,300));
const living=(g,id)=>id===-1?{id:-1,name:g.name,actualAge:g.age,wealth:g.stats.money}:g.world.byId.get(id);
const note=(g,n,kind,title,text,other)=>{if(g.record)g.record(n,kind,title,text,other);else(n.lifeLog??=[]).push({r:g.round,kind,title,text,other});};
function ensure(g,n){
 const l=g.lineages;
 if(!l.people[n.id])l.people[n.id]={id:n.id,name:n.name,parents:[],children:[],spouse:null,born:null,departed:null,marriedAt:null,unions:[],initial:true,generation:0};
 const r=l.people[n.id];
 n.parents=r.parents;n.children=r.children;n.spouse=r.spouse;n.born=r.born;
 n.playerKin=!!r.playerKin;n.independent=age(n)>=18;
 n.familyWish??=draw(g.seed,0,'childwish'+n.id)<.14?0:draw(g.seed,0,'familysize'+n.id)<.70?2:3;
 n.singleWish??=draw(g.seed,0,'singlewish'+n.id)<(n.temperament===3?.13:.055);
 r.name=n.name;r.age=age(n);return r;
}
function connect(g,childId,parentIds){
 const l=g.lineages,c=l.people[childId];if(!c)return;
 for(const id of parentIds){
   const p=l.people[id];if(id===childId||!p||c.parents.includes(id))continue;
   c.parents.push(id);if(!p.children.includes(childId))p.children.push(childId);
 }
 c.generation=Math.max(0,...c.parents.map(id=>(l.people[id]?.generation||0)+1));
 if(c.parents.some(id=>id===-1||l.people[id]?.playerKin))c.playerKin=true;
 const n=g.world.byId.get(childId);if(n){n.parents=c.parents;n.playerKin=!!c.playerKin}
}
function ancestors(g,id,depth=4){
 const out=new Set(),queue=[[id,0]];
 for(let i=0;i<queue.length;i++){
   const [k,d]=queue[i];if(out.has(k))continue;out.add(k);
   if(d<depth)for(const p of g.lineages.people[k]?.parents||[])queue.push([p,d+1]);
 }
 return out;
}
function related(g,a,b){
 if(a===b)return true;
 if(!g.lineages)return false;
 const aa=ancestors(g,a),bb=ancestors(g,b);
 for(const k of aa)if(bb.has(k))return true;
 return false;
}
function pair(g,a,b,initial=false){
 const la=g.lineages.people[a.id],lb=g.lineages.people[b.id];
 if(la.spouse!==null||lb.spouse!==null||a.id===b.id)return false;
 const r=initial?0:g.round;
 la.spouse=b.id;lb.spouse=a.id;a.spouse=b.id;b.spouse=a.id;
 la.marriedAt=lb.marriedAt=r;
 la.unions.push({id:b.id,name:b.name,since:r,until:null});lb.unions.push({id:a.id,name:a.name,since:r,until:null});
 if(initial){g.lineages.initialMarriages++;return true}
 g.census.marriages=(g.census.marriages||0)+1;
 const text='两个人把轮班和各自的开支摊在桌上，商量好怎样一起生活。';
 note(g,a,'marriage','与'+b.name+'成家',text,b.id);note(g,b,'marriage','与'+a.name+'成家',text,a.id);
 return true;
}
function init(g){
 if(g.lineages)return g.lineages;
 g.census??={births:0,exits:0,marriages:0,grown:0,migrants:0};
 const l=g.lineages={version:1,year:Society.ageAtRound(Math.min(g.round,300)),round:Math.max(0,g.round-1),people:{},pregnancies:[],initialMarriages:0,estate:0,unclaimed:0};
 l.people[-1]={id:-1,name:g.name,parents:[0,1],children:[],spouse:null,born:null,departed:null,unions:[],initial:true,generation:2,playerKin:true};
 for(const n of g.world.npcs)ensure(g,n);
 for(const e of g.world.bonds?.edges||[]){
  if(e.kind!=='kin')continue;
  if(e.toB==='家长')connect(g,e.a,[e.b]);
  else if(e.toA==='家长')connect(g,e.b,[e.a]);
 }
 connect(g,0,[2]);
 for(const id of [0,1]){const p=l.people[id];if(p&&!p.children.includes(-1))p.children.push(-1)}
 for(const id of [0,1,2])if(l.people[id])l.people[id].playerKin=true;
 const mother=g.world.byId.get(0),father=g.world.byId.get(1);if(mother&&father)pair(g,mother,father,true);
 // 初始镇民的亲子档案先存在，随后才安排当时已共同生活的成人。
 const reserved=['dating','engaged','married'].includes(g.family?.status)?g.family.partner:null;
 const adults=g.world.npcs.filter(n=>n.id!==reserved&&age(n)>=24&&age(n)<=77&&!n.kin&&!n.singleWish&&n.spouse===null).sort((a,b)=>draw(g.seed,0,'initial'+a.id)-draw(g.seed,0,'initial'+b.id));
 const byAge=adults.slice().sort((a,b)=>age(a)-age(b)||a.id-b.id),positions=new Map(byAge.map((n,i)=>[n.id,i]));
 for(const a of adults){
  if(a.spouse!==null||draw(g.seed,0,'initialmarry'+a.id)>.56)continue;
  const index=positions.get(a.id);
  const candidates=byAge.slice(Math.max(0,index-32),Math.min(byAge.length,index+33)).filter(b=>b.id!==a.id&&b.spouse===null&&Math.abs(age(a)-age(b))<=12&&!related(g,a.id,b.id));
  candidates.sort((b,c)=>Math.abs(age(a)-age(b))-Math.abs(age(a)-age(c))+((b.group===a.group?-1:0)-(c.group===a.group?-1:0)));
  const b=candidates[0];if(b)pair(g,a,b,true);
 }
 // 初代由既有记录决定层数，不能把本轮注册误算为新生。
 const generation=(id,seen=new Set())=>{if(seen.has(id))return 0;const p=l.people[id];if(!p)return 0;const next=new Set(seen);next.add(id);return Math.max(0,...p.parents.map(parent=>generation(parent,next)+1))};
 for(const p of Object.values(l.people)){p.generation=generation(p.id);p.supported=(p.age??g.age)>=18;}
 sync(g,true);
 return l;
}
function eligible(g,n){
 return !!n&&age(n)>=18&&!n.kin&&!n.playerKin&&(!g.lineages||!related(g,n.id,-1))&&(n.spouse===null||n.spouse===undefined||n.spouse===-1);
}
function sync(g,migration=false){
 const l=g.lineages,f=g.family;if(!l||!f)return;
 const player=l.people[-1];player.name=g.name;
 const partner=g.world.byId.get(f.partner),active=['dating','engaged','married'].includes(f.status);
 // 玩家已有的婚姻优先于新规则初始化时的背景配偶匹配。
 for(const n of g.world.npcs)if(n.spouse===-1&&(!active||f.status!=='married'||n.id!==f.partner)){
   const p=l.people[n.id];p.spouse=null;n.spouse=null;const u=p.unions.at(-1);if(u&&u.until===null)u.until=g.round;
   note(g,n,'separation','两个人重新安排生活','共同的往事和孩子的照护仍保留在家谱中。',-1);
 }
 if(f.status==='married'&&partner){
  const r=ensure(g,partner);
  if(r.spouse!==-1){
   if(r.spouse!==null){const other=g.world.byId.get(r.spouse),old=l.people[r.spouse];if(old)old.spouse=null;if(other)other.spouse=null;const u=old?.unions.at(-1);if(u&&u.until===null)u.until=g.round;}
   r.spouse=-1;partner.spouse=-1;r.marriedAt=f.marriedAt;r.unions.push({id:-1,name:g.name,since:f.marriedAt,until:null});
   if(migration)l.initialMarriages++;else g.census.marriages=(g.census.marriages||0)+1;
   note(g,partner,'marriage','与'+g.name+'共同生活','婚礼之后，这份约定也写进了镇上的家庭记录。',-1);
  }
  player.spouse=partner.id;
 }else player.spouse=null;
 for(const c of f.children){
  let n=g.world.byId.get(c.npcId);
  if(!n&&c.npcId!==undefined&&l.people[c.npcId]&&l.people[c.npcId].departed!==null)continue;
  if(!n){
   const currentAge=Math.max(0,(migration?Society.ageAtRound(Math.min(g.round,300)):year(g))-c.bornAge),before=g.census.births||0;
   n=g.baby([-1,c.parentId],c.name,currentAge);
   if(migration||currentAge>.01){g.census.births=before;g.census.migrants=(g.census.migrants||0)+1;n.migrated=true;}
   c.npcId=n.id;const p=ensure(g,n);p.born=c.born;p.initial=false;p.playerKin=true;n.born=c.born;n.playerKin=true;
   connect(g,n.id,[-1,c.parentId]);
   n.independent=currentAge>=18;p.grown=currentAge>=18;
   note(g,n,'birth',currentAge<.01?'来到青溪镇':'名字写进镇上的户册',g.name+'和'+(c.parents?.[1]||l.people[c.parentId]?.name||'家人')+'的孩子，有了自己的居民编号。',-1);
  }
  const r=ensure(g,n);n.name=c.name;r.name=c.name;
  if(age(n)<18){
   n.stats.mind=clamp((n.stats.mind||0)+Math.max(0,c.learning-(r.familyLearning??0)),0,100);
   n.stats.social=clamp((n.stats.social||0)+(c.closeness-(r.familyCloseness??c.closeness))*.3,0,100);
   n.stats.nerve=clamp((n.stats.nerve||0)+Math.max(0,c.autonomy-(r.familyAutonomy??0))*.5,0,100);
  }
  r.familyLearning=c.learning;r.familyCloseness=c.closeness;r.familyAutonomy=c.autonomy;
 }
}
function willingness(g,n,other,r){
 if(n.singleWish||n.spouse!==null||age(n)<21||age(n)>74||age(other)<21)return false;
 const close=n.links?.find(e=>e.a===other.id||e.b===other.id)?.closeness||0;
 const confidence=.22+close*.25+(n.wealth>=12?.12:0)+(n.home>0?.06:0)+(n.temperament===0||n.temperament===4?.13:0)+(n.lastMove===0?.08:n.lastMove===2?-.06:0)-(n.job?.late?.08:0);
 return draw(g.seed,r,'consent'+n.id+':'+other.id)<clamp(confidence,.1,.9);
}
function match(g,excluded,dt){
 const f=g.family,reserved=['dating','engaged','married'].includes(f?.status)?f.partner:null;
 const people=g.world.npcs.filter(n=>n.spouse===null&&age(n)>=21&&age(n)<75&&!excluded.has(n.id)&&!n.singleWish&&!n.kin&&n.id!==reserved);
 // 每人按流逝年数遇到下一次机会，不把一回合固定当一年。
 for(const a of people){
  if(a.spouse!==null||draw(g.seed,g.round,'meet'+a.id)>dt*.36)continue;
  const known=(a.links||[]).map(e=>g.world.byId.get(e.a===a.id?e.b:e.a)).filter(Boolean);
  const candidates=[...known];
  const start=Math.floor(draw(g.seed,g.round,'circle'+a.id)*people.length);
  for(let i=0;i<Math.min(38,people.length);i++)candidates.push(people[(start+i*13)%people.length]);
  const good=[...new Map(candidates.map(n=>[n.id,n])).values()].filter(b=>b.id!==a.id&&!excluded.has(b.id)&&b.id!==reserved&&!b.kin&&!b.singleWish&&b.spouse===null&&age(b)>=21&&age(b)<75&&Math.abs(age(b)-age(a))<=13&&!related(g,a.id,b.id));
  good.sort((b,c)=>((b.group===a.group?-2:0)+Math.abs(age(a)-age(b))*.18-(b.stats.social||0)*.006)-((c.group===a.group?-2:0)+Math.abs(age(a)-age(c))*.18-(c.stats.social||0)*.006));
  const b=good.find(b=>willingness(g,a,b,g.round)&&willingness(g,b,a,g.round));
  if(b)pair(g,a,b);
 }
}
function babies(g,excluded,dt){
 const l=g.lineages,now=year(g),remaining=[];
 for(const p of l.pregnancies){
  if(now+1e-8<p.due){remaining.push(p);continue}
  const parents=p.parents.map(id=>g.world.byId.get(id)).filter(n=>n&&!excluded.has(n.id));
  if(!parents.length)continue;
  const n=g.baby(p.parents,'',0),rec=ensure(g,n);rec.initial=false;rec.born=g.round;n.born=g.round;
  connect(g,n.id,p.parents);rec.generation=Math.max(...p.parents.map(id=>(l.people[id]?.generation||0)+1));n.independent=false;
  for(const parent of parents){parent.lastBirth=now;note(g,parent,'birth',n.name+'出生了','婴儿的哭声让两个人把班表重新排了一遍。这个孩子有自己的名字和成长记录。',n.id)}
  note(g,n,'birth','来到青溪镇','家谱上写着'+p.names.join('和')+'的名字。',p.parents[0]);
 }
 l.pregnancies=remaining;
 const pregnant=new Set(remaining.flatMap(p=>p.parents));
 for(const a of g.world.npcs){
  if(a.spouse===null||a.spouse===-1||a.id>a.spouse||excluded.has(a.id)||pregnant.has(a.id))continue;
  const b=g.world.byId.get(a.spouse);if(!b||excluded.has(b.id)||age(a)<22||age(b)<22||age(a)>=45||age(b)>=45)continue;
  const bornCount=n=>n.children.filter(id=>id!==-1).length;
  if((l.people[a.id].marriedAt||0)>=g.round||!a.familyWish||!b.familyWish||bornCount(a)>=a.familyWish||bornCount(b)>=b.familyWish||now-Math.max(a.lastBirth??-99,b.lastBirth??-99)<2.5)continue;
  if(a.wealth+b.wealth<18||a.wealth<2.5||b.wealth<2.5||Math.min(a.stats.health,b.stats.health)<35)continue;
  const p=.14+(a.home+b.home>0?.07:0)+(a.lastMove===0||b.lastMove===0?.05:0)-(a.job?.late&&b.job?.late?.04:0);
  if(draw(g.seed,g.round,'baby'+a.id+':'+b.id)>=p*dt)continue;
  a.wealth-=2.5;b.wealth-=2.5;
  l.pregnancies.push({parents:[a.id,b.id],names:[a.name,b.name],started:g.round,due:now+.9});
  note(g,a,'expecting','给家里留出一个位置','和'+b.name+'商量过照护与开支后，两个人决定迎接孩子。各自拿出2.5份积蓄备好用品。',b.id);
  note(g,b,'expecting','一起准备迎接孩子','你们约好忙起来也及时告诉彼此，先把能用的旧物收好。',a.id);
 }
}
function inherit(g,leaving){
 const l=g.lineages,excluded=new Set(leaving.map(n=>n.id));
 for(const n of leaving){
  const r=l.people[n.id];if(!r||r.departed!==null)continue;
  const heirs=[...new Set([n.spouse,...n.children].filter(id=>id!==null&&id!==undefined&&id!==n.id&&!excluded.has(id)&&living(g,id)))];
  const value=Math.max(0,n.wealth||0);
  if(heirs.length){
   const share=value/heirs.length;
   for(const id of heirs){
    if(id===-1){const cash=Math.floor(Math.max(0,Math.min(100-g.stats.money,share))*10+1e-8)/10;g.stats.money=number(g.stats.money+cash);if(g.market)g.market.reserve=(g.market.reserve||0)+share-cash;else l.estate+=share-cash;}
    else {const h=g.world.byId.get(id);h.wealth+=share;note(g,h,'inheritance','接过'+n.name+'留下的积蓄',number(share)+'份积蓄交到你手里，名字和来处保留在家谱里。',n.id);}
   }
  }else {l.estate+=value;l.unclaimed+=value;}
  n.wealth=0;r.departed=g.round;r.age=age(n);r.cashLegacy=number(value);r.heirs=heirs;
  if(n.spouse!==null&&n.spouse!==undefined){const partner=g.world.byId.get(n.spouse),p=l.people[n.spouse];if(p){p.spouse=null;const u=p.unions.at(-1);if(u&&u.until===null)u.until=g.round;}if(partner){partner.spouse=null;note(g,partner,'farewell','把'+n.name+'的名字留在家谱里','一起生活过的日子和孩子的记录仍能翻到。',n.id)}}
  r.spouse=null;n.spouse=null;const u=r.unions.at(-1);if(u&&u.until===null)u.until=g.round;
 }
}
function support(g,n,excluded){
 const p=g.lineages.people[n.id];if(p.supported||age(n)<18)return;
 p.supported=true;p.supportRound=g.round;p.supportReceived=0;
 for(const id of n.parents){
  const parent=g.world.byId.get(id);if(!parent||excluded.has(id))continue;
  const gift=Math.max(0,Math.min(6,(parent.wealth-18)*.25,12-n.wealth));
  if(gift<.1)continue;
  parent.wealth-=gift;n.wealth+=gift;p.supportReceived+=gift;
  note(g,parent,'support','给'+n.name+'一份起步的钱','留够自己的日常开支后，你拿出'+number(gift)+'份积蓄，让孩子自己安排。',n.id);
  note(g,n,'support','收下'+parent.name+'的支持',number(gift)+'份积蓄记在你的账上，可以安排学习、住房或投资。',parent.id);
 }
}
function finish(g,leaving=[]){
 const l=g.lineages;if(!l||l.round>=g.round)return;
 const now=year(g),dt=Math.max(0,now-l.year),excluded=new Set(leaving.map(n=>n.id));
 sync(g);
 for(const n of g.world.npcs){
  const p=ensure(g,n);
  support(g,n,excluded);
  if(p.born!==null&&!p.grown&&age(n)>=18){
   p.grown=true;n.independent=true;g.census.grown=(g.census.grown||0)+1;
   note(g,n,'adult','开始安排自己的日子','从今天起，可以独立安排积蓄，规划工作和家庭。父母的名字仍留在家谱上。',n.parents[0]);
   for(const id of n.parents){const parent=g.world.byId.get(id);if(parent)note(g,parent,'adult',n.name+'长大了','孩子开始安排自己的工作与生活，你们保留彼此的联系。',n.id)}
  }
 }
 if(dt>0){match(g,excluded,dt);babies(g,excluded,dt);}
 inherit(g,leaving);
 l.year=now;l.round=g.round;
}
function view(g,id){
 const l=g.lineages,p=l?.people[id];if(!p)return null;
 const relation=ids=>ids.map(id=>l.people[id]).filter(Boolean).map(x=>({id:x.id,name:x.name,age:Math.floor((x.age??g.age)+1e-8),departed:x.departed,born:x.born}));
 return {...p,parents:relation(p.parents),children:relation(p.children),partner:p.spouse===null?null:relation([p.spouse])[0]};
}
function arrival(g,n){
 const p=ensure(g,n);
 p.initial=false;p.arrived=g.round;p.born=null;n.born=null;
 n.arrived=g.round;n.migrated=true;
 g.census.migrants++;
 note(g,n,'arrival','来到青溪','你从邻镇搬来。站名还不熟，先记住河桥和下车的地方。',null);
}
globalThis.Lineages={init,finish,eligible,sync,related,view,arrival};
})();

;
/* 居民的家计。现金、产权、股份和实名借据分别入账，所有金额使用游戏积蓄单位。 */
(() => {
  'use strict';
  const EPS=1e-8,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296};
  const draw=(g,n,key)=>hash(g.seed+':household:'+n.id+':'+g.round+':'+key);
  const amount=x=>Math.round(x*1e8)/1e8;
  const fmt=x=>x.toFixed(1);
  const alive=(g,id,skip)=>id!==-1&&g.world.byId.has(id)&&!skip?.has(id);
  const person=(g,id)=>g.world.byId.get(id);
  const dependent=(g,n)=>(n.children||[]).map(id=>person(g,id)).filter(c=>c&&c.age<18);
  const stock=(g,id)=>g.market.stocks.find(s=>s.id===id);
  const record=(g,n,kind,title,text,other=null)=>g.record?.(n,kind,title,text,other);
  const add=(g,k,x=1)=>{g.census[k]=(g.census[k]||0)+x};
  const quoted=g=>(g.market?.stocks||[]).filter(s=>Number.isFinite(s.price)&&s.price>0);
  function housingPrice(g,n){
    const p=g.world.groups[n.group]?.project;
    const assets=p?.assets?.reduce((a,b)=>a+b,0)||0;
    return amount(27+hash(g.seed+':plot:'+n.group)*12+Math.min(9,assets*1.6));
  }
  function setup(g,n){
    if(n.finance)return;
    n.home=0;n.invested=0;n.debt=0;n.claim=0;n.holdings={};
    const temperament=n.temperament??2;
    n.finance={homeUnits:0,homeCost:0,risk:clamp([.42,.72,.16,.55,.35][temperament]+hash(g.seed+':risk:'+n.id)*.16-.08,.05,.9),
      wantsHome:hash(g.seed+':home:'+n.id)<.78,values:Array(12).fill(null).map(()=>[0,0,0,0]),decisions:0,last:null,
      previous:null,borrowed:0,repaid:0,defaults:0,fees:0,living:0,childCosts:0,realized:0};
  }
  function refresh(g){
    for(const n of g.world.npcs){
      setup(g,n);n.home=amount(n.finance.homeUnits*housingPrice(g,n));
      n.invested=amount(Object.entries(n.holdings).reduce((s,[id,h])=>s+h.qty*(stock(g,id)?.price||0),0));n.debt=0;n.claim=0;
    }
    for(const l of g.economy.loans){
      if(l.balance<=EPS)continue;
      const b=person(g,l.borrower),a=person(g,l.lender);
      if(b)b.debt+=l.balance;if(a)a.claim+=l.balance;
    }
  }
  const net=(g,n)=>n.wealth+(n.home||0)+(n.invested||0)+(n.claim||0)+(n.playerClaim||0)-(n.debt||0);
  const reserve=(g,n)=>7+(n.cautionUntil>g.round?3:0)+dependent(g,n).length*2+(n.spouse!=null?2:0)+(n.age>=60?4:0)+(n.finance.risk<.3?3:0)+((g.lineages?.pregnancies||[]).some(p=>p.parents.includes(n.id))?2:0);
  function home(g,n,units=1){
    const price=housingPrice(g,n)*units;
    if(n.age<18||!Number.isFinite(units)||units<=0||n.finance.homeUnits>0||n.wealth+EPS<price)throw Error('房屋预算不足');
    n.wealth=amount(n.wealth-price);n.finance.homeUnits=units;n.finance.homeCost=price;n.home=price;
    g.economy.housingFlow+=price;add(g,'purchases');
    record(g,n,'home',units===.5?'两份名字，一把钥匙':'写在房契上的名字',n.name+'拿出 '+fmt(price)+' 份积蓄，买下第 '+(n.group+1)+' 街坊'+(units===.5?'半份住房产权。另一半由伴侣出资。':'的一份住房产权。')+'从此租金换成了房屋养护费。',n.spouse??null);
  }
  function trade(g,n,id,qty,side='buy',log=true){
    const s=stock(g,id);
    if(!s||!Number.isInteger(qty)||qty<1||!['buy','sell'].includes(side)||n.age<18)throw Error('股份交易无效');
    const holding=n.holdings[id]||{qty:0,cost:0},gross=amount(qty*s.price),fee=amount(Math.max(.1,gross*.01));
    const pay=amount(gross+(side==='buy'?fee:-fee));
    if(side==='buy'&&n.wealth+EPS<pay||side==='sell'&&holding.qty<qty)throw Error('股份或积蓄不足');
    if(side==='buy'){
      n.wealth=amount(n.wealth-pay);holding.qty+=qty;holding.cost=amount(holding.cost+pay);add(g,'buys');
    }else{
      const removed=holding.cost*qty/holding.qty;holding.qty-=qty;holding.cost=amount(Math.max(0,holding.cost-removed));
      n.wealth=amount(n.wealth+Math.max(0,pay));n.finance.realized+=pay-removed;g.economy.sales++;
    }
    n.holdings[id]=holding;n.finance.fees+=fee;g.economy.fees+=fee;g.economy.marketFlow+=side==='buy'?pay:-pay;
    n.invested=amount(Object.entries(n.holdings).reduce((v,[k,h])=>v+h.qty*(stock(g,k)?.price||0),0));
    if(log)record(g,n,'invest',side==='buy'?'股社的收据':'卖出股份留生活费',n.name+(side==='buy'?'买入':'卖出')+s.name+' '+qty+' 股，'+(side==='buy'?'支付':'到账')+' '+fmt(pay)+'。这家股社由'+s.directorName+'经办，价格仍会随订单和街坊工程变化。',s.directorId);
    return pay;
  }
  function related(g,a,b){
    return a.spouse===b.id||(a.parents||[]).includes(b.id)||(a.children||[]).includes(b.id)||(a.parents||[]).some(id=>(b.parents||[]).includes(id));
  }
  function candidates(g,n,skip){
    const ids=new Set([n.spouse,...(n.parents||[]),...(n.children||[]),...(n.links||[]).map(e=>e.a===n.id?e.b:e.a)]);
    for(let i=0;i<8&&g.world.npcs.length;i++){const neighbor=g.world.npcs[Math.floor(hash(g.seed+':lender:'+n.id+':'+i)*g.world.npcs.length)];if(neighbor.group===n.group)ids.add(neighbor.id);}
    return [...ids].map(id=>person(g,id)).filter(a=>a&&a!==n&&a.age>=22&&!skip?.has(a.id)&&a.wealth>reserve(g,a)*2&&a.finance.defaults<2)
      .sort((a,b)=>Number(related(g,n,b))-Number(related(g,n,a))||b.wealth-a.wealth||a.id-b.id);
  }
  function borrow(g,n,lender,principal,purpose='周转'){
    if(!lender||lender===n||n.age<18||lender.age<18||!Number.isFinite(principal)||principal<=0||principal>15||lender.wealth+EPS<principal+reserve(g,lender)||n.debt>EPS)throw Error('借款安排不成立');
    const rate=related(g,n,lender)?.04:.07,interest=amount(principal*rate),balance=amount(principal+interest);
    const l={id:g.economy.nextLoan++,borrower:n.id,borrowerName:n.name,lender:lender.id,lenderName:lender.name,
      principal,interest,balance,paid:0,penalty:0,loss:0,opened:g.round,due:g.round+12,purpose,status:'open'};
    lender.wealth=amount(lender.wealth-principal);n.wealth=amount(n.wealth+principal);n.debt+=balance;lender.claim+=balance;
    g.economy.loans.push(l);n.finance.borrowed++;add(g,'loans');
    const text=lender.name+'借给'+n.name+' '+fmt(principal)+' 份，用于'+purpose+'，约好第 '+l.due+' 回合归还 '+fmt(balance)+'。钱已经从出借人的积蓄转到借款人手里。';
    record(g,n,'loan','两个人写下还款日',text,lender.id);record(g,lender,'lend','从余钱里借出一份',text,n.id);
    return l;
  }
  function pay(g,l,value,log=true){
    const borrower=person(g,l.borrower),lender=person(g,l.lender);
    if(!borrower||!Number.isFinite(value)||value<0||value>l.balance+EPS||value>borrower.wealth+EPS)throw Error('还款额度无效');
    value=Math.min(value,l.balance,borrower.wealth);if(value<=EPS)return 0;
    borrower.wealth=amount(borrower.wealth-value);l.balance=amount(Math.max(0,l.balance-value));l.paid=amount(l.paid+value);
    if(lender)lender.wealth=amount(lender.wealth+value);
    else if(l.lender===-1){g.market.reserve=amount(g.market.reserve+value);}
    else g.economy.estateCash+=value;
    if(l.balance<=EPS){
      l.balance=0;l.status='paid';l.closed=g.round;borrower.finance.repaid++;add(g,'repaid');
      if(log){const text=borrower.name+'还清了向'+l.lenderName+'借的款，累计归还 '+fmt(l.paid)+'。';record(g,borrower,'repay','借条合上了',text,l.lender);if(lender)record(g,lender,'repaid','借出的钱回来了',text,borrower.id);}
    }
    refreshBalances(g,borrower,lender);return value;
  }
  function refreshBalances(g,...people){
    for(const n of people.filter(Boolean)){
      n.debt=g.economy.loans.reduce((s,l)=>s+(l.borrower===n.id?l.balance:0),0);
      n.claim=g.economy.loans.reduce((s,l)=>s+(l.lender===n.id?l.balance:0),0);
    }
  }
  function settleDepartures(g,leaving){
    const ids=new Set(leaving.map(n=>n.id));
    for(const n of leaving){
      setup(g,n);
      // 把市场外的买家付给离镇者的钱单列，不计作居民之间的转账。
      for(const [id,h]of Object.entries(n.holdings))if(h.qty)trade(g,n,id,h.qty,'sell',false);
      if(n.finance.homeUnits){n.wealth=amount(n.wealth+n.home);g.economy.housingFlow-=n.home;n.home=0;n.finance.homeUnits=0;}
    }
    for(const l of g.economy.loans.filter(l=>l.balance>EPS&&ids.has(l.borrower))){
      const b=person(g,l.borrower);pay(g,l,Math.min(l.balance,b.wealth),false);
      if(l.balance>EPS){
        const loss=l.balance;l.loss=amount(l.loss+loss);l.balance=0;l.status='unpaid-estate';l.closed=g.round;g.economy.losses+=loss;
        const lender=person(g,l.lender);if(lender)record(g,lender,'loss','遗产不足结清借条',l.borrowerName+'留下的钱已先用来偿债，还差 '+fmt(loss)+'。这部分记为出借损失，没有转嫁给子女。',l.borrower);
      }
    }
    for(const l of g.economy.loans.filter(l=>l.balance>EPS&&ids.has(l.lender))){
      const old=person(g,l.lender),heirs=[old.spouse,...(old.children||[])].filter((id,i,a)=>id!=null&&a.indexOf(id)===i&&(id===-1||alive(g,id,ids)));
      const id=heirs[0];l.originalLender??=old.id;l.originalLenderName??=old.name;l.lender=id??null;l.lenderName=id===-1?g.name:person(g,id)?.name||old.name+'的遗产账';
      const b=person(g,l.borrower);if(b)record(g,b,'loan','借条上的收款人变了',old.name+'离镇前留下的借据交由'+l.lenderName+'收款，原来的金额和日期都保留。',id??old.id);
      const heir=person(g,id);if(heir)record(g,heir,'inherit','接到一张尚未到期的借据',old.name+'留下了向'+l.borrowerName+'借出的 '+fmt(l.balance)+' 份债权。',old.id);
    }
    refresh(g);
  }
  function state(g,n){return Math.min(2,Math.floor(n.wealth/20))+(n.home>0?3:0)+(dependent(g,n).length?6:0)}
  function learn(g,n){
    const p=n.finance.previous;if(!p)return;
    const reward=clamp((net(g,n)-p.net)*.08+(n.home>0?.06:0)-(n.wealth<reserve(g,n)*.4?.45:0)-(n.debt>n.wealth?.1:0),-2,2);
    const q=n.finance.values[p.state],next=n.finance.values[state(g,n)];q[p.action]+=.12*(reward+.7*Math.max(...next)-q[p.action]);n.finance.previous=null;
  }
  function choose(g,n,skip){
    const f=n.finance,keep=reserve(g,n),debt=n.debt>EPS,price=housingPrice(g,n),mate=person(g,n.spouse),housed=n.home>0||mate?.home>0||n.spouse===-1&&g.flags?.includes('own');
    const short=Math.max(0,price+keep-n.wealth),willHome=(f.wantsHome||n.housingWish===1)&&!housed&&n.age<76;
    const family=dependent(g,n).length,wish=n.housingWish===1?.8:0;
    const risk=f.risk+(n.lastMove===1?.08:n.lastMove===2?-.06:0),available=quoted(g);
    const options=[{action:0,key:'save',score:.6+(n.wealth<keep?1.4:0)+(n.age>72?.3:0),reason:'先给下一轮的生活留出积蓄。'}];
    if(!debt&&available.length&&n.wealth>keep+5&&n.invested<Math.max(4,(net(g,n)-n.home)*risk*.65))options.push({action:1,key:'invest',score:.35+risk*1.3+(n.lastMove===1?.12:0),reason:'日常的钱已经留好，想持有一小份街坊的生意。'});
    if(willHome&&!debt&&n.wealth>=price+keep)options.push({action:2,key:'home',score:.95+family*.25+wish+(n.spouse!=null?.2:0),reason:'现金足够买房并留出生活费，想把居所安定下来。'});
    const needHome=willHome&&n.wealth>=price*.6&&short<=15,needLiving=n.wealth<keep*.3&&n.age<75;
    let lender;
    if(!debt&&f.defaults<2&&(needHome||needLiving))lender=candidates(g,n,skip).find(a=>a.wealth>=Math.min(15,needHome?short:keep-n.wealth)+reserve(g,a));
    if(lender)options.push({action:3,key:'borrow',score:needLiving?1.6:.75+wish,reason:needHome?'看中的房子还差一部分钱，想和熟人商量周转。':'家里手头紧，先请熟人帮忙过这一段。'});
    const stateId=state(g,n),explore=.12;
    let selected=options[0],best=-Infinity;
    for(const o of options){const u=Math.max(1e-8,draw(g,n,'decision-'+o.action));const score=o.score+.2*f.values[stateId][o.action]-explore*Math.log(-Math.log(u));if(score>best){best=score;selected=o;}}
    f.last={round:g.round,action:selected.key,reason:selected.reason,state:stateId};f.decisions++;
    f.previous={state:stateId,action:selected.action,net:net(g,n)};
    if(selected.key==='home'){
      if(mate&&mate.age>=18&&!skip.has(mate.id)&&!mate.home&&!mate.debt&&mate.wealth>=price*.5+reserve(g,mate)&&n.wealth>=price*.5+keep){home(g,n,.5);home(g,mate,.5);mate.finance.last={round:g.round,action:'joint-home',reason:'与伴侣各出一半，房契保留两个人的名字。'};}
      else home(g,n);
    }else if(selected.key==='borrow'){
      const size=amount(Math.min(15,Math.max(3,needHome?short:keep-n.wealth)));
      borrow(g,n,lender,size,needHome?'安家':'日常生活');
      if(needHome&&n.wealth>=price+keep)home(g,n);
    }else if(selected.key==='invest'){
      const ranked=available.slice().sort((a,b)=>{
        const score=s=>(s.sectors?.includes(n.job?.sector)?.8:0)+(s.group===n.group?.35:0)+(s.price/s.previous-1)*2+draw(g,n,'stock-'+s.id)*.22;
        return score(b)-score(a)||a.id.localeCompare(b.id);
      });
      const s=ranked[0],budget=Math.min(n.wealth-keep,(net(g,n)-n.home)*risk*.2,12),qty=Math.min(3,Math.floor((budget-.1)/(s.price*1.01)));
      if(qty>0)trade(g,n,s.id,qty);
    }
  }
  function init(g){
    if(g.economy)return;
    g.economy={version:1,round:0,loans:[],nextLoan:1,fees:0,sales:0,losses:0,housingFlow:0,marketFlow:0,consumed:0,estateCash:0,initial:0};
    g.census??={};for(const k of ['purchases','buys','loans','repaid'])g.census[k]??=0;
    for(const n of g.world.npcs){setup(g,n);g.economy.initial+=n.wealth;}
    refresh(g);
    // 起始产权由原有现金置换，不额外赠送房产，也不冒充本次模拟中发生的购房。
    for(const n of g.world.npcs){
      if(n.age<28||!n.finance.wantsHome||hash(g.seed+':initial-home:'+n.id)>.48)continue;
      const cost=housingPrice(g,n);if(n.wealth<cost+reserve(g,n))continue;
      n.wealth=amount(n.wealth-cost);n.finance.homeUnits=1;n.finance.homeCost=cost;n.home=cost;g.economy.housingFlow+=cost;
    }
  }
  function finish(g,leaving=[]){
    if(!g.economy||g.economy.round>=g.round)return;
    const skip=new Set(leaving.map(n=>n.id)),elapsed=Math.max(0,Society.ageAtRound(Math.min(g.round+1,300))-Society.ageAtRound(g.round));
    refresh(g);for(const n of g.world.npcs)learn(g,n);
    for(const n of g.world.npcs){
      if(n.age<18||skip.has(n.id))continue;
      if(n.ordersBonus>0){
        const fee=Math.min(.75,n.ordersBonus);
        n.wealth=amount(n.wealth+fee);n.ordersBonus=amount(n.ordersBonus-fee);
        n.finance.ordersPaid=amount((n.finance.ordersPaid||0)+fee);
        if(!n.ordersBonus)record(g,n,'order','收齐了这批订单的钱','最后一笔款结清了。因你牵线接到的活，至今已收入 '+fmt(n.finance.ordersPaid)+' 份。',-1);
      }
      const mate=person(g,n.spouse),housed=n.home>0||mate?.home>0||n.spouse===-1&&g.flags?.includes('own');
      const living=(.32+(housed?.1:.23))*elapsed;
      const kids=dependent(g,n).reduce((v,c)=>{const parents=(c.parents||[]).filter(id=>id===-1||alive(g,id,skip)&&person(g,id).age>=18);return v+.6/Math.max(1,parents.length)},0)*elapsed;
      const due=living+kids,paid=Math.min(n.wealth,due);n.wealth=amount(n.wealth-paid);n.finance.living+=paid;n.finance.childCosts+=Math.min(paid,kids);g.economy.consumed+=paid;
      if(n.wealth<reserve(g,n)*.4&&n.invested>0){
        const hold=Object.entries(n.holdings).filter(([,h])=>h.qty>0).sort((a,b)=>b[1].qty-a[1].qty)[0];
        if(hold)trade(g,n,hold[0],Math.min(hold[1].qty,Math.max(1,Math.ceil((reserve(g,n)-n.wealth)/stock(g,hold[0]).price))),'sell');
      }
    }
    for(const l of g.economy.loans.filter(l=>l.balance>EPS&&!skip.has(l.borrower))){
      const n=person(g,l.borrower);if(!n)continue;
      const available=Math.max(0,n.wealth-reserve(g,n)*.65);
      if(g.round>=l.opened+2&&available>0){const installment=Math.max(.5,(l.principal+l.interest)/10);pay(g,l,Math.min(available,l.balance,g.round>=l.due?l.balance:installment));}
      if(l.balance>EPS&&g.round>l.due){
        const fee=Math.max(0,Math.min(.12,l.principal*.2-l.penalty));l.penalty=amount(l.penalty+fee);l.balance=amount(l.balance+fee);
        if(l.status==='open'){
          l.status='late';n.finance.defaults++;const lender=person(g,l.lender);
          record(g,n,'late','还款日过去了',n.name+'还欠'+l.lenderName+' '+fmt(l.balance)+'，原定第 '+l.due+' 回合归还。接下来优先留钱还款。',l.lender);
          const edge=n.links?.find(e=>(e.a===n.id?e.b:e.a)===l.lender);if(edge)edge.closeness=Math.max(.1,edge.closeness-.08);
          if(lender)record(g,lender,'late','等一笔还款',n.name+'还没能结清 '+fmt(l.balance)+'。这笔往来让两人更谨慎地安排之后的帮助。',n.id);
        }
      }
    }
    refresh(g);settleDepartures(g,leaving);
    // 每人四回合考虑一次家计，空出的轮次照常收支与偿债。
    for(const n of g.world.npcs)if(n.age>=18&&!skip.has(n.id)&&(g.round+n.id)%4===0)choose(g,n,skip);
    refresh(g);g.economy.round=g.round;
  }
  globalThis.Economy=Object.freeze({init,setup,finish,net,refresh,trade,borrow,pay,home,housingPrice,settleDepartures});
})();

;
/* 常驻人物的故事沿用编号。选择改变人物的本领、职业准备、订单和住房打算。 */
(()=>{
'use strict';
const clip=v=>Math.max(0,Math.min(100,Math.round(v*10)/10));
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const titles={school:'河桥下的小船',work:'一盏修车灯',home:'窗台上的雨盆',care:'最后来接的人'};
const timing={school:[20,36,57,84,106,162,232],work:[102,111,133,156,183,244],home:[122,133,148,174,209,260],care:[151,165,187,216,249,281]};
const limits={school:32,work:122,home:153,care:190};
const places={school:['school','park','workshop','school','workshop','library','park'],work:['workshop','workshop','park','workshop','workshop','park'],home:['home','home','park','home','home','home'],care:['school','park','home','school','park','home']};
const C=(label,result,effects,track,npc={},extra={})=>Object.assign([label,result,track==='team'?0:track==='self'?2:1,effects,track],{npc,...extra});
const last=r=>r?.history.at(-1),opted=(r,n)=>r?.history[n]?.index;
const living=(g,id)=>id===-1?null:g.world.byId.get(id),age=g=>g.age??Society.ageAtRound(g.round);
const job=n=>n.job?.title||'镇上的居民';
const relative=(g,n)=>{const child=(n.children||[]).map(id=>living(g,id)).find(c=>c&&c.age<18),mate=living(g,n.spouse);return child?child.name+'还小，接送和吃饭都得有人照看。':n.spouse===-1?'你们也把自己家里的安排讲开，每个人都需要能喘口气的时间。':mate?'你也问起'+mate.name+'的近况，两个人各有要忙的事。':'一个人的安排也要一件件照料，钥匙和账单都得自己记着。'};
function init(g){g.arcs={school:null,work:null,home:null,care:null};}
function candidate(g,key){
 const used=new Set(Object.values(g.arcs||{}).filter(Boolean).map(r=>r.person));
 const pool=g.world.npcs.filter(n=>!n.kin&&!n.playerKin&&!used.has(n.id)&&(key==='school'?n.age>=6&&n.age<18&&Math.abs(n.age-age(g))<=3:key==='work'?n.age>=22&&n.age<=35:key==='home'?n.age>=23&&n.age<=42:n.age>=25&&n.age<=46));
 const score=n=>(n.met?8:0)+(key==='work'&&['craft','utility','industry'].includes(n.job?.sector)?30:0)+(key==='home'&&!(n.home>0)?25:0)+(key==='care'&&(n.children||[]).some(id=>living(g,id)?.age<12)?40:0)+(key==='care'&&['care','health','transport'].includes(n.job?.sector)?12:0)-Math.abs(n.age-(key==='school'?age(g):key==='work'?26:key==='home'?29:34))*.3+hash(g.seed+':arc:'+key+':'+n.id)%100/100;
 return pool.sort((a,b)=>score(b)-score(a)||a.id-b.id)[0]||null;
}
function actor(g,r){
 const n=living(g,r.person);if(n)return {n,handed:false};
 const ids=(r.kin||[]).concat(r.history.flatMap(h=>h.kin||[]));
 const heir=[...new Set(ids)].map(id=>living(g,id)).filter(n=>n&&n.age>=18).sort((a,b)=>a.id-b.id)[0];
 return heir?{n:heir,handed:true}:null;
}
function school(g,n,r,k){
 const p=opted(r,k-1),q=opted(r,0);
 switch(k){
 case 0:return ['河桥下翻过来的小船','下课时，{n}一直等在门口。桥下有一只铁皮小船，翻过来就沉，船边用铅笔写着一个很浅的名字。{n}小声说，已经试了三次，今天不想再被人笑了。',[
  C('陪着试，先问想让它漂到哪里','{n}指着第二根桥柱。你们先用空叶子试水，终于找到一道不卷东西的细流。',{social:1,energy:-1},'team',{nerve:3,social:1}),
  C('拆开看看，记下每次沉的位置','你扶住船沿，{n}把铁片往外掰了半指。船没马上浮起来，但这一次，谁都看清了进水的缝。',{mind:1,skill:1,energy:-1},'craft',{skill:3,mind:1}),
  C('告诉对方今天可以先收好','你把书包往旁边挪，空出一块干地方。{n}把船倒扣在上面，说下回想试时再来找你。',{freedom:1,mood:1},'self',{nerve:1})]];
 case 1:return ['一只装船的鞋盒',['那道细流后来涨了水，{n}还记得你指过的第二根桥柱。','船沿上多了一条补好的缝，{n}把你们记过的纸夹在鞋盒里。','你没有催。隔了一阵，{n}自己把那只收好的船带回来了。'][q]+'学校要办一次小小的展示。{n}把鞋盒往你这边推了推，问如果大家又笑，讲到哪一句可以停。',[
  C('约好一个暗号，陪着讲第一段','{n}讲到水从缝里钻进来时停了。你轻轻敲了下桌面，对方抬头，看见前排有人也带了沉过的船。',{social:1,energy:-1},'team',{nerve:4,social:2}),
  C('把失败也画进说明里','你们画了三只沉船，旁边各写一个原因。{n}指着最后一格说，这一格还没有结果，可以明天接着画。',{art:1,mind:1},'arts',{mind:3,skill:2}),
  C('留一张说明，让愿意看的人自己来','展示台旁放了一张椅子。{n}不用站在众人面前，有人靠近时，就把船翻过来给对方看。',{freedom:1,meaning:1},'self',{social:2})]];
 case 2:return ['奖状背面的报名表',[ '展示那天，有人留下来问了很久。如今{n}把实践课的报名表铺在桌上，写到名字时，又停下笔。','画过失败的说明被老师收进资料袋。如今{n}拿来实践课报名表，说想学怎样把东西做稳。','那张椅子后来坐过许多人。如今{n}拿来实践课报名表，想知道选了以后要舍掉多少自己的时间。'][p],[
  C('一起走去问清课程和时间','老师把作息表翻给你们看。{n}自己问了最后一个问题，走出门时，说原来报名也可以先问清楚。',{social:1,energy:-1},'team',{nerve:2,mind:2}),
  C('先做一件能带去的作品','作业改了又改。{n}终于把接缝磨平，决定带着它去问老师，自己还差在哪里。',{skill:2,energy:-1},'craft',{skill:5}),
  C('一起给想做的事排个顺序','纸上有几行被划掉，又添上。{n}留下最想学的一门，把剩下的空白留给以后。',{freedom:1,mind:1},'self',{mind:2})]];
 case 3:return ['名字写在去向栏里',[ '问清课程再报名的办法，{n}后来又用过几次。','那件磨过接缝的作品已经旧了，{n}还是把它带在身边。','排过顺序的纸还夹在书里，{n}又添了几个新的念头。'][p]+'升学和学手艺的去向摆在眼前。{n}想做一份靠本领吃饭的工作，又担心自己只是喜欢了几天。',[
  C('请对方说说最舍不得放下什么','你没有替填那一栏。{n}讲到那只船时笑了，说还是想学会把坏掉的东西修回来。',{social:1,meaning:1},'team',{nerve:3,skill:2},{vocation:'mechanic'}),
  C('陪着把做过的事整理成作品集','旧画纸按日期铺了一桌。{n}发现自己喜欢把一件事讲明白，决定去学采访和编辑。',{art:1,mind:1,energy:-1},'arts',{mind:3,social:2},{vocation:'journalist'}),
  C('约定先做短期尝试，过阵子再选','去向栏暂时没写满。{n}挑了一个短期实践机会，说不想为了填满表格就把日子定死。',{freedom:2},'self',{skill:2})]];
 case 4:return ['毕业以后那次见面','街口有人叫住你。{n}如今是'+job(n)+'，袖口沾着一点灰。'+['那年说想修好东西的话，今天有了可以继续准备的方向。','整理作品集时说过的话，今天已经放进新的工作打算里。','当年没填满的去向栏，后来也一点点写出了自己的样子。'][p]+'第一份像样的任务需要自己完成。{n}把试做的东西摆出来，问你愿不愿意认真挑一处毛病。',[
  C('照着平常会用的办法试一次','你说起真正使用时会卡住的一小处。{n}没急着辩解，把那处重新拆开，边改边记。',{skill:1,energy:-1},'craft',{skill:4},{order:2}),
  C('把合适的需求介绍过来','你先问了双方是否愿意。{n}把该做什么、何时交付写清楚，接下自己能负责的小单。',{social:1,energy:-1},'team',{social:3},{order:4}),
  C('说明自己不懂，陪着找一位懂的人','你把东西小心包好。{n}去问过内行，回来先讲了最难听、也最有用的那一句。',{mind:1,freedom:1},'science',{mind:3},{order:1})]];
 case 5:return ['鞋盒又被拿出来',(p===1?'当年经你介绍接到的小单，{n}还记得。':'第一份任务里被认真挑出来的毛病，{n}后来总提醒新来的人留意。')+'你们很久不在桥下试船了。{n}如今做'+job(n)+'，整理旧物时翻出鞋盒，里面还留着有水印的纸。'+relative(g,n)+'对方问，能不能把这段经历讲给刚起步的人听。',[
  C('先问新人卡在哪里，再讲旧事','{n}把要讲的话缩短一半。听的人先拿出没做成的东西，鞋盒放到最后才打开。',{social:1,meaning:1},'team',{social:4},{order:2}),
  C('把失败的几次一并记下来','水印模糊的地方，你们各自记得一点。整理出来的纸写着三次沉船，最后一行才写漂起来的那次。',{mind:1,art:1},'arts',{mind:3}),
  C('把鞋盒留在两个人之间','{n}合上盒盖，没有失望。你们沿河走了一小段，发现第二根桥柱已经换了颜色。',{mood:2},'self',{nerve:1})]];
 default:return ['河边空出的座位','又走到河桥边，'+['有人正蹲着教另一个人试做东西，你们等对方先把话说完。','旧记录被人翻印过，旁边有人补了不同的做法。','你认出换过颜色的桥柱，想起鞋盒里收着的水印。'][p]+'{n}把靠里的座位让给你，问还记不记得第一次见那只船时，最担心什么。',[
  C('说起当年怕被笑的那句话','{n}点头，说有一阵一直把你的回应带在身边。你们说得慢，河面的影子已经过了两座桥。',{family:1,meaning:2},'team',{nerve:2}),
  C('把长椅和小船画在同一页','纸上的船很小，长椅却画得宽。{n}说再留一块地方，给以后坐在这里的人。',{art:2,mood:1},'arts',{mind:1}),
  C('先坐一会儿，听对方讲后来','你听见许多自己没参与过的日子。原来那只小船之后，{n}还独自做过这么多事。',{freedom:1,meaning:1},'self',{social:2})]];
 }
}
function work(g,n,r,k){
 const p=opted(r,k-1),fund=g.stats.money>=3,ready=n.stats.skill>=45;
 switch(k){
 case 0:return ['修车铺只亮着半边灯','你路过旧车棚时，{n}正借路灯看一条车链。对方平常做'+job(n)+'，下班后在这里练手。屋里的灯坏了半边，顾客说车明早就得骑。{n}摊开双手，指缝里全是黑油。',[
 C('扶稳车子，陪着找故障','你扶住车架，{n}终于听清哪一节在响。试骑的人绕回来，先问明天还在不在这里。',{skill:1,energy:-1},'craft',{skill:4},{order:2}),
 C(fund?'拿两份积蓄补齐照明':'帮着借一盏可以归还的灯',fund?'灯泡亮起来时，{n}又检查一遍接头。材料钱记在本子上，名字写的是你。':'问清怎样归还后，你们把光移到车轮上。{n}擦干净了借来的灯罩。',fund?{money:-2,social:1}:{energy:-1,social:1},'team',{skill:2},{transfer:fund}),
 C('把车推到更稳妥的地方','顾客有些急。{n}把能确认的问题写在纸条上，一起将车送给熟悉这类车的师傅。',{mind:1,freedom:1},'self',{mind:2})]];
 case 1:return ['修车单背面的问号',['上次试骑的人介绍了邻居，棚边又多停了一辆车。','灯照着半张账页，{n}给材料费画了格子。','上回送车过去的师傅回了话，说有空可以看看怎样判断故障。'][p]+'今天来了一辆问题说不清的旧车。{n}怕拆开以后越修越贵，拿不准该先答应什么。',[
 C('先讲清检查与报价','{n}照商量的次序说完。顾客说，最怕到最后才知道要花多少。',{social:1,energy:-1},'team',{social:4},{order:3}),
 C('完整检查一次，记下耗材','记录写完，{n}才发现漏算了时间。报价改高了一点，顾客还是留下了钥匙。',{mind:1,energy:-1},'science',{skill:4},{order:2}),
 C('把拿不准的部分当面说明','{n}圈出不知道的地方，请顾客决定还修不修。车被推走时，对方说有小毛病还会来。',{nerve:1},'self',{nerve:3})]];
 case 2:return ['可以留下来的工位',['先讲清价钱的办法传开后，有人带着别处的单子来问。','检查记录被师傅翻了很久，几处步骤旁都打了钩。','说清自己不会的地方以后，{n}更常收到适合接的活。'][p]+'车棚旁有一个能长期用的工位。{n}看过开销，又看看学会的手艺，问你觉得还缺哪一步。',[
 C('把手艺和每月开销摊开算',ready?'试做通过了。算到最后，{n}划去最贵的机器，决定先靠自己已经会的本领做起。':'算账没有问题，试做却卡在校正车轮。师傅说需要手艺达到 45 才能独立接手，目前还差一点。工位先给了别人，{n}把没做完的车推回棚里。',{mind:1,energy:-1},'science',{skill:ready?3:1},ready?{vocation:'mechanic',housingWish:1,route:'independent'}:{route:'deferred'}),
 C('先学完还不熟悉的那门手艺','{n}把工位借给别人，自己去补实践课。回来时有双旧手套，里面夹着老师写的评语。',{skill:1,meaning:1},'craft',{skill:6},{route:'training',vocation:n.stats.skill+6>=45?'mechanic':undefined}),
 C('保留主业，只接能做完的活','{n}松了口气。门边贴出每周两晚的时间，顾客知道何时能取。',{freedom:1,mood:1},'self',{nerve:2})]];
 case 3:return ['雨水进了工具箱','那次工位的决定以后，{n}'+(p===2?'只接能排得开的活。':r?.route==='deferred'?'没有等到那个工位，继续把不熟的步骤练了一遍。':'把手艺当作能认真走下去的路。')+'急雨灌进棚里，最下层的工具起了锈。对方如今做'+job(n)+'，把还能用的铺在旧报纸上。先救哪一批，决定接下来的活怎样交。',[
 C('按待交的活分工具','你们重排交付顺序。{n}逐一联系等候的人，空出半天把水清走。',{skill:1,energy:-1},'craft',{skill:3,social:2},{order:3}),
 C(fund?'出两份积蓄换损耗件':'找还能借用的替代件',fund?'只买了眼下必须换的几件。{n}夹好发票，说终于看清平常该留多少余钱。':'工具箱拼起一套暂时能用的东西。{n}逐一标好哪些该归还。',fund?{money:-2,meaning:1}:{energy:-1,meaning:1},'team',{mind:2},{transfer:fund}),
 C('陪着告诉客户要延后','电话打完，{n}喘了口气。有单子取消，也有人说车暂时不急，你先收拾好。',{nerve:1,energy:-1},'self',{nerve:3})]];
 case 4:return ['第二个人的围裙',(p===2?'那批单子有的取消，有的后来又回来。{n}从此把时间写得宽一点。':'工具重新摆好后，{n}把雨天先收什么写在门后。')+'有人来问能不能跟着学。{n}想到当年也曾站在灯影里，不知双手该放在哪里。',[
 C('把那次报价的经过讲给新人',opted(r,1)===1?'{n}先讲那张漏算过时间的单子，再示范怎样当面改口。新人折起那页的一角。':opted(r,1)===0?'{n}先讲怎样把检查与报价说清楚，再请新人试着说一遍。新人把先问明白写在纸角。':'{n}讲起当年主动说不会的那次，又指给新人看哪些活该请教别人。新人折起那页的一角。',{social:1,meaning:1},'team',{social:4},{order:2}),
 C('一人示范，一人让新人慢慢试','工具轮过一遍。{n}几次想接过去，最后等新人自己拧稳了螺丝。',{skill:1,energy:-1},'craft',{skill:3}),
 C('先谈清时间和分工','{n}写明学多久、做什么和何时休息。纸上留个空格，约好过阵子再一起补。',{freedom:1,mind:1},'self',{mind:3})]];
 default:return ['灯还是原来的位置','{n}到了'+n.age+'岁，如今是'+job(n)+'。你们从旧工位经过，灯的位置还和当年差不多。'+['有人还在讲那次当面说清楚的报价。','有人让新手自己拧完最后一枚螺丝。','门边留着写得很清楚的作息。'][p]+'旧账的最后一页空着一块。',[
 C('写下第一盏灯怎样亮起来','{n}在旁边补一笔，说那天有人肯留下，就觉得这门手艺还可以试试。',{meaning:2},'team',{social:2}),
 C('请对方讲完最想留下的做法','你记得慢，{n}讲得也慢。最后留下两行，修之前先问，答应的事记下来。',{mind:2,meaning:1},'science',{nerve:1}),
 C('把空白留给以后做事的人','你们没写那一格。{n}合上账本，推到灯下，位置刚够下一双手放进来。',{freedom:1,mood:1},'self',{social:1})]];
 }
}
function home(g,n,r,k){
 const p=opted(r,k-1),fund=g.stats.money>=3,owns=n.home>0,housed=owns||(living(g,n.spouse)?.home>0)||(n.spouse===-1&&g.flags?.includes('own'));
 switch(k){
 case 0:return ['窗台上的三只雨盆','门没关严，屋里一声声滴水。{n}平常做'+job(n)+'，今天把三个盆摆在窗台下。'+(owns?'住处已有自己的份额，修缮也得自己拿主意。':housed?'住处的产权在伴侣名下，修缮得一起商量。':'这处住了很久的房间，租约快到期了。')+'对方笑着说盆还够用，脚边放着一箱没拆开的东西。',[
 C('陪着找到漏水的地方','水从墙角进来。{n}顺着你指出的痕迹摸过去，终于能把要修哪一处说清楚。',{skill:1,energy:-1},'craft',{skill:3}),
 C('听听那箱东西为什么没拆','箱里是几只碗。{n}怕住不久，一直没拿出来。你们先洗两只常用的，放到够得着的地方。',{family:1,social:1},'team',{nerve:3},{housingWish:1}),
 C('一起列出搬走和留下各要做什么','写满一面纸。{n}说最担心的不是找不到房，是不知道下一步先做什么。',{mind:1,freedom:1},'self',{mind:3})]];
 case 1:return ['雨停以后再算一遍',['漏水处查清以后，修缮终于有了能问价的范围。','两只碗放上架子以后，{n}想认真打算在这里过日子。','搬与留的清单还贴在门上，今天补上了价钱。'][p]+'{n}如今'+(owns?'有自己的住房份额':housed?'与有房的伴侣共同安排住处':'还在租住')+'，手里有'+n.wealth.toFixed(1)+'份可用的钱。'+(g.market?.loans?.some(l=>l.balance>0)?'你想起自己的借据，把该还的钱单列一行。':'你把手头的钱和每月要付的费用分开写。')+'对方问，怎样才知道自己的打算撑得住。',[
 C('先列月月都要花的钱','{n}圈出吃饭和往来，剩下的钱才写进住处的打算。纸上终于留出一点余地。',{mind:1,energy:-1},'science',{mind:3},{housingWish:1}),
 C('比较住处和上班的距离','走完两处门口，{n}划掉最便宜的那处。每天少走的路，也在账上有了位置。',{social:1,energy:-1},'team',{nerve:2},{housingWish:2}),
 C('建议先续住，把急用的钱留下','{n}先写下能负担的费用。晚上回信说，想按这个数过一阵再看。',{freedom:1,mood:1},'self',{mind:2},{housingWish:0})]];
 case 2:return ['门口挂起的钥匙','再见{n}时，对方掏出钥匙，'+(owns?'说如今有了一份自己的住处。':housed?'说如今与伴侣住在一起，产权在对方名下。':'说眼下仍在租住，先把日常过稳。')+['当初圈出的固定开销，现在每月还对一次。','一起看房走过的路，后来走得熟了。','那笔留下的急用钱，前些时候真派上了用场。'][p]+relative(g,n)+'箱子剩下最后一只。',[
 C('帮着安放常用的东西','{n}坚持先擦干净借来的工具。忙完坐在腾出的桌边，第一顿饭只做了一锅面。',{family:1,energy:-1},'team',{energy:3}),
 C(fund?'留两份积蓄，补一件急需用品':'陪着找一件合用的旧家具',fund?'只选了确实用得上的一件，别的愿望仍留在纸上。{n}把这一笔记成有人帮过的那次。':'旧家具还有划痕。{n}把它转向窗边，说这一面刚好挡住下午的光。',fund?{money:-2,family:1}:{energy:-1,skill:1},'craft',{mind:1},{transfer:fund}),
 C('陪着吃饭，让对方自己安排屋子','{n}挪了三次椅子，留在一个你没想到的位置。你们边吃边说，后来笑到面都凉了。',{freedom:1,mood:1},'self',{nerve:2})]];
 case 3:return ['账单上多出一行','屋子住出了自己的气味。{n}如今做'+job(n)+'，把一张临时支出单压在桌上。'+(n.debt>0?'借款还欠'+n.debt.toFixed(1)+'，还款日也快到了。':'原本打算攒下的钱，要重新安排用途。')+(p===1?'上次添的用品还在用，其他愿望得先往后放。':'从上回见面到现在，生活里又添了几笔支出。')+'对方说最怕账单到了眼前，才发现从没留过空。',[
 C('一起算清本周能推迟的事','只推掉两项。{n}先结清必须付的费用，剩下的写出顺序，终于能看到尽头。',{mind:1,energy:-1},'science',{mind:3},{housingWish:0}),
 C('介绍一件能做完的小活','你问清对方有多少时间，才打听合适的活。{n}接下一份，交付那天给你带回一袋热饼。',{social:1,energy:-1},'team',{skill:2},{order:4}),
 C('陪着把困难讲给家里人听','{n}斟酌很久，把话说完。没有立刻得到办法，但各自愿意分担什么变得清楚了。',{family:1,nerve:1},'self',{social:3})]];
 case 4:return ['把大钥匙换到外面','{n}走路比以前慢了些。'+['那张留过余地的账单，换成了字更大的本子。','临时接活的经历，让对方学会不把日程排满。','那回把困难讲开后，家里遇到事渐渐肯早点商量。'][p]+'对方伸来钥匙圈，说小钥匙总卡在最里面。鞋柜边多了一把扶着起身的椅子。',[
 C('请对方示范每天怎么进门，再调整','你没有挪空整间屋。{n}走了一遍，指出最难伸手的角，改完又走了一遍。',{skill:1,meaning:1},'craft',{energy:3,health:1}),
 C('约好能互相照应的时间','{n}在日历上写双方都有空的一格。你们说清楚，临时有变，先留个消息。',{social:1,energy:-1},'team',{social:3}),
 C('问哪些东西想照原样放着','听完旧物的来历，你只把大钥匙换到外面。{n}试了一下，说这次一下就找着了。',{freedom:1,meaning:1},'self',{nerve:2})]];
 default:return ['窗台上的空盆','又来到窗边，'+(housed?'自己的屋檐下，日子渐渐有了熟悉的样子。':'住处这些年也变过，窗边的小东西一直带着。')+'接雨的盆里放着刚洗好的果子。'+['顺手的摆放留了下来。','日历上有一格是相互问候的日子。','大钥匙放在一伸手就够到的地方。'][p]+'{n}问，还记不记得第一次来时，为什么那箱碗迟迟没打开。',[
 C('说起后来坐下来吃的第一顿饭','{n}推来果子，说那时怕刚熟悉就又要走。现在至少知道，有人记得自己怎样安顿下来。',{family:1,meaning:2},'team',{social:2}),
 C('给窗边这一角留张画','你画空盆、钥匙和旧桌边。{n}说把没用完的空白也留下，日子还可以添。',{art:2},'arts',{nerve:1}),
 C('听对方讲这些年自己做过的决定','从住处聊到工作，又聊没去成的地方。有些决定你当年不知道，如今听到了它们的来龙去脉。',{mind:1,freedom:1},'self',{mind:1})]];
 }
}
function care(g,n,r,k){
 const p=opted(r,k-1),kids=(n.children||[]).map(id=>living(g,id)).filter(Boolean),young=kids.find(c=>c.age<16),grown=kids.find(c=>c.age>=18),child=living(g,r?.child);
 switch(k){
 case 0:return ['最后来接的人','学校门口的灯亮了，{n}一路小跑过来，还攥着'+job(n)+'工作时的小本子。'+(young?young.name+'是对方的孩子，今天坐在门口等得比旁人久。':'今天答应替熟人接孩子，没想到手头的活迟迟走不开。')+'孩子没哭，只问明天还是我最后走吗。{n}蹲下，先系好那只鞋带。',[
 C('等孩子说完，再商量明天','{n}没急着解释有多忙。孩子说最怕关灯那一刻，大家便先记下灯何时亮、何时有人来。',{family:1,social:1},'team',{social:4},{child:young?.id}),
 C('把班表和接送排在一张纸上','两个时间撞在一起。{n}去问谁能换班，回来圈出不再让人白等的那格。',{mind:1,energy:-1},'science',{mind:3},{child:young?.id}),
 C('先送到家，明天由对方确认','走到门口才告别。{n}回头说，谢谢你没当着孩子催自己给保证。',{freedom:1,meaning:1},'self',{nerve:2},{child:young?.id})]];
 case 1:return ['冰箱上的两个圈',['最怕关灯的那句话，{n}记下了。冰箱上贴着两张字迹不同的便条。','上次的班表重新拿出来画，原来的圈旁又添一条线。','送到门口以后，{n}自己确认了接送时间，今天带来写好的纸。'][p]+'班次和日常仍会变。'+(child?child.name+'已经'+child.age+'岁，也想自己写一格。':'上回接送让对方开始认真想，答应别人以前，哪些时间真能腾出来。'),[
 C('让当事人自己写下想接手的那格','{n}放下笔，先问想从哪里开始。写下的一格很小，第二天却真的由本人完成。',{social:1,meaning:1},'team',{social:3},{childDelta:{nerve:3}}),
 C('先试一周，给临时变化留一格','{n}把改过的旧纸也留着。一条办法不合用，就一起换掉，没有算作谁失信。',{mind:1,energy:-1},'science',{mind:3,nerve:1}),
 C('讲清自己能帮哪里，余下再找办法','你说清能做到的时间。{n}找了两位熟人搭手，回信说，这次没压在一个人身上。',{freedom:1,social:1},'self',{social:2})]];
 case 2:return ['谁来签自己的名字','{n}带来一张表。'+(child?child.name+'已'+child.age+'岁，想尝试一件自己选的事。':'那个曾经迟迟来接的人，如今也想给自己添件新事。')+['当年留出的一格，后来越写越多。','试一阵再调整的办法，后来常常用得上。','能帮多少先说清以后，开口求助也容易了。'][p]+'表格下面要签谁的名字，大家忽然停了停。',[
 C('让真正要做的人讲完整','{n}忍住几次替答的冲动。最后签的名字有点歪，计划却终于说到自己的嘴里。',{meaning:1,social:1},'team',{social:3},{childDelta:{nerve:4}}),
 C('查清要哪些本领和花费','你们分清准备和代办。{n}去核对清单，当事人自己补上没想过的两项。',{mind:1,energy:-1},'science',{mind:3},{childDelta:{mind:3}}),
 C('给一个晚上想清楚','表格留在桌上。次日{n}回信说改了一项，也终于能讲明白为什么。',{freedom:1,mood:1},'self',{nerve:2})]];
 case 3:return ['换了方向的接送','曾经追着末班灯来的人，也需要慢一些了。{n}已经'+n.age+'岁。'+(grown?'孩子'+grown.name+'有了'+job(grown)+'的日常。':'照看过的人各自有了新安排。')+'今天有人问要不要送一程，{n}说自己知道路。你想起很久以前的校门口。',[
 C('先问最不方便的是哪一段','{n}说桥边没有歇脚处。你们改成在那里碰头，余下仍由对方自己走。',{social:1,energy:-1},'team',{nerve:2,energy:2}),
 C('一起走一遍，记下顺手的路','跟着{n}的速度，才发现看着近的巷子台阶更多。改好的路线图，谁都能看懂。',{mind:1,skill:1},'craft',{health:1,energy:2}),
 C('尊重这次想自己走，约好到家报信','{n}挥了下手。到家消息只说，买到新出的栗子，下回给你留一点。',{freedom:1,mood:1},'self',{nerve:3})]];
 case 4:return ['轮到别人等一会儿','{n}翻出最早的班表。'+['桥边碰头成了习惯。','新路线有人走过，又补了一处避雨的屋檐。','到家报声平安，变成了彼此惦记的日常。'][p]+'这回有人迟了，{n}把热水推到桌里，说我们可以等等，也许正卡在最后一件事上。',[
 C('提起当年校门口那句没问完的话','{n}沉默一阵，说原来你记得。如今肯承认，那时最难过的是答应太满，又不知怎样开口。',{family:1,meaning:2},'team',{social:3}),
 C('把有效的安排整理给后来的人','纸上留下几件小事，先问、说清、变了再商量。{n}把每个人的名字写在最后。',{mind:1,art:1},'arts',{mind:2},{order:1}),
 C('先不翻旧账，陪着喝完水','杯口不冒汽时，门外有了脚步。{n}先叫人坐，没说你怎么现在才来。',{mood:2},'self',{nerve:1})]];
 default:return ['门口留着一盏灯','灯亮了。{n}拉开椅子，'+['说当年没来得及讲的，今天还可以讲。','摊开后来又添了许多字的安排。','说水刚烧好，今天有时间。'][p]+'窗外有许多叫不全名字的新居民。'+(child?'当年等人接的'+child.name+'，如今已经'+child.age+'岁。':'那些被接送过的人，后来也在自己门口学着等一等别人。'),[
 C('为后来的人讲清灯的来历','从一次迟到讲起，谁都没有永远正确。{n}最后补一句，后来我们是一起改的。',{meaning:2,family:1},'team',{social:2}),
 C('给下一次见面写张邀请','纸上写了地点和日期，留一句，临时有变就告诉我。{n}折好，放进常用的口袋。',{social:1,mood:1},'self',{nerve:1}),
 C('听听窗外的人，说说还想做什么','你们听一个孩子把话说完，才接着讲打算。灯照着屋里，也照着往外走的一小段路。',{freedom:1,meaning:1},'science',{mind:1})]];
 }
}
const writers={school,work,home,care};
function make(g,key,record){
 const k=record?.history.length||0;if(record?.closed||k>=timing[key].length)return null;
 const casting=record?actor(g,record):null,n=record?casting?.n:candidate(g,key);if(!n)return null;
 let [title,base,choices]=writers[key](g,n,record,k);const prior=last(record),handed=casting?.handed;
 let text=(prior?'第'+prior.r+'回合，你选择了「'+prior.label+'」。':'')+base;
 if(handed){
  title=record.name+'留下的那页纸';
  text=record.name+'已离开小镇。'+n.name+'带来保存下来的旧纸，说起家里记着的往来。'+(prior?'你最后一次见'+record.name+'在第'+prior.r+'回合。':'')+'这回怎样继续，要由在场的人商量。';
  const labels=['把自己记得的经过告诉对方','一起为旧物补一段说明','听对方说自己接下来的打算'];
  const results=['{n}记下细节，说家里还有件旧物，终于知道了来历。','你们核对几处不同的记忆，不能确认就留空。{n}说这样留给后来的人，更踏实。','{n}有许多与上一代不同的想法。你听完，觉得这段往来也可以长出自己的样子。'];
  for(let i=0;i<choices.length;i++)choices[i]=C(labels[i],results[i],{meaning:1,social:i===0?1:0},i===1?'arts':i===2?'self':'team',{social:2});
 }
 return {id:'arc-'+key+'-'+k,arc:{key,step:k,handed:!!handed,person:record?.person??n.id},civic:true,title,lead:n.id,venue:places[key][k],kind:key==='school'&&g.round<100?'school':key==='care'?'care':key==='home'?'home':'work',role:record?(handed?record.name+'的家人':'旧相识'):key==='school'?'同桌':'街坊',text,choices,source:titles[key]+' · 第'+(k+1)+'幕',arcSummary:{name:n.name,first:record?.started??g.round,step:k+1,total:timing[key].length}};
}
const moment=(g,key,i)=>Folio.active(g)&&key==='care'&&i===5?276:timing[key][i];
function get(g){
 if(!g.arcs||g.done||g.legacy||g.round<20||g.round>=295)return null;
 const due=[];
 for(const key of Object.keys(timing)){
  const r=g.arcs[key],step=r?.history.length||0;
  if(r?.closed||step>=timing[key].length||!r&&g.round>limits[key])continue;
  const at=Math.max(moment(g,key,step),r?last(r).r+6:0);if(g.round<at)continue;
  if(!r&&g.round>timing[key][0]+2&&(g.round-timing[key][0])%4!==0)continue;
  if(g.history?.slice(-2).some(d=>d.deferred==='arc-'+key+'-'+step))continue;
  const scene=make(g,key,r);if(scene)due.push({scene,at,prior:!!r});
 }
 due.sort((a,b)=>Number(b.prior)-Number(a.prior)||a.at-b.at||a.scene.id.localeCompare(b.scene.id));
 return due[0]?.scene||null;
}
function accept(g,s,h){
 if(!s.arc)return;
 const {key,step}=s.arc;
 if(!writers[key]||!Number.isInteger(h.index)||!s.choices[h.index])throw Error('人物故事选择无效');
 const old=g.arcs[key];if((old?.history.length||0)!==step)throw Error('人物故事次序已改变');
 const n=living(g,s.lead),c=s.choices[h.index];if(!n)throw Error('故事中的人已离镇');
 const r=old||(g.arcs[key]={person:n.id,name:n.name,started:g.round,history:[],kin:[],child:null,childName:null});
 const effects=[];
 if(c.route)r.route=c.route;
 if(s.arc.handed)r.closed=true;
 for(const [stat,d]of Object.entries(c.npc||{})){
  const before=n.stats[stat];if(!Number.isFinite(before))continue;
  n.stats[stat]=clip(before+d);const delta=Math.round((n.stats[stat]-before)*10)/10;
  if(delta)effects.push(({skill:'手艺',mind:'学识',nerve:'勇气',social:'人缘',energy:'精力',health:'体魄'})[stat]+' '+(delta>0?'+':'')+delta);
 }
 if(c.transfer){const amount=Math.max(0,-(h.delta?.money||0));n.wealth+=amount;if(amount)effects.push('收到你支出的 '+amount.toFixed(1)+' 份积蓄');}
 if(c.order){n.ordersBonus=(n.ordersBonus||0)+c.order;effects.push('获得 '+c.order+' 份待完成订单');}
 if(c.vocation){r.vocation=c.vocation;if(n.age>=22){n.vocation=c.vocation;effects.push('决定准备'+({mechanic:'修理',journalist:'采编'})[c.vocation]+'工作');}}
 if(r.vocation&&n.age>=22&&!n.vocation&&!s.arc.handed){n.vocation=r.vocation;effects.push('继续准备当年选定的职业');}
 if(c.housingWish!==undefined){n.housingWish=c.housingWish;effects.push(c.housingWish?'把住房列入接下来的打算':'先保留日常余钱');}
 if(c.child!==undefined){r.child=c.child;r.childName=living(g,c.child)?.name||null;}
 if(c.childDelta&&r.child!=null){const child=living(g,r.child);if(child)for(const [stat,d]of Object.entries(c.childDelta))if(Number.isFinite(child.stats[stat])){child.stats[stat]=clip(child.stats[stat]+d);effects.push(child.name+({mind:'学识',nerve:'勇气'})[stat]+' +'+d);}}
 const kin=[...(n.children||[]),n.spouse].filter(id=>id!=null&&id!==-1);
 r.kin=[...new Set(r.kin.concat(kin))];
 r.history.push({r:g.round,index:h.index,id:s.id,title:s.title,label:h.label||c[0],result:h.result||c[1],actor:n.id,kin:s.arc.handed?[]:kin});
 const next=r.closed?null:moment(g,key,step+1);
 h.nextHint=next?'第'+Math.max(next,g.round+6)+'回合以后，留意「'+titles[key]+'」的新消息。':'这段往来已经写完，'+n.name+'仍会继续自己的生活。';
 h.effectText=n.name+' · '+(effects.join('，')||'记住了这次谈话');
 h.arc={key,name:titles[key],step:step+1,total:timing[key].length,person:n.id,original:r.person};
 const priorBond=n.bond;
 n.bond=Math.max(-100,Math.min(100,n.bond+(h.index===0?2:1)));
 if(h.bonds?.length){
  h.bonds[0]=Math.round((h.bonds[0]+n.bond-priorBond)*100)/100;
  if(n.lastMeeting?.round===g.round)n.lastMeeting.bond=h.bonds[0];
 }
 n.signal='第'+g.round+'回合，你和我经历了「'+s.title+'」。';
 if(g.record)g.record(n,'player',s.title,(h.result||c[1])+' '+h.effectText,-1);
}
function threads(g){return Object.entries(g.arcs||{}).filter(([,r])=>r).map(([key,r])=>({key,name:titles[key],person:r.person,personName:r.name,step:r.history.length,total:timing[key].length,next:r.closed?null:moment(g,key,r.history.length)??null,latest:last(r),closed:!!r.closed,available:!r.closed&&r.history.length<timing[key].length&&!!actor(g,r)}));}
globalThis.Arcs=Object.freeze({init,get,accept,threads,timing,names:titles,make});
})();

;
/* 第六版中每个居民保留终身编号。slot 只用于这一轮的数组，街坊地址独立于数组顺序。 */
(()=>{
'use strict';
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const rd=x=>Math.round(x*100)/100;
function birth(g,parents,name,age){
 const w=g.world,slot=w.npcs.length,n=Society.makePerson(w,slot,age,false);
 const p=parents.map(id=>w.byId.get(id)).find(Boolean);
 n.group=p?p.group:n.id%w.groups.length;
 if(name)n.name=name;
 n.wealth=0;n.parents=parents.slice();n.children=[];n.spouse=null;n.born=g.round;
 n.diary=[];n.playerKin=parents.includes(-1);
 if(n.playerKin){n.met=1;n.bond=35}
 w.npcs.push(n);w.byId.set(n.id,n);w.count=w.npcs.length;
 g.census.births++;
 Economy.setup(g,n);
 return n;
}
function resources(g){
 for(const n of g.world.npcs)n.playerClaim=0;
 for(const loan of g.market.loans){
  const n=g.world.byId.get(loan.personId);if(n)n.playerClaim+=loan.balance;
 }
}
function liveRoster(g,r){
 const w=g.world;
 w.count=w.npcs.length;
 for(const group of w.groups)group.size=0;
 w.npcs.forEach((n,i)=>{n.slot=i;w.groups[n.group].size++});
 w.trust=w.groups.reduce((v,s)=>v+s.trust*s.size,0)/Math.max(1,w.count);
 Careers.resettle(w,r);
 Bonds.retire(w,r);
 for(const n of w.npcs){
  if(n.spouse!=null&&n.spouse>=0&&n.spouse>n.id)Bonds.relative(w,n,w.byId.get(n.spouse),r,'伴侣','伴侣');
  for(const id of n.parents)if(id>=0)Bonds.relative(w,n,w.byId.get(id),r,'家长','子女');
 }
}
function start(g){
 const w=g.world;
 if(w.dynamic||g.commands.length<g.classicUntil||g.done)return;
 w.dynamic=true;w.initialCount=g.count;w.classicRound=g.classicUntil?g.round:null;
 g.census={births:0,exits:0,marriages:0,grown:0,migrants:0,purchases:0,loans:0,buys:0,repaid:0};
 for(const n of w.npcs)n.diary=[];
 if(!g.market.opened)Market.open(g);
 Lineages.init(g);Economy.init(g);resources(g);
 liveRoster(g,w.round);
 globalThis.Arcs?.init(g);
 g.demography.push(sample(g,w.round));
}
function decision(g,area,key){
 if(area==='family'){
   Lineages.sync(g);
   const id=key.split(':')[1],c=g.family.children.find(x=>x.id===id);
   const n=g.world.byId.get(c?c.npcId:g.family.partner);
   if(n){
     if(c&&key.startsWith('childFund'))n.wealth+=3;
     if(c&&key.startsWith('child'))Society.greet(g.world,[n.id],{round:g.round,bond:key.startsWith('childListen')?3:2});
     const e=g.family.last;
     if(e)g.record(n,'player',e.title,e.text,-1);
   }
 }else{
   resources(g);
   const [verb,a]=key.split('-'),s=g.market.stocks.find(x=>x.id===a),l=g.market.loans.find(x=>x.id===+a);
   const n=g.world.byId.get(s?.directorId??(verb==='borrow'?+a:l?.personId));
   const e=g.market.log.at(-1);
   if(e&&n)g.record(n,'player',e.title,e.text,-1);
 }
}
function contact(g,s,h,step){
 const a=h.actors[0],n=g.world.byId.get(a?.id);
 if(!n)return;
 if(!s.arc&&!s.visit&&h.mode!=='game'&&h.mode!=='child'){
   const ability=({arts:'skill',self:'nerve'})[h.track]||Life.focusStat[h.track]||'social',name=Life.stats[ability][0];
   const prior=n.stats[ability],shift=h.mode==='thread'||s.civic||s.letter?1:.5;
   n.stats[ability]=Math.min(100,n.stats[ability]+shift);
   if(n.stats[ability]>prior)h.effectText=n.name+'的'+name+' +'+rd(n.stats[ability]-prior)+'，关系 +'+rd(h.bonds[0]||0)+'。';
 }
 if(h.mode==='game'){
   h.effectText=h.actors.map((p,i)=>p.name+'这一场的回报 '+(h.outcome.pay[i+1]>0?'+':'')+rd(h.outcome.pay[i+1])+'，关系 '+(h.bonds[i]>0?'+':'')+rd(h.bonds[i])+'。').join('');
 }
 if(s.arc||s.visit)g.follow.add(n.id);
 for(const x of h.actors){
   const p=g.world.byId.get(x.id);
   if(p&&!p.diary?.some(q=>q.r===g.round&&q.title===h.title))g.record(p,'player',h.title,'和你一起经历了「'+h.label+'」。'+(h.mode==='game'?h.response:h.result),-1);
 }
 if(!h.nextHint&&s.dispatch&&s.dispatch.id&&!s.dispatch.later)h.nextHint='约四回合后，留意'+n.name+'的回信。股社已经把这次决定记进报价。';
 if(!h.nextHint&&s.thread)h.nextHint='再到'+Places.name(h.venue,h.r)+'时，看看那里有没有后续。';
}
function finish(g){
 const w=g.world,leaving=w.npcs.filter(n=>n.actualAge>=96);
 resources(g);Economy.finish(g,leaving);Lineages.finish(g,leaving);
 for(const n of leaving){
   const departed={...Society.publicPerson(n),round:g.round,departureRound:g.round,departed:true,reason:'在高龄时离开了社区',diary:n.diary,
     parents:n.parents.slice(),children:n.children.slice(),born:n.born,playerKin:n.playerKin};
   if(n.met)w.departures.push(departed);
   g.archive.set(n.id,departed);w.byId.delete(n.id);g.census.exits++;w.generations++;
 }
 if(leaving.length)w.npcs=w.npcs.filter(n=>w.byId.has(n.id));
 Folio.newNeighbor(g);
 liveRoster(g,g.round);
 g.demography.push(sample(g,g.round));
}
const quantile=(arr,p)=>{const f=(arr.length-1)*p,i=Math.floor(f);return arr[i]+((arr[i+1]??arr[i])-arr[i])*(f-i)};
function sample(g,r){
 const w=g.world,all=w.npcs,tot=all.length;
 const adults=[],cash=[],bins=[0,0,0,0,0,0,0],base={r,pop:tot,...g.census,married:0,pairs:0,under18:0,senior:0,young:0,owners:0,investors:0,borrowers:0,parents:0,links:0,three:0,children:0,adultBorn:0,second:0,employedBorn:0,cash:0,home:0,equity:0,debt:0,credit:0,playerClaim:0};
 const cut=[0,10,25,50,75,100];
 for(const n of all){
   const wealth=Economy.net(g,n);
   if(!Number.isFinite(wealth))throw Error('资产异常 '+n.id);
   cash.push(wealth);if(n.age>=18)adults.push(wealth);
   const idx=cut.findIndex(x=>x>wealth);bins[idx===-1?6:idx]++;
   if(n.spouse!=null){base.married++;if(n.spouse===-1||n.id<n.spouse)base.pairs++}
   if(n.age<18)base.under18++;
   if(n.age>=60)base.senior++;
   if(n.age>=18&&n.age<35)base.young++;
   if(n.home>0)base.owners++;
   if(n.invested>0)base.investors++;
   if(n.debt>0)base.borrowers++;
   let below=0;for(const id of n.children)if(w.byId.has(id)){base.links++;below++}
   if(below){base.parents++;if(n.parents.some(p=>w.byId.has(p)))base.three++}
   if(n.born!=null){base.children++;if(n.age>=18)base.adultBorn++;if(n.job.kind==='work')base.employedBorn++;
    if(n.parents.some(p=>g.lineages.people[p]?.born!=null))base.second++}
   base.cash+=n.wealth;base.home+=n.home;base.equity+=n.invested;base.debt+=n.debt;base.credit+=n.claim;base.playerClaim+=n.playerClaim||0;
 }
 cash.sort((a,b)=>a-b);adults.sort((a,b)=>a-b);const net=sum(cash);
 const gini=arr=>{const total=sum(arr);return total>0?Math.round((2*arr.reduce((s,v,i)=>s+(i+1)*v,0)/(arr.length*total)-(arr.length+1)/arr.length)*10000)/10000:0};
 for(const k of ['cash','home','equity','debt','credit','playerClaim'])base[k]=rd(base[k]);
 return {...base,bins,net:rd(net),mean:rd(net/tot),q:[.1,.25,.5,.75,.9].map(p=>rd(quantile(cash,p))),
  adultGini:gini(adults),adultMedian:adults.length?rd(quantile(adults,.5)):0,gini:gini(cash),
  top:net>0?rd(sum(cash.slice(-Math.ceil(tot*.1)))/net*100):0};
}
globalThis.Town={start,birth,contact,finish,decision,sample};
})();

;
/* 回访消耗一站。以本人近况取材，只有接受选择才改动记录。 */
(()=>{
 'use strict';
 const make=(label,result,delta,track,key,amount,extra)=>[label,result,track==='team'?0:track==='self'?2:1,delta,track,null,{key,amount,extra}];
 function offer(g,id){
   const n=g.world.byId.get(id);
   if(!g.world.dynamic||g.done||g.required||g.round<=10||!n||!(n.met||n.playerKin)||g.round-(n.visitAt??-10)<4)return null;
   const venue=['park','home','library','workshop','school','gym'].find(v=>g.available.includes(v));
   if(!venue)return null;
   const last=n.diary?.findLast(d=>d.otherId===-1||d.kind==='player');
   const child=n.children.map(i=>g.world.byId.get(i)).find(c=>c?.age<16);
   const adult=g.age>=18;
   const prior=last?'第 '+last.r+' 回合，你们的故事里有过「'+last.title+'」。':'';
   let pool=[
    ['不褪色的蓝布','风刮翻了晾衣架，{n}把一块洗得发白的蓝布捡起来，四角各有一个不同颜色的线结。「小时候打的，怕将来认不出哪一面朝上。」',
     make('请教打结的手法','{n}教你把线头藏进布里。你缝歪了一角，拆了两回，第三回两个人都没舍得拆。',{skill:1,energy:-.6},'craft','skill',2),
     make('把四个角画进手记','{n}指给你看哪一角被太阳晒得最久，你们在页边记下了日期。',{art:1},'arts','mind',2)],
    ['一把空椅子','{n}从路边借来两把椅子坐下。有人过来问路，讲了三遍还是没听懂。{n}把椅子往旁边挪了一下。',
     make('三个人一起画一张路图','{n}给几条没有名字的巷子添上地标，问路人一眼就认出了卖糖的摊子。',{social:1,energy:-.5},'team','social',2),
     make('陪着走到下一个路口','走到分岔口，{n}先跨出去，把手举得老高。远远的，问路人也向你们举起了手。',{health:.5,meaning:.5},'team','nerve',2)]
   ];
   if(n.age<3)pool=[['阳光落在手背上','你刚靠近，{n}的小手就攥住了你的袖口，眼睛跟着窗棂上的光斑走。屋外的树枝一晃，光也跟着晃了。',
     make('把手指的影子变成小鸟','小鸟在墙上一啄一啄。{n}先看影子，又看你的手，嘴角抿出两个浅浅的窝。',{family:1,art:.5},'arts','mind',2),
     make('让孩子自己试着碰一碰光','{n}张了几次手，终于把一小块阳光接在掌心。',{mood:1},'self','nerve',2)]];
   else if(n.age<18)pool.unshift(['窗上的星图','{n}拿铅笔在纸上扎了很多小孔，抬起来对着光。「你看，星星跟着我走。」',
     make('教着把小孔连成星座','{n}慢慢描出一条鱼，又把多出来的一颗画成了鱼吐的泡泡。',{mind:1,energy:-.5},'science','mind',3),
     make('一起做一盏纸灯','{n}把接缝折了两遍，光点落在两个人的掌心。',{skill:1,art:.5,energy:-1},'craft','skill',3)]);
   else if(n.age>=60)pool.unshift(['相纸背后的字','{n}把几张旧照片翻过来，背后的铅笔字只剩一点印子。「趁我还记得，把这些人的名字补上吧。」',
     make('听完每个人的来历','你按住相纸，{n}念得越来越快。最后一张翻过来时，两个人都说再坐一会儿。',{meaning:1.5,energy:-.5},'team','social',2),
     make('一起找照片里的老地方','那扇门换了颜色，门槛上的凹痕还在。{n}扶着你走了好远。',{health:1,energy:-.5},'self','health',2)]);
   else if(adult){
    if(child)pool.unshift(['两份晚饭','{n}把一份饭分到两个盒子里。「'+child.name+'吃饭慢，我这班又快到点了。」',
      make('帮忙照看一会儿','你数着窗外驶过的车。到第七辆时，饭也吃完了。{n}终于赶得上这一班。',{family:1,energy:-1.5},'team','energy',5),
      make('一起找个能轮替的帮手','{n}拨通了电话，把每周能交换的两个晚上记在饭盒盖上。',{social:1,energy:-.5},'team','social',3)]);
    if(n.debt>0||n.wealth<15)pool.unshift(['磨薄的账本','{n}翻到这月最后一页。'+(n.debt>0?'尚有 '+n.debt.toFixed(1)+' 份借款没还。':'手里只剩 '+n.wealth.toFixed(1)+' 份现钱。')+'「白天有班，能不能找点不用来回跑的活？」',
     make('帮忙联系折装纸盒的订单','{n}试折了两只，第一只装歪了。第二只端端正正，对方收下了样品。',{energy:-1,social:1},'team','skill',1,'order'),
     make('陪着逐项核对收支','抄完最后一笔，{n}用尺子在账页上划出一条线。要留给生活的那部分钱先单独放好。',{mind:1},'science','mind',2,'reserve')]);
    else if(!n.home)pool.unshift(['一扇朝南的窗','{n}把手掌张开，比了比窗子的大小。「这个月租约就到期了，想找个能晒被子的地方。」',
     make('陪着去看能买下的屋子','{n}量了窗宽，开始把买房算进自己的计划。以后手头够不够宽裕，还得自己掂量。',{energy:-1,mind:1},'science','nerve',1,'home'),
     make('一起整理能带走的家具','你们拆下两块隔板，给每颗螺丝标了记号。{n}说这下搬家就不怕弄坏了。',{skill:1},'craft','skill',2)]);
    else pool.unshift(['终于空出的星期天','{n}拎着一袋工具，正替人修一扇吱呀响的门。「试了三次，这颗螺丝怎么都吃不住力。」',
     make('找来垫片一起试','门关上，没再听见那一声。{n}把剩下的垫片分了你一半。',{skill:1,energy:-.5},'craft','skill',2),
     make('帮忙联系附近要修门的街坊','第二家也问能不能来一趟。{n}擦了擦手，仔细记下了门牌号。',{social:1,energy:-1},'team','social',1,'order')]);
   }
   const used=n.personalVisits||{},[title,text,a,b]=pool.sort((p,q)=>(used[p[0]]||0)-(used[q[0]]||0))[0];
   return {id:'catch-'+id,visit:true,lead:id,civic:true,role:n.job.title,kind:'community',venue,title,
     text:prior+text,choices:n.age<3?[a,b,make('轻轻拍一会儿背','{n}慢慢松开了手。你在原地又坐了一会儿，等呼吸变得均匀。',{family:1},'team','energy',3)]:[a,b,make('只坐一会儿，听听近况','你没有急着出主意。{n}把话说完，松了口气。「今天有个人听我讲就够了。」',{mood:1},'self','energy',2)]};
 }
 function accept(g,s,h){
  const n=g.world.byId.get(s.lead),{key,amount,extra}=s.choices[h.index][6];
  const before=n.stats[key];
  n.stats[key]=Math.min(100,before+amount);
  (n.personalVisits??={})[s.title]=g.round;n.visitAt=g.round;
  let text=n.name+'的'+Life.stats[key][0]+' +'+(n.stats[key]-before).toFixed(1)+'，关系 +'+(h.bonds[0]||0)+'。';
  if(extra==='order'){n.ordersBonus=(n.ordersBonus||0)+3;text+='新订单共 3 份收入，每回合最多到账 0.75 份。'}
  if(extra==='home'){n.housingWish=1;text+='下次安排家计时，会主动考虑买房。'}
  if(extra==='reserve'){n.cautionUntil=g.round+12;text+='接下来 12 回合会多留 3 份生活费。'}
  h.effectText=text;
  h.nextHint='在「相识的人」里能追踪近况。'+(g.round<=296?'第 '+(g.round+4)+' 回合起可再次回访。':'这次相见会留在你们的手记里。');
 }
 function pivotal(g){
   const s=g.story;
   return !!(s&&(s.arc||s.dispatch||s.at||s.letter||s.civic||s.need)&&g.available.includes(s.venue));
 }
 function advance(g){
   const from=g.history.length,b=g.journal.length;
   let alert;
   while(!g.done&&!g.required&&g.history.length-from<12){
     if(pivotal(g)){g.visit(g.story.venue,'story');break}
     const r=g.round;
     if(g.pending.length)g.endDay();
     else {
       // 自动走完普通的一日，永远不给玩家替选回访、邀约或支线。
       if(g.mode!=='map')g.map();
       g.auto('mix');if(g.round===r)g.endDay();
     }
     alert=g.journal.slice(b).find(e=>!e.quiet);if(alert)break;
   }
   if(!g.done&&!g.required&&!alert&&g.mode==='map'&&pivotal(g))g.visit(g.story.venue,'story');
   return {days:g.history.length-from,alert};
 }
 globalThis.Visits={offer,accept,advance,pivotal};
})();

;
/* 学生时代的首次经历。人物只回应可见动作与说出口的话，心理独白另存。 */
(() => {
  'use strict';
  const known=(g,key,n)=>{
    const e=g.firsts?.events?.[key];
    return e&&Number.isInteger(e.index)&&e.index>=0&&e.index<3&&e.actor===n.id?e:null;
  };
  const habit=(title,venue,days,daily,bonus,text)=>({title,venue,days,daily,bonus,text});
  const choice=(label,say,reply,inner,result,effects,track,bond,npc={},h)=>({label,say,reply,inner,result,effects,track,bond,npc,...h?{habit:h}:{}});
  const preparation=g=>[
    '书包外袋露出那本入学小册的一角，你按了按，确认它还在。',
    '家里画过的路线图折在口袋里，校门进去以后的路还是空白。',
    '家人说好了放学来接的位置。你朝门口看了一眼，想把那个位置牢牢记住。'
  ][g.child?.[9]]||'书包带总往肩下滑，你把它拉紧一点，跟着人群进门。';
  function entry(g){
    return {
      title:'名字被叫到以前',
      setting:'新教室的门开着。你听见小椅子拖过地板的声音，闻到刚削过的铅笔味。'+preparation(g)+'靠窗的{n}把一张椅子往外挪了半寸，桌上压着一条写歪的姓名纸。',
      thought:'我会不会读错这个名字？要是坐下以后对方不喜欢我，还能换地方吗？我也想有人一眼就知道我是来找谁的。',
      lines:[['npc','这里还没人。你想坐吗？'],['stage','{n}把橡皮移到桌子中间，又收回去一点。'],['npc','我也才刚来。老师叫名字的时候，你帮我听一下，好不好？']],
      questions:[
        ['你也想回家吗？','刚才想。我把水杯拿出来了，放进去又要收一遍，先坐一会儿吧。'],
        ['老师会怎么叫我们？','照这张纸念。我怕声音太小，老师听不见我说到。'],
        ['放学往哪边走？','我只认得门口那棵树。出去以后，要先看有没有人在等。']
      ],
      choices:[
        choice('坐过去，把自己的名字写给对方','我坐这里。你叫我名字，我也叫你的。','那我先念一次。念错你就告诉我。','声音比我在家里练的还轻，可对方真的停下来听了。',
          '你把名字写在姓名纸背面，挪了两次才让两个人都看得清。老师点名时，{n}先碰了碰你的袖口。',
          {social:2,nerve:1,energy:-1},'team',3,{social:1},habit('午休多等一个人','school',5,{mood:.4,energy:-.3},{social:1},'接下来五回合，你会给相约留一点精力。到学校活动时，更容易开口认识人。')),
        choice('选邻近的空位，先把书包安顿好','我想先坐那边。吃饭的时候，你可以叫我。','好。我还不知道在哪里吃饭，到时候我们一起找。','空一点的桌面让我不那么慌。我怕对方以为我不想认识人，又看了一眼，想确认刚才的话听见了。',
          '你选了邻近的座位，把课本一角一角理齐。{n}没有把自己的姓名纸拿走，朝你的方向转了过来。',
          {mind:2,freedom:1,social:-.5},'science',1,{mind:1},habit('给安静留一个位置','library',5,{energy:.4,social:-.2},{mind:1},'接下来五回合，独处让你恢复精力，主动往来会少一点。去图书馆时更能专心。')),
        choice('先问清放学的路，再决定坐哪里','我还想知道怎么回门口。你陪我看一眼，我们再回来。','就走到走廊那头，别走远。椅子先放在这里。','我想把出去的路认清，才敢在这里待着。有人陪我一起看，门好像没有刚才那么远。',
          '你们走到走廊尽头，看见门口那棵树。回来时，{n}一边数窗户一边认教室，你记住了转弯处的蓝水桶。',
          {mood:2,mind:1,energy:-1},'self',2,{nerve:1},habit('先认得来回的路','park',4,{mood:.4,freedom:-.2},{nerve:1},'接下来四回合，熟悉的路线让你安心，也让临时改变安排变得犹豫。去公园观察时更敢走远一点。'))
      ]
    };
  }
  function entryBack(g,n){
    const e=known(g,'entry',n);if(!e)return null;
    const premise=[
      '老师要重新排座位。那条被两个人写过的姓名纸已经卷了边，{n}把你的名字翻出来，压在橡皮下面。',
      '午休的铃响了。{n}站在你选的那张桌子旁，没有直接叫你，只把饭盒提起来给你看。',
      '门口的蓝水桶换到了另一边。{n}绕了一圈才找到你，伸手指了指走廊，像是又见到了刚进校门时的那条路。'
    ][e.index];
    const opening=[
      '要换座位了。还要不要坐在一起？',
      '你有时候想一个人吃。我今天还叫不叫你？',
      '你现在走得比我快了。放学还一起走吗？'
    ][e.index];
    return {
      title:'约好的人，也会有别的安排',setting:premise,
      thought:'以前有人来找我，我就很高兴。现在我也有想自己做的事。是不是一说不，对方以后就不会来问了？',
      lines:[['npc',opening],['stage','{n}等了一会儿，拿手指沿着饭盒盖绕了一圈。'],['npc','你先说，我再想我今天怎么走。']],
      questions:[
        ['我今天不一起，你会生气吗？','会有一点失落吧。不过你提前说，我就能找别人，或者自己去。'],
        ['你还想认识别的人吗？','想。前排有人会折很远的纸飞机，我还没问会不会教我。'],
        ['我们一定要天天一起吗？','也不用吧。可以先约一个时候，没来就告诉对方。']
      ],
      choices:[
        choice('把下次见面的时间说定','今天一起。以后想换安排，我们就提前说一声。','那先约下次午休。我会记住，你也别忘。','说好一件小事，比把所有以后都答应下来容易一点。',
          '你们把下次碰面的地方写在纸边。{n}收起纸，先问你今天想走哪一边。',{social:1,family:.5},'team',3,{social:1}),
        choice('说明今天想自己待一会儿','今天我想自己坐一会儿。下次你还可以来问我。','好。那今天我先走。你想一起的时候，也来叫我。','那句好里有一点失落，我听出来了。可话说完，桌面上的空处终于不用拿沉默守着。',
          '{n}把饭盒提走了。你没有追出去，午休快结束时，起身去问对方明天带什么。',{freedom:2,mood:.5,social:-.5},'self',1,{nerve:1}),
        choice('请对方一起认识新朋友','我们问问前排的人，一起坐会不会太挤？','你先问一句，我去搬椅子。',
          '多一个人以后，我可能不再是第一个被叫的。我还是想看看三个人会聊出什么。',
          '你们搬来一把椅子。桌面确实挤了一点，{n}拿走自己的铅笔盒，给第三只饭盒腾出地方。',{social:2,energy:-1},'team',2,{social:2})
      ]
    };
  }
  function penalty(g){
    return {
      title:'留下十分钟',
      setting:'课堂上，旁边的人没听清作业页码。你把半块橡皮推过去，低声回答。对方又问了一句，你还没转回身，讲台上的{n}停了笔。粉笔碰到桌面，全班都安静了。',
      thought:'我是回答页码。可对方又问了一句时，我也没有马上转回来。要是讲到一半又被打断，我怕全班更觉得是我找借口。我更怕自己一着急，眼泪先掉下来。',
      lines:[['npc','刚才谁在说话？你先把手里的东西放下。'],['stage','你把橡皮放到桌沿。老师望着你，没有问刚才说的是什么。'],['npc','下课留下十分钟，把这叠本子按名字理好。']],
      questions:[
        ['我是回答页码，也要留下吗？','我刚才没有听清。回答同学也会打断上课，不过如果事情跟我想的不一样，你可以讲完。'],
        ['您听到我说什么了吗？','没有听清具体的话，我看见你转过去说了好一会儿。我应该先问清。你把刚才的事告诉我。'],
        ['能等下课再听我说吗？','可以。先把这道题跟上，下课你先说，不急着动那叠本子。']
      ],
      choices:[
        choice('现在把刚才的经过讲完','我说的是页码，后来又回答了一句。我说了话，可我没有故意捣乱。','我听到了。刚才我没问清就说要留你，这不妥。以后回答同学先举手，这回不用留下整理。',
          '我的脸还是热的。听到不用留下，我先松了一口气，又担心同学觉得我爱和老师顶嘴。',
          '{n}让你把那道题的开头重新听一遍，把作业本搬回讲台。你坐下后手还在抖，写错了一个数字，慢慢擦掉。',
          {nerve:2,mood:1,energy:-2},'self',1,{social:1},habit('先把话练一遍','school',5,{nerve:.4,energy:-.4},{social:1},'接下来五回合，遇到想说清的事会先在心里练习。到学校沟通更有把握，也更费精力。')),
        choice('先留到下课，再单独把话说清','我留下来。我还有话想说，能等别人走了再听吗？','可以。本子先放着，等你说完，我们再谈怎么处理。',
          '教室空下来，我才不用一边说一边看那么多张脸。可是外面有人等着我，我也想快点出去。',
          '你等到教室空了，解释刚才在回答什么。{n}听完，把“留下整理”改成一句提醒。外面的队伍已经走了，你独自补上迟来的午休。',
          {mind:1,energy:-1,freedom:-1,mood:.5},'science',2,{mind:1},habit('留到人少时再问','library',5,{mind:.4,social:-.2},{mind:1},'接下来五回合，你更常先观察再发问，主动参与会慢一些。去图书馆整理问题时能多学一点。')),
        choice('请老师也听旁边同学说一说','能也问问旁边的人吗？是对方先问我页码。我们可以各说各的。','可以，各自把经过讲一遍，不要替对方回答。今天先不处理这件事，等我听完。',
          '我想有人替我证明，又怕对方觉得我把人拖了进来。刚说完，我就很想看看那边有没有抬头。',
          '你和同学分别说完，{n}让两个人课后一起把没听清的作业补记好，取消整理作业本。走出教室时，你们还没找回平常说笑的语气。',
          {social:1,nerve:1,mood:-1,energy:-1},'team',1,{social:2},habit('先问对方愿不愿意作证','park',4,{social:.3,energy:-.3},{social:1},'接下来四回合，你会多花一点心力核对彼此的说法。与人相处时更愿意先确认对方的意思。'))
      ]
    };
  }
  function penaltyBack(g,n){
    const e=known(g,'penalty',n);if(!e)return null;
    const before=[
      '自从你当面把页码那件事说清，{n}点你回答时总会多停一会儿。今天，批回来的练习本上多扣了一分，你把两处算式对了三次。',
      '你曾等教室空下来才解释那句悄悄话。如今遇到拿不准的题，总先夹一张纸条。今天，{n}翻到其中一页，发现你写了问题却一直没交上来。',
      '上回你请老师也听另一位同学说话。之后，{n}在班里处理争执时，会先问双方各看见什么。今天，同学把一道判错的题交给你，想让你一起去问。'
    ][e.index];
    const prompt=[
      '这道题我少看了一行。分要改回来。你刚才为什么一直站在门边？',
      '纸条写得清楚。你不交上来，我也不知道你卡在这里。现在想问吗？',
      '你们可以一起问。先由做题的人说明，你补充自己看见的部分。'
    ][e.index];
    const shownQuestion=e.topic===0?'你还记得自己当时问“回答页码也要留下吗”。':e.topic===1?'你还记得自己当时问老师有没有听清。':e.topic===2?'你还记得自己当时请求等人少时再说。':'';
    return {
      title:'再举起一次手',setting:before,
      thought:shownQuestion+'事情已经过去一阵了，可看到红笔画的圈，我还是先想自己是不是看错。我想问，也想让这一次别那么难堪。',
      lines:[['npc',prompt],['stage','{n}把正在批的本子合上，给你留出说话的空隙。'],['npc','你可以对答案，也可以问我为什么这么处理。']],
      questions:[
        ['以后我能当着大家问吗？','能，先把题目或事情说清。讲不完就约个时间继续，我不能只因为被问就说你不听话。'],
        ['您还记得那次留下吗？','记得。那次我没听完就作了判断。后来我也在提醒自己先问一句。'],
        ['我还是会紧张，怎么办？','可以先把想说的写在纸上。我看见了会等你，也请你告诉我想什么时候讲。']
      ],
      choices:[
        choice('当面问清判断的依据','我想知道您看的是哪一步，不能只知道最后改成几分。','好，我们从这一行开始。你也把自己的想法说给我听。','被听完没有让我一下子变得大胆，但下一句话不再那么难挤出来。',
          '{n}重新摊开本子，沿着算式逐行指给你看。你在空白处记下依据，把那页留在了本子里。',{mind:2,nerve:1,energy:-1},'science',2,{mind:1}),
        choice('把问题写下来，约好再谈','我写下来给您。等午休后，我再来问没明白的地方。','行，我把时间记在这张纸上。你不用一直站在门外等。','我还是需要一点准备。纸条递出去以后，问题也终于不用只在自己心里转。',
          '你把纸递到讲台。{n}写下见面的时间，让你先去吃饭。这次你知道什么时候回来。',{mind:1,freedom:1,mood:1},'self',2,{social:1}),
        choice('提出以后先让双方把话讲完','以后这样的事，能先让每个人讲完，再决定吗？','可以。我也会说明我当时看见了什么。要是我忘了，你可以提醒。','我想要的不只是这一回被放过。说到“以后”的时候，我听见自己的声音比开头稳了一点。',
          '{n}在备课纸边记下一句“先听完”。你看不见以后每一次会怎样，只知道这回对方把你的请求记了下来。',{meaning:2,social:1,energy:-1},'team',3,{social:2})
      ]
    };
  }
  function truant(g,n){
    const e=known(g,'entry',n),past=Number.isInteger(g.firsts?.events?.penalty?.index);
    const earlier=e?[
      '从入学时交换姓名纸到现在，{n}已经很少郑重地叫你的全名。今天却叫了，还把声音压低。',
      '你们各自有座位和朋友，{n}来约你时仍会先停一下，等你说今天想不想一起。',
      '当年认路时，{n}和你数过走廊上的窗。现在绕开校门口的视线，对方也认得一条路。'
    ][e.index]:'{n}在楼梯口等着，手里攥着从镇报上剪下的一小块告示。';
    return {
      title:'铃响之前，那张旧海报',
      setting:earlier+'告示说，旧放映厅今天下午三点摘牌，手绘海报也要取下。离下一节课还有几分钟。{n}把告示翻过来，背面写着“最后一天”，字被手汗蹭淡了。',
      thought:'我真的想去。也有一点想知道，钟声响了以后，我可不可以走向另一边。'+(past?'可一想到上回站在讲台前，我的脚又往教室那边挪。':'那节课要讲的题，我还没完全会。')+'如果只因为怕被记名就留下，我以后会不会一直想着那张海报？',
      lines:[['npc','现在过去，还来得及。放学就关门了。'],['me','要是点名呢？'],['npc','会记下来吧。我不想编理由骗你。你不去，我也得想清楚要不要自己走。']],
      questions:[
        ['你为什么这么想去？','小时候看过那张海报上的画，一直不知道是谁画的。今天有人在那儿收拾，我想去问一句。'],
        ['去了，缺的课怎么办？','得自己补。我那道题也没弄懂，借笔记不一定就能会。'],
        ['能不能先去问老师请假？','可以问。我怕被拒绝以后更走不了，但也不想让你因为我一直提心吊胆。']
      ],
      choices:[
        choice('和对方离开学校，承担缺课的后果','我跟你走。这节课算我们缺的，回来自己讲，不找别人替我们答到。','好。要是来不及看完，我们也一起回，别让人一直找。',
          '门外的声音一下子变近了。我先觉得轻，走出第二条街又开始算还剩多少时间。两种感觉挤在一起，谁也没盖过去。',
          '你们赶在摘牌前到了放映厅。老人从梯子上下来，讲了那张海报最后一次补色的事。回校后，点名册上已经记下缺课，你们分别说明了去向，拿到了补学安排。',
          {art:3,freedom:2,mind:-2,energy:-2},'arts',3,{nerve:2},habit('把漏掉的课补回来','library',6,{energy:-.5,freedom:-.3},{mind:1},'接下来六回合，补学占用精力和自由时间。去图书馆复习能逐步补回这一课。')),
        choice('回教室上课，请对方带回见闻','我这次去上课。你如果去了，回来给我讲讲。我能借你笔记，可不能替你答到。','明白。你不用替我瞒着。铃响前我再想一会儿。',
          '坐下以后，我还是向窗外看了两次。留下来让我安心，也让我觉得自己错过了一种可能。我暂时说不清哪一种更重。',
          '你回到教室。{n}最终去了放映厅，回来时给你看一张折起来的票根。你摊开笔记，两个人各有一段对方没经历过的下午。',
          {mind:2,energy:1,freedom:-1,mood:-1},'science',1,{mind:1},habit('课本里夹着没去成的下午','school',5,{mind:.4,mood:-.3},{mind:1},'接下来五回合，按部就班的学习更稳，心里也会偶尔惦记那次错过。到学校练习时更容易接上课程。')),
        choice('一起向老师说明，申请另一种安排','先去问一声。不同意就上课，我们还可以请人留张照片。','那一起去。你说为什么想去，我把这张告示给老师看。',
          '我希望有一种办法，既能出去，也不用躲着回来。站到办公室门前，我又怕这样的希望会显得太幼稚。',
          '你们说明来意。老师没有准许临时离校，答应帮忙联系收拾放映厅的人，询问能否给学校留下一张旧海报。你们回去上课，申请纸还留在办公室。',
          {social:2,nerve:1,energy:-2,freedom:-.5},'team',2,{social:2},habit('等一张申请的回音','workshop',5,{social:.3,energy:-.3},{art:1},'接下来五回合，你会为联系和询问留一点精力。去手作坊时，会更留意怎样把旧物保存下来。'))
      ]
    };
  }
  function truantBack(g,n){
    const e=known(g,'truant',n);if(!e)return null;
    const texts=[
      '放映厅已经围上施工布。补学的笔记翻到最后一页，{n}把那天留下的票根摊在旁边。有一题抄过两遍，答案还是不对。',
      '你借出的笔记已经还回来，纸页边多了一个小小的折角。{n}带来那天画海报的老人讲过的话，有一处想再找人核实。',
      '申请有了回音。学校收到了两张旧海报，边上有一道没能补好的裂口。{n}等你一起拆开纸筒，办公室的人问谁愿意帮忙整理来历。'
    ][e.index];
    const opener=[
      '这道题我还是不会。那天我说能自己补，现在看来得找人教。',
      '这句好像是我记错了。你愿不愿意跟我再问一次？这次挑不用缺课的时候。',
      '这两张真的留下来了。我们说想要，现在是不是也该想想怎么放？'
    ][e.index];
    const thoughts=[
      '那天下午是真喜欢，眼前不会的题也是真的。我不想为了证明自己没选错，就装作一点也不吃力。',
      '听过对方说的那些事，我还是有点羡慕。可现在有了新的约法，我也想走进那段故事里。',
      '我本来只想赶上那一天，现在多了一件要继续做的事。答应留下的东西，比当时那张申请纸重一些。'
    ][e.index];
    const options=e.index===0?[
      choice('和对方找老师，把不会的题问明白','我们一起去问。那天想看海报，今天也得承认这题没会。','好。你问前半段，我问后半段，别只抄答案。','我终于不用把喜欢过的下午和眼前的困难分出一个真假。',
        '你们把不会的步骤圈出来。{n}没有再说“回去自己补就行”，拿着本子和你敲了办公室的门。',{mind:2,nerve:1,energy:-1},'science',3,{mind:2}),
      choice('各补各的课，保留那张票根','这周我先自己补。票根你留好，下次出门我们把时间说清。','行，我也找人把这题讲一遍。那张票我会夹起来。','我仍喜欢那一刻，可我也想把以后的时间拿回自己手里。',
        '{n}收起票根，你带走自己的本子。这次谁都没有把分开安排当作闹翻。',{freedom:2,mind:1,social:-.5},'self',1,{nerve:1}),
      choice('一起把那天的见闻写成记录','课要补，故事也别只剩一张票。我们把记得的写下来。','我记人说的话，你记那张画。有一处没听清就空着。','我希望做过的事能留下点什么，又知道写下来也不会让缺课记录消失。',
        '你们在记录末尾写下“课后补问”。票根夹进本子，没听清的地方留白，补学安排仍按原来的进度继续。',{art:2,meaning:1,energy:-1},'arts',2,{skill:1})
    ]:e.index===1?[
      choice('约好课后一起去核实','我也想亲自听一回。等放学，我们先问人还在不在。','好，这回先问时间。没见着就再约。','当时没有去，不等于以后都只能听别人讲。我开始期待自己问出的第一句话。',
        '你们托人问到下次能见面的时间。{n}在纸上写清地点，又让你检查了一遍日期。',{social:2,nerve:1,energy:-1},'team',3,{social:1}),
      choice('帮忙查资料，继续按自己的节奏','我先帮你查那句的来历。跑一趟的事，你想去就去。','行。我把记错的可能也写上，回来和你的资料对。','我不必因为羡慕，就把自己的安排都改成别人的。能够帮一点，也能够停在这里。',
        '你们分了工。{n}去核对口述，你从图书馆找来旧刊，合在一起时删掉了那句没有出处的话。',{mind:2,freedom:1},'science',2,{mind:1}),
      choice('说出自己也曾想去的遗憾','我那天其实也想去。听你讲的时候，有一点不甘心。','你当时没说，我不知道。下次想去哪儿，我们早点商量。','这句承认没有改变那天下午，可我终于不用装成完全不在意。',
        '{n}把票根推到你面前，让你仔细看上面的日期。你们开始商量一件还没错过的事。',{mood:2,social:1},'self',3,{social:1})
    ]:[
      choice('按约定一起整理海报','我们来写说明。是谁画的、什么时候补过，都先问清。','好。别把不知道的补成一个好听的故事。','原来申请得到回应以后，还会轮到我认真回应一次。',
        '你和{n}给海报垫上干净的纸，分头查找年份。裂口还留着，旁边多了一张写着来处的卡片。',{mind:1,skill:1,meaning:1,energy:-1},'craft',3,{skill:2}),
      choice('承认时间不够，找人接手','我这阵子排不开，不能答应了又不来。我们问问谁有时间。','我可以先做一点。你帮我把材料交清楚，再找人接。','说没空让我有些难为情，可交到愿意做的人手里，也比把纸筒一直放着好。',
        '你们列出已有材料和还缺的问题，交给愿意接手的同学。{n}把两个人已问过的名字写在纸边。',{freedom:2,social:1,meaning:-.5},'team',1,{social:1}),
      choice('做自己的临摹，请对方负责说明','我想临一小张，把那种画法学下来。原件的说明能请你先整理吗？','可以，临摹纸和原件分开放。我写完说明，也想看看你怎么画。','我开始知道自己舍不得的是什么。被允许看见以后，我还想亲手试一回。',
        '你在一张新的纸上起稿，{n}对着原件记笔触和署名。两张纸并排晾着，各有各的来历。',{art:2,skill:1,energy:-1},'arts',2,{mind:1})
    ];
    return {title:['那一课，还是要学会','后来也能走到的地方','申请纸后面的事'][e.index],setting:texts,thought:thoughts,
      lines:[['npc',opener],['stage','{n}把纸放平，等你说这次想怎么安排。']],
      questions:[
        ['你还会想起那个下午吗？',e.index===2?'会。没能当时出去，后来学校真的留下两张海报。收到纸筒的时候，我还不敢先拆。':'会。我记得海报被卷起来前的样子，也记得回来要面对的事。'],
        ['以后再遇到这种时候呢？','我可能还是会心动。至少先问清时间，再问你愿不愿意，别只想着立刻走。'],
        ['你希望我这次帮什么？',e.index===0?'一起把不会的步骤找出来。你也可以说自己想先补。':e.index===1?'帮我核对那句没记准的话。想一起去也告诉我。':'一起确认海报来历。你如果忙，我也需要早点知道。']
      ],choices:options};
  }
  const scenes={entry,entryBack,penalty,penaltyBack,truant,truantBack};
  function make(key,g,n){
    if(!g||!n||!Number.isInteger(n.id)||typeof n.name!=='string'||!Object.hasOwn(scenes,key))return null;
    return scenes[key](g,n);
  }
  globalThis.SchoolDays=Object.freeze({make});
})();

;
/* 成年初遇。思想只属于玩家，人物回答只承接现场、问话和共同经历。 */
(() => {
  'use strict';
  const jobs={
    science:{place:'观测站',object:'一册观测记录',task:'把两晚的读数抄进同一张表',fault:'两页纸上的时刻对不上',small:'先核对已经注明时刻的那一页',proof:'一张逐项注明来源的记录表',follow:'后来的那一页读数',skill:'mind',track:'science',careers:['观测站助理','观测记录员','临时数据整理员']},
    craft:{place:'修理铺',object:'一只走得忽快忽慢的座钟',task:'记录拆下来的零件和顺序',fault:'托盘里多出一枚垫圈',small:'先给已拆下的零件编号',proof:'一张带着油指印的零件图',follow:'第二只送来的钟',skill:'skill',track:'craft',careers:['钟表修复学徒','修理铺试岗员','共享工坊短工']},
    arts:{place:'插画社',object:'一本等着补画的校样',task:'把同一页上的两幅小画接起来',fault:'交来的文字比留好的位置多了一行',small:'先整理已经确认的线稿',proof:'一页留过三次修改痕迹的校样',follow:'新到的一页校样',skill:'art',track:'arts',careers:['插画社助理','试刊插画师','按件绘图员']},
    team:{place:'社区服务站',object:'一叠送餐需求卡',task:'核对哪户人家需要哪一份饭',fault:'两张卡写着同一个门牌，需求却不同',small:'先打包已经核实过的那几份',proof:'一张补上确认记录的送餐单',follow:'下周的送餐名单',skill:'social',track:'team',careers:['社区服务站办事员','街坊项目协调员','轮班服务员']},
    self:{place:'桥头寄卖铺',object:'一本压着收据的账册',task:'分清寄卖货和店里自己的货',fault:'一张纸签从货架上掉了下来，认不出属于哪一格',small:'先点清标签还在的那一排',proof:'一份核过来源的货架清单',follow:'新一批寄来的旧物',skill:'skill',track:'self',careers:['寄卖铺店员','试营摊主','集市临时摊员']}
  };
  const events=g=>g.firsts?.events||{};
  const past=(g,key)=>events(g)[key];
  const ordinal=(g,key)=>past(g,key)?.index;
  const choose=(label,say,reply,inner,result,effects,track,bond,npc,habit,extra={})=>({label,say,reply,inner,result,effects,track,bond,npc,...(habit?{habit}:{}),...extra});
  const habit=(title,venue,days,daily,bonus,text)=>({title,venue,days,daily,bonus,text});
  const profile=(g,record)=>Object.values(jobs).find(j=>j.careers.includes(record?.career))||jobs[g.leading?.[0]]||jobs.team;
  const publicJob=n=>n.job?.kind==='work'&&n.job.title?'平常做'+n.job.title+'的{n}今天帮着安排新人试岗。':'{n}今天帮着安排新人试岗。';
  function recollect(g,key){
    const e=past(g,key);if(!e)return '';
    const memories={
      penalty:['上回当众把话讲完，我手还在抖。那时只写错了一个数字，今天呢？','我又在等别人先走。小时候能等到下课，现在门口已经有人在催了。','那次请老师把同桌也叫来，一件事才算说清。今天找谁再看一眼呢？'],
      truant:['上回有人约我一起走，手里攥着那张旧海报的剪报。今天没响上课铃，我怎么还是这么慌？','上次我选了回教室，后来盯着别人的票根看了好久。这回要是也错过呢？','当年想看一张海报，我竟能想出好几种办法。现在倒连一句“好啊”都得在嘴里多转两遍。'],
      entry:['第一天上学，我把自己的名字写在别人那张纸的背面。','我想起第一张只放我自己书包的桌子。','小时候我总要先问好回家的路。']
    };
    return e.key?memories[key][e.index]:'我记得当时选了「'+e.label+'」。';
  }
  const workMemory=g=>recollect(g,'penalty')||recollect(g,'entry');
  const loveMemory=g=>recollect(g,'truant')||recollect(g,'entry');
  const adult=(g,n)=>!!n&&Number.isInteger(n.id)&&(g.age==null||g.age>=18)&&n.age>=18;
  function work(g,n){
    const j=profile(g),sk=j.skill;
    return {
      title:'工牌背后还空着',
      setting:'第一天到'+j.place+'，你把新工牌翻了两次，背面还没写紧急联系人。'+publicJob(n)+'桌上放着'+j.object+'，要你'+j.task+'。门口已经有人来催，你低头发现'+j.fault+'。',
      thought:workMemory(g)+'工牌又碰到桌沿了。我要是说不会，这个人下次排班还会写我的名字吗？可我要是点头，待会儿交出去的东西就要署我的名了。',
      lines:[['npc','看出哪儿不对了吗？'],['me','这里有一处接不上，我还没找到原因。'],['stage','{n}把手机扣在桌上，给你腾出半张桌面。'],['npc','我今天约了人，不能一直陪着。你先告诉我，想从哪一步做起。']],
      questions:[
        ['下班以后，没做完的也得带回家吗？','先把排班说清。临时加活要再商量，你也得告诉我哪一步还没完，不能两个人各猜各的。'],
        ['眼前这一处，最怕我做错什么？','怕你没确认就往下交。'+j.fault+'，接手的人要能看见这件事还悬着。'],
        ['如果试过才发现不适合呢？','那就来谈。今天给你写的是试岗安排，别怕问，也别一声不响地消失。']
      ],
      choices:[
        choose('从跟班做起，请对方带着核一遍','这处先别交。我想跟着你核一遍，明天让我自己来。','行。你记步骤，我做慢一点。看见哪里不明白，当场叫住我。','说完那句不会，纸上的字倒看清了。这么满的班表，今晚原来想做的事又得挪到哪天呢？','你拿笔记下对方停手检查的位置。第一班结束时，工牌背面添上了交接人的号码。你开始做'+j.careers[0]+'。',{money:2,[sk]:1,energy:-1},j.track,2,{social:1},habit('跟着班表起床','workshop',6,{money:.5,energy:-.4},{[sk]:1},'新班表占住了几段自由时间，收入按时进来。到手作坊练习时，你会拿当天的工作重新试一遍。'),{career:j.careers[0]}),
        choose('接下这次核查，约好交出前请人复看','这一处我想先自己查。交出去以前，请你留十分钟帮我复看。','十分钟可以。我在班表上给你留了位置，查不清就写查不清，别只交一个好看的结果。','我真的说出来了。现在只有十分钟能请人帮我，得先想好问什么。','你把还拿不准的地方圈出来，留下'+j.proof+'。对方按约复看，指出一处你漏掉的细节。接下来几班，你会以'+j.careers[1]+'的身份继续试做。',{nerve:2,[sk]:2,energy:-2},j.track,1,{mind:1},habit('回家以后还在推敲','library',5,{money:.3,energy:-.5},{mind:1},'试做的报酬少一些，回家后还要整理疑问。翻书核对时，你能把当天卡住的地方接起来。'),{career:j.careers[1]}),
        choose('先接短期班，把能做的范围说清','我现在能'+j.small+'。先排短期班，剩下的等我试过再谈。','好，我把能交给你的部分单列。明早别照别人那张表来，拿你自己的这一张。','原来那张表真的可以改。我刚才一直盯着笔尖，怕它把我的名字划掉。','你把能做的范围写进交接单，领到了短期排班。回家路上还有一点天光。你以'+j.careers[2]+'开始第一份工作，下一轮要不要留下仍由你决定。',{money:1,freedom:2,mood:1},'self',1,{nerve:1},habit('留一段未排满的时间','park',4,{money:.3,energy:-.3},{freedom:1},'短期排班带来较少的收入，也留下了能自己安排的空当。去公园时，这段空当会让你更能安顿自己的节奏。'),{career:j.careers[2]})
      ]
    };
  }
  function workBack(g,n){
    const p=past(g,'work');if(!p||p.actor!==n.id)return null;
    const j=profile(g,p),k=p.index,sk=j.skill,career=p.career||j.careers[k];
    const openings=[
      '你按那张跟班表做了几次，已经能提前把工具摆好。今天'+j.follow+'放在你的位置上，{n}却没有像以前那样站到旁边。',
      '你留下的'+j.proof+'被夹进了文件夹。今天'+j.follow+'也送过来，{n}先问你，还要不要保留交出前的那十分钟。',
      '上一段短期排班已经结束，桌上多了一张空白的续排表。你做完约好的部分，{n}没有替你填剩下的格子。'
    ];
    const reminders=[
      '你那天问过下班的事。我照着班表留了交接时间，看看够不够。',
      '你那天问哪一步最怕出错。后来别人照着你留的记号找到了那一处。',
      '你那天问不合适能不能谈。今天正好，把不好做的地方也说说。'
    ];
    return {
      title:'排班纸上的第二种笔迹',
      setting:'第 '+p.round+' 回合，你选择了「'+p.label+'」。这几天的工作登记写着'+career+'。'+openings[k],
      thought:['终于没人站在背后了。我怎么还想回头看看，那个人走远了没有？','我差点又一口答应了。昨晚洗完澡，头发还在滴水，我就站在门后看那张没有核完的纸。','这几个人我都快认熟了。我想留下来，又舍不得那些不用看钟的下午。'][k],
      lines:[['npc',Number.isInteger(p.topic)?reminders[p.topic]:'新的一轮怎么排，今天一起定。你这几天做到了哪些，自己最清楚。'],['me','我想先说说这几天真正花了多少时间。'],['npc','说吧。我也有一处想改，上次有一步交接是我讲漏了。']],
      questions:[
        ['这几天你最想让我改哪一点？','把还没确认的地方早一点告诉我。有一回我以为你已经做完，其实你还在等一句答复。'],
        ['原来你也会漏？','当然。只是我做得久，别人容易以为我说过的就全了。你把空的那一格指给我看，省得下个人再猜。'],
        ['我能先按现在的班次继续吗？','可以。我想知道的是你愿意接哪一段，再照着那一段安排人。']
      ],
      choices:[
        choose('接下一次独立交付，写清求助的时点','下一次让我自己交。中间要是卡住，我在最后一小时以前告诉你。','那就照你说的来。我把你的名字写上，求助的那一格也留着。','原来我的名字写在这里，占的地方这么小。旁边那一小格求助，我先留着。','你们在排班纸上各补了一行字。你开始独立负责一段工作，仍能在约定的时点找人复核。',{[sk]:2,nerve:1,energy:-1},j.track,2,{mind:1},habit('第一次自己交出去','workshop',5,{money:.5,energy:-.4},{[sk]:1},'你负责的那一段有了固定报酬，准备也占用一些精力。到手作坊时，手里的练习会接着工作中的难处。')),
        choose('重排交接，留住下班后的那段时间','我想把交接往前挪半小时。下班以后，我还有自己答应过的事。','可以，前半小时那段得换个人接。我去问，你把手上的顺序重新写一下。','我昨晚想了好长一段解释。结果只要把交接时间挪一挪，天亮着的时候我就能回家了。','交接提前了。你得更早收束手里的活，但离开时终于不用折回来找人。',{freedom:2,social:1,energy:-.5},'team',2,{social:2},habit('在约好的时刻收工','home',6,{money:.3,energy:.3},{family:1},'你照着约定收工，把余下的精力带回家。回到家里安排日常时，这段空余时间能够用来陪伴和照料。')),
        choose('再试一段，暂时不加新的任务','现在这一段我想再做熟一点。新任务先别算上我，下一次排班我们再谈。','好。你把什么时候再谈写下来，我就不每天追着问了。','慢一点也得自己开口。我把这张表折好，别把名字压皱了。','你保留眼下的职责，推迟了更重的安排。接下来的日子，你有时间把最容易做错的一处反复练熟。',{mood:1,skill:1,freedom:1},'self',1,{energy:1},habit('把已经接下的事做熟','library',4,{money:.3,energy:-.3},{mind:1},'你暂缓增加职责，维持眼下的收入和节奏。在图书馆整理方法时，熟悉的工作会变得更容易说清。'))
      ]
    };
  }
  function love(g,n){
    const busy=n.job?.kind==='work'?'从'+(n.job.site||'上班的地方')+'赶来，工作证还没收进包里':n.job?.kind==='student'?'带着一本借来的书，书里夹着当天的课表':'带了两只洗净的橘子，一只一直留在桌边';
    const known=n.met>1?'你们以前见过面，总还有别人在场。今天聚会散了，只剩你和{n}把杯子收回托盘。':'今天第一次认真聊到彼此的日常。聚会散了，只剩你和{n}把杯子收回托盘。';
    return {
      title:'还没说出口的下一次',
      setting:known+'{n}'+busy+'。桥边的车已经来过一班，对方把一只没收好的杯子重新摆正，还没有走。',
      thought:loveMemory(g)+'“好啊。”这么说是不是太随便了？换成“我也想”，又像排练了三天。其实我刚才收得那么慢，就是在等这句话。',
      lines:[['npc','刚才说到一半。你平常休息的时候，真会一直待在图书馆吗？'],['me','也不一定。有时是想去别处，走到那里就没再动。'],['npc','我有时也是。下个休息日，桥那边的小摊还开着。'],['stage','{n}停了一下，手指已经松开了背包带。'],['npc','我是想问，要不要只有我们两个再见一次。']],
      questions:[
        ['你说的见面，是约会吗？','是。我对你有好感，想再多认识一点。你还没想好，也可以直接告诉我。'],
        ['如果我的生活还很乱，会不会让你失望？','我也有排不好的日子。先见一次，看看两个人在一块是什么样子，别现在就替以后答应完。'],
        ['我有时会想一个人待着。','我会想找你，也会有自己的安排。你想安静的时候，说一声就好，我不太擅长猜。']
      ],
      choices:[
        choose('答应见面，把不确定也说出来','我想去。只是我会有点紧张，我们先散一会儿步，好吗？','好。就先走一段路，走累了再坐。我也不知道那家摊子还剩多少东西。','原来我只要答应一起走一段路。刚才我都想到明年了。','你们约好一次不赶时间的散步。{n}把地点重复了一遍，你把它写在当天那页的空白处。',{mood:2,social:2,nerve:1,energy:-1},'team',3,{social:1},habit('给下一次见面留时间','park',6,{mood:.4,energy:-.3},{social:1},'你开始给相见留出时间，也要分一点精力照顾新的关系。去公园时，说话和听话都多了一个具体的人。'),{flag:'date'}),
        choose('告诉对方，你也一直想再见一面','其实我一直在等一个只和你说话的机会。下一次，我来约你。','那我把这个休息日留给你。你选地方，不过别把自己安排得太累。','最后那个字是不是抖了一下？还好，我听清了。对方说，把那个休息日留给我。','你把一个具体的休息日留给了{n}。桥边下一班车到了，你们这才一起往站牌走。',{mood:2,nerve:2,social:1,energy:-1},'self',3,{nerve:1},habit('这一次由你开口','park',5,{mood:.5,energy:-.4},{nerve:1},'主动约见让你更敢表达，也带来需要兑现的时间安排。去公园时，你会练习把想说的那句话讲完整。'),{flag:'date'}),
        choose('认真回应好感，选择暂时独处','谢谢你这样问我。我喜欢和你说话，但眼下还不想开始恋爱，不想让你一直等。','我会有一点失落。还是谢谢你讲清楚，我也可以继续安排自己的日子。','我本来以为说完就会轻松。可我不想让人家整整一周都等我那句“也许吧”。','你们把剩下的杯子收好，没有再约那一天。{n}先去赶车，你沿着河边走了一小段，属于你的时间重新空了出来。',{freedom:3,meaning:1,mood:-1},'self',0,{nerve:1},habit('周末先留给自己','home',6,{energy:.4,mood:.3},{freedom:1},'你暂时没有新的约会安排，慢慢把时间用在自己愿意做的事上。在家里留一段独处，也能让生活更安定。'),{flag:'solo'})
      ]
    };
  }
  function loveBack(g,n){
    const p=past(g,'love');if(!p||p.actor!==n.id)return null;
    const paired=!!g.coupled&&g.family?.partner===n.id;
    if(!paired){
      const separate=p.index!==2;
      return {
        title:'各自那页的空白',
        setting:'第 '+p.round+' 回合，你选择了「'+p.label+'」。'+(separate?'后来，你们结束了那段相处。':'你没有答应那次约会。')+'今天借书时又遇见{n}，借阅台只有一支笔。对方把笔递过来，指尖停在桌沿外。',
        thought:(separate?'打个招呼，会不会让人误会我后悔了？可装作没看见，我又做不到。':'以前我怕再碰见的时候不知道说什么。现在只要伸手接住这支笔，说一句谢谢就好。'),
        lines:[['npc','你先写。我这本还要等人找一下。'],['me','谢谢。最近还好吗？'],['npc','有自己的忙法。上次的话我听明白了，你不用每次见面都替它解释。']],
        questions:[
          ['普通朋友的往来，你会觉得为难吗？','偶尔一起说话没关系。只是暂时别把每个休息日都约上，我想留些地方给自己。'],
          ['我可以先少联系一阵吗？','可以。下回在街上遇见，点个头就好。'],
          ['那天之后，你做了什么？','我把等着的那本书借来了。原想一下午看完，结果拖到今天，又要来问能不能续借。']
        ],
        choices:[
          choose('留一份边界清楚的朋友关系','偶尔遇见就聊一会儿，不把见面当成别的承诺。','嗯。你这本写完借阅号了吗？那支笔快没墨了。','能这样聊几句书也挺好。那支笔快没墨了，我们竟然都注意到了。','你把笔盖拧好，留在两个人之间。你们聊了几页书，各自去找想坐的地方。',{social:1,mood:1},'team',2,{social:1},habit('偶尔相见也能自在','library',4,{mood:.3},{social:1},'明确的边界让偶遇不再那么紧张。翻书时，也能留一点心力给普通朋友的问候。')),
          choose('保留礼貌，把生活各自往前排','我想先少联系一阵。今天见到你，还是很高兴。','好。你去忙，我也把今天的事做完。','这一次，我没再顺口说“以后约”。幸好对方也没追问。','你们点头道别。离开借阅台时，你终于没有回头去猜对方正在看什么。',{freedom:2,energy:1},'self',0,{energy:1},habit('让各自的节奏安静下来','home',4,{energy:.3},{freedom:1},'联系少了一些，你把注意力重新放回自己的起居。独自在家安排事情时，心里空出了余地。')),
          choose('聊一件眼前的小事，然后各自去忙','借阅号在这里，你刚才说那本书还没找着，要不要先问问靠窗那排？','我去问问。谢谢你，书找到就不耽误你了。','我只是知道书在哪儿。指完这条路，今天我就能安心去看自己的书了。','你们去书架前确认了位置。书找到了，各自的借阅单上添了不同的名字。',{mind:1,meaning:1},'science',1,{mind:1},habit('把相遇留在当下','library',3,{mood:.3},{mind:1},'你愿意处理眼前具体的小事。读书时，注意力逐渐回到真正想了解的内容。'))
        ]
      };
    }
    const loveTopic=[
      '你那天问是不是约会，我回答得很认真。所以今天才想把这件小事也讲清楚。',
      '那天我说不用替以后答应完，没说你得一直撑着。没空见面可以告诉我。',
      '你说过需要一个人待着。我愿意听你说，只是临时等不到人时，我不知道该不该继续等。'
    ];
    const initiated=p.index===1;
    return {
      title:'那杯已经不烫的茶',
      setting:'第一次约会之后，你们试着把彼此排进寻常的日子。'+(initiated?'这次是你主动约的时间。':'你们约好下班后再走一段路。')+'今天手里的事拖晚了，你赶到桥边时，{n}面前的茶已经不冒热气。对方把旁边的椅子往外挪了一点。',
      thought:'我都跑得岔气了，怎么还得先道歉？……可这杯茶都凉了。要是刚才等在这里的是我，我会不会已经走了？',
      lines:[['npc','我刚才想了两次，要不要先走。'],['me','对不起，最后那件事没收住。我没告诉你还要等多久。'],['npc',Number.isInteger(p.topic)?loveTopic[p.topic]:'忙的事情可以慢慢说。我想知道下次还遇见这样的事，自己能不能先回家。']],
      questions:[
        ['你今天最难受的是等久了，还是没收到消息？','没收到消息。我怕走开以后你来了，也不想每次都靠自己猜。'],
        ['我有时真不知道什么时候才能做完。','那就说还不知道。给我一个可以先走的消息，比报一个你自己也没把握的时间好。'],
        ['我们是不是把见面排得太满了？','也许。刚开始很想多见几次，挪掉自己的事以后，又容易把那一点不甘心带过来。']
      ],
      choices:[
        choose('先听完，约定迟到时怎样联系','下次我还不知道能不能赶到，就先告诉你。你可以照自己的时间走，不必等到我来。','好。如果我想多等一会儿，那是我的决定。我也照这条约定来。','原来等的时候最难熬的，是连要不要点第二杯茶都拿不准。我刚才还只顾着喘气。','你们把下一次见面留得松一些。茶已经凉了，{n}还是把自己的杯子往中间推了推，听你讲那件没收住的事。',{social:2,family:1,energy:-.5},'team',3,{social:2},habit('不让对方等一个没准的时刻','park',6,{mood:.4,energy:-.3},{social:1},'你开始提前说明时间变化，约会仍占用精力，临时猜测少了。公园里的相处也更容易接上彼此的话。')),
        choose('坦白自己顾不过来，减少几次见面','我很想见你，但照现在这样排，会把两边都弄得很赶。我们先少约几次，好吗？','我会想见你，也愿意试试。空下来的时间我自己安排，下次再好好碰面。','我真怕“少见两次”听起来像“少喜欢了一点”。我们翻到同一天，我才敢把手指挪开。','你们划掉两次赶得太紧的见面，留住一次能坐下吃完饭的时间。临走前，{n}问你回家要不要经过那条亮着灯的小路。',{energy:2,freedom:1,mood:-.5},'self',2,{energy:2},habit('给关系留出喘息的空当','home',6,{energy:.5,mood:.3},{freedom:1},'约会次数少了，彼此重新有了自己的时间。回到家里安排起居时，你不用总想着下一次赶路。')),
        choose('把今天的为难说清，请对方也讲一讲','我想先告诉你今天为什么拖住了，也想听你说等着的时候发生了什么。我们都说完，再决定以后怎么办。','可以。你先说，之后也让我把那半个小时讲完，别替我说只是等一会儿。','我还是觉得委屈。可我赶路的那半个小时，和对方坐在这里的半个小时，原来可以过得这么不一样。','桥边的人渐渐散了。你们各说完自己的那一段，暂时没有把所有安排都定好，只约定下一次还会接着谈。',{nerve:1,meaning:1,energy:-1},'science',2,{nerve:1},habit('还没说完的话留着再谈','library',4,{mood:.3,energy:-.3},{mind:1},'你开始整理哪些是事实，哪些是自己当时的猜测。翻书或写下想法时，能给下次谈话留出更清楚的表达。'))
      ]
    };
  }
  const writers={work,workBack,love,loveBack};
  function make(key,g,n){
    if(!writers[key]||!adult(g,n))return null;
    if((key==='love'||key==='loveBack')&&(n.kin||n.playerKin))return null;
    if(key==='love'&&n.spouse!=null&&n.spouse!==-1)return null;
    return writers[key](g,n);
  }
  globalThis.FirstAdult=Object.freeze({make});
})();

;
/* 心里那句话。内心、听见的话、不可更改的经历分别保存。 */
(()=>{
'use strict';
const keys={11:'entry',16:'entryBack',29:'penalty',38:'penaltyBack',61:'truant',68:'truantBack',100:'work',105:'workBack',110:'love',114:'loveBack'};
const spec={
 entry:['第一天上学','school','school','同学','s01',16],
 penalty:['第一次被老师罚','school','school','老师','first-penalty',38],
 truant:['第一次想逃课','school','school','老同学','first-truant',68],
 work:['第一份工作','work','workshop','带班同事','a01',105],
 love:['第一次心动','love','park','相约的人','a02',114]
};
const mains=Object.keys(spec);
const stops=Object.keys(keys).map(Number);
function init(g,after){g.firstAfter=after;g.firsts={events:{},habits:[],receipts:[]};g.words=[]}
const current=(g,id)=>g.world.byId.get(id);
function candidate(g,key){
 const book=Folio.active(g),prior=book?Folio.select(g,key):null;
 if(prior)return prior;
 let list=g.world.npcs.filter(p=>!p.kin&&!p.playerKin);
 if(book&&key!=='truant')list=list.filter(n=>!Object.values(g.roles).includes(n.id));
 if(key==='entry'){
   return list.filter(n=>n.age>=5&&n.age<=12).sort((a,b)=>Math.abs(a.age-g.age)-Math.abs(b.age-g.age)||a.id-b.id)[0];
 }
 if(key==='truant'){
   const first=current(g,g.firsts.events.entry?.actor);
   if(first&&first.age<20)return first;
   return list.filter(n=>n.age>=12&&n.age<18).sort((a,b)=>b.met-a.met||Math.abs(a.age-g.age)-Math.abs(b.age-g.age)||a.id-b.id)[0];
 }
 if(key==='penalty'||key==='work'){
   const score=n=>key==='penalty'?(n.job.code==='teacher'?40:n.job.teacher?25:0)+Math.min(n.met,3)*2-Math.abs(n.age-35)/20:
     (n.job.onDuty?4:0)+(n.job.sector===({craft:'craft',team:'care',science:'utility',arts:'culture',self:'service'})[g.leading[0]]?10:0)+(n.age>=30?2:0)+Math.min(3,n.met);
   return list.filter(n=>n.job.kind==='work'&&n.age>=24&&n.age<55&&n.id!==g.firsts.events.penalty?.actor).sort((a,b)=>score(b)-score(a)||a.id-b.id)[0];
 }
 if(key==='love'){
   const score=n=>Math.min(6,n.met)*.7+n.bond*.06-Math.abs(n.age-g.age)*2+((n.id*41+g.seed)%199)*.01;
   return list.filter(n=>Lineages.eligible(g,n)&&(!book?Math.abs(n.age-g.age)<=12:n.actualAge<=g.age+4.8&&n.actualAge>=18)&&n.id!==g.firsts.events.penalty?.actor&&n.id!==g.firsts.events.work?.actor).sort((a,b)=>score(b)-score(a)||a.id-b.id)[0];
 }
}
function format(x,name){
 if(typeof x==='string')return x.replaceAll('{n}',name);
 if(Array.isArray(x))return x.map(v=>format(v,name));
 if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).map(([k,v])=>[k,format(v,name)]));
 return x;
}
function scene(g){
 const r=g.round,key=keys[r];if(!key||r<=g.firstAfter||!g.world.dynamic)return null;
 const main=key.replace('Back',''),later=key!==main,prev=g.firsts.events[main];
 const n=later?current(g,prev?.actor):candidate(g,key);
 if(!n||later&&!prev)return null;
 const author=main==='work'||main==='love'?FirstAdult:SchoolDays;
 const book=author.make(key,g,n);if(!book)return null;
 const data=format(book,n.name);
 if(later){
   const rows=g.firsts.receipts.filter(v=>v.key===main&&v.visited);
   const old=g.firsts.habits.find(v=>v.key===main);
   if(!Folio.active(g)&&old&&rows.length)data.thought+=' 这几回合，我去过 '+rows.length+' 次'+Places.name(old.venue,old.start)+'。有几次出门前，又想起了那天。';
   if(main==='penalty'&&!Folio.active(g)){
     const exchange=g.history[prev.round-1]?.games.find(h=>h.first?.key==='penalty')?.first.dialogue;
     const words=(exchange||[]).filter(row=>row[2]!=='story').map(row=>row[0]).join(' ');
     const note=/下课|私下|单独/.test(words)?'上回你提到私下说话。这回想留到课后，还是现在就谈？':
       /听见|听清|听到/.test(words)?'上回你问到我听见了什么。我后来想，我站在讲台上，也有听不清的时候。':
       /页码|第.{0,4}页|翻页/.test(words)?'上次你说到页码。从那以后，我布置作业时，会把数字也写在黑板上。':
       /对不起|抱歉/.test(words)?'上回你跟我道歉。这回我也想先听完，再看是谁该说对不起。':'';
     if(note)data.lines.push(['npc',note]);
   }
 }
 const [name,kind,place,role,id,next]=spec[main];
 const venue=key==='loveBack'&&(!g.coupled||g.family.partner!==n.id)?'library':place;
 const choices=data.choices.map((c,j)=>[c.label,c.result,j,{...c.effects},c.track,c.flag]);
 const number=later?'first-'+key:id;
 const caption=later?name+' · 后来':name;
 const roleName=main==='penalty'&&!n.job.teacher?'代课老师':main==='love'&&later?(g.family.partner===n.id&&g.coupled?'约会对象':'旧相识'):role;
 return {first:{key,main,later,caption,next:later?null:next,data},title:data.title,kind,venue,role:roleName,id:number,lead:n.id,
    text:data.setting,civic:true,choices,at:later?undefined:r,source:caption};
}
function heard(g,t){
 const data=g.scene?.page||g.scene?.first?.data;
 if(!data||!Array.isArray(t)||t.length>6)throw Error('这段对话不能在这里发生');
 const used=new Set(),out=[];
 for(const row of t){
   if(Number.isInteger(row)&&row>=0&&row<data.questions.length&&!used.has(row)){
     used.add(row);out.push(row);continue;
   }
   if(g.scene.page||g.scene.first?.key!=='penalty'||!Array.isArray(row)||row.length!==4||out.filter(Array.isArray).length>=3)throw Error('对话条目无效');
   const [q,a,source,intent]=row;
   if(!['intent','local','ondevice','fallback'].includes(source)||!['question','help','explain','repair','refuse','other'].includes(intent))throw Error('对话种类无效');
   for(const [i,text] of [q,a].entries())if(typeof text!=='string'||!text.trim()||text.length>(i?152:100)||/[<>\u0000-\u001f\u007f]/u.test(text))throw Error('请用一句简短的话，避免特殊符号');
   out.push(row.slice());
 }
 return out;
}
function talk(g,row){if(!Number.isInteger(row))throw Error('请选择场景中的一句话');g.words=heard(g,g.words.concat([row]));return transcript(g).at(-1)}
function transcript(g){
 return g.words.map(x=>Number.isInteger(x)?[...(g.scene.page||g.scene.first.data).questions[x],'story','']:x.slice());
}
const names={mind:'学识',skill:'手艺',health:'体魄',energy:'精力',social:'人缘',nerve:'勇气'};
const round=x=>Math.round(x*10)/10;
function accept(g,s,h){
 const {key,main,next,data}=s.first,n=current(g,s.lead),c=data.choices[h.index];
 const dialogue=transcript(g),topic=g.words.find(Number.isInteger)??null;
 const ev={key,actor:n.id,round:g.round,name:n.name,index:h.index,label:c.label,title:s.title,topic,career:c.career||null};
 g.firsts.events[key]=ev;g.follow.add(n.id);
 const prior=n.bond-(h.bonds[0]||0),interest=dialogue.length?1:0;
 n.bond=Math.min(100,Math.max(-100,prior+c.bond+interest));
 h.bonds[0]=round(n.bond-prior);if(n.lastMeeting?.round===g.round)n.lastMeeting.bond=h.bonds[0];
 const updates=[];
 for(const [k,v] of Object.entries(c.npc||{})){
  const start=n.stats[k];if(!Number.isFinite(start)||!Number.isFinite(v))continue;
  n.stats[k]=Math.max(0,Math.min(100,start+v));const change=round(n.stats[k]-start);
  if(change)updates.push(names[k]+' '+(change>0?'+':'')+change);
 }
 n.signal='我记得你说过「'+c.say+'」';
 // NPC 的记录只收录当事人实际听见的台词，不写入玩家的心理活动。
 g.record(n,'player',h.title,'你说「'+c.say+'」'+n.name+'说「'+c.reply+'」',-1);
 h.first={...ev,caption:s.first.caption,setting:data.setting,thought:data.thought,lines:data.lines,dialogue,say:c.say,reply:c.reply,inner:c.inner};
 h.response=n.name+'说「'+c.reply+'」';
 h.effectText=[updates.length?n.name+'的'+updates.join('，')+'。':'',interest?'你在决定前听了对方的回答，关系变化里包含额外的 1 点。':''].filter(Boolean).join('');
 if(c.habit){
   const begun=g.round+1,through=g.round+c.habit.days;
   const item={...c.habit,start:begun,through,key,paired:(key==='love'&&c.flag==='date')||(key==='loveBack'&&g.coupled&&g.family.partner===n.id),actor:n.id,choice:h.label,origin:g.round};
   if(s.first.later){
     const prior=g.firsts.habits.find(a=>a.key===main&&a.through>=begun);
     if(prior)prior.through=g.round;
   }
   g.firsts.habits.push(item);h.first.habit={...item};
 }
 if(c.career)g.firsts.career=c.career;
 if(key==='loveBack'&&g.coupled&&g.family.partner===n.id){
    const f=g.family,prior=f.bond;
    f.bond=Math.min(100,f.bond+[3,2,3][h.index]);f.agreements++;
    h.effectText+='你们多了一次约定，亲密度增加 '+round(f.bond-prior)+'。';
 }
 h.nextHint=next?'第 '+next+' 回合，留意'+n.name+'的后续。':'这次相见留在了你们两个人的手记里。';
 h.important=true;
}
function active(g){
 return g.firsts.habits.filter(a=>g.round>=a.start&&g.round<=a.through&&(!a.paired||g.coupled&&g.family.partner===a.actor));
}
function finish(g){
 const receipts=[];
 for(const a of active(g)){
   const visited=g.pending.some(h=>h.venue===a.venue&&(!h.page||!g.side));
   const delta=g.adjust(a.daily||{}),extra=visited?g.adjust(a.bonus||{}):{};
   const item={title:a.title,origin:a.origin,round:g.round,key:a.key,venue:a.venue,visited,delta,extra};
   g.firsts.receipts.push(item);receipts.push(item);
 }
 return receipts;
}
// 一次活动会在下一天留下一个只有本人能看见的细节。同一段安排只写一次。
const smallThings={
 entry:['我把筷子盒碰得响了一下。原来午饭时间有人等，走廊也可以这么短。','我刚翻开一本书，才发现手指还夹在上一页。坐在那边的同学今天吃了什么呢？','公园也有一只蓝水桶。我差点喊出那个刚学会的名字。'],
 penalty:['又轮到我发言了。第一个字很轻，可第二句我没再排练。','那道拿不准的题，我在纸边写了三行。最后添上的一行是“请看看这里”。','刚才听见两个人争一只球。我等他们各说了一遍，才知道球是从哪边滚过来的。'],
 truant:['借来的笔记夹着一点橡皮屑。那堂课讲到这一行时，我们正好走到放映厅门口吧。','今天抄到同一页，我忽然明白，为什么那天我们两个都想借对方的眼睛用一下。','手作坊墙上挂着一把软刷。要是真能拿到那张海报，也许得先把上面的灰扫干净。'],
 work:['练习到一半，我的手停下来等人提醒。原来带班的人不在身边时，我已经知道下一步了。','我在书背面的小卡片上记下一个问题。明天那十分钟，先从它问起。','我看着公园里那个人把一盘棋下完了。要是接了整班，我大概只来得及看一眼开局。'],
 workBack:['以前总怕多问一句。今天轮到我交东西，倒盼着有人再问我一次，怎么做的。','原来这个点回家，进门时还能听见锅里的水刚开。','那一页我再翻开，忽然一眼就看到了上回漏掉的那一处。'],
 love:['刚才路过公园，我把那条小路走了一遍。两个人并排的话，过桥时得靠近一点。','我数了数长椅。下次要是聊累了，我们可以坐在第三张，那里看得见桥。','泡茶时我只拿了一个杯子。坐了一会儿，又给自己续了一回水。']
};
function glimpse(g,day=g.history.at(-1)){
 if(!day?.echoes?.length)return '';
 for(const e of day.echoes){
  if(!e.visited||!smallThings[e.key]||g.firsts.receipts.some(x=>x.key===e.key&&x.visited&&x.round<e.round))continue;
  return smallThings[e.key][g.firsts.events[e.key].index];
 }
 return '';
}
function revisit(g){
 const e=g.firsts.events;
 const table={
  42:['entry',['我还记得第一天，两个人的名字正好写在同一张纸的两面。','我记得第一天，书包放好了，还是忍不住朝旁边看了一眼。','我想起刚入学的早上。先把回去的路看清，我才敢在教室里坐下。']],
  70:['penalty',['那次我抢着开口，手里的半块橡皮都捏热了。','有些话得等教室里的人走光，我才说得出来。','小时候，我也请人先听同桌把话说完。']],
  98:['truant',null],125:['work',null],140:['love',null],200:['work',null],295:['entry',null],300:['love',null]};
 const route=table[g.round];if(!route||!e[route[0]])return '';
 const event=e[route[0]];
 if(route[1])return route[1][event.index];
 if(g.round===200)return '今天脱下工作服，倒想起了第一天。那会儿，我还在心里一遍遍念着「'+event.label+'」。';
 if(g.round===295)return '纸页一翻，我竟还记得'+event.name+'那天的神情。第一次走进校门，我选了「'+event.label+'」。';
 if(g.round===300)return '想到'+event.name+'，我记得的竟是那天开口之前，自己吸的那一口气。';
 return '以前我也这样犹豫过。那次，我选了「'+event.label+'」。这一次呢？';
}
globalThis.Firsts={init,scene,keys,spec,stops,mains,heard,talk,transcript,accept,active,finish,revisit,glimpse};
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
  const diff=(p,prior)=>Object.fromEntries(Object.keys(stats).filter(k=>p[k]!==prior[k]).map(k=>[k,tenth(p[k]-prior[k])]));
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
        const together=g.commands.length<=g.legacyUntil?g.flags.includes('date'):g.coupled;
        if(together){tick('social',1);tick('energy',-1)}
        else if(g.flags.includes('solo')||g.flags.includes('date'))tick('energy',1);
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
  const modes={child:'童年',practice:'独处',thread:'相识',story:'生活',game:'邀约',visit:'回访'};
  const milestones=[100,110,125,140,200,300];
  const blank=()=>({venue:null,mode:'map',rule:null,scene:null,choices:[],cast:[],focus:null,text:'',outlook:null});
  const cost=(ls)=>ls.reduce((s,h)=>s+h.effort,0);
  const unique=(ls)=>new Set(ls).size===ls.length;
  const availableId=(g,id)=>g.world.byId.has(id)?id:null;
  function annual(g){
    const newDay=Firsts.scene(g);if(newDay)return newDay;
    const special=milestones.includes(g.round)||ADULT.some(s=>s.after===g.round&&g.flags.includes(s.need));
    let story=Letters.get(g)||Letters.town(g)||Dispatch.get(g)||(!special&&g.world.dynamic&&g.world.classicRound!==g.round&&globalThis.Arcs?.get(g))||offers(g)[0];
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
    if(s.first)return actor(w,s.lead,role);
    if(!g.legacy){
      // 在小镇上认识的同龄人有机会在工作后的聚会中再次相遇。
      if(s.id==='a02'){
        const score=n=>Math.min(6,n.met)*.62+n.bond*.06-Math.abs(n.age-g.age)*2+mix(g.seed,r,'date'+n.id)*3;
        const n=w.npcs.filter(n=>n.age>=18&&!n.kin&&(!w.dynamic||Lineages.eligible(g,n))).sort((a,b)=>score(b)-score(a)||a.id-b.id)[0];
        if(n)return actor(w,n.id,n.met?'旧相识':'聚会上的朋友');
        if(w.dynamic)return null;
      }
      if(g.coupled&&(s.kind==='love'&&!s.letter||s.need==='date'||s.id==='a03'||s.id==='a04')){
        return actor(w,g.family.partner,g.family.status==='married'?'爱人':'恋人');
      }
    }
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
    let focus=s.need&&s.need!=='solo'&&(s.need!=='date'||g.legacy)?g.anchors[s.need]:null;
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
      // 版号跟着这一生走。回溯到尚未做过选择的时候也不能偷偷换掉第一章。
      this.edition=options.edition??(options.bookAfter>0?8:10);
      this.history=[];this.pending=[];this.flags=[];this.seen=new Set();this.stats=initStats();
      this.tracks=Object.fromEntries(Object.keys(tracks).map(k=>[k,0]));
      this.affinity={...this.tracks};this.serial={};this.partner=null;this.anchors={};
      this.habits={};this.child=[];this.threadLog={};this.contacts={};this.memories={};
      this.commands=[];this.badges=[];this.world=Society.create(count,this.seed,{...options,serial:!(options.bookAfter>0)});
      this.legacyUntil=options.legacyUntil||0;this.classicUntil=options.classicUntil||0;
      Firsts.init(this,options.firstAfter??0);Folio.init(this,options.bookAfter??0);
      this.archive=new Map();this.demography=[];this.follow=new Set();
      this.journal=[];this.decisions={family:0,market:0};
      Market.init(this);Family.init(this);
      this.snapshots=[];Town.start(this);this.snapshots=[Chronicle.capture(this.world)];this.prepare();
    }
    record(n,kind,title,text,otherId=null){
      if(!n)return;
      const e={r:Math.min(this.round,300),kind,title,text,otherId};
      (n.diary??=[]).push(e);return e;
    }
    baby(parents,name,age=0){return Town.birth(this,parents,name,age)}
    get legacy(){return this.commands.length<this.legacyUntil}
    get coupled(){return ['dating','engaged','married'].includes(this.family?.status)&&this.world.byId.has(this.family.partner)}
    adjust(change){
      if(!Object.entries(change).every(([k,v])=>Object.hasOwn(stats,k)&&Number.isFinite(v)))throw Error('无效指标');
      const d=apply(this.stats,change);
      applyDelta(this,d);return d;
    }
    note(area,title,text){
      const row={area,title,text,r:this.round,part:Math.min(this.part,this.total),age:this.age};
      this.journal.push(row);return row;
    }
    decide(area,key){
      const system=area==='family'?Family:area==='market'?Market:null;
      if(!system||typeof key!=='string'||key.length>120||this.legacy||this.done||this.round<100)throw Error('现在不能做这件事');
      if(this.decisions[area]===this.round)throw Error('这件事本轮已安排过了');
      const cursor=this.commands.length,start={...this.stats},at=this.address();
      const {title,text}=system.act(this,key);
      if(this.world.dynamic)Town.decision(this,area,key);
      if(!Folio.active(this)&&area==='family'&&key==='separate'&&this.story?.first?.key==='loveBack'&&!this.pending.some(h=>h.first?.key==='loveBack')){
        const refresh=Firsts.scene(this);
        if(refresh){
          // 同一回合先谈分开时，更新尚未发生的约会。已谈过的内容由玩家自己决定是否重读。
          if(this.scene?.first?.key==='loveBack'){at[0]=refresh.venue;at.length=5}
          this.story=refresh;
        }
      }
      const row=this.note(area,title,text);
      row.cursor=cursor;row.key=key;
      row.delta=diff(this.stats,start);
      this.commands.push(['@',area,key,this.round,this.part]);
      this.decisions[area]=this.round;
      // 关系、能力及可支用金额可能改变。刷新正在看的场景，不能保留过时的邀约。
      if(area==='family'&&this.scene?.page){
        const old=this.scene;
        const raw=old.first?Firsts.scene(this)||old:this.side||old;
        const fresh=Folio.make(this,raw);
        if(fresh.page.lead!==old.page.lead||fresh.venue!==old.venue||JSON.stringify(fresh.page.questions)!==JSON.stringify(old.page.questions))at.length=5;
        this.story=fresh;at[0]=fresh.venue;
      }
      if(this.mode!=='map'){
        try{this.restore(at)}catch(e){if(this.required)throw e;this.map()}
      }
      return row;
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
    get required(){return !!this.story&&!this.done&&this.part===1&&(!!this.story.page||this.round<=10||milestones.includes(this.round)||!!this.story?.first&&!this.story.first.later)}
    get used(){return this.pending.filter(h=>!h.page||!this.side).map(h=>h.venue)}
    get openBook(){return !!this.scene?.page}
    get available(){return this.done?[]:this.required?[this.story.venue]:Places.keys.filter(v=>!this.used.includes(v))}
    get keepsake(){return this.edition>=9?Rabbit.keepsake(this):Childhood.keepsake(this.child)}
    get stageNote(){return slots[this.part-1]}
    get training(){return this.mode==='game'?this.scene.training:null}
    get payStat(){return this.rule==='split'&&this.round<100?'freedom':this.rule==='auction'&&this.round<100?'skill':returns[this.rule]}
    setPlan(plan){
      if(this.done)throw Error('已经到达终章');
      Pace.verify(plan,this.total,this.pending,this.budget);this.plan=plan.slice();
    }
    setEffort(v){const a=this.plan.slice();a[this.part-1]=v;this.setPlan(a)}
    prepare(){
      Town.start(this);
      this.words=[];Object.assign(this,blank());
      if(this.done){this.plan=[];this.story=null;this.mail=null;this.side=null;return}
      if(this.part===1){
        this.budget=Pace.budget(this.round,this.stats.energy);
        this.plan=Array(this.total).fill(1);
        this.story=this.round<=10?{...Childhood.scene(this.round,this.child,{mother:this.world.byId.get(0).job,father:this.world.byId.get(1).job}),venue:'home'}:annual(this);
        this.side=null;
        if(Folio.active(this)){
          const old=this.story;
          this.story=Folio.make(this,old);
          if(this.total>1&&!old.first&&old.id!==this.story.id)this.side=old;
        }
        this.mail=this.round>10?post(this):null;
      }else if(this.side)this.story=this.side;
      if(this.required)this.visit(this.story.venue,this.round<=10?'child':'story');
    }
    map(){
      if(this.done||this.required)throw Error('先完成眼前这件事');
      this.words=[];Object.assign(this,blank());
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
       }else if(mode==='visit'){
        s=Visits.offer(this,+String(id).split('-')[1]);if(!s||s.venue!==v)throw Error('暂时不能拜访');cs=s.choices;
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
      if(s.page)cast=s.actors;else if(mode!=='practice'&&mode!=='game'){
        const lead=meet(this,s);
        if(lead)cast=[lead];
      }
      if(mode==='game'&&s.kind==='school')cast=cast.map(n=>({...n,role:'同学'}));
      const lead=cast[0],who=lead?(lead.kin?lead.role:lead.name):s.role||'身边的朋友';
      if(!this.legacy&&!s.arc&&!s.visit&&!s.first&&!s.page)({s,cs}=Continuity.weave(this,s,cs,lead));
      if(this.world.dynamic&&s.id==='a02'&&!lead){
        s={...s,text:'小聚散场，眼下还没有合适的相约对象。往后遇到想多认识的人，仍可以在「家里的事」里请朋友介绍。'};
        cs=[['把这个周末留给自己','你收起最后一把椅子，踏着街灯慢慢回家。',2,{mood:1,freedom:1},'self','solo']];
      }
      const choices=cs.map(c=>{
        const copy=Object.assign(c.slice(),c);
        copy[0]=c[0].replaceAll('{n}',who);copy[1]=c[1].replaceAll('{n}',who);
        return copy;
      });
      if(this.scene?.id!==s.id)this.words=[];
      Object.assign(this,{venue:v,mode,rule,scene:s,cast,choices,focus,text:s.text.replaceAll('{n}',who)});
      const via=focus==null?null:this.introducer(focus);
      if(via)this.text=via.name+'把你介绍给了'+this.world.byId.get(focus).name+'。'+this.text;
      this.outlook=mode==='game'?outlook(this):null;
      return this;
    }
    blocked(c){
      if(!this.legacy&&['own','away'].includes(c[5])&&c[3].money<0&&this.stats.money< -c[3].money){
        return '需要 '+(-c[3].money)+' 份积蓄。可以先到钱庄周转。';
      }
      return '';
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
        if(!this.legacy&&k==='money'&&['own','rent','away'].includes(c[5]))continue;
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
      const row=[this.venue,this.mode,this.scene?.id??null,this.focus,this.plan.slice()];
      if(this.words.length)row.push(Firsts.heard(this,this.words));
      return row;
    }
    restore(place){
      if(!Array.isArray(place)||![5,6].includes(place.length))throw Error('行程格式不符');
      const [v,mode,id,focus,plan]=place;
      if(mode==='map'){
        if(v!==null||id!==null||focus!==null)throw Error('地点无效');
        this.map();
      }else{
        if(typeof id!=='string')throw Error('场景格式无效');
        this.visit(v,mode,id,focus);
      }
      this.words=place.length===6?Firsts.heard(this,place[5]):[];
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
      const blocked=this.blocked(this.choices[index]);if(blocked)throw Error(blocked);
      this.setEffort(effort);
      const r=this.round,part=this.part,total=this.total,s=this.scene,c=this.choices[index],actors=this.cast;
      const {mode,venue,rule,focus,training}=this,game=mode==='game';
      const [label,result,action,base,track,flag]=c;
      const before=this.address(),cursor=this.commands.length;
      const works=game&&['commons','volunteer'].includes(rule)?[...new Set(actors.map(n=>n.group))].map(group=>{
         const p=this.world.groups[group].project;return {group,name:p.name,cycle:p.cycle,prior:p.playerContribution};
      }):[];
      const greetings=!game&&actors.length?Society.greet(this.world,actors.filter(n=>!n.guest).map(n=>n.id),{round:r,bond:mode==='thread'?2:1}):[];
      if(!game)actors.forEach((a,i)=>{if(a.guest)greetings.splice(i,0,{bond:0})});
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
      if(this.world.dynamic&&s.civic&&s.join!=null&&index===0&&actors[0])h.nextHint='在「相识的人」里可以再看看这段交情。';
      if(!this.legacy&&flag==='rent'&&impact.delta.money!==base.money)h.result+=' 手头的钱不够一次付清，房东同意分期，剩下的从后续定期开销里付。';
      if(s.dispatch)Dispatch.accept(this,s,h);
      if(this.world.dynamic){
        if(s.arc)Arcs.accept(this,s,h);
        if(s.visit)Visits.accept(this,s,h);
        if(s.first)Firsts.accept(this,s,h);else if(!s.page)Town.contact(this,s,h,step);
      }
      if(s.civic&&s.join!=null&&index===0&&actors[0])h.introduced=Bonds.introduce(this.world,actors[0].id,s.join,r);
      if(s.page)Folio.accept(this,s,h);
      this.commands.push([...before,index]);
      if(flag){this.flags.push(flag);this.anchors[flag]=actors[0]?.id??null;Family.observe(this);if(this.world.dynamic&&s.id==='a02')Lineages.sync(this)}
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
      if(this.world.round!==r||unused<0||!unique(games.filter(h=>!h.page||!this.side).map(h=>h.venue)))throw Error('本回合记录不完整');
      const rest=apply(this.stats,background(this,{},unused));
      applyDelta(this,rest);
      const echoes=Firsts.finish(this),lasting=merge(...echoes.flatMap(row=>[row.delta,row.extra]));
      const before={...this.stats};
      Market.finish(this);Family.finish(this);
      if(this.world.dynamic)Town.finish(this);
      const entries=this.journal.filter(h=>h.r===r);
      const accounts=merge(...entries.map(e=>e.delta||{}),diff(this.stats,before));
      const first=games[0],ref=games.find(h=>h.mode==='story')||first;
      const snapshot=Chronicle.capture(this.world),prev=this.snapshots.at(-1);
      const rates=snapshot.lifetimeActions.map((v,i)=>(v-prev.lifetimeActions[i])/(snapshot.updates-prev.updates));
      const daily={...ref,games,unused,r,budget:this.budget,important:games.some(h=>h.important)||!!entries.length,rest,accounts,entries,echoes,lasting,
        stats:{...this.stats},rates,delta:merge(...games.map(h=>h.delta),rest,accounts,lasting)};
      if(this.story?.arc&&!games.some(h=>h.id===this.story.id))daily.deferred=this.story.id;
      this.history.push(daily);this.pending=[];this.snapshots.push(snapshot);this.prepare();
    }
    auto(policy='mix'){
      if(this.done)throw Error('已写完这一生');
      const r=this.round,p=this.part,roll=key=>mix(this.seed,r,p+'-'+key);
      if(this.mode==='map'){
        const venues=this.available,venue=venues[Math.floor(roll('place')*venues.length)];
        if(p===2&&this.side?.arc&&policy!=='solo')this.visit(this.side.venue,'story');
        else if(p===1&&policy!=='solo'&&(policy!=='social'||this.story.letter||this.story.at||this.story.need))this.visit(this.story.venue,'story');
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
        if(this.blocked(c))return -Infinity;
        const value=d=>Object.entries(d).reduce((sum,[k,v])=>sum+v*(1.08-this.stats[k]/100),0);
        const projected=this.mode==='game'?this.preview(i).reduce((v,row)=>v+value(row.delta)*row.p,0):value(this.impact(c).delta);
        return projected+((preferred>=0&&preferred===c[2])||c[4]===policy?8:0)+roll('choice'+i)*.65;
      });
      const i=scores.indexOf(Math.max(...scores));
      return this.play(i,Math.max(this.effort,Math.min(this.maxEffort,this.stats.energy>=55&&this.mode==='practice'?2:1)));
    }
    serialize(){
      return {version:10,edition:this.edition,bookAfter:this.bookAfter,firstAfter:this.firstAfter,classicUntil:this.classicUntil,legacyUntil:this.legacyUntil,influence:this.world.influence,seed:this.seed,count:this.count,name:this.name,
        path:JSON.parse(JSON.stringify(this.commands)),at:this.done?null:this.address()};
    }
    rewind(r,part=1){
      const h=(this.history[r-1]?.games||(r===this.round?this.pending:[]))[part-1];
      if(!h)throw Error('没有这次经历');
      const d=this.serialize();d.path.length=h.cursor;d.at=h.before;d.legacyUntil=Math.min(d.path.length,d.legacyUntil);d.classicUntil=Math.min(d.path.length,d.classicUntil);
      return Life.load(d);
    }
    rewindDecision(cursor){
      const h=this.journal.find(j=>Number.isInteger(cursor)&&j.cursor===cursor);
      if(!h)throw Error('没有这项决定');
      const d=this.serialize();d.path.length=cursor;d.classicUntil=Math.min(cursor,d.classicUntil);
      return Life.replay(d);
    }
    static load(d){
      const g=Life.replay(d);
      if(g.done){if(d.at!==null)throw Error('终章存档不符')}else g.restore(d.at);
      return g;
    }
    static replay(d){
      const fail=()=>{throw Error('版本或存档格式不符')};
      if(!d||![4,5,6,7,8,9,10].includes(d.version)||typeof d.influence!=='boolean'||!Number.isInteger(d.seed)||d.seed<0||d.seed>4294967295||
        ![30,300,1200,3000].includes(d.count)||!Array.isArray(d.path)||d.path.length>1400||
        typeof d.name!=='string'||d.name.length>24||!d.name.trim())fail();
      const legacyUntil=d.version===4?d.path.length:d.legacyUntil;
      if(!Number.isInteger(legacyUntil)||legacyUntil<0||legacyUntil>Math.min(900,d.path.length))fail();
      const classicUntil=d.version>=6?d.classicUntil:d.path.length;
      if(!Number.isInteger(classicUntil)||classicUntil<legacyUntil||classicUntil>d.path.length)fail();
      const firstAfter=d.version<7?300:d.firstAfter;
      if(!Number.isInteger(firstAfter)||firstAfter<0||firstAfter>300)fail();
      const notStarted=d.path.length===0&&d.at?.[2]==='b1'&&!d.at?.[5]?.length;
      const untouched=d.version<8&&notStarted;
      // 保存格式与故事版本各自验证。已开始的旧人生继续原剧本。
      if(d.version===9&&![8,9].includes(d.edition)||d.version===10&&![8,9,10].includes(d.edition))fail();
      const edition=d.version===10?d.edition:d.version===9?(notStarted&&d.edition===9?10:d.edition):notStarted?10:8;
      const bookAfter=d.version<8?(untouched?0:300):d.bookAfter;
      if(!Number.isInteger(bookAfter)||bookAfter<0||bookAfter>300)fail();
      if(edition>=9&&bookAfter!==0)fail();
      const g=new Life(d.seed,d.count,d.name,{influence:d.influence,legacyUntil,classicUntil,firstAfter,bookAfter,edition});
      for(const row of d.path){
        if(g.done)fail();
        if(row===0){g.endDay();continue}
        if(Array.isArray(row)&&row[0]==='@'){
          if(row.length!==5||row[3]!==g.round||row[4]!==g.part)fail();
          g.decide(row[1],row[2]);Town.start(g);continue;
        }
        if(!Array.isArray(row)||![6,7].includes(row.length)||typeof row[2]!=='string'||row.length===7&&d.version<7)fail();
        g.restore(row.slice(0,-1));g.play(row.at(-1));
      }
      if(d.version<7)g.firstAfter=Math.min(300,g.round);
      if(d.version<8&&!untouched)g.bookAfter=Math.min(300,g.round);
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
       s.arc?({work:'lamp',school:'bridge',home:'tin',care:'market'})[s.arc.key]:s.visit?(s.venue==='home'?'tin':'market'):s.thread==='home-study'?'tin':s.civic?([15,18,24,31,267].includes(r)?'market':r===52?'lamp':r===208?'tin':'bridge'):'';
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

/* 同一户人的两本簿子。页面只展示快照，点击二次确认后才交给 Life 结算。 */
(()=>{
'use strict';
function create({get,modal,link,attr,I,face,avatar,escapeHtml:esc,buttons,primary,secondary,changes,refresh,rewind,showPerson}){
  const areas={family:'家里的事',market:'小镇钱庄'};
  let page='stock',quoteIndex=0,request=null;
  const icon=kind=>I(kind==='family'?'family':'money',18);
  function strip(){
    const g=get(),r=g.round;
    if(r===1)return link('census',I('town',16)+'细水长流 <span>看看小镇的三百回合</span>'+I('right',14),'demo','lampIntro');
    if(r<100)return r===99?link('lantern',I('family',16)+'家事与钱庄 <span>成家、育儿与小镇投资</span>'+I('right',14),'','lampIntro'):'';
    const f=g.family,m=g.market,closed=g.done;
    const status={single:'一个人生活',dating:'恋爱中',engaged:'准备婚礼',married:'已成家',absent:'旧时光',separated:'重新出发'};
    const fs=r<=110&&!f.initialChoice?'第 110 回合相遇':f.pendingChild?'等宝宝到来':f.children.some(c=>!c.named)?'为宝宝取名':f.children.some(c=>c.event)?'孩子有话想说':f.children.length?'孩子的近况':status[f.status];
    const notes=g.journal.filter(h=>h.r>=r-1&&h.cursor===undefined),latest=notes.at(-1);
    const tile=(k,t,info)=>`<button ${attr('ledgerOpen',k)} class="ledgerTile ${k}">${icon(k)}<span><b>${t}</b><small>${esc(info)}</small></span>${I(!closed&&g.decisions[k]===r?'check':'right',15)}</button>`;
    return `<div class="ledgerBar">${tile('family','家里的事',fs)}${tile('market','投资与借款','积蓄 '+g.stats.money+(m.loans.some(l=>l.balance>0)?' · 有借据':''))}
    ${latest&&!closed?link('ledgerJournal','<span>新消息</span><b>'+esc(latest.title)+'</b>'+I('right',15),'all','ledgerBell'):''}</div>`;
  }
  function intro(){
    const g=get();
    modal('青溪篇 · 家事与钱庄',`<div class="lampHero backdrop dusk"><strong>一家人，一条街</strong><small>细水长流 · 青溪镇</small></div>
    <div class="lampSteps"><p><b>第 100 回合 · 钱庄开门</b>拿到工牌的那天，小镇钱庄也开门了。每家公司都能找到主事的街坊。看完近况，可以买卖股票、存钱，或向认识的人借钱。</p>
    <p><b>第 110 回合 · 再见一面</b>小聚之后，打开「家里的事」。一起过几个寻常日子，谈谈要不要结婚、怎样迎接和抚养孩子。想独自生活也可以。</p>
    <p><b>一路留下的痕迹</b>成年后每回合可以各办一件家事和钱庄业务，不占外出的一站。手记里能翻看往来，也能回到决定之前。快进会替你安排日常，把婚事和交易留给你。</p></div>
    ${buttons(secondary('close','回到游戏')+(g.round<100?primary('skip','选择快进进度'):primary('ledgerOpen','翻开家书','family'))) }`);
  }
  const values=(rows=[])=>rows.length?`<dl class="bookNumbers">${rows.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')}</dl>`:'';
  function person(id,k){
    const n=get().world.byId.get(id);
    if(!n)return '';
    return `<button ${attr('ledgerPerson',id)} class="ledgerPerson">${face(avatar(n),40)}<span><b>${esc(n.name)}</b>　${Math.floor(n.age)} 岁${k==='family'?' · 关系 '+n.bond.toFixed(1):''}<small>${esc(n.job.title)} · 第 ${n.group+1} 街坊</small></span>${I('right',16)}</button>`;
  }
  const tabs=(items,active,cmd)=>`<div class="bookTabs">${items.map(([value,title])=>`<button ${attr(cmd,value)} aria-pressed="${active===value}">${esc(title)}</button>`).join('')}</div>`;
  function rowActions(rows=[],k){
    const g=get();
    if(g.done||g.decisions[k]===g.round)return '';
    return `<div class="bookActions ${k}">${rows.map(a=>`<button ${attr('ledgerAsk',esc(a.key))} data-area="${k}" ${a.disabled?'disabled':''}><span><b>${esc(a.label)}</b>${a.detail?'<small>'+esc(a.detail)+'</small>':''}${a.disabled?'<em>'+esc(a.disabled)+'</em>':''}</span>${a.disabled?'':I('right',16)}</button>`).join('')}</div>`;
  }
  function hint(k){
    const g=get();
    if(g.done)return '这一生已经写完。可以翻看账目，或从手记里回到当时。';
    if(g.decisions[k]===g.round)return '这回合已经办过了。下一回合可以再来。';
    return '每轮可办一次，不占外出行程。';
  }
  function footer(k){
    return buttons(secondary('ledgerJournal',I('book',16)+(k==='market'?'往来账':'家庭手记'),k)+primary('close','回到游戏'));
  }
  function priority(a){return ['propose','childPlan','weddingSmall','weddingTown','prepareBaby'].includes(a.key)?-1:a.key==='separate'?2:0}
  function childCards(v){
    if(!v.children.length)return '';
    return v.children.map(c=>`<section class="childBook"><h3>${face(c.age<1?0:c.age<5?1:c.age<12?4:c.age<20?7:c.age<45?12:c.age<60?17:21,42)}<span>${esc(c.name)} · ${c.age} 岁<small>${c.age<1?'刚来到家里':c.age<4?'牙牙学语':'喜欢'+esc(c.interest)} · ${c.independent?'已独立生活':'住在家里'}</small></span></h3>
    ${values([['亲近',Math.round(c.closeness)],['学识',Math.round(c.learning)],['自主',Math.round(c.autonomy)]])}
    ${c.npcId!=null?link('person','居民 '+c.npcId+' · 看看家谱和经历'+I('right',16),c.npcId):''}
    ${rowActions(v.actions.filter(a=>a.key.includes(':'+c.id)),'family')}</section>`).join('')+'<small>孩子随你一起长大，有自己的居民编号。18 岁后会自己作决定。</small>';
  }
  function family(){
    const g=get(),v=Family.view(g),f=g.family;
    modal('家里的事',`<section class="bookPage"><div class="lampHero backdrop dusk"><small>${esc(v.subtitle||'第 '+Math.min(300,g.round)+' 回合')}</small><strong>${esc(v.title)}</strong></div>
      ${g.coupled?person(f.partner,'family'):''}<p>${esc(v.ending||v.body||'')}</p>${values(v.metrics)}
      <div class="bookRule">${I('time',15)}${hint('family')}</div>
      ${childCards(v)}${rowActions(v.actions.filter(a=>!a.key.includes(':')).sort((a,b)=>priority(a)-priority(b)),'family')}${footer('family')}</section>`);
  }
  // 买入与卖出只认当前报价。折线按该股的历史最高、最低标示，首日只画一个点。
  function chart(series){
    if(!series?.length||series.length===1)return '';
    const n=series.length,lo=Math.min(...series),hi=Math.max(...series),flat=lo===hi,last=series[n-1];
    const p=series.map((v,i)=>[n===1?148:8+i*280/(n-1),flat?36:64-(v-lo)*56/(hi-lo)]);
    const path=p.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' L');
    const [x,y]=p[n-1],dir=last>=series[0]?'#26735d':'#b45c49';
    return `<div class="sharePlot"><div><b>每股 ${last}</b><small>近 ${n} 次报价 · 最低 ${lo} / 最高 ${hi}</small></div><svg viewBox="0 0 296 76" role="img" aria-label="首次报价 ${series[0]}，当前 ${last}">
      <path d="M8,8H288 M8,36H288 M8,64H288" stroke="#e1e9de" stroke-dasharray="3 3" />
      <path d="M${path} L${x},70 L${p[0][0]},70Z" fill="${dir}" opacity=".075"/>
      <path d="M${path}" stroke="${dir}" fill="none" stroke-width="2" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="3.4" fill="${dir}"/></svg></div>`;
  }
  function market(){
    const g=get(),v=Market.view(g),list=v.sections.filter(z=>z.kind===page);
    const selection=page==='stock'?list.slice(quoteIndex,quoteIndex+1):list;
    const options=[['stock','股票'],['deposit','储蓄'],['loan','借还款'],['account','总账']];
    const summary=[['可用积蓄',g.stats.money],['股票市值',v.portfolio],['尚欠',v.debt],['净资产',v.net]];
    const account=page==='account'?`<p>${esc(v.body||'')}</p>${values(v.metrics)}<small>净资产计入可用积蓄、持股市值、存款和待取款，再减去欠款。按此刻报价计算。</small>`:'';
    modal('小镇钱庄',`<section class="bookPage bankPage">
      ${values(summary)}${tabs(options,page,'bankTab')}
      ${page==='stock'?tabs(list.map((a,i)=>[String(i),a.title]),String(quoteIndex),'bankStock'):''}
      ${account}
      <div class="bookRule">${I('time',15)}${hint('market')}</div>
      ${selection.map(s=>`<article class="bankSheet"><h3>${esc(s.title)}</h3>${s.subtitle&&s.kind!=='stock'?'<small>'+esc(s.subtitle)+'</small>':''}
        ${chart(s.series)}${person(s.personId,'market')}<p>${esc(s.body||'')}</p>${values(s.metrics)}
        ${rowActions(s.actions,'market')}
        ${s.news?.length?'<details><summary>股社大事记 · '+s.news.length+' 条</summary>'+s.news.slice().reverse().map(n=>'<p><b>第 '+n.r+' 回合</b>　'+esc(n.text)+'</p>').join('')+'</details>':''}</article>`).join('')}
      ${footer('market')}</section>`);
  }
  function entries(rows,canRewind=false){
    return `<div class="familyNotes">${rows.map(h=>`<article><small>${h.area==='market'?'钱庄':'家里'} · 第 ${h.r} 回合 · ${Math.floor(h.age+1e-6)} 岁</small>
    <h3>${esc(h.title)}</h3><p>${esc(h.text)}</p>${h.delta?'<div class="mods">'+changes(h.delta)+'</div>':''}
    ${canRewind&&Number.isInteger(h.cursor)?link('ledgerBack',I('undo',15)+'回到此事之前',h.cursor):''}</article>`).join('')}</div>`;
  }
  function journal(area='all'){
    const rows=get().journal.filter(e=>area==='all'||e.area===area).reverse();
    modal('家书与账本',tabs([['all','全部'],['family','家庭手记'],['market','往来账']],area,'ledgerJournal')+
     (rows.length?entries(rows,true):'<p class="hint">家里的事和钱庄往来会记在这里。</p>')+buttons(primary('close','合上手记')));
  }
  function open(area){
    if(get().round<100)return intro();
    return area==='family'?family():market();
  }
  function ask(key){
    const g=get(),area=document.querySelector('[data-do="ledgerAsk"]')?.dataset.area;
    const familyAction=area==='family',v=familyAction?Family.view(g):Market.view(g);
    const section=familyAction?v:v.sections.find(s=>s.actions?.some(a=>a.key===key));
    const a=section?.actions?.find(a=>a.key===key);
    if(!a||a.disabled)return;
    request={area,key,g,cursor:g.commands.length};
    modal(esc(a.label),`<div class="bookPage confirmBook"><p>${esc(section.title)} · 可用积蓄 ${g.stats.money}</p>
    <div class="inset"><p>${esc(a.detail||a.label)}</p></div>
    <small>确认后，会用掉本轮的${familyAction?'家庭决定':'钱庄操作'}。仍可在手记中回到此前。</small>
    ${buttons(secondary('ledgerReturn','再想想',area)+primary('ledgerCommit','确定'))}</div>`);
  }
  function commit(){
    const g=get(),req=request;request=null;
    if(!req||req.g!==g||req.cursor!==g.commands.length)return;
    const {area,key}=req;
    let row;
    try{row=g.decide(area,key)}catch(e){modal('这件事还办不成',`<p>${esc(e.message)}</p>${buttons(primary('ledgerOpen','返回',area))}`);return}
    refresh();
    modal(esc(row.title),`<div class="bookPage confirmBook"><p>${esc(row.text)}</p><div class="mods">${changes(row.delta)}</div>
    <small>第 ${g.round} 回合 · 剩余积蓄 ${g.stats.money} · 已记入家书与账本</small>
    ${buttons(secondary('ledgerReturn','再看'+areas[area],area)+primary('close','继续生活'))}</div>`);
  }
  function ending(){
    const g=get(),v=Market.view(g),f=Family.view(g);
    return `<div class="bookEnd"><div><h2>${I('family')}家里的灯</h2><h3>${esc(f.title)}</h3><p>${esc(f.ending||f.body)}</p>
    ${link('ledgerOpen','翻开家庭手记'+I('right',15),'family')}</div><div><h2>${I('money')}最后一页账</h2>
    ${values([['积蓄',g.stats.money],['股票市值',v.portfolio],['存款',v.depositValue],['待取',v.reserve],['尚欠',v.debt],['净资产',v.net]])}
    ${link('ledgerOpen','查看持仓与借据'+I('right',15),'market')}</div></div>`;
  }
  return {strip,ending,entries,handlers:{
    lantern:intro,ledgerOpen(k){page='stock';quoteIndex=0;open(k)},ledgerReturn:open,ledgerJournal:journal,
    bankCompany(id){page='stock';quoteIndex=Math.max(0,get().market.stocks.findIndex(s=>s.directorId===+id));market()},
    bankTab(k){page=k;market()},bankStock(i){quoteIndex=+i;market()},ledgerAsk:ask,ledgerCommit:commit,
    ledgerPerson(id){showPerson(+id)},
    ledgerBack(v){const j=get().journal.find(row=>row.cursor===+v);if(j)modal('回到第 '+j.r+' 回合',`<p>回到「${esc(j.title)}」发生前。此后的生活、交易和居民的经历都会回退。</p>${buttons(secondary('export','先导出存档')+primary('ledgerRewind','确认回去',v))}`)},
    ledgerRewind(v){rewind(get().rewindDecision(+v))}
  }};
}
globalThis.Household={create};
})();

;
/* 两种数据共用同一个读数器。示例只含模拟的聚合数据与一户虚构家庭。 */
(()=>{
'use strict';
const sample={"seed":20261224,"routes":[{"name":"王景岚","round":84,"chosen":"请对方说说最舍不得放下什么","job":"自行车修理师","first":108},{"name":"王景岚","round":84,"chosen":"陪着把做过的事整理成作品集","job":"社区报编辑","first":108}],"runs":9,"span":[597,693],"family":[{"id":979,"name":"郑听晚","text":"长辈 · 开局居民 · 95 岁 · 退休鱼塘养殖员 · 2 个子女 · 净资产 176.91 份"},{"id":1355,"name":"张秋墨","text":"子女 · 第 78 回合出生 · 71 岁 · 退休水暖工 · 3 个子女 · 净资产 75.78 份"},{"id":1517,"name":"魏予晴","text":"孙辈 · 第 154 回合出生 · 47 岁 · 环卫工人 · 1 个子女 · 净资产 26.06 份"}],"rows":[{"r":0,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":237,"senior":407,"employedBorn":0,"pairs":259,"links":923,"three":345,"parents":546,"married":518,"marriages":0,"q":[34.4,39.74,49.95,59.45,65.23],"bins":[0,0,0,602,598,0,0],"mean":49.79,"gini":0.1312,"adultGini":0.132,"adultMedian":49.88,"top":13.58,"owners":153,"investors":0,"borrowers":0,"loans":0,"repaid":0,"migrants":0},{"r":1,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":230,"senior":416,"employedBorn":0,"pairs":290,"links":923,"three":345,"parents":546,"married":580,"marriages":31,"q":[34.62,40.12,50.38,59.89,65.66],"bins":[0,0,0,588,612,0,0],"mean":50.09,"gini":0.1304,"adultGini":0.1306,"adultMedian":50.46,"top":13.56,"owners":216,"investors":103,"borrowers":11,"loans":11,"repaid":0,"migrants":0},{"r":2,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":222,"senior":425,"employedBorn":0,"pairs":306,"links":923,"three":345,"parents":546,"married":612,"marriages":47,"q":[35,40.6,50.65,60.11,65.89],"bins":[0,0,0,577,623,0,0],"mean":50.4,"gini":0.1303,"adultGini":0.1301,"adultMedian":50.98,"top":13.56,"owners":281,"investors":212,"borrowers":12,"loans":12,"repaid":0,"migrants":0},{"r":3,"pop":1209,"births":9,"exits":0,"grown":0,"second":0,"under18":222,"senior":432,"employedBorn":0,"pairs":321,"links":941,"three":351,"parents":552,"married":642,"marriages":62,"q":[35.1,40.54,50.74,60.33,66.39],"bins":[0,9,0,573,627,0,0],"mean":50.35,"gini":0.1371,"adultGini":0.1301,"adultMedian":51.43,"top":13.68,"owners":347,"investors":328,"borrowers":18,"loans":18,"repaid":0,"migrants":0},{"r":4,"pop":1216,"births":16,"exits":0,"grown":0,"second":0,"under18":223,"senior":437,"employedBorn":0,"pairs":331,"links":955,"three":358,"parents":559,"married":662,"marriages":72,"q":[34.92,40.62,50.88,60.82,66.67],"bins":[0,16,0,564,634,2,0],"mean":50.37,"gini":0.1423,"adultGini":0.13,"adultMedian":51.59,"top":13.81,"owners":398,"investors":435,"borrowers":20,"loans":20,"repaid":0,"migrants":0},{"r":5,"pop":1223,"births":23,"exits":0,"grown":0,"second":0,"under18":221,"senior":448,"employedBorn":0,"pairs":339,"links":969,"three":368,"parents":569,"married":678,"marriages":80,"q":[34.93,40.89,51.06,61.06,66.87],"bins":[0,23,0,557,639,4,0],"mean":50.39,"gini":0.1473,"adultGini":0.1299,"adultMedian":51.95,"top":13.95,"owners":408,"investors":459,"borrowers":20,"loans":20,"repaid":0,"migrants":0},{"r":6,"pop":1229,"births":29,"exits":0,"grown":0,"second":0,"under18":219,"senior":454,"employedBorn":0,"pairs":341,"links":981,"three":378,"parents":579,"married":682,"marriages":82,"q":[34.98,41.12,51.32,61.21,67.19],"bins":[0,29,0,550,643,7,0],"mean":50.42,"gini":0.1517,"adultGini":0.1303,"adultMedian":52.16,"top":13.99,"owners":412,"investors":495,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":7,"pop":1237,"births":37,"exits":0,"grown":0,"second":0,"under18":222,"senior":461,"employedBorn":0,"pairs":344,"links":997,"three":392,"parents":593,"married":688,"marriages":85,"q":[34.76,41.35,51.23,61.9,67.23],"bins":[0,37,0,540,647,13,0],"mean":50.38,"gini":0.1577,"adultGini":0.1305,"adultMedian":52.54,"top":14.14,"owners":421,"investors":528,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":8,"pop":1241,"births":41,"exits":0,"grown":0,"second":0,"under18":216,"senior":472,"employedBorn":0,"pairs":349,"links":1005,"three":398,"parents":599,"married":698,"marriages":90,"q":[34.57,41.53,51.62,62.04,67.76],"bins":[0,41,1,526,656,17,0],"mean":50.55,"gini":0.1608,"adultGini":0.1305,"adultMedian":53.13,"top":14.27,"owners":431,"investors":572,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":9,"pop":1243,"births":47,"exits":4,"grown":0,"second":0,"under18":211,"senior":475,"employedBorn":0,"pairs":351,"links":1001,"three":400,"parents":604,"married":702,"marriages":92,"q":[34.22,41.8,51.97,62.34,68.55],"bins":[0,47,1,522,643,30,0],"mean":50.84,"gini":0.1661,"adultGini":0.1311,"adultMedian":53.99,"top":14.43,"owners":435,"investors":588,"borrowers":20,"loans":23,"repaid":3,"migrants":0},{"r":10,"pop":1238,"births":51,"exits":13,"grown":0,"second":0,"under18":210,"senior":474,"employedBorn":0,"pairs":354,"links":985,"three":394,"parents":603,"married":708,"marriages":95,"q":[33.98,41.98,52.29,62.76,69.5],"bins":[0,51,0,509,627,50,1],"mean":51.23,"gini":0.1725,"adultGini":0.1351,"adultMedian":54.59,"top":14.67,"owners":438,"investors":609,"borrowers":19,"loans":23,"repaid":4,"migrants":0},{"r":11,"pop":1237,"births":51,"exits":14,"grown":0,"second":0,"under18":208,"senior":476,"employedBorn":0,"pairs":359,"links":983,"three":393,"parents":602,"married":718,"marriages":100,"q":[34.07,42.12,52.39,62.94,69.63],"bins":[0,51,0,502,629,54,1],"mean":51.4,"gini":0.1728,"adultGini":0.1354,"adultMedian":54.9,"top":14.69,"owners":441,"investors":631,"borrowers":17,"loans":24,"repaid":7,"migrants":0},{"r":12,"pop":1240,"births":56,"exits":16,"grown":0,"second":0,"under18":210,"senior":477,"employedBorn":0,"pairs":359,"links":986,"three":397,"parents":607,"married":718,"marriages":100,"q":[33.8,42,52.52,62.89,69.83],"bins":[0,56,1,494,634,54,1],"mean":51.24,"gini":0.1759,"adultGini":0.1348,"adultMedian":55.01,"top":14.71,"owners":449,"investors":648,"borrowers":16,"loans":24,"repaid":8,"migrants":0},{"r":13,"pop":1236,"births":56,"exits":20,"grown":0,"second":0,"under18":208,"senior":476,"employedBorn":0,"pairs":360,"links":977,"three":392,"parents":604,"married":720,"marriages":101,"q":[33.89,42.11,52.72,63.21,70.22],"bins":[0,56,1,486,631,60,2],"mean":51.49,"gini":0.177,"adultGini":0.1358,"adultMedian":55.27,"top":14.83,"owners":459,"investors":657,"borrowers":17,"loans":25,"repaid":8,"migrants":0},{"r":14,"pop":1234,"births":56,"exits":22,"grown":0,"second":0,"under18":206,"senior":475,"employedBorn":0,"pairs":362,"links":973,"three":390,"parents":602,"married":724,"marriages":103,"q":[34.04,42.13,53.06,63.44,70.42],"bins":[0,56,1,482,629,64,2],"mean":51.7,"gini":0.1777,"adultGini":0.1364,"adultMedian":55.57,"top":14.89,"owners":461,"investors":663,"borrowers":16,"loans":26,"repaid":10,"migrants":0},{"r":15,"pop":1231,"births":56,"exits":25,"grown":0,"second":0,"under18":203,"senior":474,"employedBorn":0,"pairs":363,"links":969,"three":390,"parents":600,"married":726,"marriages":104,"q":[34.01,42.24,53.33,63.66,70.77],"bins":[0,56,1,473,630,68,3],"mean":51.88,"gini":0.1786,"adultGini":0.1373,"adultMedian":55.71,"top":15,"owners":463,"investors":674,"borrowers":16,"loans":27,"repaid":11,"migrants":0},{"r":16,"pop":1231,"births":59,"exits":28,"grown":0,"second":0,"under18":205,"senior":474,"employedBorn":0,"pairs":364,"links":971,"three":389,"parents":599,"married":728,"marriages":105,"q":[33.78,42.3,53.55,63.82,71.17],"bins":[0,59,1,463,636,69,3],"mean":51.95,"gini":0.1812,"adultGini":0.1376,"adultMedian":55.8,"top":15.07,"owners":462,"investors":678,"borrowers":16,"loans":27,"repaid":11,"migrants":0},{"r":17,"pop":1226,"births":59,"exits":33,"grown":0,"second":0,"under18":203,"senior":471,"employedBorn":0,"pairs":365,"links":959,"three":380,"parents":594,"married":730,"marriages":106,"q":[33.75,42.62,53.73,64.39,71.62],"bins":[0,59,1,456,629,77,4],"mean":52.24,"gini":0.182,"adultGini":0.1382,"adultMedian":56.03,"top":15.07,"owners":461,"investors":683,"borrowers":15,"loans":28,"repaid":13,"migrants":0},{"r":18,"pop":1225,"births":63,"exits":38,"grown":0,"second":0,"under18":204,"senior":468,"employedBorn":0,"pairs":365,"links":956,"three":378,"parents":596,"married":730,"marriages":106,"q":[33.51,42.74,53.88,64.49,72.57],"bins":[0,63,1,441,632,84,4],"mean":52.35,"gini":0.1859,"adultGini":0.1391,"adultMedian":56.22,"top":15.2,"owners":462,"investors":692,"borrowers":13,"loans":28,"repaid":15,"migrants":0},{"r":19,"pop":1227,"births":66,"exits":39,"grown":0,"second":0,"under18":205,"senior":469,"employedBorn":0,"pairs":365,"links":962,"three":383,"parents":601,"married":730,"marriages":106,"q":[33.5,42.77,54.08,64.68,72.88],"bins":[0,66,1,435,634,87,4],"mean":52.42,"gini":0.1882,"adultGini":0.1391,"adultMedian":56.57,"top":15.22,"owners":464,"investors":699,"borrowers":14,"loans":29,"repaid":15,"migrants":0},{"r":20,"pop":1229,"births":68,"exits":39,"grown":0,"second":0,"under18":203,"senior":472,"employedBorn":0,"pairs":365,"links":966,"three":387,"parents":605,"married":730,"marriages":106,"q":[32.68,42.62,53.68,64.49,72.38],"bins":[0,68,1,440,636,80,4],"mean":52.02,"gini":0.1893,"adultGini":0.1392,"adultMedian":56.27,"top":15.2,"owners":465,"investors":720,"borrowers":14,"loans":29,"repaid":15,"migrants":0},{"r":21,"pop":1232,"births":71,"exits":39,"grown":0,"second":0,"under18":204,"senior":474,"employedBorn":0,"pairs":367,"links":972,"three":391,"parents":609,"married":734,"marriages":108,"q":[32.47,42.6,53.72,64.58,72.28],"bins":[0,71,0,444,629,84,4],"mean":51.92,"gini":0.1915,"adultGini":0.1395,"adultMedian":56.3,"top":15.32,"owners":475,"investors":725,"borrowers":17,"loans":33,"repaid":16,"migrants":0},{"r":22,"pop":1234,"births":73,"exits":39,"grown":0,"second":0,"under18":206,"senior":475,"employedBorn":0,"pairs":369,"links":976,"three":395,"parents":613,"married":738,"marriages":110,"q":[32.4,42.79,54,64.97,72.83],"bins":[0,73,0,438,628,91,4],"mean":52.12,"gini":0.1931,"adultGini":0.1396,"adultMedian":56.65,"top":15.33,"owners":479,"investors":728,"borrowers":17,"loans":34,"repaid":17,"migrants":0},{"r":23,"pop":1232,"births":73,"exits":41,"grown":0,"second":0,"under18":203,"senior":476,"employedBorn":0,"pairs":371,"links":974,"three":393,"parents":611,"married":742,"marriages":112,"q":[32.53,42.74,54.16,64.96,73.14],"bins":[0,73,0,436,628,90,5],"mean":52.22,"gini":0.1942,"adultGini":0.1409,"adultMedian":56.76,"top":15.44,"owners":482,"investors":736,"borrowers":20,"loans":37,"repaid":17,"migrants":0},{"r":24,"pop":1235,"births":77,"exits":42,"grown":0,"second":0,"under18":204,"senior":477,"employedBorn":0,"pairs":373,"links":980,"three":395,"parents":614,"married":746,"marriages":114,"q":[32.1,42.78,54.18,64.99,73.4],"bins":[0,77,0,434,625,93,6],"mean":52.19,"gini":0.1975,"adultGini":0.1415,"adultMedian":56.86,"top":15.5,"owners":486,"investors":737,"borrowers":21,"loans":39,"repaid":18,"migrants":0},{"r":25,"pop":1231,"births":77,"exits":46,"grown":0,"second":0,"under18":200,"senior":475,"employedBorn":0,"pairs":373,"links":977,"three":393,"parents":612,"married":746,"marriages":114,"q":[32.19,42.94,54.54,65.63,74.25],"bins":[0,77,0,422,620,106,6],"mean":52.65,"gini":0.1985,"adultGini":0.1422,"adultMedian":57.44,"top":15.59,"owners":490,"investors":738,"borrowers":24,"loans":42,"repaid":18,"migrants":0},{"r":26,"pop":1229,"births":78,"exits":49,"grown":0,"second":0,"under18":198,"senior":476,"employedBorn":0,"pairs":373,"links":973,"three":391,"parents":611,"married":746,"marriages":114,"q":[32.12,42.96,54.74,65.68,74.7],"bins":[0,78,0,415,621,108,7],"mean":52.75,"gini":0.2002,"adultGini":0.1436,"adultMedian":57.52,"top":15.61,"owners":493,"investors":740,"borrowers":26,"loans":44,"repaid":18,"migrants":0},{"r":27,"pop":1228,"births":81,"exits":53,"grown":0,"second":0,"under18":199,"senior":473,"employedBorn":0,"pairs":374,"links":971,"three":387,"parents":609,"married":748,"marriages":115,"q":[32.07,43.15,55.18,66.17,75.28],"bins":[0,81,0,401,617,122,7],"mean":53.08,"gini":0.2033,"adultGini":0.1442,"adultMedian":58.17,"top":15.68,"owners":500,"investors":740,"borrowers":29,"loans":48,"repaid":19,"migrants":0},{"r":28,"pop":1224,"births":82,"exits":58,"grown":0,"second":0,"under18":200,"senior":470,"employedBorn":0,"pairs":377,"links":962,"three":381,"parents":605,"married":754,"marriages":118,"q":[32.1,43.91,55.78,66.77,75.99],"bins":[0,82,0,380,622,133,7],"mean":53.58,"gini":0.2043,"adultGini":0.1438,"adultMedian":58.87,"top":15.76,"owners":502,"investors":744,"borrowers":31,"loans":50,"repaid":19,"migrants":0},{"r":29,"pop":1223,"births":82,"exits":59,"grown":0,"second":0,"under18":196,"senior":470,"employedBorn":0,"pairs":378,"links":958,"three":379,"parents":604,"married":756,"marriages":119,"q":[31.98,43.9,55.89,66.91,76.38],"bins":[0,82,0,377,622,135,7],"mean":53.64,"gini":0.2044,"adultGini":0.1442,"adultMedian":58.7,"top":15.76,"owners":506,"investors":750,"borrowers":33,"loans":54,"repaid":21,"migrants":0},{"r":30,"pop":1220,"births":82,"exits":62,"grown":0,"second":0,"under18":194,"senior":472,"employedBorn":0,"pairs":378,"links":953,"three":376,"parents":602,"married":756,"marriages":119,"q":[31.8,43.95,55.92,66.74,76.25],"bins":[0,82,0,372,627,131,8],"mean":53.57,"gini":0.205,"adultGini":0.1449,"adultMedian":58.59,"top":15.72,"owners":508,"investors":753,"borrowers":33,"loans":55,"repaid":22,"migrants":0},{"r":31,"pop":1221,"births":83,"exits":62,"grown":0,"second":0,"under18":192,"senior":473,"employedBorn":0,"pairs":380,"links":955,"three":378,"parents":604,"married":760,"marriages":121,"q":[31.69,43.97,56.11,66.95,76.52],"bins":[0,83,0,369,627,134,8],"mean":53.72,"gini":0.2059,"adultGini":0.1448,"adultMedian":58.88,"top":15.83,"owners":510,"investors":760,"borrowers":33,"loans":56,"repaid":23,"migrants":0},{"r":32,"pop":1220,"births":84,"exits":64,"grown":0,"second":0,"under18":191,"senior":474,"employedBorn":0,"pairs":380,"links":955,"three":380,"parents":604,"married":760,"marriages":121,"q":[31.6,43.82,55.98,66.87,76.39],"bins":[0,84,0,368,630,130,8],"mean":53.58,"gini":0.2067,"adultGini":0.1452,"adultMedian":58.58,"top":15.75,"owners":511,"investors":761,"borrowers":32,"loans":56,"repaid":24,"migrants":0},{"r":33,"pop":1216,"births":87,"exits":71,"grown":0,"second":0,"under18":192,"senior":469,"employedBorn":0,"pairs":383,"links":952,"three":378,"parents":603,"married":766,"marriages":124,"q":[31.48,44.02,56.24,67.16,76.94],"bins":[0,87,0,357,622,141,9],"mean":53.86,"gini":0.2109,"adultGini":0.1472,"adultMedian":59.03,"top":15.95,"owners":509,"investors":760,"borrowers":33,"loans":57,"repaid":24,"migrants":0},{"r":34,"pop":1217,"births":88,"exits":71,"grown":0,"second":0,"under18":190,"senior":469,"employedBorn":0,"pairs":385,"links":954,"three":378,"parents":603,"married":770,"marriages":126,"q":[31.5,43.98,56.24,67.29,77.05],"bins":[0,88,0,357,620,143,9],"mean":53.88,"gini":0.2117,"adultGini":0.1471,"adultMedian":59.13,"top":15.95,"owners":511,"investors":767,"borrowers":34,"loans":58,"repaid":24,"migrants":0},{"r":35,"pop":1217,"births":89,"exits":72,"grown":0,"second":0,"under18":189,"senior":470,"employedBorn":0,"pairs":387,"links":953,"three":376,"parents":602,"married":774,"marriages":128,"q":[31.46,44.26,56.82,67.67,77.67],"bins":[0,89,0,351,620,148,9],"mean":54.2,"gini":0.2127,"adultGini":0.1471,"adultMedian":59.51,"top":15.98,"owners":513,"investors":768,"borrowers":33,"loans":59,"repaid":26,"migrants":0},{"r":36,"pop":1217,"births":92,"exits":75,"grown":0,"second":0,"under18":191,"senior":471,"employedBorn":0,"pairs":389,"links":955,"three":374,"parents":602,"married":778,"marriages":130,"q":[31.39,44.32,57.01,68.03,77.84],"bins":[0,92,0,343,620,153,9],"mean":54.38,"gini":0.2146,"adultGini":0.1467,"adultMedian":59.9,"top":16,"owners":513,"investors":768,"borrowers":30,"loans":59,"repaid":29,"migrants":0},{"r":37,"pop":1217,"births":93,"exits":76,"grown":0,"second":0,"under18":189,"senior":473,"employedBorn":0,"pairs":389,"links":955,"three":373,"parents":601,"married":778,"marriages":130,"q":[31.34,44.24,57.1,67.89,77.86],"bins":[0,93,0,337,621,157,9],"mean":54.34,"gini":0.2153,"adultGini":0.1466,"adultMedian":59.89,"top":16.02,"owners":513,"investors":771,"borrowers":29,"loans":59,"repaid":30,"migrants":0},{"r":38,"pop":1214,"births":93,"exits":79,"grown":0,"second":0,"under18":185,"senior":473,"employedBorn":0,"pairs":389,"links":951,"three":371,"parents":599,"married":778,"marriages":130,"q":[31.36,44.34,57.24,68.14,78.5],"bins":[0,93,0,331,620,161,9],"mean":54.58,"gini":0.2158,"adultGini":0.1474,"adultMedian":60.08,"top":16.08,"owners":513,"investors":772,"borrowers":29,"loans":60,"repaid":31,"migrants":0},{"r":39,"pop":1215,"births":95,"exits":80,"grown":0,"second":0,"under18":185,"senior":475,"employedBorn":0,"pairs":391,"links":954,"three":370,"parents":598,"married":782,"marriages":132,"q":[31.09,44.45,57.33,68.47,78.61],"bins":[0,95,0,333,614,163,10],"mean":54.65,"gini":0.2179,"adultGini":0.1481,"adultMedian":60.26,"top":16.14,"owners":514,"investors":775,"borrowers":31,"loans":62,"repaid":31,"migrants":0},{"r":40,"pop":1218,"births":99,"exits":81,"grown":0,"second":0,"under18":187,"senior":474,"employedBorn":0,"pairs":392,"links":960,"three":374,"parents":601,"married":784,"marriages":133,"q":[30.87,44.66,57.31,68.68,78.59],"bins":[0,99,0,338,601,170,10],"mean":54.54,"gini":0.2206,"adultGini":0.1481,"adultMedian":60.43,"top":16.16,"owners":516,"investors":778,"borrowers":30,"loans":62,"repaid":32,"migrants":0},{"r":41,"pop":1216,"births":100,"exits":84,"grown":0,"second":0,"under18":184,"senior":471,"employedBorn":0,"pairs":392,"links":956,"three":369,"parents":599,"married":784,"marriages":133,"q":[30.97,44.73,57.56,68.81,78.75],"bins":[0,100,0,332,602,172,10],"mean":54.6,"gini":0.2209,"adultGini":0.148,"adultMedian":60.62,"top":16.17,"owners":517,"investors":787,"borrowers":27,"loans":62,"repaid":35,"migrants":0},{"r":42,"pop":1218,"births":103,"exits":85,"grown":0,"second":0,"under18":185,"senior":476,"employedBorn":0,"pairs":393,"links":960,"three":369,"parents":600,"married":786,"marriages":134,"q":[30.43,44.68,57.6,68.67,78.91],"bins":[0,103,0,329,601,175,10],"mean":54.5,"gini":0.2227,"adultGini":0.1476,"adultMedian":60.61,"top":16.16,"owners":520,"investors":791,"borrowers":28,"loans":63,"repaid":35,"migrants":0},{"r":43,"pop":1214,"births":104,"exits":90,"grown":0,"second":0,"under18":183,"senior":474,"employedBorn":0,"pairs":393,"links":958,"three":367,"parents":597,"married":786,"marriages":134,"q":[30.28,44.85,58.03,68.94,79.11],"bins":[0,104,0,323,596,180,11],"mean":54.74,"gini":0.2236,"adultGini":0.1474,"adultMedian":61.17,"top":16.23,"owners":520,"investors":793,"borrowers":28,"loans":64,"repaid":36,"migrants":0},{"r":44,"pop":1215,"births":107,"exits":92,"grown":0,"second":0,"under18":182,"senior":474,"employedBorn":0,"pairs":395,"links":961,"three":368,"parents":597,"married":790,"marriages":136,"q":[30.06,44.88,58.32,69.32,79.32],"bins":[0,107,0,320,593,184,11],"mean":54.77,"gini":0.2252,"adultGini":0.1469,"adultMedian":61.33,"top":16.21,"owners":524,"investors":799,"borrowers":27,"loans":64,"repaid":37,"migrants":0},{"r":45,"pop":1213,"births":108,"exits":95,"grown":0,"second":0,"under18":181,"senior":471,"employedBorn":0,"pairs":397,"links":955,"three":363,"parents":594,"married":794,"marriages":138,"q":[30.04,44.86,58.53,69.65,79.84],"bins":[0,108,0,309,590,195,11],"mean":55.06,"gini":0.2269,"adultGini":0.1476,"adultMedian":61.58,"top":16.25,"owners":525,"investors":797,"borrowers":28,"loans":65,"repaid":37,"migrants":0},{"r":46,"pop":1214,"births":111,"exits":97,"grown":0,"second":0,"under18":182,"senior":472,"employedBorn":0,"pairs":397,"links":958,"three":367,"parents":598,"married":794,"marriages":138,"q":[29.85,44.91,58.63,70.07,79.95],"bins":[0,111,0,300,591,200,12],"mean":55.14,"gini":0.2292,"adultGini":0.1479,"adultMedian":61.87,"top":16.29,"owners":525,"investors":799,"borrowers":29,"loans":66,"repaid":37,"migrants":0},{"r":47,"pop":1212,"births":113,"exits":101,"grown":0,"second":0,"under18":181,"senior":472,"employedBorn":0,"pairs":398,"links":956,"three":367,"parents":596,"married":796,"marriages":139,"q":[29.56,44.96,58.58,70.04,80.23],"bins":[0,113,0,296,590,198,15],"mean":55.15,"gini":0.2316,"adultGini":0.149,"adultMedian":62.07,"top":16.44,"owners":523,"investors":806,"borrowers":29,"loans":66,"repaid":37,"migrants":0},{"r":48,"pop":1211,"births":114,"exits":103,"grown":0,"second":0,"under18":181,"senior":473,"employedBorn":0,"pairs":398,"links":956,"three":365,"parents":595,"married":796,"marriages":139,"q":[29.56,44.92,58.94,70.33,80.53],"bins":[0,114,0,294,585,203,15],"mean":55.26,"gini":0.2328,"adultGini":0.1496,"adultMedian":62.16,"top":16.47,"owners":525,"investors":810,"borrowers":31,"loans":68,"repaid":37,"migrants":0},{"r":49,"pop":1210,"births":114,"exits":104,"grown":0,"second":0,"under18":180,"senior":474,"employedBorn":0,"pairs":398,"links":955,"three":364,"parents":594,"married":796,"marriages":139,"q":[29.5,44.98,58.94,70.51,80.57],"bins":[0,114,0,294,585,202,15],"mean":55.31,"gini":0.2329,"adultGini":0.1497,"adultMedian":62.18,"top":16.36,"owners":527,"investors":816,"borrowers":32,"loans":69,"repaid":37,"migrants":0},{"r":50,"pop":1210,"births":115,"exits":105,"grown":0,"second":0,"under18":178,"senior":475,"employedBorn":0,"pairs":398,"links":956,"three":365,"parents":595,"married":796,"marriages":139,"q":[28.77,44.33,58.62,70.27,80.24],"bins":[0,115,0,301,583,197,14],"mean":54.92,"gini":0.2335,"adultGini":0.1498,"adultMedian":61.76,"top":16.34,"owners":527,"investors":821,"borrowers":32,"loans":69,"repaid":37,"migrants":0},{"r":51,"pop":1210,"births":116,"exits":106,"grown":0,"second":0,"under18":178,"senior":479,"employedBorn":0,"pairs":399,"links":958,"three":365,"parents":595,"married":798,"marriages":140,"q":[28.69,44.32,58.89,70.23,80.44],"bins":[0,116,0,299,580,201,14],"mean":54.99,"gini":0.2342,"adultGini":0.1497,"adultMedian":61.95,"top":16.34,"owners":529,"investors":824,"borrowers":30,"loans":70,"repaid":40,"migrants":0},{"r":52,"pop":1210,"births":119,"exits":109,"grown":0,"second":0,"under18":178,"senior":480,"employedBorn":0,"pairs":399,"links":956,"three":362,"parents":592,"married":798,"marriages":140,"q":[27.63,44.34,58.95,70.29,80.38],"bins":[0,119,0,296,577,203,15],"mean":54.95,"gini":0.2362,"adultGini":0.1496,"adultMedian":61.86,"top":16.37,"owners":529,"investors":829,"borrowers":30,"loans":70,"repaid":40,"migrants":0},{"r":53,"pop":1207,"births":119,"exits":112,"grown":0,"second":0,"under18":176,"senior":478,"employedBorn":0,"pairs":401,"links":953,"three":360,"parents":590,"married":802,"marriages":142,"q":[27.74,44.62,59.63,71.16,81.08],"bins":[0,119,0,280,574,218,16],"mean":55.49,"gini":0.2366,"adultGini":0.1496,"adultMedian":62.46,"top":16.42,"owners":530,"investors":829,"borrowers":31,"loans":71,"repaid":40,"migrants":0},{"r":54,"pop":1204,"births":119,"exits":115,"grown":0,"second":0,"under18":173,"senior":476,"employedBorn":0,"pairs":401,"links":950,"three":359,"parents":588,"married":802,"marriages":142,"q":[27.58,44.65,59.8,71.21,81.41],"bins":[0,119,0,279,567,222,17],"mean":55.65,"gini":0.2368,"adultGini":0.1495,"adultMedian":62.58,"top":16.49,"owners":532,"investors":835,"borrowers":32,"loans":72,"repaid":40,"migrants":0},{"r":55,"pop":1201,"births":120,"exits":119,"grown":0,"second":0,"under18":172,"senior":474,"employedBorn":0,"pairs":403,"links":948,"three":358,"parents":588,"married":806,"marriages":144,"q":[27.43,45.12,60.18,71.75,81.77],"bins":[0,120,0,271,567,225,18],"mean":55.89,"gini":0.2373,"adultGini":0.1492,"adultMedian":62.88,"top":16.51,"owners":531,"investors":835,"borrowers":32,"loans":72,"repaid":40,"migrants":0},{"r":56,"pop":1203,"births":122,"exits":119,"grown":0,"second":0,"under18":172,"senior":477,"employedBorn":0,"pairs":403,"links":952,"three":361,"parents":591,"married":806,"marriages":144,"q":[0,45.14,60.21,71.89,81.94],"bins":[0,122,0,267,566,230,18],"mean":55.92,"gini":0.2388,"adultGini":0.1498,"adultMedian":62.89,"top":16.52,"owners":534,"investors":835,"borrowers":31,"loans":73,"repaid":42,"migrants":0},{"r":57,"pop":1204,"births":126,"exits":122,"grown":0,"second":0,"under18":171,"senior":476,"employedBorn":0,"pairs":403,"links":956,"three":364,"parents":595,"married":806,"marriages":144,"q":[0,45.14,60.46,72.28,82.31],"bins":[0,126,0,264,556,240,18],"mean":55.97,"gini":0.2419,"adultGini":0.1503,"adultMedian":63.19,"top":16.54,"owners":535,"investors":840,"borrowers":31,"loans":75,"repaid":44,"migrants":0},{"r":58,"pop":1198,"births":126,"exits":128,"grown":0,"second":0,"under18":169,"senior":474,"employedBorn":0,"pairs":404,"links":942,"three":354,"parents":590,"married":808,"marriages":145,"q":[0,45.35,60.94,73.08,82.94],"bins":[0,126,0,251,553,247,21],"mean":56.41,"gini":0.2422,"adultGini":0.1501,"adultMedian":63.63,"top":16.49,"owners":536,"investors":839,"borrowers":31,"loans":75,"repaid":44,"migrants":0},{"r":59,"pop":1199,"births":128,"exits":129,"grown":0,"second":0,"under18":169,"senior":475,"employedBorn":0,"pairs":405,"links":945,"three":354,"parents":589,"married":810,"marriages":146,"q":[0,45.31,61.01,73.12,82.93],"bins":[0,128,0,250,550,249,22],"mean":56.43,"gini":0.2439,"adultGini":0.1507,"adultMedian":63.5,"top":16.53,"owners":537,"investors":843,"borrowers":29,"loans":75,"repaid":46,"migrants":0},{"r":60,"pop":1198,"births":128,"exits":130,"grown":0,"second":0,"under18":167,"senior":475,"employedBorn":0,"pairs":407,"links":943,"three":353,"parents":588,"married":814,"marriages":148,"q":[0,45.02,60.47,72.19,82.29],"bins":[0,128,0,262,549,237,22],"mean":55.98,"gini":0.2443,"adultGini":0.1514,"adultMedian":63.08,"top":16.6,"owners":537,"investors":845,"borrowers":28,"loans":75,"repaid":47,"migrants":0},{"r":61,"pop":1198,"births":129,"exits":131,"grown":0,"second":0,"under18":168,"senior":475,"employedBorn":0,"pairs":409,"links":945,"three":355,"parents":590,"married":818,"marriages":150,"q":[0,45.16,60.73,72.55,82.75],"bins":[0,129,0,258,546,243,22],"mean":56.13,"gini":0.2451,"adultGini":0.1515,"adultMedian":63.43,"top":16.62,"owners":537,"investors":845,"borrowers":27,"loans":75,"repaid":48,"migrants":0},{"r":62,"pop":1199,"births":132,"exits":133,"grown":0,"second":0,"under18":167,"senior":473,"employedBorn":0,"pairs":411,"links":948,"three":352,"parents":588,"married":822,"marriages":152,"q":[0,45.15,60.93,72.61,82.72],"bins":[0,132,0,253,550,242,22],"mean":56.04,"gini":0.2466,"adultGini":0.1512,"adultMedian":63.34,"top":16.61,"owners":536,"investors":848,"borrowers":25,"loans":75,"repaid":50,"migrants":0},{"r":63,"pop":1197,"births":133,"exits":136,"grown":0,"second":0,"under18":167,"senior":474,"employedBorn":0,"pairs":415,"links":947,"three":350,"parents":586,"married":830,"marriages":156,"q":[0,45.04,60.98,73.01,82.72],"bins":[0,133,0,249,547,246,22],"mean":56.16,"gini":0.247,"adultGini":0.1509,"adultMedian":63.6,"top":16.6,"owners":537,"investors":850,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":64,"pop":1195,"births":134,"exits":139,"grown":0,"second":0,"under18":166,"senior":474,"employedBorn":0,"pairs":417,"links":947,"three":348,"parents":585,"married":834,"marriages":158,"q":[0,45.33,61.44,73.68,83.49],"bins":[0,134,0,245,536,258,22],"mean":56.57,"gini":0.2482,"adultGini":0.1512,"adultMedian":64.12,"top":16.64,"owners":538,"investors":855,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":65,"pop":1192,"births":134,"exits":142,"grown":0,"second":0,"under18":163,"senior":474,"employedBorn":0,"pairs":419,"links":943,"three":346,"parents":582,"married":838,"marriages":160,"q":[0,45.45,61.64,73.99,83.82],"bins":[0,134,0,240,535,259,24],"mean":56.76,"gini":0.2499,"adultGini":0.1531,"adultMedian":64.15,"top":16.8,"owners":537,"investors":858,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":66,"pop":1195,"births":139,"exits":144,"grown":0,"second":0,"under18":165,"senior":474,"employedBorn":0,"pairs":419,"links":951,"three":351,"parents":587,"married":838,"marriages":160,"q":[0,45.22,61.76,74.54,84.3],"bins":[0,139,0,239,526,267,24],"mean":56.75,"gini":0.2534,"adultGini":0.1534,"adultMedian":64.54,"top":16.82,"owners":539,"investors":860,"borrowers":25,"loans":78,"repaid":53,"migrants":0},{"r":67,"pop":1195,"births":140,"exits":145,"grown":0,"second":0,"under18":164,"senior":476,"employedBorn":0,"pairs":421,"links":953,"three":353,"parents":589,"married":842,"marriages":162,"q":[0,45.3,62,74.8,84.38],"bins":[0,140,0,234,525,271,25],"mean":56.92,"gini":0.2539,"adultGini":0.1534,"adultMedian":64.83,"top":16.83,"owners":539,"investors":861,"borrowers":25,"loans":78,"repaid":53,"migrants":0},{"r":68,"pop":1193,"births":140,"exits":147,"grown":0,"second":0,"under18":160,"senior":477,"employedBorn":0,"pairs":422,"links":950,"three":351,"parents":587,"married":844,"marriages":163,"q":[0,45.38,61.97,75.17,84.63],"bins":[0,140,0,232,519,276,26],"mean":57.1,"gini":0.2544,"adultGini":0.154,"adultMedian":64.89,"top":16.88,"owners":541,"investors":862,"borrowers":26,"loans":79,"repaid":53,"migrants":0},{"r":69,"pop":1190,"births":140,"exits":150,"grown":0,"second":0,"under18":156,"senior":478,"employedBorn":0,"pairs":422,"links":946,"three":348,"parents":584,"married":844,"marriages":163,"q":[0,45.52,62.36,75.8,85.19],"bins":[0,140,0,227,511,281,31],"mean":57.57,"gini":0.2558,"adultGini":0.1557,"adultMedian":65.29,"top":16.87,"owners":542,"investors":862,"borrowers":26,"loans":80,"repaid":54,"migrants":0},{"r":70,"pop":1187,"births":142,"exits":155,"grown":0,"second":0,"under18":158,"senior":474,"employedBorn":0,"pairs":423,"links":941,"three":344,"parents":583,"married":846,"marriages":164,"q":[0,45.25,62.14,75.59,84.94],"bins":[0,142,0,227,512,276,30],"mean":57.21,"gini":0.257,"adultGini":0.1552,"adultMedian":64.98,"top":16.92,"owners":543,"investors":861,"borrowers":26,"loans":80,"repaid":54,"migrants":0},{"r":71,"pop":1189,"births":144,"exits":155,"grown":0,"second":0,"under18":159,"senior":476,"employedBorn":0,"pairs":423,"links":945,"three":348,"parents":587,"married":846,"marriages":164,"q":[0,45.05,62.48,75.8,85.39],"bins":[0,144,0,220,514,281,30],"mean":57.4,"gini":0.2583,"adultGini":0.1553,"adultMedian":65.26,"top":16.9,"owners":544,"investors":864,"borrowers":25,"loans":80,"repaid":55,"migrants":0},{"r":72,"pop":1187,"births":145,"exits":158,"grown":0,"second":0,"under18":154,"senior":474,"employedBorn":0,"pairs":425,"links":943,"three":347,"parents":587,"married":850,"marriages":166,"q":[0,45.34,62.74,76.03,85.74],"bins":[0,145,0,220,508,283,31],"mean":57.56,"gini":0.259,"adultGini":0.1556,"adultMedian":65.43,"top":16.94,"owners":547,"investors":866,"borrowers":27,"loans":82,"repaid":55,"migrants":0},{"r":73,"pop":1186,"births":147,"exits":161,"grown":0,"second":0,"under18":154,"senior":471,"employedBorn":0,"pairs":425,"links":943,"three":349,"parents":589,"married":850,"marriages":166,"q":[0,45.51,62.7,76.13,85.68],"bins":[0,147,0,218,506,284,31],"mean":57.48,"gini":0.2598,"adultGini":0.1548,"adultMedian":65.41,"top":16.94,"owners":546,"investors":872,"borrowers":26,"loans":82,"repaid":56,"migrants":0},{"r":74,"pop":1183,"births":149,"exits":166,"grown":0,"second":0,"under18":155,"senior":471,"employedBorn":0,"pairs":425,"links":946,"three":351,"parents":590,"married":850,"marriages":166,"q":[0,45.57,63.06,76.41,86.2],"bins":[0,149,0,212,501,289,32],"mean":57.68,"gini":0.2615,"adultGini":0.1551,"adultMedian":65.65,"top":17.03,"owners":547,"investors":869,"borrowers":26,"loans":83,"repaid":57,"migrants":0},{"r":75,"pop":1184,"births":152,"exits":168,"grown":0,"second":0,"under18":156,"senior":472,"employedBorn":0,"pairs":429,"links":947,"three":350,"parents":591,"married":858,"marriages":170,"q":[0,45.54,63.15,76.48,86.34],"bins":[0,152,0,208,498,293,33],"mean":57.75,"gini":0.2633,"adultGini":0.1549,"adultMedian":65.83,"top":17.06,"owners":548,"investors":869,"borrowers":27,"loans":84,"repaid":57,"migrants":0},{"r":76,"pop":1184,"births":153,"exits":169,"grown":0,"second":0,"under18":157,"senior":474,"employedBorn":0,"pairs":429,"links":947,"three":350,"parents":592,"married":858,"marriages":170,"q":[0,45.8,63.57,77.38,87.06],"bins":[0,153,0,205,483,308,35],"mean":58.25,"gini":0.2639,"adultGini":0.1548,"adultMedian":66.51,"top":17.04,"owners":549,"investors":872,"borrowers":28,"loans":85,"repaid":57,"migrants":0},{"r":77,"pop":1185,"births":155,"exits":170,"grown":0,"second":0,"under18":155,"senior":475,"employedBorn":0,"pairs":431,"links":951,"three":352,"parents":594,"married":862,"marriages":172,"q":[0,45.83,63.61,77.49,87.28],"bins":[0,155,0,203,484,308,35],"mean":58.27,"gini":0.2648,"adultGini":0.1542,"adultMedian":66.63,"top":17.03,"owners":551,"investors":874,"borrowers":29,"loans":87,"repaid":58,"migrants":0},{"r":78,"pop":1182,"births":156,"exits":174,"grown":0,"second":0,"under18":156,"senior":474,"employedBorn":0,"pairs":431,"links":947,"three":349,"parents":593,"married":862,"marriages":172,"q":[0,46.01,64.01,77.78,87.75],"bins":[0,156,0,200,478,311,37],"mean":58.57,"gini":0.2658,"adultGini":0.1542,"adultMedian":67.09,"top":17.11,"owners":552,"investors":874,"borrowers":30,"loans":88,"repaid":58,"migrants":0},{"r":79,"pop":1181,"births":158,"exits":177,"grown":0,"second":0,"under18":158,"senior":473,"employedBorn":0,"pairs":433,"links":946,"three":349,"parents":593,"married":866,"marriages":174,"q":[0,46.09,64.42,78.49,88.93],"bins":[0,158,0,188,475,319,41],"mean":58.92,"gini":0.2678,"adultGini":0.1547,"adultMedian":67.45,"top":17.17,"owners":553,"investors":874,"borrowers":31,"loans":89,"repaid":58,"migrants":0},{"r":80,"pop":1179,"births":159,"exits":180,"grown":0,"second":0,"under18":159,"senior":471,"employedBorn":0,"pairs":434,"links":945,"three":348,"parents":593,"married":868,"marriages":175,"q":[0,45.88,64.2,78.28,88.8],"bins":[0,159,0,193,476,310,41],"mean":58.64,"gini":0.2696,"adultGini":0.1557,"adultMedian":67.34,"top":17.16,"owners":552,"investors":872,"borrowers":29,"loans":89,"repaid":60,"migrants":0},{"r":81,"pop":1178,"births":159,"exits":181,"grown":0,"second":0,"under18":159,"senior":475,"employedBorn":0,"pairs":434,"links":943,"three":347,"parents":592,"married":868,"marriages":175,"q":[0,46.21,64.63,78.64,89.16],"bins":[0,159,0,189,470,316,44],"mean":58.9,"gini":0.2695,"adultGini":0.1555,"adultMedian":67.58,"top":17.18,"owners":553,"investors":873,"borrowers":29,"loans":90,"repaid":61,"migrants":0},{"r":82,"pop":1177,"births":161,"exits":184,"grown":0,"second":0,"under18":161,"senior":474,"employedBorn":0,"pairs":436,"links":944,"three":347,"parents":591,"married":872,"marriages":177,"q":[0,46.15,64.83,78.93,89.59],"bins":[0,161,0,184,466,321,45],"mean":59.06,"gini":0.2707,"adultGini":0.1552,"adultMedian":68.02,"top":17.21,"owners":552,"investors":870,"borrowers":29,"loans":90,"repaid":61,"migrants":0},{"r":83,"pop":1175,"births":161,"exits":186,"grown":0,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":436,"links":942,"three":346,"parents":590,"married":872,"marriages":178,"q":[0,46.33,64.94,79.19,89.79],"bins":[0,161,0,180,464,323,47],"mean":59.26,"gini":0.2704,"adultGini":0.1545,"adultMedian":68.16,"top":17.23,"owners":552,"investors":870,"borrowers":28,"loans":90,"repaid":62,"migrants":0},{"r":84,"pop":1174,"births":162,"exits":188,"grown":0,"second":0,"under18":162,"senior":472,"employedBorn":0,"pairs":436,"links":940,"three":344,"parents":590,"married":872,"marriages":179,"q":[0,46.79,65.27,79.69,90.19],"bins":[0,162,0,176,458,329,49],"mean":59.53,"gini":0.2709,"adultGini":0.1542,"adultMedian":68.66,"top":17.24,"owners":554,"investors":871,"borrowers":30,"loans":92,"repaid":62,"migrants":0},{"r":85,"pop":1174,"births":164,"exits":190,"grown":0,"second":0,"under18":164,"senior":476,"employedBorn":0,"pairs":436,"links":943,"three":348,"parents":593,"married":872,"marriages":180,"q":[0,47.08,65.76,79.99,90.54],"bins":[0,164,0,171,451,337,51],"mean":59.8,"gini":0.2719,"adultGini":0.1537,"adultMedian":69.19,"top":17.24,"owners":554,"investors":869,"borrowers":29,"loans":92,"repaid":63,"migrants":0},{"r":86,"pop":1176,"births":168,"exits":192,"grown":0,"second":0,"under18":168,"senior":476,"employedBorn":0,"pairs":437,"links":948,"three":349,"parents":595,"married":874,"marriages":181,"q":[0,47.25,66.15,80.37,91.32],"bins":[0,168,0,165,447,345,51],"mean":60,"gini":0.2744,"adultGini":0.1535,"adultMedian":69.8,"top":17.25,"owners":554,"investors":867,"borrowers":27,"loans":92,"repaid":65,"migrants":0},{"r":87,"pop":1174,"births":168,"exits":194,"grown":9,"second":0,"under18":159,"senior":477,"employedBorn":0,"pairs":438,"links":944,"three":346,"parents":593,"married":876,"marriages":183,"q":[0,47.18,65.92,80.2,91.18],"bins":[0,168,0,165,446,343,52],"mean":59.99,"gini":0.2738,"adultGini":0.16,"adultMedian":69.36,"top":17.31,"owners":554,"investors":871,"borrowers":27,"loans":92,"repaid":65,"migrants":0},{"r":88,"pop":1171,"births":170,"exits":199,"grown":9,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":438,"links":947,"three":347,"parents":594,"married":876,"marriages":183,"q":[0,47.35,66.49,80.61,91.94],"bins":[0,170,0,157,440,348,56],"mean":60.35,"gini":0.2751,"adultGini":0.1596,"adultMedian":70.05,"top":17.36,"owners":554,"investors":869,"borrowers":26,"loans":92,"repaid":66,"migrants":0},{"r":89,"pop":1171,"births":173,"exits":202,"grown":9,"second":0,"under18":164,"senior":471,"employedBorn":0,"pairs":438,"links":949,"three":346,"parents":594,"married":876,"marriages":184,"q":[0,47.38,66.59,80.66,92.05],"bins":[0,173,0,158,432,354,54],"mean":60.36,"gini":0.2769,"adultGini":0.1591,"adultMedian":70.2,"top":17.4,"owners":553,"investors":867,"borrowers":24,"loans":92,"repaid":68,"migrants":0},{"r":90,"pop":1168,"births":173,"exits":205,"grown":9,"second":0,"under18":164,"senior":470,"employedBorn":0,"pairs":438,"links":947,"three":345,"parents":592,"married":876,"marriages":185,"q":[0,47.19,66.17,79.87,91.49],"bins":[0,173,0,156,438,348,53],"mean":60.03,"gini":0.2768,"adultGini":0.1586,"adultMedian":69.69,"top":17.34,"owners":553,"investors":865,"borrowers":24,"loans":92,"repaid":68,"migrants":0},{"r":91,"pop":1165,"births":174,"exits":209,"grown":16,"second":0,"under18":158,"senior":467,"employedBorn":0,"pairs":436,"links":944,"three":342,"parents":590,"married":872,"marriages":185,"q":[0,47.48,66.29,80.12,91.76],"bins":[0,174,0,151,434,351,55],"mean":60.23,"gini":0.2769,"adultGini":0.1634,"adultMedian":69.74,"top":17.38,"owners":553,"investors":862,"borrowers":25,"loans":93,"repaid":68,"migrants":0},{"r":92,"pop":1167,"births":176,"exits":209,"grown":16,"second":0,"under18":160,"senior":470,"employedBorn":0,"pairs":438,"links":948,"three":344,"parents":592,"married":876,"marriages":187,"q":[0,47.35,66.33,80.36,91.8],"bins":[0,176,0,148,437,351,55],"mean":60.25,"gini":0.2779,"adultGini":0.1631,"adultMedian":70.05,"top":17.36,"owners":555,"investors":861,"borrowers":27,"loans":95,"repaid":68,"migrants":0},{"r":93,"pop":1169,"births":178,"exits":209,"grown":16,"second":0,"under18":162,"senior":475,"employedBorn":0,"pairs":439,"links":952,"three":346,"parents":594,"married":878,"marriages":188,"q":[0,47.21,66.32,80.3,91.87],"bins":[0,178,0,145,437,354,55],"mean":60.15,"gini":0.2788,"adultGini":0.1628,"adultMedian":70.18,"top":17.34,"owners":555,"investors":863,"borrowers":27,"loans":95,"repaid":68,"migrants":0},{"r":94,"pop":1171,"births":183,"exits":212,"grown":23,"second":0,"under18":160,"senior":474,"employedBorn":0,"pairs":438,"links":960,"three":350,"parents":598,"married":876,"marriages":188,"q":[0,47.1,66.37,80.15,91.88],"bins":[0,181,2,145,437,351,55],"mean":59.98,"gini":0.2811,"adultGini":0.1673,"adultMedian":70.06,"top":17.5,"owners":554,"investors":863,"borrowers":27,"loans":95,"repaid":68,"migrants":0},{"r":95,"pop":1171,"births":184,"exits":213,"grown":23,"second":0,"under18":161,"senior":475,"employedBorn":0,"pairs":439,"links":959,"three":350,"parents":599,"married":878,"marriages":189,"q":[0,47.2,66.54,80.5,92.25],"bins":[0,182,2,141,437,353,56],"mean":60.17,"gini":0.2818,"adultGini":0.1673,"adultMedian":70.2,"top":17.5,"owners":554,"investors":863,"borrowers":27,"loans":95,"repaid":68,"migrants":0},{"r":96,"pop":1168,"births":185,"exits":217,"grown":23,"second":0,"under18":162,"senior":473,"employedBorn":0,"pairs":438,"links":956,"three":350,"parents":599,"married":876,"marriages":189,"q":[0,47.43,66.81,81.23,92.85],"bins":[0,183,2,135,430,358,60],"mean":60.49,"gini":0.2828,"adultGini":0.1673,"adultMedian":70.86,"top":17.41,"owners":553,"investors":861,"borrowers":27,"loans":95,"repaid":68,"migrants":0},{"r":97,"pop":1170,"births":189,"exits":219,"grown":29,"second":0,"under18":160,"senior":474,"employedBorn":0,"pairs":438,"links":962,"three":351,"parents":600,"married":876,"marriages":190,"q":[0,47.37,66.8,81.49,93.14],"bins":[0,183,6,132,423,363,63],"mean":60.58,"gini":0.2847,"adultGini":0.1713,"adultMedian":71.15,"top":17.43,"owners":553,"investors":859,"borrowers":25,"loans":95,"repaid":70,"migrants":0},{"r":98,"pop":1169,"births":190,"exits":221,"grown":29,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":438,"links":962,"three":351,"parents":598,"married":876,"marriages":191,"q":[0,47.29,67.28,81.69,93.33],"bins":[0,184,6,132,423,359,65],"mean":60.72,"gini":0.2858,"adultGini":0.1717,"adultMedian":71.39,"top":17.51,"owners":553,"investors":859,"borrowers":25,"loans":95,"repaid":70,"migrants":0},{"r":99,"pop":1168,"births":191,"exits":223,"grown":29,"second":0,"under18":162,"senior":475,"employedBorn":0,"pairs":437,"links":961,"three":351,"parents":598,"married":874,"marriages":191,"q":[0,47.44,67.3,81.75,93.58],"bins":[0,185,6,126,423,360,68],"mean":60.78,"gini":0.2865,"adultGini":0.1716,"adultMedian":71.43,"top":17.54,"owners":553,"investors":859,"borrowers":25,"loans":96,"repaid":71,"migrants":0},{"r":100,"pop":1169,"births":197,"exits":228,"grown":37,"second":0,"under18":160,"senior":472,"employedBorn":0,"pairs":435,"links":970,"three":355,"parents":602,"married":870,"marriages":191,"q":[0,47.62,67.85,82.21,94.03],"bins":[0,189,8,123,412,371,66],"mean":60.84,"gini":0.2884,"adultGini":0.1756,"adultMedian":71.56,"top":17.55,"owners":552,"investors":854,"borrowers":25,"loans":96,"repaid":71,"migrants":0},{"r":101,"pop":1165,"births":198,"exits":233,"grown":37,"second":0,"under18":161,"senior":474,"employedBorn":0,"pairs":433,"links":968,"three":354,"parents":601,"married":866,"marriages":192,"q":[0,47.8,68.03,82.45,94.27],"bins":[0,190,8,116,407,375,69],"mean":61.07,"gini":0.2887,"adultGini":0.1747,"adultMedian":71.89,"top":17.61,"owners":551,"investors":851,"borrowers":25,"loans":96,"repaid":71,"migrants":0},{"r":102,"pop":1161,"births":198,"exits":237,"grown":41,"second":0,"under18":157,"senior":474,"employedBorn":0,"pairs":435,"links":964,"three":351,"parents":597,"married":870,"marriages":195,"q":[0,48.14,67.82,82.93,94.73],"bins":[0,190,8,116,404,373,70],"mean":61.3,"gini":0.2904,"adultGini":0.1794,"adultMedian":71.86,"top":17.85,"owners":548,"investors":849,"borrowers":24,"loans":96,"repaid":72,"migrants":0},{"r":103,"pop":1161,"births":204,"exits":243,"grown":47,"second":0,"under18":157,"senior":472,"employedBorn":0,"pairs":435,"links":969,"three":350,"parents":598,"married":870,"marriages":199,"q":[0,47.98,68.41,83.26,95.15],"bins":[0,193,11,108,399,379,71],"mean":61.36,"gini":0.2924,"adultGini":0.1818,"adultMedian":72.17,"top":17.83,"owners":546,"investors":847,"borrowers":23,"loans":96,"repaid":73,"migrants":0},{"r":104,"pop":1156,"births":204,"exits":248,"grown":47,"second":0,"under18":157,"senior":475,"employedBorn":9,"pairs":435,"links":963,"three":346,"parents":594,"married":870,"marriages":200,"q":[0,48.49,68.61,83.52,95.75],"bins":[0,193,11,103,394,383,72],"mean":61.62,"gini":0.2932,"adultGini":0.1822,"adultMedian":72.55,"top":17.83,"owners":545,"investors":845,"borrowers":21,"loans":97,"repaid":76,"migrants":0},{"r":105,"pop":1154,"births":206,"exits":252,"grown":51,"second":0,"under18":155,"senior":475,"employedBorn":9,"pairs":435,"links":964,"three":345,"parents":593,"married":870,"marriages":202,"q":[0,48.88,69.06,83.89,96.18],"bins":[0,195,11,97,386,388,77],"mean":62.05,"gini":0.2935,"adultGini":0.1838,"adultMedian":73.12,"top":17.87,"owners":545,"investors":845,"borrowers":17,"loans":98,"repaid":81,"migrants":0},{"r":106,"pop":1153,"births":210,"exits":257,"grown":56,"second":0,"under18":154,"senior":475,"employedBorn":16,"pairs":435,"links":964,"three":341,"parents":593,"married":870,"marriages":204,"q":[0,49.09,69.75,85.24,97.12],"bins":[0,196,14,87,376,398,82],"mean":62.58,"gini":0.2944,"adultGini":0.1857,"adultMedian":74.16,"top":17.88,"owners":544,"investors":844,"borrowers":17,"loans":98,"repaid":81,"migrants":0},{"r":107,"pop":1154,"births":216,"exits":262,"grown":56,"second":0,"under18":160,"senior":475,"employedBorn":23,"pairs":435,"links":972,"three":344,"parents":596,"married":870,"marriages":207,"q":[0,48.98,70.18,85.57,97.35],"bins":[0,201,15,76,365,407,90],"mean":62.76,"gini":0.2976,"adultGini":0.1846,"adultMedian":75.01,"top":17.9,"owners":545,"investors":841,"borrowers":17,"loans":99,"repaid":82,"migrants":0},{"r":108,"pop":1151,"births":219,"exits":268,"grown":59,"second":0,"under18":160,"senior":475,"employedBorn":23,"pairs":431,"links":975,"three":345,"parents":597,"married":862,"marriages":208,"q":[0,49.81,71.13,86.46,98.28],"bins":[0,203,16,72,344,416,100],"mean":63.3,"gini":0.2984,"adultGini":0.1851,"adultMedian":76,"top":17.91,"owners":541,"investors":841,"borrowers":17,"loans":99,"repaid":82,"migrants":0},{"r":109,"pop":1147,"births":222,"exits":275,"grown":68,"second":0,"under18":154,"senior":474,"employedBorn":29,"pairs":429,"links":973,"three":345,"parents":600,"married":858,"marriages":208,"q":[0,49.94,71.6,86.94,98.37],"bins":[0,199,23,66,335,421,103],"mean":63.54,"gini":0.299,"adultGini":0.1903,"adultMedian":76.56,"top":17.82,"owners":537,"investors":837,"borrowers":17,"loans":100,"repaid":83,"migrants":0},{"r":110,"pop":1149,"births":225,"exits":276,"grown":73,"second":1,"under18":152,"senior":477,"employedBorn":29,"pairs":428,"links":975,"three":347,"parents":605,"married":856,"marriages":208,"q":[0,49.26,71.12,86.43,97.53],"bins":[0,199,26,68,348,414,94],"mean":62.99,"gini":0.2996,"adultGini":0.1929,"adultMedian":75.97,"top":17.79,"owners":536,"investors":837,"borrowers":15,"loans":100,"repaid":85,"migrants":0},{"r":111,"pop":1144,"births":226,"exits":282,"grown":77,"second":1,"under18":149,"senior":477,"employedBorn":37,"pairs":429,"links":974,"three":346,"parents":603,"married":858,"marriages":211,"q":[0,49.41,71.32,86.73,98.14],"bins":[0,199,27,67,340,412,99],"mean":63.19,"gini":0.3007,"adultGini":0.1959,"adultMedian":75.85,"top":17.92,"owners":533,"investors":832,"borrowers":13,"loans":100,"repaid":87,"migrants":0},{"r":112,"pop":1141,"births":228,"exits":287,"grown":78,"second":2,"under18":150,"senior":476,"employedBorn":41,"pairs":429,"links":973,"three":346,"parents":604,"married":858,"marriages":213,"q":[0,49.44,71.28,86.81,98.9],"bins":[0,195,33,60,338,407,108],"mean":63.39,"gini":0.3023,"adultGini":0.1967,"adultMedian":76.28,"top":18.04,"owners":530,"investors":829,"borrowers":11,"loans":100,"repaid":89,"migrants":0},{"r":113,"pop":1135,"births":229,"exits":294,"grown":82,"second":2,"under18":147,"senior":472,"employedBorn":41,"pairs":427,"links":968,"three":339,"parents":600,"married":854,"marriages":214,"q":[0,49.49,72.17,87.42,99.75],"bins":[0,191,38,58,323,412,113],"mean":63.86,"gini":0.3032,"adultGini":0.1995,"adultMedian":76.63,"top":18.03,"owners":528,"investors":823,"borrowers":10,"loans":101,"repaid":91,"migrants":0},{"r":114,"pop":1138,"births":237,"exits":299,"grown":82,"second":4,"under18":155,"senior":472,"employedBorn":47,"pairs":426,"links":980,"three":343,"parents":604,"married":852,"marriages":216,"q":[0,49.24,72.95,88.16,100.53],"bins":[0,192,45,55,307,423,116],"mean":64.06,"gini":0.3091,"adultGini":0.2001,"adultMedian":77.29,"top":18.2,"owners":523,"investors":821,"borrowers":10,"loans":101,"repaid":91,"migrants":0},{"r":115,"pop":1139,"births":240,"exits":301,"grown":84,"second":4,"under18":156,"senior":476,"employedBorn":51,"pairs":427,"links":986,"three":343,"parents":604,"married":853,"marriages":218,"q":[0,49.09,73.3,88.85,101.05],"bins":[0,196,44,52,304,413,130],"mean":64.53,"gini":0.3108,"adultGini":0.2014,"adultMedian":77.94,"top":18.26,"owners":523,"investors":823,"borrowers":11,"loans":102,"repaid":91,"migrants":0},{"r":116,"pop":1134,"births":241,"exits":307,"grown":88,"second":5,"under18":153,"senior":475,"employedBorn":56,"pairs":428,"links":984,"three":342,"parents":604,"married":855,"marriages":221,"q":[0,49.16,73.78,89.58,102.71],"bins":[0,191,50,51,293,410,139],"mean":64.95,"gini":0.3117,"adultGini":0.2044,"adultMedian":78.26,"top":18.38,"owners":521,"investors":819,"borrowers":10,"loans":102,"repaid":92,"migrants":0},{"r":117,"pop":1134,"births":243,"exits":309,"grown":92,"second":7,"under18":151,"senior":477,"employedBorn":56,"pairs":427,"links":985,"three":343,"parents":607,"married":853,"marriages":221,"q":[0,49.46,74.15,90.15,103.46],"bins":[0,191,52,45,288,416,142],"mean":65.29,"gini":0.3124,"adultGini":0.2068,"adultMedian":78.87,"top":18.39,"owners":519,"investors":817,"borrowers":10,"loans":102,"repaid":92,"migrants":0},{"r":118,"pop":1130,"births":249,"exits":319,"grown":95,"second":8,"under18":154,"senior":474,"employedBorn":59,"pairs":423,"links":982,"three":340,"parents":603,"married":845,"marriages":222,"q":[0,48.94,75.18,90.92,104.78],"bins":[0,191,58,41,274,410,156],"mean":65.59,"gini":0.3182,"adultGini":0.2106,"adultMedian":79.58,"top":18.48,"owners":510,"investors":810,"borrowers":9,"loans":102,"repaid":93,"migrants":0},{"r":119,"pop":1128,"births":250,"exits":322,"grown":100,"second":9,"under18":150,"senior":474,"employedBorn":63,"pairs":423,"links":978,"three":340,"parents":602,"married":845,"marriages":223,"q":[0,48.77,75.19,91.11,106.07],"bins":[0,189,61,41,272,406,159],"mean":65.79,"gini":0.3193,"adultGini":0.2149,"adultMedian":79.91,"top":18.66,"owners":508,"investors":808,"borrowers":9,"loans":102,"repaid":93,"migrants":0},{"r":120,"pop":1128,"births":255,"exits":327,"grown":104,"second":11,"under18":151,"senior":475,"employedBorn":71,"pairs":425,"links":983,"three":338,"parents":601,"married":849,"marriages":227,"q":[0,47.96,74.38,90.65,105.69],"bins":[0,189,66,42,279,397,155],"mean":65.29,"gini":0.3226,"adultGini":0.2179,"adultMedian":78.78,"top":18.81,"owners":505,"investors":805,"borrowers":7,"loans":102,"repaid":95,"migrants":0},{"r":121,"pop":1128,"births":257,"exits":329,"grown":108,"second":11,"under18":149,"senior":479,"employedBorn":73,"pairs":426,"links":985,"three":338,"parents":601,"married":851,"marriages":229,"q":[0,47.89,74.79,91.27,106.58],"bins":[0,188,69,40,272,402,157],"mean":65.68,"gini":0.3233,"adultGini":0.2203,"adultMedian":78.8,"top":18.87,"owners":505,"investors":804,"borrowers":7,"loans":102,"repaid":95,"migrants":0},{"r":122,"pop":1123,"births":258,"exits":335,"grown":113,"second":11,"under18":145,"senior":478,"employedBorn":77,"pairs":424,"links":981,"three":335,"parents":597,"married":847,"marriages":230,"q":[0,47.55,75.13,91.89,107.62],"bins":[0,182,76,37,266,397,165],"mean":66.12,"gini":0.3245,"adultGini":0.2243,"adultMedian":79.25,"top":19.04,"owners":502,"investors":805,"borrowers":7,"loans":102,"repaid":95,"migrants":0},{"r":123,"pop":1117,"births":260,"exits":343,"grown":114,"second":12,"under18":146,"senior":477,"employedBorn":81,"pairs":422,"links":976,"three":331,"parents":593,"married":843,"marriages":231,"q":[0,47.18,75.6,92.83,108.91],"bins":[0,183,77,34,255,392,176],"mean":66.61,"gini":0.3273,"adultGini":0.2262,"adultMedian":79.71,"top":19.14,"owners":501,"investors":802,"borrowers":7,"loans":103,"repaid":96,"migrants":0},{"r":124,"pop":1115,"births":263,"exits":348,"grown":116,"second":12,"under18":147,"senior":479,"employedBorn":82,"pairs":421,"links":980,"three":333,"parents":595,"married":841,"marriages":232,"q":[0,46.38,75.85,93.16,109.82],"bins":[0,181,82,33,249,390,180],"mean":66.8,"gini":0.3298,"adultGini":0.228,"adultMedian":80.21,"top":19.28,"owners":499,"investors":800,"borrowers":8,"loans":104,"repaid":96,"migrants":0},{"r":125,"pop":1111,"births":263,"exits":352,"grown":119,"second":12,"under18":144,"senior":478,"employedBorn":83,"pairs":421,"links":976,"three":330,"parents":593,"married":841,"marriages":234,"q":[0,47.2,76.29,93.91,110.62],"bins":[0,179,83,33,241,389,186],"mean":67.31,"gini":0.3293,"adultGini":0.2295,"adultMedian":80.69,"top":19.34,"owners":497,"investors":800,"borrowers":9,"loans":105,"repaid":96,"migrants":0},{"r":126,"pop":1107,"births":263,"exits":356,"grown":120,"second":12,"under18":143,"senior":476,"employedBorn":87,"pairs":419,"links":967,"three":321,"parents":589,"married":837,"marriages":234,"q":[0,47.35,76.66,94.68,112.38],"bins":[0,179,82,28,235,380,203],"mean":68.01,"gini":0.33,"adultGini":0.2306,"adultMedian":80.96,"top":19.29,"owners":497,"investors":799,"borrowers":10,"loans":106,"repaid":96,"migrants":0},{"r":127,"pop":1104,"births":267,"exits":363,"grown":126,"second":12,"under18":141,"senior":477,"employedBorn":89,"pairs":418,"links":969,"three":320,"parents":585,"married":835,"marriages":237,"q":[0,45.81,77.02,95.36,113.6],"bins":[0,181,83,25,230,376,209],"mean":68.46,"gini":0.3345,"adultGini":0.237,"adultMedian":81.39,"top":19.68,"owners":491,"investors":796,"borrowers":10,"loans":107,"repaid":97,"migrants":0},{"r":128,"pop":1101,"births":269,"exits":368,"grown":128,"second":14,"under18":141,"senior":475,"employedBorn":93,"pairs":417,"links":970,"three":322,"parents":586,"married":833,"marriages":238,"q":[0,44.89,77.44,96.13,114.75],"bins":[0,175,91,24,221,373,217],"mean":68.81,"gini":0.3358,"adultGini":0.2382,"adultMedian":81.81,"top":19.79,"owners":489,"investors":792,"borrowers":10,"loans":107,"repaid":97,"migrants":0},{"r":129,"pop":1098,"births":270,"exits":372,"grown":132,"second":15,"under18":138,"senior":480,"employedBorn":99,"pairs":417,"links":971,"three":323,"parents":587,"married":833,"marriages":240,"q":[0,44.11,77.5,95.9,114.92],"bins":[0,176,91,23,218,372,218],"mean":68.95,"gini":0.3361,"adultGini":0.2406,"adultMedian":82.06,"top":19.68,"owners":489,"investors":790,"borrowers":12,"loans":109,"repaid":97,"migrants":0},{"r":130,"pop":1095,"births":272,"exits":377,"grown":134,"second":17,"under18":138,"senior":478,"employedBorn":103,"pairs":417,"links":969,"three":324,"parents":587,"married":833,"marriages":243,"q":[0,40.48,76.74,94.99,114.43],"bins":[0,175,92,25,229,365,209],"mean":68.41,"gini":0.3374,"adultGini":0.2419,"adultMedian":82.06,"top":19.82,"owners":489,"investors":790,"borrowers":13,"loans":110,"repaid":97,"migrants":0},{"r":131,"pop":1092,"births":272,"exits":380,"grown":139,"second":17,"under18":133,"senior":479,"employedBorn":107,"pairs":416,"links":968,"three":323,"parents":586,"married":831,"marriages":243,"q":[0,39.86,77.05,95.46,114.75],"bins":[0,171,94,26,217,373,211],"mean":68.84,"gini":0.337,"adultGini":0.245,"adultMedian":81.65,"top":19.9,"owners":487,"investors":788,"borrowers":13,"loans":110,"repaid":97,"migrants":0},{"r":132,"pop":1089,"births":272,"exits":383,"grown":140,"second":17,"under18":132,"senior":484,"employedBorn":111,"pairs":417,"links":966,"three":322,"parents":585,"married":833,"marriages":245,"q":[0,40.08,77.68,96.07,115.38],"bins":[0,167,100,22,213,372,215],"mean":69.28,"gini":0.3366,"adultGini":0.2451,"adultMedian":82.02,"top":19.79,"owners":485,"investors":790,"borrowers":12,"loans":110,"repaid":98,"migrants":0},{"r":133,"pop":1087,"births":276,"exits":389,"grown":142,"second":20,"under18":134,"senior":480,"employedBorn":114,"pairs":416,"links":968,"three":319,"parents":583,"married":831,"marriages":246,"q":[0,27.91,78.07,96.37,116.96],"bins":[0,164,106,21,209,366,221],"mean":69.49,"gini":0.3398,"adultGini":0.247,"adultMedian":82.85,"top":19.95,"owners":481,"investors":788,"borrowers":12,"loans":110,"repaid":98,"migrants":0},{"r":134,"pop":1078,"births":277,"exits":399,"grown":145,"second":21,"under18":132,"senior":478,"employedBorn":115,"pairs":411,"links":964,"three":313,"parents":579,"married":821,"marriages":246,"q":[0,24.83,78.85,97.23,119.6],"bins":[0,163,107,19,200,354,235],"mean":70.2,"gini":0.3424,"adultGini":0.2506,"adultMedian":83.44,"top":20.03,"owners":473,"investors":783,"borrowers":12,"loans":110,"repaid":98,"migrants":0},{"r":135,"pop":1075,"births":279,"exits":404,"grown":149,"second":23,"under18":130,"senior":476,"employedBorn":119,"pairs":410,"links":964,"three":309,"parents":577,"married":819,"marriages":247,"q":[0,24.65,79.37,98.43,120.48],"bins":[0,164,106,20,186,354,245],"mean":70.67,"gini":0.343,"adultGini":0.2526,"adultMedian":83.86,"top":20.02,"owners":471,"investors":779,"borrowers":13,"loans":111,"repaid":98,"migrants":0},{"r":136,"pop":1074,"births":282,"exits":408,"grown":155,"second":25,"under18":127,"senior":475,"employedBorn":119,"pairs":410,"links":967,"three":309,"parents":576,"married":819,"marriages":249,"q":[0,25.27,79.48,98.83,120.95],"bins":[0,162,106,24,187,346,249],"mean":70.9,"gini":0.3444,"adultGini":0.2565,"adultMedian":83.87,"top":20.1,"owners":470,"investors":778,"borrowers":13,"loans":111,"repaid":98,"migrants":0},{"r":137,"pop":1069,"births":285,"exits":416,"grown":158,"second":28,"under18":127,"senior":472,"employedBorn":122,"pairs":409,"links":960,"three":304,"parents":574,"married":817,"marriages":250,"q":[0,24.43,79.87,98.99,122.01],"bins":[0,160,110,26,178,341,254],"mean":71.31,"gini":0.3478,"adultGini":0.2599,"adultMedian":84.34,"top":20.19,"owners":467,"investors":775,"borrowers":12,"loans":111,"repaid":99,"migrants":0},{"r":138,"pop":1071,"births":288,"exits":417,"grown":159,"second":29,"under18":129,"senior":478,"employedBorn":128,"pairs":410,"links":965,"three":306,"parents":575,"married":819,"marriages":251,"q":[0,24.09,80.12,99.37,122.47],"bins":[0,161,111,26,173,339,261],"mean":71.38,"gini":0.3486,"adultGini":0.2594,"adultMedian":84.63,"top":20.33,"owners":467,"investors":780,"borrowers":11,"loans":111,"repaid":100,"migrants":0},{"r":139,"pop":1066,"births":291,"exits":425,"grown":161,"second":30,"under18":130,"senior":474,"employedBorn":129,"pairs":406,"links":961,"three":302,"parents":572,"married":811,"marriages":252,"q":[0,23.98,80.88,100.83,123.77],"bins":[0,163,111,22,171,321,278],"mean":71.87,"gini":0.3511,"adultGini":0.261,"adultMedian":85.28,"top":20.27,"owners":464,"investors":775,"borrowers":13,"loans":113,"repaid":100,"migrants":0},{"r":140,"pop":1063,"births":293,"exits":430,"grown":164,"second":32,"under18":129,"senior":476,"employedBorn":133,"pairs":408,"links":964,"three":305,"parents":575,"married":815,"marriages":256,"q":[0,23.66,79.91,100.36,123.3],"bins":[0,160,111,29,175,319,269],"mean":71.21,"gini":0.3523,"adultGini":0.2628,"adultMedian":84.83,"top":20.39,"owners":461,"investors":773,"borrowers":11,"loans":113,"repaid":102,"migrants":0},{"r":141,"pop":1059,"births":293,"exits":434,"grown":168,"second":32,"under18":125,"senior":476,"employedBorn":134,"pairs":407,"links":959,"three":301,"parents":572,"married":813,"marriages":256,"q":[0,24.08,79.99,100.6,123.4],"bins":[0,156,113,30,165,322,273],"mean":71.51,"gini":0.3519,"adultGini":0.2651,"adultMedian":84.93,"top":20.3,"owners":458,"investors":772,"borrowers":11,"loans":114,"repaid":103,"migrants":0},{"r":142,"pop":1060,"births":297,"exits":437,"grown":173,"second":35,"under18":124,"senior":478,"employedBorn":140,"pairs":408,"links":964,"three":301,"parents":572,"married":815,"marriages":258,"q":[0,24.55,80.18,101.15,123.71],"bins":[0,157,115,31,164,321,272],"mean":71.48,"gini":0.3539,"adultGini":0.2683,"adultMedian":85.05,"top":20.39,"owners":455,"investors":772,"borrowers":9,"loans":114,"repaid":105,"migrants":0},{"r":143,"pop":1055,"births":299,"exits":444,"grown":174,"second":36,"under18":125,"senior":476,"employedBorn":140,"pairs":406,"links":961,"three":297,"parents":568,"married":811,"marriages":260,"q":[0,24.74,80.74,101.35,124.3],"bins":[0,156,110,38,161,315,275],"mean":71.82,"gini":0.3557,"adultGini":0.2691,"adultMedian":85.5,"top":20.55,"owners":452,"investors":767,"borrowers":9,"loans":114,"repaid":105,"migrants":0},{"r":144,"pop":1054,"births":302,"exits":448,"grown":178,"second":39,"under18":124,"senior":476,"employedBorn":144,"pairs":408,"links":963,"three":295,"parents":567,"married":815,"marriages":264,"q":[0,24.36,80.28,101.5,124.12],"bins":[0,153,112,42,158,309,280],"mean":71.85,"gini":0.3578,"adultGini":0.2721,"adultMedian":85.36,"top":20.68,"owners":452,"investors":764,"borrowers":10,"loans":116,"repaid":106,"migrants":0},{"r":145,"pop":1054,"births":306,"exits":452,"grown":185,"second":43,"under18":121,"senior":479,"employedBorn":147,"pairs":406,"links":966,"three":297,"parents":570,"married":811,"marriages":264,"q":[0,24.64,80.68,101.82,124.91],"bins":[0,152,114,47,152,307,282],"mean":72.07,"gini":0.3598,"adultGini":0.2768,"adultMedian":85.19,"top":20.82,"owners":451,"investors":762,"borrowers":10,"loans":117,"repaid":107,"migrants":0},{"r":146,"pop":1047,"births":306,"exits":459,"grown":190,"second":43,"under18":116,"senior":475,"employedBorn":152,"pairs":402,"links":960,"three":294,"parents":566,"married":803,"marriages":264,"q":[0,25.27,80.82,102.34,125.23],"bins":[0,146,114,50,155,296,286],"mean":72.33,"gini":0.3601,"adultGini":0.2804,"adultMedian":85.33,"top":20.79,"owners":451,"investors":761,"borrowers":12,"loans":119,"repaid":107,"migrants":0},{"r":147,"pop":1046,"births":308,"exits":462,"grown":191,"second":44,"under18":117,"senior":477,"employedBorn":156,"pairs":402,"links":959,"three":293,"parents":566,"married":803,"marriages":266,"q":[0,25.74,80.93,102.45,125.88],"bins":[0,146,114,52,148,300,286],"mean":72.34,"gini":0.3601,"adultGini":0.2796,"adultMedian":85.38,"top":20.79,"owners":451,"investors":763,"borrowers":13,"loans":120,"repaid":107,"migrants":0},{"r":148,"pop":1041,"births":309,"exits":468,"grown":197,"second":45,"under18":112,"senior":481,"employedBorn":159,"pairs":402,"links":958,"three":293,"parents":565,"married":803,"marriages":268,"q":[0,25.17,80.17,102.73,126.64],"bins":[0,142,117,54,149,290,289],"mean":72.61,"gini":0.3618,"adultGini":0.2849,"adultMedian":85.43,"top":21.03,"owners":447,"investors":761,"borrowers":13,"loans":120,"repaid":107,"migrants":0},{"r":149,"pop":1035,"births":309,"exits":474,"grown":198,"second":45,"under18":111,"senior":476,"employedBorn":161,"pairs":399,"links":951,"three":288,"parents":561,"married":797,"marriages":268,"q":[0,25.1,80.41,102.89,127.19],"bins":[0,142,117,54,152,285,285],"mean":72.6,"gini":0.3622,"adultGini":0.2856,"adultMedian":85.37,"top":20.99,"owners":442,"investors":759,"borrowers":13,"loans":120,"repaid":107,"migrants":0},{"r":150,"pop":1031,"births":310,"exits":479,"grown":198,"second":45,"under18":112,"senior":477,"employedBorn":162,"pairs":399,"links":948,"three":283,"parents":558,"married":797,"marriages":271,"q":[0,25.14,79.54,101.86,126.01],"bins":[0,138,117,59,155,284,278],"mean":71.98,"gini":0.3629,"adultGini":0.2853,"adultMedian":84.73,"top":21.07,"owners":439,"investors":754,"borrowers":13,"loans":120,"repaid":107,"migrants":0},{"r":151,"pop":1029,"births":313,"exits":484,"grown":204,"second":48,"under18":109,"senior":476,"employedBorn":168,"pairs":399,"links":946,"three":277,"parents":554,"married":797,"marriages":272,"q":[0,24.96,80.24,103,127.16],"bins":[0,138,120,59,143,284,285],"mean":72.5,"gini":0.3649,"adultGini":0.2897,"adultMedian":85.22,"top":21.06,"owners":437,"investors":754,"borrowers":14,"loans":121,"repaid":107,"migrants":0},{"r":152,"pop":1025,"births":314,"exits":489,"grown":204,"second":49,"under18":110,"senior":475,"employedBorn":170,"pairs":397,"links":940,"three":274,"parents":550,"married":793,"marriages":273,"q":[0,25.38,80.61,103.69,128.3],"bins":[0,137,115,65,137,282,289],"mean":72.9,"gini":0.366,"adultGini":0.2898,"adultMedian":85.54,"top":21.14,"owners":436,"investors":757,"borrowers":13,"loans":122,"repaid":109,"migrants":0},{"r":153,"pop":1019,"births":315,"exits":496,"grown":206,"second":50,"under18":109,"senior":473,"employedBorn":173,"pairs":396,"links":937,"three":270,"parents":546,"married":791,"marriages":275,"q":[0,25.43,80.57,104.03,129.07],"bins":[0,135,117,65,137,277,288],"mean":73.17,"gini":0.3687,"adultGini":0.293,"adultMedian":85.57,"top":21.31,"owners":431,"investors":753,"borrowers":13,"loans":122,"repaid":109,"migrants":0},{"r":154,"pop":1019,"births":318,"exits":499,"grown":210,"second":53,"under18":108,"senior":476,"employedBorn":176,"pairs":398,"links":943,"three":274,"parents":550,"married":795,"marriages":278,"q":[0,25.49,80.42,103.63,128.42],"bins":[0,133,120,67,134,278,287],"mean":73.05,"gini":0.3688,"adultGini":0.294,"adultMedian":85.45,"top":21.29,"owners":430,"investors":752,"borrowers":13,"loans":122,"repaid":109,"migrants":0},{"r":155,"pop":1018,"births":322,"exits":504,"grown":216,"second":57,"under18":106,"senior":474,"employedBorn":183,"pairs":396,"links":944,"three":273,"parents":551,"married":791,"marriages":279,"q":[0,25.73,80.28,104.4,128.96],"bins":[0,136,113,76,134,267,292],"mean":73.06,"gini":0.371,"adultGini":0.2979,"adultMedian":85.55,"top":21.37,"owners":427,"investors":749,"borrowers":12,"loans":122,"repaid":110,"migrants":0},{"r":156,"pop":1016,"births":326,"exits":510,"grown":219,"second":61,"under18":107,"senior":475,"employedBorn":189,"pairs":395,"links":946,"three":275,"parents":553,"married":789,"marriages":280,"q":[0,25.65,80.52,105.02,129.93],"bins":[0,137,109,82,133,259,296],"mean":73.11,"gini":0.3745,"adultGini":0.3009,"adultMedian":85.38,"top":21.57,"owners":423,"investors":743,"borrowers":13,"loans":123,"repaid":110,"migrants":0},{"r":157,"pop":1016,"births":329,"exits":513,"grown":222,"second":64,"under18":107,"senior":477,"employedBorn":191,"pairs":396,"links":948,"three":273,"parents":553,"married":791,"marriages":282,"q":[0,25.37,81.81,105.36,130.44],"bins":[0,139,112,80,127,261,297],"mean":73.26,"gini":0.375,"adultGini":0.3014,"adultMedian":85.74,"top":21.56,"owners":420,"investors":748,"borrowers":12,"loans":123,"repaid":111,"migrants":0},{"r":158,"pop":1012,"births":330,"exits":518,"grown":225,"second":65,"under18":105,"senior":476,"employedBorn":197,"pairs":395,"links":947,"three":273,"parents":552,"married":789,"marriages":283,"q":[0,25.66,81.98,105.67,130.84],"bins":[0,137,111,84,122,259,299],"mean":73.43,"gini":0.3757,"adultGini":0.3034,"adultMedian":86.22,"top":21.69,"owners":417,"investors":747,"borrowers":9,"loans":123,"repaid":114,"migrants":0},{"r":159,"pop":1010,"births":334,"exits":524,"grown":226,"second":69,"under18":108,"senior":476,"employedBorn":198,"pairs":392,"links":950,"three":274,"parents":553,"married":783,"marriages":283,"q":[0,25.61,81.22,105.59,131.69],"bins":[0,138,110,88,124,251,299],"mean":73.19,"gini":0.3796,"adultGini":0.3053,"adultMedian":86.01,"top":21.76,"owners":414,"investors":744,"borrowers":10,"loans":124,"repaid":114,"migrants":0},{"r":160,"pop":1008,"births":336,"exits":528,"grown":228,"second":71,"under18":108,"senior":478,"employedBorn":198,"pairs":392,"links":949,"three":275,"parents":554,"married":783,"marriages":284,"q":[0,25.34,79.68,103.78,130.4],"bins":[0,139,110,89,133,252,285],"mean":72.21,"gini":0.3815,"adultGini":0.3073,"adultMedian":84.97,"top":22.05,"owners":411,"investors":747,"borrowers":9,"loans":124,"repaid":115,"migrants":0},{"r":161,"pop":1002,"births":336,"exits":534,"grown":229,"second":71,"under18":107,"senior":475,"employedBorn":204,"pairs":390,"links":941,"three":270,"parents":550,"married":779,"marriages":285,"q":[0,25.91,80.11,104.39,131.36],"bins":[0,136,108,94,124,250,290],"mean":72.81,"gini":0.3816,"adultGini":0.3076,"adultMedian":85.39,"top":22.15,"owners":407,"investors":745,"borrowers":7,"loans":124,"repaid":117,"migrants":0},{"r":162,"pop":1000,"births":338,"exits":538,"grown":237,"second":73,"under18":101,"senior":477,"employedBorn":204,"pairs":391,"links":941,"three":269,"parents":550,"married":781,"marriages":288,"q":[0,25.66,80.17,104.68,131.83],"bins":[0,130,115,96,121,243,295],"mean":72.89,"gini":0.3814,"adultGini":0.3119,"adultMedian":84.9,"top":21.99,"owners":405,"investors":744,"borrowers":6,"loans":125,"repaid":119,"migrants":0},{"r":163,"pop":1000,"births":340,"exits":540,"grown":240,"second":75,"under18":100,"senior":477,"employedBorn":206,"pairs":391,"links":940,"three":271,"parents":552,"married":781,"marriages":289,"q":[0.22,26,80.41,105.47,131.39],"bins":[0,132,112,98,117,236,305],"mean":73.2,"gini":0.3811,"adultGini":0.3123,"adultMedian":85.5,"top":21.92,"owners":406,"investors":748,"borrowers":9,"loans":128,"repaid":119,"migrants":0},{"r":164,"pop":993,"births":340,"exits":547,"grown":241,"second":75,"under18":99,"senior":474,"employedBorn":210,"pairs":387,"links":933,"three":265,"parents":547,"married":773,"marriages":289,"q":[0.65,26.28,81.25,106.93,133.15],"bins":[0,131,107,103,106,234,312],"mean":74.03,"gini":0.3821,"adultGini":0.3137,"adultMedian":86.38,"top":22.1,"owners":402,"investors":747,"borrowers":11,"loans":130,"repaid":119,"migrants":0},{"r":165,"pop":989,"births":341,"exits":552,"grown":243,"second":76,"under18":98,"senior":478,"employedBorn":216,"pairs":391,"links":926,"three":258,"parents":543,"married":781,"marriages":294,"q":[1.07,26.1,81.05,107.11,133.53],"bins":[0,131,107,104,104,231,312],"mean":74.1,"gini":0.3834,"adultGini":0.3156,"adultMedian":86.66,"top":22.07,"owners":399,"investors":745,"borrowers":11,"loans":130,"repaid":119,"migrants":0},{"r":166,"pop":988,"births":343,"exits":555,"grown":249,"second":78,"under18":94,"senior":482,"employedBorn":219,"pairs":390,"links":930,"three":262,"parents":547,"married":779,"marriages":295,"q":[3.46,26.71,81.45,107.51,133.37],"bins":[0,126,109,109,102,230,312],"mean":74.15,"gini":0.3827,"adultGini":0.3178,"adultMedian":85.82,"top":22.07,"owners":399,"investors":747,"borrowers":11,"loans":131,"repaid":120,"migrants":0},{"r":167,"pop":982,"births":344,"exits":562,"grown":250,"second":79,"under18":94,"senior":478,"employedBorn":222,"pairs":389,"links":925,"three":258,"parents":544,"married":777,"marriages":298,"q":[2.31,26.75,82.18,108.2,134.87],"bins":[0,129,107,108,98,222,318],"mean":74.56,"gini":0.3842,"adultGini":0.319,"adultMedian":86.75,"top":22.27,"owners":396,"investors":741,"borrowers":9,"loans":131,"repaid":122,"migrants":0},{"r":168,"pop":981,"births":347,"exits":566,"grown":255,"second":82,"under18":92,"senior":478,"employedBorn":225,"pairs":388,"links":927,"three":257,"parents":544,"married":775,"marriages":299,"q":[3.41,26.41,82.47,108.36,134.64],"bins":[0,128,112,109,92,225,315],"mean":74.53,"gini":0.385,"adultGini":0.3214,"adultMedian":86.67,"top":22.31,"owners":396,"investors":740,"borrowers":10,"loans":132,"repaid":122,"migrants":0},{"r":169,"pop":979,"births":349,"exits":570,"grown":257,"second":84,"under18":92,"senior":478,"employedBorn":226,"pairs":386,"links":927,"three":257,"parents":542,"married":771,"marriages":299,"q":[3.56,26.27,82.42,108.36,135.58],"bins":[0,127,108,116,87,221,320],"mean":74.91,"gini":0.3877,"adultGini":0.3242,"adultMedian":86.86,"top":22.45,"owners":396,"investors":743,"borrowers":11,"loans":133,"repaid":122,"migrants":0},{"r":170,"pop":976,"births":353,"exits":577,"grown":258,"second":88,"under18":95,"senior":476,"employedBorn":228,"pairs":384,"links":928,"three":260,"parents":543,"married":767,"marriages":301,"q":[1.55,26.03,80.83,107.6,135.77],"bins":[0,127,110,117,91,219,312],"mean":74.14,"gini":0.3912,"adultGini":0.3256,"adultMedian":85.81,"top":22.68,"owners":392,"investors":739,"borrowers":11,"loans":133,"repaid":122,"migrants":0},{"r":171,"pop":970,"births":355,"exits":585,"grown":260,"second":90,"under18":95,"senior":473,"employedBorn":229,"pairs":383,"links":921,"three":256,"parents":539,"married":765,"marriages":303,"q":[1.08,26.29,81.22,108.84,139.19],"bins":[0,131,103,121,83,216,316],"mean":74.67,"gini":0.3936,"adultGini":0.3277,"adultMedian":86.46,"top":22.64,"owners":387,"investors":736,"borrowers":12,"loans":135,"repaid":123,"migrants":0},{"r":172,"pop":966,"births":357,"exits":591,"grown":263,"second":92,"under18":94,"senior":473,"employedBorn":237,"pairs":381,"links":919,"three":250,"parents":535,"married":761,"marriages":304,"q":[1.48,25.6,81.03,110.11,140.59],"bins":[0,125,113,119,82,203,324],"mean":75.05,"gini":0.395,"adultGini":0.3298,"adultMedian":86.62,"top":22.75,"owners":385,"investors":737,"borrowers":13,"loans":136,"repaid":123,"migrants":0},{"r":173,"pop":967,"births":360,"exits":593,"grown":263,"second":95,"under18":97,"senior":474,"employedBorn":240,"pairs":381,"links":924,"three":255,"parents":540,"married":761,"marriages":304,"q":[0,24.97,80.66,110.03,140.75],"bins":[0,130,112,117,82,204,322],"mean":74.95,"gini":0.3965,"adultGini":0.3292,"adultMedian":86.77,"top":22.8,"owners":386,"investors":737,"borrowers":12,"loans":137,"repaid":125,"migrants":0},{"r":174,"pop":965,"births":363,"exits":598,"grown":263,"second":98,"under18":100,"senior":474,"employedBorn":241,"pairs":380,"links":927,"three":258,"parents":544,"married":759,"marriages":306,"q":[0,25.56,80.64,110.89,141.82],"bins":[0,128,107,126,81,197,326],"mean":75.05,"gini":0.3987,"adultGini":0.3292,"adultMedian":87.31,"top":22.91,"owners":383,"investors":735,"borrowers":14,"loans":139,"repaid":125,"migrants":0},{"r":175,"pop":960,"births":365,"exits":605,"grown":267,"second":100,"under18":98,"senior":475,"employedBorn":243,"pairs":379,"links":926,"three":256,"parents":542,"married":757,"marriages":308,"q":[0,26,80.99,111.11,141.79],"bins":[0,123,107,131,78,195,326],"mean":75.07,"gini":0.3989,"adultGini":0.3305,"adultMedian":87.29,"top":22.79,"owners":381,"investors":732,"borrowers":13,"loans":139,"repaid":126,"migrants":0},{"r":176,"pop":965,"births":371,"exits":606,"grown":269,"second":106,"under18":102,"senior":476,"employedBorn":249,"pairs":381,"links":937,"three":261,"parents":547,"married":761,"marriages":310,"q":[0,25.96,80.91,111.15,141.84],"bins":[0,129,107,129,76,196,328],"mean":74.89,"gini":0.4015,"adultGini":0.3308,"adultMedian":87.37,"top":23,"owners":383,"investors":734,"borrowers":15,"loans":141,"repaid":126,"migrants":0},{"r":177,"pop":961,"births":373,"exits":612,"grown":270,"second":108,"under18":103,"senior":477,"employedBorn":250,"pairs":382,"links":937,"three":261,"parents":546,"married":763,"marriages":315,"q":[0,25.62,81.07,111.96,143.22],"bins":[0,130,105,131,73,192,330],"mean":75.19,"gini":0.4038,"adultGini":0.3322,"adultMedian":87.43,"top":23.23,"owners":383,"investors":729,"borrowers":16,"loans":143,"repaid":127,"migrants":0},{"r":178,"pop":955,"births":373,"exits":618,"grown":272,"second":108,"under18":101,"senior":476,"employedBorn":255,"pairs":380,"links":931,"three":257,"parents":543,"married":759,"marriages":315,"q":[0,26.09,81.51,112.68,143.21],"bins":[0,128,102,132,75,188,330],"mean":75.36,"gini":0.4032,"adultGini":0.3326,"adultMedian":87.51,"top":23.12,"owners":379,"investors":727,"borrowers":17,"loans":144,"repaid":127,"migrants":0},{"r":179,"pop":952,"births":375,"exits":623,"grown":272,"second":110,"under18":103,"senior":476,"employedBorn":257,"pairs":378,"links":927,"three":254,"parents":540,"married":755,"marriages":315,"q":[0,25.89,81.94,113.7,145.18],"bins":[0,130,96,135,71,182,338],"mean":75.93,"gini":0.4046,"adultGini":0.3324,"adultMedian":88.69,"top":23.19,"owners":376,"investors":726,"borrowers":18,"loans":145,"repaid":127,"migrants":0},{"r":180,"pop":947,"births":376,"exits":629,"grown":272,"second":111,"under18":104,"senior":473,"employedBorn":258,"pairs":376,"links":925,"three":250,"parents":537,"married":751,"marriages":316,"q":[0,26.29,80.13,112.92,143.24],"bins":[0,126,99,138,76,185,323],"mean":75,"gini":0.4057,"adultGini":0.3323,"adultMedian":87.36,"top":23.16,"owners":373,"investors":722,"borrowers":19,"loans":147,"repaid":128,"migrants":0},{"r":181,"pop":945,"births":377,"exits":632,"grown":276,"second":112,"under18":101,"senior":478,"employedBorn":260,"pairs":375,"links":921,"three":247,"parents":534,"married":749,"marriages":316,"q":[0,26.61,80.84,113.28,143.46],"bins":[0,127,95,141,72,183,327],"mean":75.37,"gini":0.4054,"adultGini":0.3343,"adultMedian":87.31,"top":23.23,"owners":373,"investors":724,"borrowers":20,"loans":149,"repaid":129,"migrants":0},{"r":182,"pop":941,"births":378,"exits":637,"grown":277,"second":113,"under18":101,"senior":479,"employedBorn":263,"pairs":373,"links":915,"three":246,"parents":531,"married":745,"marriages":316,"q":[0,26.97,81.58,114.31,144.89],"bins":[0,130,91,140,71,180,329],"mean":76.02,"gini":0.4056,"adultGini":0.3341,"adultMedian":88.21,"top":23.33,"owners":371,"investors":724,"borrowers":21,"loans":150,"repaid":129,"migrants":0},{"r":183,"pop":934,"births":378,"exits":644,"grown":279,"second":113,"under18":99,"senior":476,"employedBorn":263,"pairs":369,"links":907,"three":242,"parents":525,"married":737,"marriages":316,"q":[0,26.88,82.02,114.56,146.76],"bins":[0,127,87,146,65,175,334],"mean":76.58,"gini":0.4063,"adultGini":0.3359,"adultMedian":88.88,"top":23.3,"owners":369,"investors":721,"borrowers":19,"loans":150,"repaid":131,"migrants":0},{"r":184,"pop":931,"births":380,"exits":649,"grown":282,"second":115,"under18":98,"senior":478,"employedBorn":263,"pairs":368,"links":908,"three":241,"parents":524,"married":735,"marriages":317,"q":[0,27.16,81.82,114.86,147.57],"bins":[0,126,87,148,65,171,334],"mean":76.82,"gini":0.4085,"adultGini":0.3389,"adultMedian":88.59,"top":23.55,"owners":368,"investors":718,"borrowers":22,"loans":153,"repaid":131,"migrants":0},{"r":185,"pop":928,"births":382,"exits":654,"grown":285,"second":117,"under18":97,"senior":478,"employedBorn":267,"pairs":366,"links":908,"three":239,"parents":521,"married":731,"marriages":317,"q":[0,27.31,82.22,115.2,148.56],"bins":[0,126,87,147,63,170,335],"mean":77.19,"gini":0.4097,"adultGini":0.3408,"adultMedian":88.83,"top":23.47,"owners":364,"investors":716,"borrowers":21,"loans":153,"repaid":132,"migrants":0},{"r":186,"pop":926,"births":385,"exits":659,"grown":288,"second":120,"under18":97,"senior":475,"employedBorn":269,"pairs":365,"links":911,"three":238,"parents":519,"married":729,"marriages":318,"q":[0,27.27,82.2,115.34,149.43],"bins":[0,125,85,152,63,167,334],"mean":77.25,"gini":0.4117,"adultGini":0.3428,"adultMedian":88.55,"top":23.62,"owners":362,"investors":714,"borrowers":21,"loans":153,"repaid":132,"migrants":0},{"r":187,"pop":923,"births":388,"exits":665,"grown":291,"second":123,"under18":97,"senior":474,"employedBorn":270,"pairs":364,"links":915,"three":239,"parents":519,"married":727,"marriages":319,"q":[0,27.28,81.72,115.21,149.5],"bins":[0,127,85,152,61,165,333],"mean":76.93,"gini":0.4129,"adultGini":0.344,"adultMedian":88.53,"top":23.73,"owners":359,"investors":711,"borrowers":23,"loans":155,"repaid":132,"migrants":0},{"r":188,"pop":919,"births":390,"exits":671,"grown":293,"second":125,"under18":97,"senior":473,"employedBorn":272,"pairs":360,"links":909,"three":231,"parents":513,"married":719,"marriages":319,"q":[0,27.14,82.34,117.52,150.52],"bins":[0,129,81,157,57,156,339],"mean":77.52,"gini":0.4145,"adultGini":0.3454,"adultMedian":89.4,"top":23.55,"owners":356,"investors":707,"borrowers":23,"loans":156,"repaid":133,"migrants":0},{"r":189,"pop":918,"births":391,"exits":673,"grown":293,"second":126,"under18":98,"senior":476,"employedBorn":272,"pairs":360,"links":908,"three":230,"parents":511,"married":719,"marriages":320,"q":[0,27.38,82.83,118.13,150.72],"bins":[0,130,78,159,59,151,341],"mean":77.84,"gini":0.4142,"adultGini":0.3442,"adultMedian":89.64,"top":23.57,"owners":357,"investors":707,"borrowers":23,"loans":157,"repaid":134,"migrants":0},{"r":190,"pop":915,"births":392,"exits":677,"grown":297,"second":127,"under18":95,"senior":480,"employedBorn":272,"pairs":358,"links":907,"three":229,"parents":509,"married":715,"marriages":321,"q":[0,27.61,81.63,116.4,150.21],"bins":[0,127,81,158,62,155,332],"mean":77.08,"gini":0.4149,"adultGini":0.3471,"adultMedian":88.46,"top":23.79,"owners":355,"investors":707,"borrowers":24,"loans":158,"repaid":134,"migrants":0},{"r":191,"pop":908,"births":393,"exits":685,"grown":299,"second":128,"under18":94,"senior":475,"employedBorn":276,"pairs":357,"links":896,"three":222,"parents":503,"married":713,"marriages":322,"q":[0,27.56,81.38,119.15,152.47],"bins":[0,124,82,158,61,146,337],"mean":77.89,"gini":0.4164,"adultGini":0.3491,"adultMedian":88.96,"top":23.65,"owners":352,"investors":701,"borrowers":20,"loans":158,"repaid":138,"migrants":0},{"r":192,"pop":905,"births":394,"exits":689,"grown":302,"second":129,"under18":92,"senior":476,"employedBorn":277,"pairs":356,"links":894,"three":221,"parents":501,"married":711,"marriages":323,"q":[0,28.16,81.82,119.52,153.16],"bins":[0,125,81,158,57,144,340],"mean":78.21,"gini":0.416,"adultGini":0.3499,"adultMedian":89.17,"top":23.69,"owners":350,"investors":702,"borrowers":20,"loans":159,"repaid":139,"migrants":0},{"r":193,"pop":902,"births":396,"exits":694,"grown":306,"second":131,"under18":90,"senior":474,"employedBorn":279,"pairs":354,"links":890,"three":218,"parents":498,"married":707,"marriages":323,"q":[0.21,28.39,82.38,121.12,154.49],"bins":[0,125,76,163,55,136,347],"mean":78.85,"gini":0.4169,"adultGini":0.3522,"adultMedian":89.66,"top":23.72,"owners":351,"investors":704,"borrowers":22,"loans":162,"repaid":140,"migrants":0},{"r":194,"pop":899,"births":398,"exits":699,"grown":306,"second":133,"under18":92,"senior":475,"employedBorn":282,"pairs":352,"links":891,"three":219,"parents":498,"married":703,"marriages":324,"q":[0,27.95,81.85,121.95,157],"bins":[0,125,75,166,55,130,348],"mean":79.11,"gini":0.4195,"adultGini":0.3534,"adultMedian":89.82,"top":23.72,"owners":349,"investors":704,"borrowers":23,"loans":164,"repaid":141,"migrants":0},{"r":195,"pop":897,"births":400,"exits":703,"grown":308,"second":135,"under18":92,"senior":480,"employedBorn":285,"pairs":352,"links":890,"three":218,"parents":497,"married":703,"marriages":325,"q":[0,28.04,81.91,122.51,157.51],"bins":[0,127,71,166,56,128,349],"mean":79.33,"gini":0.4202,"adultGini":0.354,"adultMedian":90.62,"top":23.83,"owners":349,"investors":702,"borrowers":24,"loans":166,"repaid":142,"migrants":0},{"r":196,"pop":892,"births":401,"exits":709,"grown":309,"second":136,"under18":92,"senior":475,"employedBorn":288,"pairs":351,"links":884,"three":215,"parents":492,"married":701,"marriages":327,"q":[0,27.9,82.01,122.76,158.67],"bins":[0,127,69,169,53,123,351],"mean":79.78,"gini":0.422,"adultGini":0.3555,"adultMedian":91.14,"top":24.06,"owners":348,"investors":697,"borrowers":21,"loans":166,"repaid":145,"migrants":0},{"r":197,"pop":892,"births":404,"exits":712,"grown":309,"second":139,"under18":95,"senior":481,"employedBorn":291,"pairs":349,"links":886,"three":214,"parents":489,"married":697,"marriages":327,"q":[0,28.1,81.68,121.98,158.14],"bins":[0,130,67,167,59,122,347],"mean":79.55,"gini":0.4243,"adultGini":0.3557,"adultMedian":91.02,"top":24.23,"owners":349,"investors":697,"borrowers":22,"loans":168,"repaid":146,"migrants":0},{"r":198,"pop":891,"births":406,"exits":715,"grown":310,"second":141,"under18":96,"senior":481,"employedBorn":293,"pairs":349,"links":885,"three":216,"parents":488,"married":697,"marriages":328,"q":[0,28.32,81.03,121.51,158.38],"bins":[0,128,66,169,62,121,345],"mean":79.64,"gini":0.4253,"adultGini":0.356,"adultMedian":90.12,"top":24.41,"owners":348,"investors":698,"borrowers":23,"loans":169,"repaid":146,"migrants":0},{"r":199,"pop":884,"births":408,"exits":724,"grown":313,"second":143,"under18":95,"senior":476,"employedBorn":293,"pairs":345,"links":884,"three":220,"parents":487,"married":689,"marriages":329,"q":[0,28.85,81.27,122.17,159.14],"bins":[0,128,62,172,59,115,348],"mean":80.16,"gini":0.4274,"adultGini":0.3585,"adultMedian":90.5,"top":24.46,"owners":343,"investors":689,"borrowers":25,"loans":171,"repaid":146,"migrants":0},{"r":200,"pop":882,"births":409,"exits":727,"grown":314,"second":144,"under18":95,"senior":473,"employedBorn":293,"pairs":346,"links":880,"three":218,"parents":486,"married":691,"marriages":330,"q":[0,28.12,80.39,120.94,158.18],"bins":[0,127,64,173,58,116,344],"mean":79.73,"gini":0.428,"adultGini":0.359,"adultMedian":90.3,"top":24.56,"owners":341,"investors":690,"borrowers":24,"loans":171,"repaid":147,"migrants":0},{"r":201,"pop":879,"births":410,"exits":731,"grown":315,"second":145,"under18":95,"senior":469,"employedBorn":297,"pairs":345,"links":875,"three":213,"parents":483,"married":689,"marriages":331,"q":[0,28.18,81.54,121.66,160.26],"bins":[0,127,66,169,57,114,346],"mean":80.02,"gini":0.428,"adultGini":0.3587,"adultMedian":90.69,"top":24.38,"owners":341,"investors":691,"borrowers":24,"loans":172,"repaid":148,"migrants":0},{"r":202,"pop":875,"births":412,"exits":737,"grown":318,"second":147,"under18":94,"senior":463,"employedBorn":299,"pairs":343,"links":867,"three":203,"parents":477,"married":685,"marriages":331,"q":[0,28.12,82.43,122.41,161.57],"bins":[0,129,62,172,52,110,350],"mean":80.52,"gini":0.4291,"adultGini":0.3604,"adultMedian":92.61,"top":24.49,"owners":337,"investors":687,"borrowers":23,"loans":173,"repaid":150,"migrants":0},{"r":203,"pop":874,"births":414,"exits":740,"grown":318,"second":149,"under18":96,"senior":460,"employedBorn":302,"pairs":341,"links":864,"three":200,"parents":476,"married":681,"marriages":331,"q":[0,28.54,82.71,123.15,163.21],"bins":[0,130,65,165,55,110,349],"mean":80.93,"gini":0.4301,"adultGini":0.3598,"adultMedian":93.09,"top":24.56,"owners":336,"investors":686,"borrowers":22,"loans":173,"repaid":151,"migrants":0},{"r":204,"pop":871,"births":415,"exits":744,"grown":322,"second":150,"under18":93,"senior":456,"employedBorn":306,"pairs":340,"links":861,"three":198,"parents":472,"married":679,"marriages":331,"q":[0,29.15,82.63,124,164.97],"bins":[0,130,62,168,52,107,352],"mean":81.45,"gini":0.4313,"adultGini":0.3633,"adultMedian":93.25,"top":24.72,"owners":333,"investors":682,"borrowers":21,"loans":173,"repaid":152,"migrants":0},{"r":205,"pop":868,"births":417,"exits":749,"grown":326,"second":152,"under18":91,"senior":460,"employedBorn":297,"pairs":338,"links":856,"three":198,"parents":471,"married":675,"marriages":331,"q":[0,28.8,82.49,124.37,165.74],"bins":[0,132,58,170,53,102,353],"mean":81.75,"gini":0.432,"adultGini":0.3655,"adultMedian":93.43,"top":24.53,"owners":329,"investors":680,"borrowers":20,"loans":173,"repaid":153,"migrants":0},{"r":206,"pop":867,"births":419,"exits":752,"grown":329,"second":154,"under18":90,"senior":457,"employedBorn":297,"pairs":337,"links":858,"three":201,"parents":474,"married":673,"marriages":331,"q":[0,28.66,82.47,125,166.73],"bins":[0,133,57,169,54,97,357],"mean":82.17,"gini":0.4331,"adultGini":0.3675,"adultMedian":93.68,"top":24.57,"owners":330,"investors":677,"borrowers":22,"loans":176,"repaid":154,"migrants":0},{"r":207,"pop":861,"births":419,"exits":758,"grown":329,"second":154,"under18":90,"senior":458,"employedBorn":292,"pairs":336,"links":852,"three":196,"parents":470,"married":671,"marriages":333,"q":[0,28.88,82.39,126.03,167.58],"bins":[0,129,60,167,57,87,361],"mean":82.76,"gini":0.4335,"adultGini":0.3674,"adultMedian":94.41,"top":24.69,"owners":328,"investors":673,"borrowers":25,"loans":179,"repaid":154,"migrants":0},{"r":208,"pop":862,"births":423,"exits":761,"grown":330,"second":158,"under18":93,"senior":455,"employedBorn":293,"pairs":336,"links":856,"three":195,"parents":470,"married":671,"marriages":333,"q":[0,28.77,81.91,126.12,167.84],"bins":[0,131,62,164,61,84,360],"mean":82.67,"gini":0.4358,"adultGini":0.3676,"adultMedian":94.47,"top":24.73,"owners":328,"investors":670,"borrowers":26,"loans":180,"repaid":154,"migrants":0},{"r":209,"pop":860,"births":423,"exits":763,"grown":334,"second":158,"under18":89,"senior":460,"employedBorn":286,"pairs":335,"links":853,"three":193,"parents":468,"married":669,"marriages":333,"q":[0,29.15,82.32,126.62,168.04],"bins":[0,129,65,162,59,85,360],"mean":82.98,"gini":0.4354,"adultGini":0.3702,"adultMedian":94,"top":24.59,"owners":327,"investors":670,"borrowers":26,"loans":180,"repaid":154,"migrants":0},{"r":210,"pop":859,"births":425,"exits":766,"grown":336,"second":160,"under18":89,"senior":457,"employedBorn":286,"pairs":333,"links":851,"three":191,"parents":467,"married":665,"marriages":333,"q":[0,28.99,81.71,126.92,169.15],"bins":[0,131,65,156,64,84,359],"mean":82.81,"gini":0.4359,"adultGini":0.3707,"adultMedian":94.27,"top":24.63,"owners":326,"investors":670,"borrowers":26,"loans":180,"repaid":154,"migrants":0},{"r":211,"pop":857,"births":427,"exits":770,"grown":336,"second":162,"under18":91,"senior":459,"employedBorn":281,"pairs":333,"links":852,"three":191,"parents":466,"married":665,"marriages":334,"q":[0,28.91,81.48,127.32,169.05],"bins":[0,131,64,156,66,80,360],"mean":82.92,"gini":0.4375,"adultGini":0.3707,"adultMedian":94.38,"top":24.78,"owners":324,"investors":667,"borrowers":25,"loans":180,"repaid":155,"migrants":0},{"r":212,"pop":855,"births":430,"exits":775,"grown":336,"second":165,"under18":94,"senior":454,"employedBorn":284,"pairs":333,"links":849,"three":186,"parents":461,"married":665,"marriages":336,"q":[0,28.75,81.86,128.58,171.77],"bins":[0,134,60,155,64,77,365],"mean":83.5,"gini":0.4392,"adultGini":0.3699,"adultMedian":95.4,"top":24.89,"owners":321,"investors":664,"borrowers":24,"loans":180,"repaid":156,"migrants":0},{"r":213,"pop":854,"births":431,"exits":777,"grown":338,"second":166,"under18":93,"senior":460,"employedBorn":277,"pairs":331,"links":849,"three":186,"parents":462,"married":661,"marriages":336,"q":[0,28.57,81.57,128.73,171.73],"bins":[0,133,61,157,63,76,364],"mean":83.56,"gini":0.4391,"adultGini":0.3706,"adultMedian":95.44,"top":24.88,"owners":319,"investors":664,"borrowers":23,"loans":180,"repaid":157,"migrants":0},{"r":214,"pop":849,"births":431,"exits":782,"grown":340,"second":166,"under18":91,"senior":455,"employedBorn":277,"pairs":332,"links":843,"three":183,"parents":457,"married":663,"marriages":338,"q":[0,28.8,81.87,128.93,175.3],"bins":[0,133,60,156,63,72,365],"mean":84.18,"gini":0.441,"adultGini":0.3739,"adultMedian":95.86,"top":24.96,"owners":314,"investors":659,"borrowers":21,"loans":180,"repaid":159,"migrants":0},{"r":215,"pop":846,"births":432,"exits":786,"grown":340,"second":167,"under18":92,"senior":455,"employedBorn":274,"pairs":331,"links":841,"three":184,"parents":457,"married":661,"marriages":340,"q":[0,28.78,82.36,129.14,176.58],"bins":[0,132,59,158,60,74,363],"mean":84.47,"gini":0.4417,"adultGini":0.3736,"adultMedian":95.8,"top":25.05,"owners":314,"investors":658,"borrowers":21,"loans":180,"repaid":159,"migrants":0},{"r":216,"pop":842,"births":433,"exits":791,"grown":341,"second":168,"under18":92,"senior":450,"employedBorn":277,"pairs":328,"links":835,"three":181,"parents":455,"married":655,"marriages":340,"q":[0,27.67,82.55,130.66,178.74],"bins":[0,131,60,158,59,66,368],"mean":85.07,"gini":0.4425,"adultGini":0.3741,"adultMedian":97.74,"top":25.12,"owners":311,"investors":654,"borrowers":20,"loans":180,"repaid":160,"migrants":0},{"r":217,"pop":840,"births":434,"exits":794,"grown":341,"second":169,"under18":93,"senior":453,"employedBorn":275,"pairs":328,"links":834,"three":180,"parents":453,"married":655,"marriages":341,"q":[0,27.89,82.93,131.25,179.04],"bins":[0,131,56,162,59,63,369],"mean":85.56,"gini":0.4425,"adultGini":0.3731,"adultMedian":98.87,"top":24.96,"owners":312,"investors":651,"borrowers":22,"loans":183,"repaid":161,"migrants":0},{"r":218,"pop":837,"births":435,"exits":798,"grown":343,"second":170,"under18":92,"senior":449,"employedBorn":279,"pairs":327,"links":832,"three":180,"parents":451,"married":653,"marriages":341,"q":[0,28.49,83.36,132.12,180.73],"bins":[0,131,57,158,60,61,370],"mean":86.22,"gini":0.4447,"adultGini":0.3761,"adultMedian":99.2,"top":25.28,"owners":312,"investors":648,"borrowers":24,"loans":185,"repaid":161,"migrants":0},{"r":219,"pop":834,"births":437,"exits":803,"grown":344,"second":172,"under18":93,"senior":448,"employedBorn":275,"pairs":326,"links":831,"three":180,"parents":450,"married":651,"marriages":342,"q":[0,28.59,83.14,132.15,182.58],"bins":[0,133,56,157,57,62,369],"mean":86.34,"gini":0.4458,"adultGini":0.3762,"adultMedian":98.98,"top":25.34,"owners":309,"investors":644,"borrowers":22,"loans":185,"repaid":163,"migrants":0},{"r":220,"pop":829,"births":437,"exits":808,"grown":347,"second":172,"under18":90,"senior":443,"employedBorn":278,"pairs":325,"links":825,"three":177,"parents":446,"married":649,"marriages":343,"q":[0,28.9,84.79,135.03,186.62],"bins":[0,133,49,152,65,60,370],"mean":88.38,"gini":0.4449,"adultGini":0.3773,"adultMedian":100.68,"top":25.07,"owners":310,"investors":640,"borrowers":26,"loans":190,"repaid":164,"migrants":0},{"r":221,"pop":827,"births":437,"exits":810,"grown":349,"second":172,"under18":88,"senior":446,"employedBorn":274,"pairs":325,"links":820,"three":175,"parents":444,"married":649,"marriages":344,"q":[0,29.32,85.37,136.1,187.28],"bins":[0,130,50,155,60,60,372],"mean":89.03,"gini":0.4437,"adultGini":0.3774,"adultMedian":100.91,"top":25.05,"owners":309,"investors":639,"borrowers":27,"loans":191,"repaid":164,"migrants":0},{"r":222,"pop":821,"births":437,"exits":816,"grown":349,"second":172,"under18":88,"senior":440,"employedBorn":278,"pairs":324,"links":813,"three":171,"parents":440,"married":647,"marriages":346,"q":[0,29.53,85.82,138.77,188.43],"bins":[0,128,49,156,59,56,373],"mean":89.76,"gini":0.444,"adultGini":0.3773,"adultMedian":102.96,"top":25.15,"owners":304,"investors":634,"borrowers":26,"loans":191,"repaid":165,"migrants":0},{"r":223,"pop":817,"births":437,"exits":820,"grown":353,"second":172,"under18":84,"senior":439,"employedBorn":277,"pairs":325,"links":809,"three":168,"parents":438,"married":649,"marriages":348,"q":[0,29.59,85.66,139.33,188.88],"bins":[0,128,48,156,59,52,374],"mean":90.18,"gini":0.4437,"adultGini":0.3799,"adultMedian":102.93,"top":24.94,"owners":303,"investors":632,"borrowers":26,"loans":192,"repaid":166,"migrants":0},{"r":224,"pop":811,"births":438,"exits":827,"grown":355,"second":173,"under18":83,"senior":436,"employedBorn":273,"pairs":322,"links":806,"three":167,"parents":437,"married":643,"marriages":348,"q":[0,29.44,85.56,140.27,188.94],"bins":[0,129,47,151,64,47,373],"mean":90.35,"gini":0.4442,"adultGini":0.3808,"adultMedian":103.28,"top":25.07,"owners":299,"investors":627,"borrowers":26,"loans":192,"repaid":166,"migrants":0},{"r":225,"pop":809,"births":438,"exits":829,"grown":357,"second":173,"under18":81,"senior":439,"employedBorn":268,"pairs":321,"links":804,"three":167,"parents":436,"married":641,"marriages":348,"q":[0.02,29.93,85.9,140.37,188.93],"bins":[0,123,49,152,65,46,374],"mean":90.55,"gini":0.4426,"adultGini":0.3805,"adultMedian":103.12,"top":24.8,"owners":299,"investors":626,"borrowers":21,"loans":192,"repaid":171,"migrants":0},{"r":226,"pop":810,"births":440,"exits":830,"grown":357,"second":175,"under18":83,"senior":441,"employedBorn":267,"pairs":322,"links":806,"three":166,"parents":435,"married":643,"marriages":349,"q":[0,30.2,86.31,142.27,189.5],"bins":[0,123,51,149,68,44,375],"mean":90.91,"gini":0.4426,"adultGini":0.3789,"adultMedian":104.55,"top":24.73,"owners":300,"investors":625,"borrowers":21,"loans":193,"repaid":172,"migrants":0},{"r":227,"pop":808,"births":443,"exits":835,"grown":360,"second":178,"under18":83,"senior":438,"employedBorn":267,"pairs":319,"links":806,"three":166,"parents":434,"married":637,"marriages":349,"q":[0,29.5,86.18,142.94,190.15],"bins":[0,126,50,146,68,42,376],"mean":91.04,"gini":0.444,"adultGini":0.3804,"adultMedian":103.55,"top":24.82,"owners":296,"investors":622,"borrowers":20,"loans":193,"repaid":173,"migrants":0},{"r":228,"pop":804,"births":444,"exits":840,"grown":363,"second":179,"under18":81,"senior":437,"employedBorn":263,"pairs":319,"links":801,"three":167,"parents":432,"married":637,"marriages":351,"q":[0.02,29.86,86.38,143.75,191.31],"bins":[0,127,49,144,69,41,374],"mean":91.49,"gini":0.4453,"adultGini":0.3831,"adultMedian":103.46,"top":24.9,"owners":292,"investors":619,"borrowers":21,"loans":194,"repaid":173,"migrants":0},{"r":229,"pop":802,"births":445,"exits":843,"grown":365,"second":180,"under18":80,"senior":435,"employedBorn":262,"pairs":317,"links":799,"three":168,"parents":431,"married":633,"marriages":351,"q":[0,29.65,86.93,144.76,192.56],"bins":[0,128,48,141,70,37,378],"mean":92.38,"gini":0.4447,"adultGini":0.3831,"adultMedian":105.28,"top":24.85,"owners":292,"investors":616,"borrowers":21,"loans":195,"repaid":174,"migrants":0},{"r":230,"pop":794,"births":445,"exits":851,"grown":371,"second":180,"under18":74,"senior":431,"employedBorn":259,"pairs":315,"links":789,"three":164,"parents":426,"married":629,"marriages":353,"q":[1.13,28.94,85.98,144.03,191.16],"bins":[0,127,50,139,69,41,368],"mean":91.82,"gini":0.4463,"adultGini":0.3894,"adultMedian":104.15,"top":24.89,"owners":287,"investors":613,"borrowers":21,"loans":196,"repaid":175,"migrants":0},{"r":231,"pop":793,"births":447,"exits":854,"grown":371,"second":182,"under18":76,"senior":428,"employedBorn":261,"pairs":314,"links":791,"three":164,"parents":425,"married":627,"marriages":354,"q":[0.75,29.52,85.86,144.93,191.9],"bins":[0,128,49,138,68,42,368],"mean":92.2,"gini":0.4466,"adultGini":0.3879,"adultMedian":104.4,"top":24.89,"owners":286,"investors":611,"borrowers":19,"loans":196,"repaid":177,"migrants":0},{"r":232,"pop":793,"births":448,"exits":855,"grown":373,"second":183,"under18":75,"senior":428,"employedBorn":261,"pairs":314,"links":791,"three":162,"parents":424,"married":627,"marriages":354,"q":[1.07,29.5,84.73,144.98,191.78],"bins":[0,126,50,139,68,42,368],"mean":92.27,"gini":0.4461,"adultGini":0.3882,"adultMedian":104.39,"top":24.85,"owners":287,"investors":612,"borrowers":19,"loans":198,"repaid":179,"migrants":0},{"r":233,"pop":792,"births":451,"exits":859,"grown":373,"second":186,"under18":78,"senior":428,"employedBorn":257,"pairs":311,"links":792,"three":160,"parents":421,"married":621,"marriages":354,"q":[0.29,29.4,80.94,146.09,192.35],"bins":[0,127,47,143,65,42,368],"mean":92.53,"gini":0.4481,"adultGini":0.3878,"adultMedian":104.76,"top":24.94,"owners":284,"investors":610,"borrowers":20,"loans":199,"repaid":179,"migrants":0},{"r":234,"pop":786,"births":452,"exits":866,"grown":375,"second":187,"under18":77,"senior":423,"employedBorn":258,"pairs":308,"links":786,"three":158,"parents":416,"married":615,"marriages":354,"q":[0.27,29.22,81.28,147.6,193.51],"bins":[0,127,48,142,63,36,370],"mean":93.26,"gini":0.449,"adultGini":0.3892,"adultMedian":106.72,"top":24.78,"owners":284,"investors":605,"borrowers":23,"loans":202,"repaid":179,"migrants":0},{"r":235,"pop":784,"births":453,"exits":869,"grown":376,"second":188,"under18":77,"senior":423,"employedBorn":257,"pairs":308,"links":786,"three":158,"parents":415,"married":615,"marriages":356,"q":[0.29,29.45,80.56,147.26,193.52],"bins":[0,129,47,140,63,37,368],"mean":93.12,"gini":0.4496,"adultGini":0.3896,"adultMedian":106.35,"top":24.89,"owners":286,"investors":605,"borrowers":24,"loans":205,"repaid":181,"migrants":0},{"r":236,"pop":782,"births":454,"exits":872,"grown":376,"second":189,"under18":78,"senior":421,"employedBorn":260,"pairs":307,"links":781,"three":158,"parents":414,"married":613,"marriages":357,"q":[0.06,29.44,86.68,147.69,194.41],"bins":[0,126,48,136,66,36,370],"mean":93.75,"gini":0.4486,"adultGini":0.3875,"adultMedian":107.28,"top":24.92,"owners":284,"investors":605,"borrowers":24,"loans":206,"repaid":182,"migrants":0},{"r":237,"pop":777,"births":455,"exits":878,"grown":377,"second":190,"under18":78,"senior":421,"employedBorn":256,"pairs":305,"links":774,"three":157,"parents":411,"married":609,"marriages":357,"q":[0.08,29.23,86.62,148.89,196.88],"bins":[0,125,48,135,67,35,367],"mean":94.25,"gini":0.4507,"adultGini":0.3894,"adultMedian":107.55,"top":24.87,"owners":281,"investors":600,"borrowers":25,"loans":207,"repaid":182,"migrants":0},{"r":238,"pop":776,"births":456,"exits":880,"grown":378,"second":191,"under18":78,"senior":420,"employedBorn":255,"pairs":305,"links":776,"three":159,"parents":413,"married":609,"marriages":358,"q":[0.01,29.22,81.71,149.05,197.98],"bins":[0,127,48,130,71,33,367],"mean":94.47,"gini":0.4518,"adultGini":0.3906,"adultMedian":107.42,"top":25.01,"owners":281,"investors":599,"borrowers":26,"loans":208,"repaid":182,"migrants":0},{"r":239,"pop":773,"births":456,"exits":883,"grown":378,"second":191,"under18":78,"senior":421,"employedBorn":253,"pairs":306,"links":772,"three":158,"parents":411,"married":611,"marriages":360,"q":[0.01,29.82,83.04,150.69,198.57],"bins":[0,121,51,132,69,32,368],"mean":95.08,"gini":0.4501,"adultGini":0.3884,"adultMedian":108.24,"top":24.92,"owners":279,"investors":598,"borrowers":26,"loans":209,"repaid":183,"migrants":0},{"r":240,"pop":771,"births":457,"exits":886,"grown":380,"second":192,"under18":77,"senior":422,"employedBorn":252,"pairs":307,"links":769,"three":156,"parents":408,"married":613,"marriages":362,"q":[0.21,29.5,83.32,149.81,196.25],"bins":[0,122,50,132,72,33,362],"mean":94.28,"gini":0.4506,"adultGini":0.3897,"adultMedian":106.35,"top":25.04,"owners":277,"investors":597,"borrowers":25,"loans":209,"repaid":184,"migrants":0},{"r":241,"pop":766,"births":459,"exits":893,"grown":380,"second":194,"under18":79,"senior":418,"employedBorn":252,"pairs":305,"links":765,"three":155,"parents":406,"married":609,"marriages":363,"q":[0,28.87,84.28,150.04,198.54],"bins":[0,123,49,131,70,32,361],"mean":94.7,"gini":0.4531,"adultGini":0.3902,"adultMedian":107.51,"top":25.01,"owners":275,"investors":590,"borrowers":26,"loans":210,"repaid":184,"migrants":0},{"r":242,"pop":764,"births":460,"exits":896,"grown":382,"second":195,"under18":78,"senior":418,"employedBorn":251,"pairs":304,"links":759,"three":155,"parents":405,"married":607,"marriages":364,"q":[0,29.05,87.82,150.82,197.9],"bins":[0,125,47,130,68,32,362],"mean":95.01,"gini":0.4523,"adultGini":0.39,"adultMedian":107.59,"top":24.98,"owners":275,"investors":587,"borrowers":28,"loans":213,"repaid":185,"migrants":0},{"r":243,"pop":763,"births":462,"exits":899,"grown":385,"second":197,"under18":77,"senior":416,"employedBorn":250,"pairs":303,"links":757,"three":154,"parents":404,"married":605,"marriages":364,"q":[0.05,29.32,88.76,151.1,198.23],"bins":[0,122,52,129,67,30,363],"mean":95.31,"gini":0.4526,"adultGini":0.3912,"adultMedian":108.76,"top":24.95,"owners":274,"investors":586,"borrowers":29,"loans":214,"repaid":185,"migrants":0},{"r":244,"pop":758,"births":462,"exits":904,"grown":388,"second":197,"under18":74,"senior":412,"employedBorn":255,"pairs":301,"links":749,"three":152,"parents":400,"married":601,"marriages":365,"q":[0.44,28.63,89.33,152.43,198.82],"bins":[0,118,53,129,65,30,363],"mean":95.87,"gini":0.4523,"adultGini":0.393,"adultMedian":108.7,"top":24.8,"owners":271,"investors":583,"borrowers":29,"loans":215,"repaid":186,"migrants":0},{"r":245,"pop":754,"births":463,"exits":909,"grown":388,"second":198,"under18":75,"senior":410,"employedBorn":254,"pairs":299,"links":745,"three":149,"parents":397,"married":597,"marriages":365,"q":[0.12,29.14,91.4,154.52,199.63],"bins":[0,119,52,128,65,27,363],"mean":96.66,"gini":0.4538,"adultGini":0.3935,"adultMedian":110.63,"top":25.01,"owners":270,"investors":579,"borrowers":28,"loans":216,"repaid":188,"migrants":0},{"r":246,"pop":754,"births":465,"exits":911,"grown":390,"second":200,"under18":75,"senior":409,"employedBorn":253,"pairs":299,"links":749,"three":153,"parents":401,"married":597,"marriages":365,"q":[0.08,28.64,89.83,154.29,199.37],"bins":[0,120,52,128,66,26,362],"mean":96.27,"gini":0.4536,"adultGini":0.3933,"adultMedian":109.98,"top":24.93,"owners":269,"investors":577,"borrowers":28,"loans":217,"repaid":189,"migrants":0},{"r":247,"pop":751,"births":466,"exits":915,"grown":391,"second":201,"under18":75,"senior":407,"employedBorn":253,"pairs":298,"links":747,"three":152,"parents":399,"married":595,"marriages":367,"q":[0.1,28.91,89.48,154.29,199.38],"bins":[0,119,52,127,68,26,359],"mean":96.53,"gini":0.4552,"adultGini":0.3948,"adultMedian":110.8,"top":25.13,"owners":269,"investors":575,"borrowers":30,"loans":221,"repaid":191,"migrants":0},{"r":248,"pop":748,"births":468,"exits":920,"grown":392,"second":203,"under18":76,"senior":406,"employedBorn":249,"pairs":295,"links":744,"three":155,"parents":399,"married":589,"marriages":367,"q":[0,28.7,89.62,156.16,199.94],"bins":[0,121,53,120,69,26,359],"mean":96.87,"gini":0.4553,"adultGini":0.3937,"adultMedian":111.13,"top":24.87,"owners":266,"investors":573,"borrowers":30,"loans":221,"repaid":191,"migrants":0},{"r":249,"pop":747,"births":470,"exits":923,"grown":393,"second":205,"under18":77,"senior":405,"employedBorn":248,"pairs":295,"links":745,"three":154,"parents":399,"married":589,"marriages":367,"q":[0,28.56,89.4,156.91,199.99],"bins":[0,121,55,120,69,24,358],"mean":96.96,"gini":0.4571,"adultGini":0.3947,"adultMedian":111.49,"top":25.01,"owners":266,"investors":575,"borrowers":30,"loans":222,"repaid":192,"migrants":0},{"r":250,"pop":740,"births":470,"exits":930,"grown":393,"second":205,"under18":77,"senior":399,"employedBorn":248,"pairs":290,"links":732,"three":152,"parents":392,"married":579,"marriages":367,"q":[0,28.7,92.87,158.39,199.19],"bins":[0,119,54,125,58,27,357],"mean":97.01,"gini":0.4559,"adultGini":0.3927,"adultMedian":112.03,"top":24.8,"owners":261,"investors":569,"borrowers":27,"loans":222,"repaid":195,"migrants":0},{"r":251,"pop":738,"births":470,"exits":932,"grown":394,"second":205,"under18":76,"senior":401,"employedBorn":245,"pairs":291,"links":729,"three":151,"parents":390,"married":581,"marriages":368,"q":[0,28.5,92.48,158.41,199.08],"bins":[0,117,55,124,60,26,356],"mean":97.28,"gini":0.4566,"adultGini":0.3942,"adultMedian":112.02,"top":25,"owners":261,"investors":569,"borrowers":27,"loans":223,"repaid":196,"migrants":0},{"r":252,"pop":737,"births":472,"exits":935,"grown":396,"second":207,"under18":76,"senior":399,"employedBorn":244,"pairs":290,"links":733,"three":155,"parents":394,"married":579,"marriages":368,"q":[0,28.38,89.03,157.09,199.2],"bins":[0,115,59,121,62,25,355],"mean":97.23,"gini":0.458,"adultGini":0.3956,"adultMedian":110.14,"top":25.18,"owners":259,"investors":568,"borrowers":28,"loans":224,"repaid":196,"migrants":0},{"r":253,"pop":733,"births":472,"exits":939,"grown":398,"second":207,"under18":74,"senior":400,"employedBorn":239,"pairs":290,"links":730,"three":155,"parents":392,"married":579,"marriages":370,"q":[0,28.77,90.93,157.06,199.64],"bins":[0,113,61,118,62,27,352],"mean":97.09,"gini":0.4557,"adultGini":0.3946,"adultMedian":109.77,"top":25.03,"owners":257,"investors":565,"borrowers":28,"loans":225,"repaid":197,"migrants":0},{"r":254,"pop":728,"births":475,"exits":947,"grown":400,"second":210,"under18":75,"senior":393,"employedBorn":240,"pairs":285,"links":728,"three":158,"parents":392,"married":569,"marriages":370,"q":[0,28.03,88.81,159.49,200.41],"bins":[0,115,59,120,60,26,348],"mean":97.54,"gini":0.46,"adultGini":0.398,"adultMedian":111.16,"top":25.11,"owners":253,"investors":560,"borrowers":29,"loans":226,"repaid":197,"migrants":0},{"r":255,"pop":726,"births":476,"exits":950,"grown":400,"second":211,"under18":76,"senior":392,"employedBorn":240,"pairs":286,"links":726,"three":158,"parents":392,"married":571,"marriages":371,"q":[0,27.9,89.14,161.06,201.51],"bins":[0,116,57,118,63,22,350],"mean":98.33,"gini":0.4605,"adultGini":0.3975,"adultMedian":113.24,"top":25.19,"owners":252,"investors":558,"borrowers":30,"loans":227,"repaid":197,"migrants":0},{"r":256,"pop":727,"births":478,"exits":951,"grown":401,"second":213,"under18":77,"senior":393,"employedBorn":241,"pairs":287,"links":728,"three":162,"parents":395,"married":573,"marriages":373,"q":[0,27.73,88.8,160.81,201.33],"bins":[0,115,60,118,61,25,348],"mean":98.25,"gini":0.4605,"adultGini":0.3966,"adultMedian":113.93,"top":25.16,"owners":251,"investors":558,"borrowers":27,"loans":227,"repaid":200,"migrants":0},{"r":257,"pop":722,"births":479,"exits":957,"grown":404,"second":214,"under18":75,"senior":390,"employedBorn":238,"pairs":285,"links":724,"three":162,"parents":394,"married":569,"marriages":373,"q":[0,27.88,87.28,161.3,201.64],"bins":[0,114,62,111,63,27,345],"mean":98.09,"gini":0.4584,"adultGini":0.3957,"adultMedian":112.91,"top":25.01,"owners":249,"investors":553,"borrowers":29,"loans":230,"repaid":201,"migrants":0},{"r":258,"pop":720,"births":480,"exits":960,"grown":406,"second":215,"under18":74,"senior":392,"employedBorn":236,"pairs":285,"links":722,"three":163,"parents":394,"married":569,"marriages":374,"q":[0,27.58,89.12,161.22,201.43],"bins":[0,113,63,108,65,24,347],"mean":98.21,"gini":0.458,"adultGini":0.3959,"adultMedian":113.16,"top":24.75,"owners":247,"investors":551,"borrowers":27,"loans":230,"repaid":203,"migrants":0},{"r":259,"pop":717,"births":480,"exits":963,"grown":408,"second":215,"under18":72,"senior":390,"employedBorn":237,"pairs":284,"links":718,"three":160,"parents":392,"married":567,"marriages":374,"q":[0,28.23,84.9,163.03,200.83],"bins":[0,112,63,110,64,23,345],"mean":98.39,"gini":0.4584,"adultGini":0.3979,"adultMedian":114.81,"top":24.87,"owners":246,"investors":549,"borrowers":27,"loans":230,"repaid":203,"migrants":0},{"r":260,"pop":714,"births":480,"exits":966,"grown":409,"second":215,"under18":71,"senior":390,"employedBorn":235,"pairs":283,"links":714,"three":160,"parents":390,"married":565,"marriages":375,"q":[0.01,27.95,89.41,162.54,199.9],"bins":[0,111,63,109,64,23,344],"mean":98.47,"gini":0.4572,"adultGini":0.3973,"adultMedian":114.26,"top":24.91,"owners":247,"investors":548,"borrowers":28,"loans":231,"repaid":203,"migrants":0},{"r":261,"pop":710,"births":480,"exits":970,"grown":410,"second":215,"under18":70,"senior":389,"employedBorn":233,"pairs":281,"links":707,"three":160,"parents":387,"married":561,"marriages":375,"q":[0.2,26.94,92.13,163.14,199.84],"bins":[0,107,66,107,63,22,345],"mean":99.01,"gini":0.456,"adultGini":0.3965,"adultMedian":114.92,"top":24.69,"owners":243,"investors":549,"borrowers":28,"loans":231,"repaid":203,"migrants":0},{"r":262,"pop":706,"births":481,"exits":975,"grown":412,"second":216,"under18":69,"senior":384,"employedBorn":233,"pairs":279,"links":703,"three":160,"parents":386,"married":557,"marriages":375,"q":[0.9,26.6,92.43,163.85,202.97],"bins":[0,106,66,104,66,21,343],"mean":99.55,"gini":0.457,"adultGini":0.3982,"adultMedian":115.98,"top":24.83,"owners":241,"investors":545,"borrowers":28,"loans":232,"repaid":204,"migrants":0},{"r":263,"pop":704,"births":482,"exits":978,"grown":414,"second":217,"under18":68,"senior":383,"employedBorn":232,"pairs":279,"links":703,"three":161,"parents":387,"married":557,"marriages":375,"q":[2.22,25.98,89.72,163.88,203.06],"bins":[0,107,64,107,65,20,341],"mean":99.38,"gini":0.4579,"adultGini":0.4,"adultMedian":113.82,"top":24.96,"owners":241,"investors":543,"borrowers":28,"loans":233,"repaid":205,"migrants":0},{"r":264,"pop":703,"births":484,"exits":981,"grown":415,"second":219,"under18":69,"senior":383,"employedBorn":230,"pairs":276,"links":702,"three":161,"parents":384,"married":551,"marriages":375,"q":[0.57,25.58,92.24,164.4,203.23],"bins":[0,109,63,103,65,21,342],"mean":99.76,"gini":0.4575,"adultGini":0.3985,"adultMedian":113.89,"top":24.92,"owners":240,"investors":541,"borrowers":27,"loans":233,"repaid":206,"migrants":0},{"r":265,"pop":697,"births":484,"exits":987,"grown":417,"second":219,"under18":67,"senior":381,"employedBorn":228,"pairs":274,"links":696,"three":158,"parents":381,"married":547,"marriages":376,"q":[2.06,25.91,92.35,165.81,205.76],"bins":[0,105,66,105,61,22,338],"mean":100.46,"gini":0.4588,"adultGini":0.4012,"adultMedian":114.03,"top":24.83,"owners":237,"investors":536,"borrowers":27,"loans":235,"repaid":208,"migrants":0},{"r":266,"pop":696,"births":486,"exits":990,"grown":419,"second":221,"under18":67,"senior":380,"employedBorn":228,"pairs":274,"links":696,"three":155,"parents":379,"married":547,"marriages":376,"q":[2.08,25.42,90.34,166.92,206],"bins":[0,104,68,102,65,20,337],"mean":100.46,"gini":0.4595,"adultGini":0.4019,"adultMedian":113.67,"top":24.8,"owners":236,"investors":535,"borrowers":26,"loans":237,"repaid":211,"migrants":0},{"r":267,"pop":695,"births":488,"exits":993,"grown":419,"second":223,"under18":69,"senior":380,"employedBorn":225,"pairs":274,"links":692,"three":156,"parents":380,"married":547,"marriages":378,"q":[0.12,25.64,93.08,168.17,205.14],"bins":[0,106,65,102,63,19,340],"mean":100.65,"gini":0.4586,"adultGini":0.3989,"adultMedian":116.74,"top":24.74,"owners":234,"investors":532,"borrowers":27,"loans":238,"repaid":211,"migrants":0},{"r":268,"pop":688,"births":488,"exits":1000,"grown":423,"second":223,"under18":65,"senior":374,"employedBorn":226,"pairs":269,"links":686,"three":154,"parents":376,"married":537,"marriages":378,"q":[2.56,25.41,90.89,169.61,208.56],"bins":[0,103,68,102,63,17,335],"mean":101.34,"gini":0.4625,"adultGini":0.4064,"adultMedian":115.96,"top":25.09,"owners":232,"investors":528,"borrowers":25,"loans":239,"repaid":214,"migrants":0},{"r":269,"pop":687,"births":489,"exits":1002,"grown":423,"second":224,"under18":66,"senior":376,"employedBorn":223,"pairs":269,"links":686,"three":152,"parents":375,"married":537,"marriages":379,"q":[2.28,25,89.56,169.83,207.66],"bins":[0,102,70,102,62,19,332],"mean":101.41,"gini":0.4638,"adultGini":0.4068,"adultMedian":115.48,"top":25.27,"owners":232,"investors":528,"borrowers":23,"loans":239,"repaid":216,"migrants":0},{"r":270,"pop":685,"births":492,"exits":1007,"grown":425,"second":227,"under18":67,"senior":377,"employedBorn":220,"pairs":271,"links":688,"three":150,"parents":375,"married":541,"marriages":382,"q":[0.15,24.07,87.8,170.75,206.7],"bins":[0,106,68,102,61,16,332],"mean":101.24,"gini":0.4653,"adultGini":0.4074,"adultMedian":116.11,"top":25.29,"owners":231,"investors":524,"borrowers":19,"loans":239,"repaid":220,"migrants":0},{"r":271,"pop":684,"births":494,"exits":1010,"grown":427,"second":229,"under18":67,"senior":375,"employedBorn":219,"pairs":268,"links":688,"three":150,"parents":373,"married":535,"marriages":382,"q":[0.11,24.08,90.42,171.18,207.24],"bins":[0,107,70,98,59,18,332],"mean":101.51,"gini":0.4658,"adultGini":0.4078,"adultMedian":116.63,"top":25.34,"owners":230,"investors":524,"borrowers":18,"loans":239,"repaid":221,"migrants":0},{"r":272,"pop":680,"births":495,"exits":1015,"grown":430,"second":230,"under18":65,"senior":375,"employedBorn":216,"pairs":266,"links":688,"three":152,"parents":374,"married":531,"marriages":382,"q":[1.84,24.2,89.7,170.51,205.86],"bins":[0,106,67,103,57,20,327],"mean":100.69,"gini":0.4654,"adultGini":0.4089,"adultMedian":113.37,"top":25.06,"owners":228,"investors":520,"borrowers":19,"loans":240,"repaid":221,"migrants":0},{"r":273,"pop":681,"births":496,"exits":1015,"grown":431,"second":231,"under18":65,"senior":376,"employedBorn":217,"pairs":266,"links":690,"three":154,"parents":376,"married":531,"marriages":382,"q":[2.06,24.28,89.53,170.1,205.57],"bins":[0,105,68,104,57,21,326],"mean":100.54,"gini":0.4651,"adultGini":0.4087,"adultMedian":113,"top":25.33,"owners":228,"investors":521,"borrowers":19,"loans":240,"repaid":221,"migrants":0},{"r":274,"pop":678,"births":497,"exits":1019,"grown":431,"second":232,"under18":66,"senior":378,"employedBorn":212,"pairs":266,"links":685,"three":153,"parents":374,"married":531,"marriages":384,"q":[0.95,23.22,82.69,171.02,207.21],"bins":[0,105,69,102,56,20,326],"mean":100.93,"gini":0.4647,"adultGini":0.407,"adultMedian":115.34,"top":25,"owners":229,"investors":517,"borrowers":19,"loans":241,"repaid":222,"migrants":0},{"r":275,"pop":672,"births":497,"exits":1025,"grown":432,"second":232,"under18":65,"senior":373,"employedBorn":212,"pairs":264,"links":679,"three":149,"parents":370,"married":527,"marriages":384,"q":[0.85,23.3,79.91,172.24,207.98],"bins":[0,103,70,102,56,19,322],"mean":101.69,"gini":0.4671,"adultGini":0.4101,"adultMedian":114.39,"top":25.42,"owners":226,"investors":511,"borrowers":18,"loans":241,"repaid":223,"migrants":0},{"r":276,"pop":668,"births":498,"exits":1030,"grown":433,"second":233,"under18":65,"senior":368,"employedBorn":214,"pairs":266,"links":678,"three":146,"parents":368,"married":531,"marriages":387,"q":[0.92,23.02,78.81,171.71,207.26],"bins":[0,100,74,102,55,18,319],"mean":101.06,"gini":0.4675,"adultGini":0.41,"adultMedian":112.76,"top":25.17,"owners":223,"investors":507,"borrowers":18,"loans":241,"repaid":223,"migrants":0},{"r":277,"pop":662,"births":498,"exits":1036,"grown":434,"second":233,"under18":64,"senior":362,"employedBorn":216,"pairs":264,"links":673,"three":145,"parents":365,"married":527,"marriages":388,"q":[0.79,23.55,79.25,172.1,207.54],"bins":[0,98,74,103,53,18,316],"mean":101.15,"gini":0.468,"adultGini":0.4111,"adultMedian":112.43,"top":25.4,"owners":217,"investors":502,"borrowers":16,"loans":241,"repaid":225,"migrants":0},{"r":278,"pop":660,"births":499,"exits":1039,"grown":435,"second":234,"under18":64,"senior":365,"employedBorn":211,"pairs":263,"links":672,"three":144,"parents":363,"married":525,"marriages":388,"q":[0.73,23.76,78.14,172.16,207.6],"bins":[0,99,71,104,54,18,314],"mean":101.27,"gini":0.469,"adultGini":0.412,"adultMedian":112.27,"top":25.27,"owners":215,"investors":501,"borrowers":14,"loans":241,"repaid":227,"migrants":0},{"r":279,"pop":660,"births":501,"exits":1041,"grown":437,"second":236,"under18":64,"senior":363,"employedBorn":213,"pairs":261,"links":672,"three":144,"parents":361,"married":521,"marriages":388,"q":[0.3,23.44,79.38,171.57,207.8],"bins":[0,99,72,102,54,17,316],"mean":101.3,"gini":0.4687,"adultGini":0.4116,"adultMedian":112.59,"top":25.23,"owners":215,"investors":500,"borrowers":15,"loans":242,"repaid":227,"migrants":0},{"r":280,"pop":657,"births":503,"exits":1046,"grown":437,"second":238,"under18":66,"senior":360,"employedBorn":213,"pairs":260,"links":668,"three":143,"parents":358,"married":519,"marriages":389,"q":[0.13,22.98,78.73,171.05,207.17],"bins":[0,100,76,100,50,19,312],"mean":100.73,"gini":0.4721,"adultGini":0.4131,"adultMedian":113.51,"top":25.55,"owners":212,"investors":496,"borrowers":14,"loans":242,"repaid":228,"migrants":0},{"r":281,"pop":655,"births":503,"exits":1048,"grown":437,"second":238,"under18":66,"senior":358,"employedBorn":213,"pairs":261,"links":664,"three":142,"parents":356,"married":521,"marriages":391,"q":[0.09,23.38,78.33,171.05,206.09],"bins":[0,99,75,101,50,17,313],"mean":100.79,"gini":0.471,"adultGini":0.4117,"adultMedian":113.59,"top":25.55,"owners":213,"investors":495,"borrowers":15,"loans":243,"repaid":228,"migrants":0},{"r":282,"pop":651,"births":504,"exits":1053,"grown":437,"second":239,"under18":67,"senior":357,"employedBorn":213,"pairs":260,"links":658,"three":141,"parents":352,"married":519,"marriages":393,"q":[0,23.8,89.62,171.99,207.77],"bins":[0,97,77,99,46,19,313],"mean":101.57,"gini":0.4694,"adultGini":0.4086,"adultMedian":118.67,"top":25.5,"owners":213,"investors":492,"borrowers":17,"loans":245,"repaid":228,"migrants":0},{"r":283,"pop":648,"births":504,"exits":1056,"grown":437,"second":239,"under18":67,"senior":360,"employedBorn":207,"pairs":260,"links":654,"three":139,"parents":350,"married":519,"marriages":394,"q":[0,24.32,89.79,172.49,208.46],"bins":[0,98,74,98,48,18,312],"mean":101.95,"gini":0.4688,"adultGini":0.4075,"adultMedian":118.62,"top":25.26,"owners":212,"investors":492,"borrowers":18,"loans":246,"repaid":228,"migrants":0},{"r":284,"pop":645,"births":505,"exits":1060,"grown":438,"second":240,"under18":67,"senior":359,"employedBorn":206,"pairs":259,"links":650,"three":140,"parents":349,"married":517,"marriages":394,"q":[0,24.02,89.01,173.3,209.67],"bins":[0,98,71,100,48,16,312],"mean":102.04,"gini":0.4691,"adultGini":0.4076,"adultMedian":118.82,"top":25.3,"owners":210,"investors":490,"borrowers":18,"loans":246,"repaid":228,"migrants":0},{"r":285,"pop":640,"births":505,"exits":1065,"grown":438,"second":240,"under18":67,"senior":357,"employedBorn":205,"pairs":256,"links":640,"three":138,"parents":344,"married":511,"marriages":394,"q":[0,23.86,90.39,173.59,212.44],"bins":[0,96,70,99,46,16,313],"mean":102.97,"gini":0.4674,"adultGini":0.4052,"adultMedian":120.74,"top":25.05,"owners":208,"investors":485,"borrowers":19,"loans":247,"repaid":228,"migrants":0},{"r":286,"pop":640,"births":507,"exits":1067,"grown":440,"second":242,"under18":67,"senior":355,"employedBorn":208,"pairs":256,"links":640,"three":137,"parents":342,"married":511,"marriages":395,"q":[0,23.79,89.69,172.7,213.31],"bins":[0,98,68,99,47,16,312],"mean":102.67,"gini":0.4679,"adultGini":0.4057,"adultMedian":122.02,"top":25.06,"owners":208,"investors":483,"borrowers":19,"loans":248,"repaid":229,"migrants":0},{"r":287,"pop":638,"births":508,"exits":1070,"grown":443,"second":243,"under18":65,"senior":355,"employedBorn":206,"pairs":254,"links":637,"three":135,"parents":339,"married":507,"marriages":395,"q":[0,22.96,93.87,173.13,215.06],"bins":[0,98,68,98,46,14,314],"mean":103.4,"gini":0.4674,"adultGini":0.407,"adultMedian":124.3,"top":25.12,"owners":207,"investors":483,"borrowers":19,"loans":249,"repaid":230,"migrants":0},{"r":288,"pop":632,"births":509,"exits":1077,"grown":444,"second":244,"under18":65,"senior":349,"employedBorn":205,"pairs":254,"links":634,"three":134,"parents":338,"married":507,"marriages":396,"q":[0,23.09,90.02,174.4,215.41],"bins":[0,99,68,95,49,13,308],"mean":103.52,"gini":0.4717,"adultGini":0.4111,"adultMedian":122.62,"top":25.61,"owners":204,"investors":476,"borrowers":18,"loans":249,"repaid":231,"migrants":0},{"r":289,"pop":629,"births":510,"exits":1081,"grown":445,"second":245,"under18":65,"senior":347,"employedBorn":204,"pairs":253,"links":628,"three":136,"parents":336,"married":505,"marriages":398,"q":[0,23.53,92.43,176.01,215.03],"bins":[0,100,67,94,46,15,307],"mean":103.89,"gini":0.4713,"adultGini":0.4103,"adultMedian":124.07,"top":25.3,"owners":203,"investors":477,"borrowers":18,"loans":250,"repaid":232,"migrants":0},{"r":290,"pop":627,"births":511,"exits":1084,"grown":445,"second":246,"under18":66,"senior":344,"employedBorn":205,"pairs":252,"links":628,"three":135,"parents":335,"married":503,"marriages":398,"q":[0,23.51,88.17,173.47,214.07],"bins":[0,98,71,94,44,17,303],"mean":103,"gini":0.4731,"adultGini":0.4111,"adultMedian":123.3,"top":25.55,"owners":201,"investors":475,"borrowers":17,"loans":250,"repaid":233,"migrants":0},{"r":291,"pop":624,"births":512,"exits":1088,"grown":447,"second":247,"under18":65,"senior":341,"employedBorn":205,"pairs":249,"links":626,"three":137,"parents":335,"married":497,"marriages":398,"q":[0,23.21,89.81,172.81,214.03],"bins":[0,95,71,97,41,21,299],"mean":103.03,"gini":0.4738,"adultGini":0.4126,"adultMedian":121.96,"top":25.71,"owners":200,"investors":474,"borrowers":17,"loans":251,"repaid":234,"migrants":0},{"r":292,"pop":620,"births":513,"exits":1093,"grown":448,"second":248,"under18":65,"senior":344,"employedBorn":198,"pairs":248,"links":619,"three":133,"parents":332,"married":495,"marriages":398,"q":[0,23.06,87.08,174.05,214.44],"bins":[0,94,71,96,43,16,300],"mean":103.77,"gini":0.4748,"adultGini":0.4133,"adultMedian":123.72,"top":25.56,"owners":199,"investors":471,"borrowers":14,"loans":251,"repaid":237,"migrants":0},{"r":293,"pop":618,"births":514,"exits":1096,"grown":451,"second":249,"under18":63,"senior":344,"employedBorn":197,"pairs":247,"links":617,"three":132,"parents":330,"married":493,"marriages":398,"q":[0,23.68,90.82,174.87,214.27],"bins":[0,94,70,93,46,16,299],"mean":104.13,"gini":0.4739,"adultGini":0.4141,"adultMedian":123.84,"top":25.52,"owners":197,"investors":468,"borrowers":12,"loans":251,"repaid":239,"migrants":0},{"r":294,"pop":615,"births":515,"exits":1100,"grown":452,"second":250,"under18":63,"senior":341,"employedBorn":196,"pairs":243,"links":615,"three":134,"parents":330,"married":485,"marriages":398,"q":[0,23.53,94.1,176.88,218.23],"bins":[0,95,66,95,44,14,301],"mean":104.91,"gini":0.4741,"adultGini":0.4141,"adultMedian":123.8,"top":25.63,"owners":197,"investors":465,"borrowers":12,"loans":252,"repaid":240,"migrants":0},{"r":295,"pop":613,"births":515,"exits":1102,"grown":453,"second":250,"under18":62,"senior":339,"employedBorn":196,"pairs":242,"links":613,"three":134,"parents":329,"married":483,"marriages":398,"q":[0.01,23.91,93.86,176.8,215.49],"bins":[0,93,66,96,43,15,300],"mean":104.92,"gini":0.4726,"adultGini":0.4132,"adultMedian":123.21,"top":25.59,"owners":198,"investors":466,"borrowers":13,"loans":253,"repaid":240,"migrants":0},{"r":296,"pop":606,"births":515,"exits":1109,"grown":454,"second":250,"under18":61,"senior":334,"employedBorn":194,"pairs":239,"links":599,"three":129,"parents":322,"married":477,"marriages":398,"q":[0.05,24.07,96.6,177.99,219.14],"bins":[0,90,69,95,40,13,299],"mean":105.96,"gini":0.4708,"adultGini":0.4116,"adultMedian":127.31,"top":25.27,"owners":195,"investors":463,"borrowers":12,"loans":253,"repaid":241,"migrants":0},{"r":297,"pop":604,"births":516,"exits":1112,"grown":455,"second":251,"under18":61,"senior":337,"employedBorn":188,"pairs":237,"links":595,"three":129,"parents":321,"married":473,"marriages":398,"q":[0.01,23.9,99.64,178.84,219.18],"bins":[0,91,67,93,40,12,301],"mean":106.47,"gini":0.4694,"adultGini":0.4098,"adultMedian":128.37,"top":25.24,"owners":196,"investors":460,"borrowers":13,"loans":254,"repaid":241,"migrants":0},{"r":298,"pop":600,"births":518,"exits":1118,"grown":456,"second":253,"under18":62,"senior":332,"employedBorn":188,"pairs":234,"links":588,"three":125,"parents":316,"married":467,"marriages":398,"q":[0,23.92,99.9,180.75,220.32],"bins":[0,89,70,94,35,12,300],"mean":107.26,"gini":0.4705,"adultGini":0.4095,"adultMedian":130.88,"top":25.07,"owners":196,"investors":457,"borrowers":15,"loans":257,"repaid":242,"migrants":0},{"r":299,"pop":598,"births":519,"exits":1121,"grown":456,"second":254,"under18":63,"senior":334,"employedBorn":183,"pairs":234,"links":589,"three":126,"parents":317,"married":467,"marriages":399,"q":[0,24.32,98.22,180.8,221.01],"bins":[0,88,68,97,36,13,296],"mean":107.14,"gini":0.4722,"adultGini":0.4101,"adultMedian":130.17,"top":25.26,"owners":194,"investors":455,"borrowers":14,"loans":257,"repaid":243,"migrants":0},{"r":300,"pop":598,"births":519,"exits":1121,"grown":456,"second":254,"under18":63,"senior":334,"employedBorn":183,"pairs":234,"links":589,"three":126,"parents":317,"married":467,"marriages":399,"q":[0,24.01,99.14,181.69,222.38],"bins":[0,88,72,93,36,13,296],"mean":107.51,"gini":0.4722,"adultGini":0.41,"adultMedian":131.05,"top":25.23,"owners":195,"investors":455,"borrowers":15,"loans":258,"repaid":243,"migrants":0}]}
;
const fmt=x=>x.toLocaleString('zh-CN',{maximumFractionDigits:2});
const money=x=>fmt(+(x||0).toFixed(1));
const series=[
 [['pop','镇上人口','#21684e'],['births','累计出生','#bc6538'],['exits','累计离镇','#6278a5']],
 [['pairs','在婚伴侣','#21684e'],['links','亲子关系','#bc6538'],['three','三代同镇','#6278a5']],
 [['median','中位数','#21684e'],['p90','第 90 百分位','#bc6538'],['p10','第 10 百分位','#6278a5']]
];
const value=(d,k)=>k==='median'?d.q[2]:k==='p90'?d.q[4]:k==='p10'?d.q[0]:d[k];
const tabs=['人口','家人','净资产'];
function chart(rows,i,tab){
 const keys=series[tab],first=rows[0].r,maxR=Math.max(first+1,rows.at(-1).r);
 const upper=Math.max(1,...rows.flatMap(d=>keys.map(([k])=>value(d,k))));
 const high=Math.ceil(upper/(upper>500?200:upper>100?50:10))*(upper>500?200:upper>100?50:10);
 const low=Math.min(0,Math.floor(Math.min(...rows.flatMap(d=>keys.map(([k])=>value(d,k))))));
 const y=n=>11+114*(high-n)/(high-low),x=d=>39+279*(d.r-first)/(maxR-first);
 const d=rows[i];
 const t=[first,Math.floor((first+maxR)/2),rows.at(-1).r];
 return `<div class="geneLegend">${keys.map(([key,label,color])=>`<span style="--ink:${color}"><i></i>${label}<b>${fmt(value(d,key))}</b></span>`).join('')}</div>
 <svg viewBox="0 0 330 150" role="img" aria-label="${tabs[tab]}走势，第 ${d.r} 回合，${keys.map(([k,t])=>t+fmt(value(d,k))).join('，')}">
 ${[high,(high+low)/2,low].map(v=>`<path stroke="#dcded3" d="M39 ${y(v)}H318"/><text x="33" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`).join('')}
 ${keys.map(([k,,color])=>`<path fill="none" stroke="${color}" stroke-width="2.3" stroke-linejoin="round" d="M${rows.map(r=>x(r).toFixed(1)+','+y(value(r,k)).toFixed(1)).join('L')}"/>`).join('')}
 <path stroke="#526858" stroke-dasharray="3 3" d="M${x(d)} 10V126"/>
 ${keys.map(([k,,color])=>`<circle r="3.6" fill="${color}" cx="${x(d)}" cy="${y(value(d,k))}"/>`).join('')}
 ${(rows.length>=5?t:[first]).map(r=>`<text x="${x({r})}" text-anchor="middle" y="144">${r}</text>`).join('')}
 </svg>`;
}
function create({get,modal,attr,link,primary,secondary,I,face,avatar,escapeHtml:esc,showPerson}){
 let tab=0,ix=0,mode='live';
 const rows=()=>mode==='demo'?sample.rows:get().demography;
 const cell=(label,v)=>`<div><span>${label}</span><b>${v}</b></div>`;
 function detail(d){
  const start=rows()[0];
  if(tab===0){
   const list=[['未满 18 岁',d.under18,'#c48649'],['18–59 岁',d.pop-d.senior-d.under18,'#43856c'],['60 岁及以上',d.senior,'#6d83aa']];
   return `<h3>现在住在镇上的人</h3><div class="geneStrip">${list.map(([,n,c])=>`<i style="width:${100*n/d.pop}%;background:${c}"></i>`).join('')}</div>
    <div class="geneLegend">${list.map(([t,n,c])=>`<span style="--ink:${c}"><i></i>${t}<b>${fmt(n)} 人</b></span>`).join('')}</div>
    <p>从第 ${start.r} 回合起，${fmt(start.pop)} 人加上 ${d.births-start.births} 名新生儿，减去 ${fmt(d.exits-start.exits)} 名离镇者${d.migrants>start.migrants?'，另有 '+(d.migrants-start.migrants)+' 人迁入':''}，留下 ${fmt(d.pop)} 人。</p>
    <div class="geneNumbers">${cell('新生代成年',d.grown+' 人')}${cell('新生代在职',d.employedBorn+' 人')}${cell('新生代的孩子',d.second+' 人')}</div>
    <p class="geneSmall">新生代指本局出生者，子女按至少一位父母属于新生代计。同一回合经历的年数随人生阶段变化。居民满 96 岁离镇，不会自动补员。出生后拥有独立编号，18 岁开始安排自己的家计，22 岁进入工作阶段。</p>`;
  }
  if(tab===1)return `<h3>家谱里的人</h3><div class="geneNumbers">${cell('新增婚姻',d.marriages+' 对')}${cell('在婚居民',d.married+' 人')}${cell('有子女在镇',d.parents+' 人')}</div>
    <p>${d.links} 条亲子关系连接着仍在镇上的居民。其中 ${d.three} 人同时有父母和子女住在镇上。${d.grown} 个在镇上出生的孩子已独立生活。</p>
    <p class="geneSmall">伴侣按当前在婚的一对计算，含与玩家成家的居民。亲子关系按一位镇民与一个子女计，两端均须在镇。三代同镇统计中间一代的人数。</p>`;
  return `<h3>每人净资产分布 <small>单位为游戏积蓄</small></h3>
   <div class="geneBins">${d.bins.map((n,k)=>`<div><span>${['负资产','0–10','10–25','25–50','50–75','75–100','100 以上'][k]}</span><span><i style="width:${n*100/Math.max(1,...d.bins)}%"></i></span><b>${n} 人</b></div>`).join('')}</div>
   <div class="geneNumbers">${cell('人均',money(d.mean))}${cell('基尼系数',d.gini.toFixed(3))}${cell('前 10% 持有',d.top+'%')}</div>
   <p>只看成年居民，中位数为 ${money(d.adultMedian)} 份，基尼系数为 ${d.adultGini.toFixed(3)}。</p><p>持有房产 ${d.owners} 人，持股 ${d.investors} 人，有未结借款 ${d.borrowers} 人。居民之间共借款 ${d.loans} 笔，已还清 ${d.repaid} 笔。</p>
   <p class="geneSmall">净资产计入现金、房产份额、股票市值和应收款，再扣未还款。含儿童，区间含左端，最高档含 100。基尼系数越大代表分布越不均。开局居民带有初始积蓄，后来出生的婴儿从零开始。房屋和股票可与镇外交易。</p>`;
 }
 function paint(){
  const el=document.getElementById('censusBody');if(!el)return;
  const list=rows(),d=list[ix];
  document.getElementById('censusDate').textContent='第 '+d.r+' 回合';
  el.innerHTML=`<section class="geneGraph">${chart(list,ix,tab)}</section>${detail(d)}`;
 }
 function open(source,which=0,r){
  const g=get();
  mode=source==='demo'&&sample||!g.demography.length&&sample?'demo':'live';
  tab=which;
  const list=rows();if(!list.length)return;
  ix=r==null?list.length-1:Math.min(r,list.length-1);
  const demo=mode==='demo';
  const path=demo&&sample.routes?`<details class="geneSample"><summary>只改一次选择，谁的职业变了？</summary><p>同一个${esc(sample.routes[0].name)}，只改第 ${sample.routes[0].round} 回合的回答，后续活动和选项相同。</p>${sample.routes.map(p=>`<div><span>「${esc(p.chosen)}」</span><b>第 ${p.first} 回合 · ${esc(p.job)}</b></div>`).join('')}</details>`:'';
  const example=demo&&sample.family?`<details class="geneSample"><summary>沿着一家人的名字往下读</summary><p class="geneSmall">示例终章 · 同一条家谱</p>${sample.family.map(p=>`<div><b>${esc(p.name)}</b><span>${esc(p.text)}</span></div>`).join('')}</details>`:'';
  modal('青溪镇 · 三百回合',`<section class="geneBook">
   <div class="geneTabs">${g.demography.length?`<button ${attr('census','live')} aria-pressed="${!demo}">我的小镇</button>`:''}${sample?`<button ${attr('census','demo')} aria-pressed="${demo}">1,200 人示例</button>`:''}</div>
   <p class="geneSmall">${demo?'示例编号 '+sample.seed+' · 均衡行动，主动成家育儿。查看示例不会改动进度。':'本局编号 '+g.seed+' · 从第 '+list[0].r+' 回合起记录已结算的居民。'}人口均不含玩家。</p>
   <div class="geneTabs minor">${tabs.map((t,j)=>`<button ${attr('censusTab',j)} aria-pressed="${tab===j}">${t}</button>`).join('')}</div>
   <label class="geneTime"><b id="censusDate">第 ${list[ix].r} 回合</b><input id="censusRange" type="range" min="0" max="${list.length-1}" value="${ix}" step="1" ${list.length===1?'disabled':''} aria-label="查看回合"></label>
   <div id="censusBody" aria-live="polite"></div>${example}${path}
   ${demo?`<p class="geneSmall">同样的玩法另换 ${sample.runs-1} 个编号，终章人口在 ${sample.span[0]}–${sample.span[1]} 人。这是游戏规则下的结果。</p>`:''}
   <div class="geneEnd">${primary('tab',g.done?'查看我的终章':'回到我的人生','play')}</div></section>`);
  document.getElementById('censusRange').oninput=e=>{ix=e.target.valueAsNumber;paint()};paint();
 }
 function launch(){
  const g=get(),d=g.demography.at(-1);
  return `<section class="card censusLaunch"><div><h2>${I('town',21)}三百回合 · 人口与家谱</h2><p>${d?'现有 '+fmt(d.pop)+' 位居民，'+d.pairs+' 对伴侣。已有 '+d.grown+' 个本局出生的孩子成年。':'保留旧版终章，可查看新版镇民的三百回合。'}</p></div><div>${d?primary('census','查看本局','live'):''}${sample?secondary('census','1,200 人示例','demo'):''}</div></section>`;
 }
 function relative(p){
  if(p.id===-1)return '<span class="geneMe">你</span>';
  return link('person',esc(p.name)+(p.departed!=null?' · 已离镇':' · '+p.age+' 岁'),p.id,'geneKin');
 }
 const pack=(name,p)=>p.length?`<div class="geneKinLine"><span>${name}</span><div>${p.map(relative).join('')}</div></div>`:'';
 function person(id){
  const g=get(),p=Lineages.view(g,id);if(!p)return '';
  const n=g.world.byId.get(id),q=n||g.archive.get(id),diary=q?.diary||[],last=n?.finance.last;
  const vis=Visits.offer(g,id),fin=n?.finance;
  const row=d=>`<div><small>第 ${d.r} 回合</small><b>${esc(d.title)}</b><p>${esc(d.text)}</p></div>`;
  const book=diary.filter(e=>!['invest','sell','trade','dividend','buy'].includes(e.kind));
  const canMeet=n&&!g.done&&(n.met||n.playerKin);
  return `<section class="genePerson">
    ${vis?primary('callOn','回访'+esc(n.name)+' · '+vis.title,id):canMeet?`<small>${g.round<=10?'入学后可以主动回访。':g.required?'先完成眼前的决定，再来相见。':n.visitAt?'第 '+(n.visitAt+4)+' 回合起可以再来。':''}</small>`:''}
    <h3>居民 ${id} · ${esc(q.job?.title||'家谱')}</h3>
    ${p.born!=null?`<p>第 ${p.born} 回合出生，${p.grown?'已经独立安排生活。':'还在成长。'}</p>`:''}
    ${pack('父母',p.parents)}${pack('伴侣',p.partner?[p.partner]:[])}${pack('子女',p.children)}
    ${p.unions?.some(u=>u.until!=null)?'<p>往事 · '+p.unions.filter(u=>u.until!=null).map(u=>esc(u.name)+'（第 '+u.until+' 回合结束）').join('、')+'</p>':''}
    ${!p.children.length&&!p.parents.length&&!p.partner?'暂时没有登记在册的亲人。':''}
    ${n?`<h3>净资产 ${money(Economy.net(g,n))} 份</h3><p>现钱 ${money(n.wealth)} · 房产 ${money(n.home)} · 持股 ${money(n.invested)}<br>应收 ${money(n.claim+(n.playerClaim||0))} · 未还 ${money(n.debt)}</p>`:''}
    ${n&&(n.invested>0||n.debt>0||n.claim>0||fin.homeUnits>0)?`<details class="geneHold"><summary>查看房契、持股与往来</summary>${fin.homeUnits?'<p>持有 '+(fin.homeUnits===.5?'半份':'一份')+'房产，买入时付了 '+money(fin.homeCost)+' 份。</p>':''}${g.market.stocks.filter(s=>n.holdings[s.id]?.qty).map(s=>'<p>'+esc(s.name)+' · '+n.holdings[s.id].qty+' 股 · 现值 '+money(s.price*n.holdings[s.id].qty)+'</p>').join('')}${g.economy.loans.filter(l=>l.balance>0&&(l.lender===id||l.borrower===id)).map(l=>'<p>'+esc(l.borrowerName)+'向'+esc(l.lenderName)+'借款，未还 '+money(l.balance)+' 份，第 '+l.due+' 回合到期。</p>').join('')}</details>`:''}
    ${last?`<p class="geneQuote">第 ${last.round} 回合 · ${esc(last.reason)}</p>`:''}
    ${fin?.ordersPaid?'<p>因你牵线的订单已收入 '+money(fin.ordersPaid)+' 份。</p>':''}
    ${book.length?`<div class="geneDiary">${row(book.at(-1))}${book.length>1?`<details><summary>更早的经历 · ${book.length-1} 条</summary>${book.slice(0,-1).reverse().map(row).join('')}</details>`:''}</div>`:''}
    </section>`;
 }
 function watch(ids,limit){
  const g=get(),list=[...new Set(ids)].map(id=>g.world.byId.get(id)||g.archive.get(id)).filter(Boolean).map(n=>({n,e:n.diary?.findLast(d=>!['buy','invest','sell','trade','dividend'].includes(d.kind))})).filter(p=>p.e).sort((a,b)=>b.e.r-a.e.r);
  return list.slice(0,limit).map(({n,e})=>`<button class="geneFriend" ${attr('person',n.id)}>${face(avatar(n),38)}<span><b>${esc(n.name)} · ${esc(e.title)}</b><small>第 ${e.r} 回合 · ${n.departed?'已离镇':esc(n.job.title)}</small></span>${I('right',16)}</button>`).join('');
 }
 function home(){
   const g=get(),list=watch([...g.follow,...g.family.children.map(c=>c.npcId)],1);
   return list?`<div class="geneHome">${list}</div>`:'';
 }
 function friends(){
   const g=get();if(!g.lineages)return '';
   const threads=Arcs.threads(g);
   const ids=[...g.follow,...g.family.children.map(c=>c.npcId),g.family.partner];
   const list=watch(ids,8);
   return `<section class="card geneContacts"><h2>${I('book',18)}相识之后</h2><p>从人物小传看对方的家人、打算和近况。入学后可以主动回访，每次占一站。</p>
   ${threads.length?`<div class="geneThreads">${threads.map(a=>`<button ${attr('person',a.person)}><b>${a.name} · ${esc(a.personName)}</b><small>${a.step} / ${a.total} 幕 · ${a.closed||!a.next?'已写完':!a.available?'往来中断':'第 '+a.next+' 回合后再留意'}</small></button>`).join('')}</div>`:''}
   ${list}</section>`;
 }
 return {launch,friends,person,home,handlers:{census:v=>open(v),censusTab:v=>open(mode,+v,ix)}};
}
globalThis.Census={create};
})();

;
/* 每一幕都有结尾。这里只读取已发生的结果，阅读方式不改变时间和决定。 */
(() => {
  'use strict';
  const preference='fusheng300.reading.v6';
  const validMode=value=>value==='brief'?'brief':'scene';
  const clean=value=>typeof value==='string'?value.trim():'';
  function outcome(h){
    if(!h)return null;
    const main=clean(h.result),reply=clean(h.response);
    const effect=Array.isArray(h.effectText)?h.effectText.map(clean).filter(Boolean):clean(h.effectText)?[clean(h.effectText)]:[];
    return {
      title:clean(h.title)||'这一刻',choice:clean(h.label),main,
      reply:reply&&reply!==main&&!main.includes(reply)?reply:'',
      effects:[...new Set(effect)],hint:clean(h.nextHint),
      changed:Object.entries(h.delta||{}).filter(([,v])=>Number.isFinite(v)&&Math.abs(v)>.00001),
      actors:(h.actors||[]).map((n,i)=>({id:n.id,name:n.name,role:n.role,age:n.age,kin:n.kin,job:n.job,trait:n.trait,bond:Number.isFinite(h.bonds?.[i])?h.bonds[i]:0,portrait:n})),
      key:h.r+'-'+h.part,r:h.r,part:h.part,mode:h.mode,important:!!h.important,
      badge:clean(h.badge),raw:h
    };
  }
  function create({get,modal,attr,link,primary,secondary,buttons,I,face,avatar,changes,escapeHtml:esc,render,showPerson}){
    let mode='scene',remembered=null;
    try{mode=validMode(localStorage.getItem(preference))}catch{}
    const doc=()=>typeof document==='undefined'?null:document;
    const latest=()=>{
      const g=get(),last=g.latest;
      // 回溯、导入或重开后只认当前人生实际留下的那一幕。
      if(remembered&&last===remembered)return outcome(remembered);
      return outcome(last);
    };
    const words=(name)=>({scene:'逐幕读',brief:'简洁读'})[name];
    function controls(){
      return '<div class="afterModes" role="group" aria-label="阅读方式">'+[['scene','逐幕读'],['brief','简洁读']].map(([v,t])=>'<button '+attr('afterMode',v)+' aria-pressed="'+(mode===v)+'">'+t+'</button>').join('')+'</div>';
    }
    function faces(o,small=false){
      if(!o.actors.length)return '';
      return '<div class="afterPeople'+(small?' small':'')+'">'+o.actors.map(n=>{
        const title=n.job?.title||n.role||'',detail=[Number.isFinite(n.age)?Math.floor(n.age)+' 岁':'',title].filter(Boolean).join(' · ');
        const able=get().world?.byId?.has(n.id)||get().world?.departures?.some(p=>p.id===n.id);
        const direction=n.bond>0?'关系 +'+(+n.bond.toFixed(1)):n.bond<0?'关系 '+(+n.bond.toFixed(1)):'这次见面';
        const inside=face(avatar(n.portrait),small?34:42)+'<span><b>'+esc(n.name)+'</b><small>'+esc(detail)+'</small></span><em class="'+(n.bond<0?'afterLoss':'')+'">'+direction+'</em>';
        return able?'<button '+attr('afterPerson',n.id)+' aria-label="看看'+esc(n.name)+'的小传">'+inside+'</button>':'<div>'+inside+'</div>';
      }).join('')+'</div>';
    }
    const signals=o=>o.changed.length?'<div class="afterNumbers" aria-label="这次选择带来的变化">'+changes(Object.fromEntries(o.changed))+'</div>':'<p class="afterQuiet">这一刻没有改变你的指标，经历已记下。</p>';
    function effect(o){
      const items=o.effects.slice();
      for(const w of o.raw.works||[])if(Number.isFinite(w.work)&&w.work>0)items.push('第 '+(w.group+1)+' 街坊的「'+w.name+'」增加了 '+(+w.work.toFixed(2))+' 份你的工时。');
      if(o.badge)items.push('你学会了「'+o.badge+'」。');
      return items.length?'<div class="afterEffects"><span>'+I('leaf',15)+'留下的变化</span>'+items.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>':'';
    }
    function hint(o){
      if(o.hint)return o.hint;
      const g=get();
      if(g.done)return '这段人生已经写完。看看留下的人、家与小镇。';
      if(g.required)return g.round<=10?'下一幕已经到了。你可以接着认识这个世界，也可以调整阅读节奏。':'「'+g.scene.title+'」到了眼前，下一步由你决定。';
      if(o.mode==='thread')return '这段往来记下了。下次回到同一个地方，可以看看对方有没有新消息。';
      if(o.raw.flag==='date')return '打开「家里的事」，可以约这个人散步，慢慢认识彼此。';
      if(o.raw.flag==='own')return '钥匙收好了。以后家里的开支、相处和来往，会从这里继续。';
      if(g.part>1)return '今天还可以自己安排一站。想歇歇，也可以直接结束今天。';
      return '想沿着故事继续，可以让日常略过，在下一件需要你参与的事情前停下。';
    }
    function goButtons(o){
      const g=get();
      if(g.done)return '<div class="afterActions">'+primary('afterContinue','看看这一生')+secondary('entry','重读这页',o.key)+'</div>';
      const required=g.required,child=g.round<=10;
      const leading=required?primary('afterContinue',child?'接着认识世界':'去做眼前的决定'):primary('nextPlot','日常略过，去下一幕');
      const self=required?'':secondary('afterContinue','自己安排');
      const rest=g.pending?.length&&!required?link('finish',I('home',16)+'今天先歇歇','','afterRest'):'';
      return '<div class="afterActions">'+leading+self+rest+'</div>';
    }
    function detail(o){
      const rows=[['当时的选择',o.raw.effects],['共同经历',o.raw.social],['额外投入',o.raw.focusEffects],['当前状态的影响',o.raw.adaptation]].filter(([,d])=>d&&Object.keys(d).length);
      const daily=get().history?.[o.r-1],roundEnd=daily&&daily.games?.at(-1)?.cursor===o.raw.cursor;
      return '<details class="afterCalculation"><summary>这些变化怎么来的</summary>'+rows.map(([t,d])=>'<p><b>'+t+'</b></p><div class="mods">'+changes(d)+'</div>').join('')+
        (roundEnd?'<p><b>这一回合的休息和开支</b></p><div class="mods">'+(changes(daily.rest||{})||'没有额外变化')+'</div>'+((daily.accounts&&Object.keys(daily.accounts).length)?'<p>家里的花费、钱庄入账也已结算。</p><div class="mods">'+changes(daily.accounts)+'</div>':''):'')+
        '<p>'+link('entry','翻到完整手记',o.key)+'</p></details>';
    }
    function show(o){
      if(!o)return false;
      modal(esc(o.title),'<article class="afterScene"><div class="afterWhen"><span>第 '+o.r+' 回合 · 第 '+o.part+' 站</span><span>'+I('check',14)+'这一刻已记下</span></div><p class="afterChoice">你决定'+esc(o.choice)+'</p>'+faces(o)+
        '<div class="afterPassage">'+(o.main?'<p>'+esc(o.main)+'</p>':'')+(o.reply?'<p class="afterReply">'+esc(o.reply)+'</p>':'')+'</div>'+signals(o)+effect(o)+
        '<p class="afterForward">'+I('pen',16)+'<span>'+esc(hint(o))+'</span></p>'+goButtons(o)+detail(o)+
        '<div class="afterFoot"><span>阅读节奏</span>'+controls()+'</div></article>');
      const dialog=doc()?.getElementById('sheet');
      dialog?.classList.add('afterDialog');
      return true;
    }
    function brief(o){
      return '<article class="afterBrief" aria-label="刚刚发生的事"><div class="afterBriefTop"><span>'+I('book',16)+'刚刚这一幕</span><button '+attr('afterRead')+' aria-label="完整阅读'+esc(o.title)+'">'+I('right',16)+'</button></div><h3>'+esc(o.choice||o.title)+'</h3>'+
        '<p>'+esc(o.main||o.reply)+'</p>'+(o.reply&&o.main?'<p class="afterReply">'+esc(o.reply)+'</p>':'')+signals(o)+effect(o)+
        (o.hint?'<p class="afterForward">'+I('pen',15)+'<span>'+esc(o.hint)+'</span></p>':'')+
        '<div class="afterBriefLinks">'+(o.actors[0]?link('afterPerson',I('people',16)+'看看'+esc(o.actors[0].name),o.actors[0].id):link('entry','翻开这一页',o.key))+link('afterRead','读完整回应')+'</div></article>';
    }
    function guide(){
      const g=get(),last=latest(),first=g.round===1&&!g.pending?.length;
      const fresh=g.round<=11||[100,110,200].includes(g.round);
      let title=first?'从一次回应开始':g.done?'三百回合，留下一镇灯火':g.required?'等你决定':'阅读指引';
      let line=first?'读完眼前这件事，选一个你想做的回应。接下来会看到结果，以及这次选择留下的变化。':g.round<=10?'家人会回应你的靠近、等待与好奇。每一幕之后，都能读到他们做了什么。':g.round<100?'留意熟人的来信。你可以读书、学手艺、找朋友，也可以让日常略过，等新的故事发生。':g.round===100?'成年了，手头的积蓄有了新的去处。家里的事和钱庄事务，每轮各能安排一次。':g.round===110?'相遇以后，日常的散步和谈话也会改变关系。在「家里的事」里可以继续这段相识。':g.round>=200?'年轻人有了自己的安排。你仍可以回访老友，翻看家谱，或继续手里的小事。':'认识的人会继续自己的生活。看见他们的近况后，可以回访，也可以沿着一段故事继续。';
      return '<section class="afterGuide" aria-label="当前玩法指引"><div class="afterGuideTop"><button '+attr('afterHelp')+'>'+I(first?'leaf':'book',17)+'<span>'+title+'</span>'+I('info',15)+'</button>'+controls()+'</div>'+(first||fresh&&g.round>10?'<p>'+line+'</p>':'')+'</section>'+(!first&&last?(mode==='scene'&&(last.mode!=='practice'||last.badge)?'<details class="afterFold"><summary>刚才 · '+esc(last.choice)+'　查看回应</summary>'+brief(last)+'</details>':brief(last)):'');
    }
    function help(){
      const g=get();
      modal('按自己的节奏过这一生','<div class="afterHelp"><div class="afterHelpLead">每次回应，都会留下下一次相见的缘由。</div><ol><li><b>先看眼前的人和事</b><p>选项写的是你现在愿意做什么。可以点人物看看对方的工作、家人和经历，再作打算。</p></li><li><b>做完，停下来看看</b><p>结果页会说清当时发生了什么、关系和指标怎样改变，以及有没有下一条线索。</p></li><li><b>累了，让日常自己过去</b><p>「日常略过，去下一幕」会帮你处理普通日常，在需要亲自参与的故事前停下。想自由探索，就选「自己安排」。</p></li><li><b>回访一个具体的人</b><p>记得来信里的人和地方。你的帮忙、拒绝和约定会留在人物经历里，后来的故事会带着这些往事。</p></li></ol><div class="afterFoot"><span>选择阅读节奏</span>'+controls()+'</div><p class="afterModeHint">逐幕读会展开故事回应。简洁读把结果直接留在主栏，点「读完整回应」随时展开。</p>'+(g.round>=100?'<p class="afterHelpFinance">成年后还能安排家事和钱庄往来。看清积蓄、持仓和借据，再决定把时间和钱留给谁。</p>':'')+buttons(primary('afterContinue','回到这一刻'))+'</div>');
    }
    function display(h){
      remembered=h||null;
      const o=outcome(h);if(!o)return false;
      // 普通练习留在主栏，重要的人与故事由逐幕阅读展开。
      if(mode==='scene'&&(o.mode!=='practice'||o.important||o.badge)){render?.(false);return show(o)}
      render?.(false);
      const card=doc()?.querySelector('.afterBrief');
      card?.scrollIntoView({block:'nearest',behavior:'auto'});
      return false;
    }
    function setMode(value){
      mode=validMode(value);try{localStorage.setItem(preference,mode)}catch{}
      const wasOpen=doc()?.getElementById('sheet')?.open,old=doc()?.getElementById('sheet')?.classList.contains('afterDialog');
      if(wasOpen&&old&&mode==='brief'){doc().getElementById('sheet').close();render?.(false);return}
      render?.(false);
      if(wasOpen&&old)show(latest());else if(wasOpen)help();
    }
    return {guide,display,show:()=>show(latest()),mode:()=>mode,handlers:{
      afterRead:()=>show(latest()),afterHelp:help,afterMode:setMode,
      afterContinue(){doc()?.getElementById('sheet')?.close();render?.(false)},
      afterPerson(id){const n=+id,g=get();if(g.world?.byId?.has(n)||g.world?.departures?.some(p=>p.id===n))showPerson(n);else show(latest())}
    }};
  }
  globalThis.After=Object.freeze({create,outcome});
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
const key='fusheng300.v6',previousKey='fusheng300.v5';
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
    ${!Visits.pivotal(g)&&g.available.includes(s.venue)?`<button class="noteLink" ${attr('daily')}><span class="noteIcon">${I('book',21)}</span><span><small>${s.need?'往事回响':s.letter?'人间小事':'今天的故事'} · ${vname(s.venue)}</small><strong>${s.title}</strong></span><span class="noteGo">去看看 ${I('right',15)}</span></button>`:''}
    ${restButton()}`;
}
function restButton(){
  return g.pending.length?`<div class="finishLine"><span>剩下的时间可以歇一歇</span>${link('finish',I('home',17)+'结束今天','','secondary')}</div>`:'';
}
function tabs(){
  if(g.required)return '';
  if(g.mode==='visit'||g.scene.arc||g.scene.civic||g.scene.letter||g.scene.thread)return '<div class="goRow">'+link('map',I('left',16)+'换个地方')+'<span>'+(g.scene.arc?Arcs.names[g.scene.arc.key]+' · 第 '+(g.scene.arc.step+1)+' 幕':g.mode==='visit'?'回访 · '+vname(g.venue):vname(g.venue))+'</span></div>';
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
       const pay=game?g.preview(i).map(row=>row.pay[0]):[],blocked=g.blocked(c);
       return `<button class="option opt${i} ${extra?'skilled':''}" ${attr('choose',i)} ${blocked?'disabled':''}>${child?'':pic(icons[t])}<span class="opbody"><strong>${label}</strong>
       ${blocked?'<small>'+blocked+'</small>':game?`<span class="method">${extra?'本领 · ':''}${spec(g.rule).moves[act]}</span><span class="mods">${changes(d)}</span><span class="swing">回报 ${signed(Math.min(...pay))}${Math.min(...pay)!==Math.max(...pay)?' 至 '+signed(Math.max(...pay)):''}</span>`:child||s.letter||s.civic||s.thread?'':`${extra?'<small>因经历开启</small>':''}<span class="mods">${changes(g.impact(c).delta)||'保持现状'}</span>`}</span>${I('right',16)}</button>`;
    }).join('')}</div>
    ${game?`<div class="under"><small>赴约耗 0.4 精力。回报 × 0.4 计入${stats[g.payStat][0]}，基础变化另计。</small>${link('climate',I('town',14)+climateText(g.outlook)+I('info',13))}</div>`:''}</section>`;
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
  const child=g.mode==='child',map=g.mode==='map',focus=!map&&!child&&g.mode!=='game'&&g.mode!=='practice';
  const note=map&&Visits.pivotal(g)?link('daily',I('book',17)+(g.story.arc?' '+Arcs.names[g.story.arc.key]+' · ':g.story.dispatch?' 街坊来信 · ':' 今日故事 · ')+g.story.title+I('right',16),'','lampIntro'):'';
  const move=map&&!Visits.pivotal(g)?'<div class="storyAdvance">'+primary('nextPlot','日常略过，去下一幕 '+I('right',16))+'<small>每次最多 12 回合，重要决定会停下来</small></div>':'';
  const body=map?note+move+census.home()+townChoices():tabs()+story()+options()+(g.mode==='game'?cast():'')+(child?'':restButton());
  return timing()+`<div class="board"><div class="column ${focus?'readingStory':''}">${after.guide()}${!focus||g.required?household.strip():''}${daybar()}${body}${focus&&!g.required?household.strip():''}</div>${child?albums():sidebar()}</div>`;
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
  <button class="card townMini city" ${attr('tab','town')}><h2>${I('town',20)}小镇生活${I('right',15)}</h2><span>${fmt(g.world.count)} 位居民</span><small>互信度 ${Math.round(g.world.trust)} 分</small></button>${peopleView.brief()}</aside>`;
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
     (g.round>=100?link('ledgerJournal',I('book',18)+' 家书与账本 · '+g.journal.length+' 条记录'+I('right',15),'all','secondary journalLink'):'')+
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
    <div class="inset"><h3>${h.label}　${child?'':costBadge(h.effort)}</h3><p>${escapeHtml(h.result)}${escapeHtml(h.response)}</p>${h.effectText?'<p>'+escapeHtml(h.effectText)+'</p>':''}${h.nextHint?'<p>'+escapeHtml(h.nextHint)+'</p>':''}${peopleView.log(h)}
    ${h.badge?`<div class="badgeLine">${I('leaf',16)} 新心得 · ${h.badge}</div>`:''}
    ${child?'':`<div class="mods">${changes(h.delta)||'指标维持不变'}</div>`}</div>
    ${group?`<div class="row"><h3>一起揭晓</h3><strong>你的回报 ${signed(h.outcome.pay[0])}</strong></div>
    ${h.outcome.bonus?.some(v=>v)?`<p class="hint">「${h.training.special}」带来的额外收获已计入回报。你和伙伴分别增加 ${h.outcome.bonus.map(signed).join(' / ')}。</p>`:''}`:''}
    ${h.actors.map((n,i)=>`<button class="row actor" ${attr('person',n.id)}>${face(avatar(n),38)}<span>${n.name}<small>${n.role}</small></span>
      <span>${group?actName(h,h.moves[i])+'　回报 '+signed(h.outcome.pay[i+1]):'查看小传'}${group?`<small>关系 ${signed(h.bonds[i])}</small>`:''}</span></button>`).join('')}
    ${h.works.length?`<p class="buildNote">你贡献的工时　${h.works.map(o=>link('hood',(o.group+1)+' 街 · '+o.name+' +'+o.work.toFixed(2),o.group)).join('')}</p>`:''}
    ${h.source?`<p class="hint">${h.id.startsWith('order-')||h.id.startsWith('ledger-')?'小镇往来':'故事灵感'} · ${h.source}</p>`:''}
    ${h.books?.length?`<p class="hint">读过的书 · ${h.books.map(b=>b.title).join('、')}</p>`:''}
    ${household.entries((day?.entries||g.journal.filter(j=>j.r===r)))}
    <details><summary>${child?'这件事留下的变化':'查看指标变化来源'}</summary>
    ${group?`<p class="hint">赴约本身耗 0.4 精力，回报 × ${h.rate} 计入${stats[h.payStat][0]}。${h.climate?'街坊动向为「'+climateText(h.climate)+'」。':''}</p>`:''}
    ${[['选择',h.effects],['互动及街坊',h.social],['高位递减与低位缓冲',h.adaptation],['额外投入',h.focusEffects]].map(([label,d])=>Object.keys(d).length?`<div class="mods">${label}　${changes(d)}</div>`:'').join('')}</details>
    ${day&&!child?`<details><summary>整轮共 ${games.length} 站，休息 ${day.unused} 点</summary><p>生活与休息</p><div class="mods">${changes(day.rest)||'没有额外变化'}</div>${Object.keys(day.accounts).length?'<p>家庭与账房</p><div class="mods">'+changes(day.accounts)+'</div>':''}<p>本轮合计</p><div class="mods">${changes(day.delta)}</div></details>`:''}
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
  const filtered=people.filter(n=>friendFilter==='all'||(friendFilter==='kin'?n.kin||g.lineages?.people[n.id]?.playerKin||g.coupled&&g.family.partner===n.id:friendFilter==='old'?n.departed:n.met>1&&!n.departed));
  return pageTitle('相识的人','这一路，你已和 '+people.length+' 个人有过交集。','park')+
    census.friends()+(g.round>=110?link('ledgerOpen',I('family',16)+'我的家人'+I('right',15),'family','secondary journalLink'):'')+
    filters({all:'所有人',kin:'家人',again:'常见面',old:'已离开小镇'},friendFilter,'ff')+
    `<div class="people roster">${filtered.map(x=>person(x,true)).join('')||'<p class="empty">还没有这样的相遇。</p>'}</div>`;
}
function showPerson(id){
  const attendee=!g.done&&g.cast.find(n=>n.id===id);
  const n=attendee||Society.friends(g.world,Infinity).find(x=>x.id===id)||g.archive.get(id)||(g.world.byId.has(id)&&Society.publicPerson(g.world.byId.get(id)));
  if(!n)return;
  const seen=g.gameLog.filter(h=>h.actors.some(x=>x.id===id)).reverse();
  const raw=g.world.byId.get(id),last=raw?.lastTransition;
  const remembered=raw?.diary?.findLast(e=>e.kind==='player'&&e.otherId===-1);
  const update=remembered?'你们上一次一起经历的事是第 '+remembered.r+' 回合的「'+escapeHtml(remembered.title)+'」。':n.signal;
  const table=last&&seen.find(h=>h.mode==='game'&&h.r===last.round&&h.part===last.part);
  const lastTable=last?.opponents.map(other=>{
    if(other===-1)return table?'你 · '+actName(table,table.action):'你';
    const o=g.world.byId.get(other);
    if(o)return o.name+' · '+movesOf(o.lastRule)[o.lastMove];
    const left=g.world.departures.find(x=>x.id===other);
    return (left?.name||'居民 '+other)+'（已离镇）';
  }).join('，');
  modal('人物小传',`<div class="row portrait">${face(avatar(n),75)}<div><h2>${n.name}</h2><p>${n.role} · ${n.age} 岁 · ${n.trait}</p></div></div>
    <p class="inset">${n.departed?'在第 '+n.departureRound+' 回合离开了小镇。':g.round<=10&&n.kin?(n.id===0?'她认识你在找人的声音，也知道你什么时候想安静。':n.id===1?'在你够不到的地方，他会伸一只手过来。':'外婆的布袋里收着许多往事。'):g.mode==='game'&&attendee?Society.reason(g.world,id,g.rule,{round:g.round,venue:g.venue}):update}</p>
    ${g.coupled&&g.family.partner===n.id?link('ledgerOpen',I('family',16)+(g.family.status==='married'?'爱人':'同行的人')+' · 看看家里的事','family'):''}
    ${g.round>=100&&g.market.stocks.some(s=>s.directorId===id)?link('bankCompany',I('chart',16)+g.market.stocks.find(s=>s.directorId===id).name+' · 看看股社消息',id):''}
    ${census.person(id)}${peopleView.profile(n)}
    ${n.stats?`<div class="titleLine"><h3>现在的样子</h3><span>常去${vname(n.interest)}</span></div><div class="npcValues">${Object.entries(n.stats).map(([k,x])=>meter(stats[k][0],x,100,stats[k][2],Math.round(x))).join('')}</div>`:''}
    <div class="tags"><span>关系 ${n.bond}</span><span>出行同场 ${seen.length} 次</span><span>学习 ${n.updates} 次</span><span>资源 ${n.wealth}</span></div>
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
  return pageTitle('小镇动态','每个时段，'+fmt(g.world.count)+' 位居民都在各自生活。这里记着每一代人留下的变化。','city')+
    census.launch()+`<div class="pairLaunch"><span>相同的起点，熟人的做法会改变谁的决定？</span>${paired.button}</div>`+peopleView.dash()+`<div class="grid2 panels liveTown"><section class="card"><h2>${I('chart')}${prev?'第 '+prev.r+' 回合 · 第 '+(g.world.part||Pace.total(prev.r))+' 时段':'小镇还在苏醒'}</h2>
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
    <p>这些年你遇到了 ${people.length} 个人。${most.name} 参与了其中 ${most.met-Number(most.kin)} 场，陪你度过了 ${rounds.get(most.id)?.size||0} 个出行回合。你常选的是「${tracks[frequent]}」，也曾给自己留出 ${g.history.reduce((s,h)=>s+h.unused,0)} 点精力休息。</p>
    <div class="milestones">${[100,110,125,140].map(r=>{const h=g.history[r-1];return link('entry',`<small>${age(h.age)} · ${h.title}</small><b>${h.label}</b>`,r,'tile')}).join('')}</div>
    ${census.launch()}${household.ending()}
    ${link('ledgerJournal',I('book',16)+' 家书与账本 · '+g.journal.length+' 条记录','all','secondary journalLink')}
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
    const next=el.querySelectorAll('[data-do="choose"]:not(:disabled)');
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
    <small>小镇编号 ${g.seed}　居民 ${fmt(g.world.count)} 人　${saved?'当前浏览器自动保存':'浏览器未能自动保存'}</small>
    <div class="grid2">${secondary('edit',I('edit',16)+'修改名字')}${secondary('guide',I('book',16)+'玩法说明')}${secondary('export',I('export',16)+'导出存档')}${secondary('import','导入存档')}</div>
    <div class="shareBox">${secondary('afterHelp',I('book',16)+'细水长流 · 阅读与回访')+secondary('census','三百回合 · 小镇变迁','demo')+secondary('lantern',I('family',16)+'家事与钱庄玩法')}
    ${location.protocol==='file:'?'':secondary('shareGame',I('export',16)+'分享游戏链接')}<small>个人进度只存在当前浏览器。旧版进度会自动转入，新旧存档分开保留。可用 Safari 分享菜单将游戏添加到主屏幕。</small></div>
    <div class="foot">${link('habits','我的养成')}
    ${link('books','故事里的书')}</div><p class="hint">游戏只在本机运行。换浏览器、移动文件或清理浏览器数据前，请先导出存档。</p>
    ${buttons(secondary('new','重新开始')+primary('close','继续游戏'))}`);
}
function guide(){
  modal('在小镇生活',`<h3>听到回答，再去下一幕</h3><p>逐幕读会在选择后停下来，看看对方的回应、你们的变化和下次相见的时机。简洁读会把结果放在主栏。日常略过时，系统会安排普通活动，遇到重要的选择就停下。打开「相识的人」可以回访，打开「小镇动态」可以翻看三代人的家谱和财富变化。</p><h3>从家人身边开始</h3><p>最初十个回合，你可以靠近，也可以等一等。家人会照顾你。翻开手记，可以读到往事。</p>
    <h3>去哪里，由你安排</h3><p>第 11 回合起，点开一处地点，选一件想做的事。直接点插画上的故事名，就能遇见故事里的人。还没行动前可以随时换地点。每轮最多去三个不同的地方，做完一件事就能提前休息。第 250 回合起最多两处，第 280 回合起一处。</p>
    <h3>先练习，再用得上</h3><p>读书、运动、做手工都可以独自完成。例如，学识达到 21，就能在图书馆与伙伴交叉核对地图。练习次数和本领达到要求，还能接下新委托。「我的养成」里可以查具体条件。</p>
    <h3>相处，也要留余地</h3><p>「遇见一个人」有连续的三段故事，下次再来可以看到选择的后续。「伙伴邀约」才需要判断别人的行动。居民会根据自己的状态和共同经历作决定。点人物头像就能看见。</p>
    <h3>谁认识谁</h3><p>小镇动态里有职业名册和亲友图。加班会改变家里谁来陪你，也会让居民更难碰面。伙伴邀约里的做法可能被带回家，之后每回合最多传给下一层熟人。听到的人会自己权衡。熟人也可以介绍新朋友给你。</p>
    <h3>家书与账本</h3><p>成年后，钱庄每回合可以办一件事。买股、存款和还款都要动用积蓄。股价随居民的工作、街坊的工程和你的来往而变化。超过 100 的交易收入可以到「总账」里领取。第 110 回合相遇后，「家里的事」也有了新选择。感情和交易都由你决定。</p>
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
  modal('时光快进',`<p>${childhood?'可以直接去入学那一天。前十回合的选择会写进手记，随时可重选。':'自动完成当前安排，接下来会根据你的偏好选择生活、练习或邀约。'}到工作、婚恋、住房、旅行、退休和终章时，会停下来等你。快进时照常结算持仓和育儿花费，收到家庭或到期提醒会暂停。</p>
    <label>安排方式<select id="policy"><option value="mix">故事、练习和朋友兼顾</option><option value="solo">空闲时只自己练习</option><option value="social">多与人来往</option>${actions.map(a=>`<option value="${a}">邀约时倾向${a}</option>`).join('')}${Object.entries(tracks).map(([k,t])=>`<option value="${k}">优先${t}</option>`).join('')}</select></label>
    <label>快进到<select id="until">${steps.map(x=>`<option value="${x}" ${childhood&&x===11?'selected':''}>${x===11?'开始上学':x===end?'下一个人生节点':x===g.round+1?'完成本轮':'十回合后'} · 第 ${x} 回合</option>`).join('')}</select></label>
    ${buttons(secondary('close','取消')+primary('advance','开始快进'))}`);
}

function newLife(){
  modal('再过一生',`<label>你的名字<input id="name" value="${escapeHtml(g.name)}" maxlength="12"></label>
    <label>初始人口<select id="count">${[30,300,1200,3000].map(n=>`<option value="${n}" ${g.count===n?'selected':''}>${fmt(n)} 人</option>`).join('')}</select></label>
    <label>小镇编号<input type="number" id="seed" min="0" max="4294967295" value="${randomSeed()}"></label><small>同一人口与编号会重现相同的起点。当前编号为 ${g.seed}。</small>
    <p class="hint">开始后会替换本地进度。你可以先导出现在的存档。</p>
    ${buttons(secondary('export','导出当前存档')+primary('start','开始新人生'))}`);
}
function nextStop(){return stops.find(r=>r>g.round||r===g.round&&g.part===1)}
function advance(){
  const end=Math.min(+$('#until').value,nextStop()),policy=$('#policy').value,from=g.history.length;
  const before=g.journal.length;
  while(g.round<end){
    g.auto(policy);
    if(g.part===1&&g.journal.slice(before).some(e=>!e.quiet))break;
  }
  const alert=g.journal.slice(before).findLast(e=>!e.quiet);
  commit();notice(alert?alert.title+' · 看看家书与账本':'已走过 '+(g.history.length-from)+' 回合，详情已写进人生手记。');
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
    const h=g.play(+v);commit();after.display(h);
    if(!g.done&&g.part===1&&[250,280].includes(g.round))notice('第 '+g.round+' 回合起，每轮最多 '+g.total+' 站。');
  },
  nextPlot(){
    const result=Visits.advance(g);transition=0;commit();
    if(result.alert)notice(result.alert.title+' · 看看家书与账本');
    else if(result.days)notice('走过 '+result.days+' 回合，沿途经历已记入手记。');
  },
  callOn(value){
    const story=Visits.offer(g,+value);
    if(!story){dialog.close();notice('暂时不能回访。');return}
    g.visit(story.venue,'visit',story.id);commit();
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
    $('#shareURL').select();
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
  let file=null,old=false;
  try{file=localStorage.getItem(key);if(!file){file=localStorage.getItem(previousKey)||localStorage.getItem('fusheng300.v4');old=!!file}}catch{saved=false}
  if(file){
    try{
      g=Life.load(JSON.parse(file));
      if(old){save();if(saved)notice('进度已转入「细水长流」，旧版记录仍保留。')}
    }catch{notice('无法读取这份存档，原进度仍留在本机。')}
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
      const dots=w.npcs.filter(n=>n.group===i).map(n=>`<i style="background:${colors[n.updates?n.lastMove:3]}"></i>`).join('');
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
const household=Household.create({get:()=>g,modal,link,attr,I,face,avatar,escapeHtml,buttons,primary,secondary,changes,refresh:()=>{save();render(false)},rewind:next=>{g=next;transition=0;commit()},showPerson});
const after=After.create({get:()=>g,modal,attr,link,primary,secondary,buttons,I,face,avatar,changes,escapeHtml,render,showPerson});
const census=Census.create({get:()=>g,modal,attr,link,primary,secondary,I,face,avatar,escapeHtml,showPerson});
Object.assign(handlers,peopleView.handlers,paired.handlers,household.handlers,after.handlers,census.handlers);
begin();
function route(){if(location.hash==='#census')handlers.census('demo')}
route();window.addEventListener('hashchange',route);
})();

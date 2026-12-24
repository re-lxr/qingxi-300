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
const sample={"seed":20261224,"routes":[{"name":"王景岚","round":84,"chosen":"请对方说说最舍不得放下什么","job":"自行车修理师","first":108},{"name":"王景岚","round":84,"chosen":"陪着把做过的事整理成作品集","job":"社区报编辑","first":108}],"runs":9,"span":[603,672],"family":[{"id":487,"name":"宋星月","text":"长辈 · 开局居民 · 91 岁 · 退休花艺师 · 2 个子女 · 净资产 115.17 份"},{"id":1413,"name":"苏见然","text":"子女 · 第 107 回合出生 · 64 岁 · 退休公交司机 · 3 个子女 · 净资产 50.91 份"},{"id":1571,"name":"陈雨生","text":"孙辈 · 第 176 回合出生 · 38 岁 · 车站售票员 · 净资产 26.85 份"}],"rows":[{"r":0,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":237,"senior":407,"employedBorn":0,"pairs":259,"links":923,"three":345,"parents":546,"married":518,"marriages":0,"q":[34.4,39.74,49.95,59.45,65.23],"bins":[0,0,0,602,598,0,0],"mean":49.79,"gini":0.1312,"adultGini":0.132,"adultMedian":49.88,"top":13.58,"owners":153,"investors":0,"borrowers":0,"loans":0,"repaid":0,"migrants":0},{"r":1,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":230,"senior":416,"employedBorn":0,"pairs":290,"links":923,"three":345,"parents":546,"married":580,"marriages":31,"q":[34.62,40.12,50.38,59.89,65.66],"bins":[0,0,0,588,612,0,0],"mean":50.09,"gini":0.1304,"adultGini":0.1306,"adultMedian":50.46,"top":13.56,"owners":216,"investors":103,"borrowers":11,"loans":11,"repaid":0,"migrants":0},{"r":2,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":222,"senior":425,"employedBorn":0,"pairs":306,"links":923,"three":345,"parents":546,"married":612,"marriages":47,"q":[35,40.6,50.65,60.11,65.89],"bins":[0,0,0,577,623,0,0],"mean":50.4,"gini":0.1303,"adultGini":0.1301,"adultMedian":50.98,"top":13.56,"owners":281,"investors":212,"borrowers":12,"loans":12,"repaid":0,"migrants":0},{"r":3,"pop":1209,"births":9,"exits":0,"grown":0,"second":0,"under18":222,"senior":432,"employedBorn":0,"pairs":321,"links":941,"three":351,"parents":552,"married":642,"marriages":62,"q":[35.1,40.54,50.74,60.33,66.39],"bins":[0,9,0,573,627,0,0],"mean":50.35,"gini":0.1371,"adultGini":0.1301,"adultMedian":51.43,"top":13.68,"owners":347,"investors":328,"borrowers":18,"loans":18,"repaid":0,"migrants":0},{"r":4,"pop":1216,"births":16,"exits":0,"grown":0,"second":0,"under18":223,"senior":437,"employedBorn":0,"pairs":331,"links":955,"three":358,"parents":559,"married":662,"marriages":72,"q":[34.92,40.62,50.88,60.82,66.67],"bins":[0,16,0,564,634,2,0],"mean":50.37,"gini":0.1423,"adultGini":0.13,"adultMedian":51.59,"top":13.81,"owners":398,"investors":435,"borrowers":20,"loans":20,"repaid":0,"migrants":0},{"r":5,"pop":1223,"births":23,"exits":0,"grown":0,"second":0,"under18":221,"senior":448,"employedBorn":0,"pairs":339,"links":969,"three":368,"parents":569,"married":678,"marriages":80,"q":[34.93,40.89,51.06,61.06,66.87],"bins":[0,23,0,557,639,4,0],"mean":50.39,"gini":0.1473,"adultGini":0.1299,"adultMedian":51.95,"top":13.95,"owners":408,"investors":459,"borrowers":20,"loans":20,"repaid":0,"migrants":0},{"r":6,"pop":1229,"births":29,"exits":0,"grown":0,"second":0,"under18":219,"senior":454,"employedBorn":0,"pairs":341,"links":981,"three":378,"parents":579,"married":682,"marriages":82,"q":[34.98,41.12,51.32,61.21,67.19],"bins":[0,29,0,550,643,7,0],"mean":50.42,"gini":0.1517,"adultGini":0.1303,"adultMedian":52.16,"top":13.99,"owners":412,"investors":495,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":7,"pop":1237,"births":37,"exits":0,"grown":0,"second":0,"under18":222,"senior":461,"employedBorn":0,"pairs":344,"links":997,"three":392,"parents":593,"married":688,"marriages":85,"q":[34.76,41.35,51.23,61.9,67.23],"bins":[0,37,0,540,647,13,0],"mean":50.38,"gini":0.1577,"adultGini":0.1305,"adultMedian":52.54,"top":14.14,"owners":421,"investors":528,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":8,"pop":1241,"births":41,"exits":0,"grown":0,"second":0,"under18":216,"senior":472,"employedBorn":0,"pairs":349,"links":1005,"three":398,"parents":599,"married":698,"marriages":90,"q":[34.57,41.53,51.62,62.04,67.76],"bins":[0,41,1,526,656,17,0],"mean":50.55,"gini":0.1608,"adultGini":0.1305,"adultMedian":53.13,"top":14.27,"owners":431,"investors":572,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":9,"pop":1243,"births":47,"exits":4,"grown":0,"second":0,"under18":211,"senior":475,"employedBorn":0,"pairs":351,"links":1001,"three":400,"parents":604,"married":702,"marriages":92,"q":[34.22,41.8,51.97,62.34,68.55],"bins":[0,47,1,522,643,30,0],"mean":50.84,"gini":0.1661,"adultGini":0.1311,"adultMedian":53.99,"top":14.43,"owners":435,"investors":588,"borrowers":20,"loans":23,"repaid":3,"migrants":0},{"r":10,"pop":1238,"births":51,"exits":13,"grown":0,"second":0,"under18":210,"senior":474,"employedBorn":0,"pairs":354,"links":985,"three":394,"parents":603,"married":708,"marriages":95,"q":[33.98,41.98,52.29,62.76,69.5],"bins":[0,51,0,509,627,50,1],"mean":51.23,"gini":0.1725,"adultGini":0.1351,"adultMedian":54.59,"top":14.67,"owners":438,"investors":609,"borrowers":19,"loans":23,"repaid":4,"migrants":0},{"r":11,"pop":1237,"births":51,"exits":14,"grown":0,"second":0,"under18":208,"senior":476,"employedBorn":0,"pairs":359,"links":983,"three":393,"parents":602,"married":718,"marriages":100,"q":[34.07,42.12,52.39,62.94,69.63],"bins":[0,51,0,502,629,54,1],"mean":51.4,"gini":0.1728,"adultGini":0.1354,"adultMedian":54.9,"top":14.69,"owners":441,"investors":631,"borrowers":17,"loans":24,"repaid":7,"migrants":0},{"r":12,"pop":1240,"births":56,"exits":16,"grown":0,"second":0,"under18":210,"senior":477,"employedBorn":0,"pairs":359,"links":986,"three":397,"parents":607,"married":718,"marriages":100,"q":[33.8,42,52.52,62.89,69.83],"bins":[0,56,1,494,634,54,1],"mean":51.24,"gini":0.1759,"adultGini":0.1348,"adultMedian":55.01,"top":14.71,"owners":449,"investors":648,"borrowers":16,"loans":24,"repaid":8,"migrants":0},{"r":13,"pop":1236,"births":56,"exits":20,"grown":0,"second":0,"under18":208,"senior":476,"employedBorn":0,"pairs":360,"links":977,"three":392,"parents":604,"married":720,"marriages":101,"q":[33.89,42.11,52.72,63.21,70.22],"bins":[0,56,1,486,631,60,2],"mean":51.49,"gini":0.177,"adultGini":0.1358,"adultMedian":55.27,"top":14.83,"owners":459,"investors":657,"borrowers":17,"loans":25,"repaid":8,"migrants":0},{"r":14,"pop":1234,"births":56,"exits":22,"grown":0,"second":0,"under18":206,"senior":475,"employedBorn":0,"pairs":362,"links":973,"three":390,"parents":602,"married":724,"marriages":103,"q":[34.04,42.13,53.06,63.44,70.42],"bins":[0,56,1,482,629,64,2],"mean":51.7,"gini":0.1777,"adultGini":0.1364,"adultMedian":55.57,"top":14.89,"owners":461,"investors":663,"borrowers":16,"loans":26,"repaid":10,"migrants":0},{"r":15,"pop":1231,"births":56,"exits":25,"grown":0,"second":0,"under18":203,"senior":474,"employedBorn":0,"pairs":363,"links":969,"three":390,"parents":600,"married":726,"marriages":104,"q":[34.01,42.24,53.33,63.66,70.77],"bins":[0,56,1,473,630,68,3],"mean":51.88,"gini":0.1786,"adultGini":0.1373,"adultMedian":55.71,"top":15,"owners":463,"investors":674,"borrowers":16,"loans":27,"repaid":11,"migrants":0},{"r":16,"pop":1231,"births":59,"exits":28,"grown":0,"second":0,"under18":205,"senior":474,"employedBorn":0,"pairs":364,"links":971,"three":389,"parents":599,"married":728,"marriages":105,"q":[33.78,42.3,53.55,63.82,71.17],"bins":[0,59,1,463,636,69,3],"mean":51.95,"gini":0.1812,"adultGini":0.1376,"adultMedian":55.8,"top":15.07,"owners":462,"investors":678,"borrowers":16,"loans":27,"repaid":11,"migrants":0},{"r":17,"pop":1226,"births":59,"exits":33,"grown":0,"second":0,"under18":203,"senior":471,"employedBorn":0,"pairs":365,"links":959,"three":380,"parents":594,"married":730,"marriages":106,"q":[33.75,42.62,53.73,64.39,71.62],"bins":[0,59,1,456,629,77,4],"mean":52.24,"gini":0.182,"adultGini":0.1382,"adultMedian":56.03,"top":15.07,"owners":461,"investors":683,"borrowers":15,"loans":28,"repaid":13,"migrants":0},{"r":18,"pop":1225,"births":63,"exits":38,"grown":0,"second":0,"under18":204,"senior":468,"employedBorn":0,"pairs":365,"links":956,"three":378,"parents":596,"married":730,"marriages":106,"q":[33.51,42.74,53.88,64.49,72.57],"bins":[0,63,1,441,632,84,4],"mean":52.35,"gini":0.1859,"adultGini":0.1391,"adultMedian":56.22,"top":15.2,"owners":462,"investors":692,"borrowers":13,"loans":28,"repaid":15,"migrants":0},{"r":19,"pop":1227,"births":66,"exits":39,"grown":0,"second":0,"under18":205,"senior":469,"employedBorn":0,"pairs":365,"links":962,"three":383,"parents":601,"married":730,"marriages":106,"q":[33.5,42.77,54.08,64.68,72.88],"bins":[0,66,1,435,634,87,4],"mean":52.42,"gini":0.1882,"adultGini":0.1391,"adultMedian":56.57,"top":15.22,"owners":464,"investors":699,"borrowers":14,"loans":29,"repaid":15,"migrants":0},{"r":20,"pop":1229,"births":68,"exits":39,"grown":0,"second":0,"under18":203,"senior":472,"employedBorn":0,"pairs":365,"links":966,"three":387,"parents":605,"married":730,"marriages":106,"q":[32.68,42.62,53.68,64.49,72.38],"bins":[0,68,1,440,636,80,4],"mean":52.02,"gini":0.1893,"adultGini":0.1392,"adultMedian":56.27,"top":15.2,"owners":465,"investors":720,"borrowers":14,"loans":29,"repaid":15,"migrants":0},{"r":21,"pop":1232,"births":71,"exits":39,"grown":0,"second":0,"under18":204,"senior":474,"employedBorn":0,"pairs":367,"links":972,"three":391,"parents":609,"married":734,"marriages":108,"q":[32.47,42.6,53.72,64.58,72.28],"bins":[0,71,0,444,629,84,4],"mean":51.92,"gini":0.1915,"adultGini":0.1395,"adultMedian":56.3,"top":15.32,"owners":475,"investors":725,"borrowers":17,"loans":33,"repaid":16,"migrants":0},{"r":22,"pop":1234,"births":73,"exits":39,"grown":0,"second":0,"under18":206,"senior":475,"employedBorn":0,"pairs":369,"links":976,"three":395,"parents":613,"married":738,"marriages":110,"q":[32.4,42.79,54,64.97,72.83],"bins":[0,73,0,438,628,91,4],"mean":52.12,"gini":0.1931,"adultGini":0.1396,"adultMedian":56.65,"top":15.33,"owners":479,"investors":728,"borrowers":17,"loans":34,"repaid":17,"migrants":0},{"r":23,"pop":1232,"births":73,"exits":41,"grown":0,"second":0,"under18":203,"senior":476,"employedBorn":0,"pairs":371,"links":974,"three":393,"parents":611,"married":742,"marriages":112,"q":[32.53,42.74,54.16,64.96,73.14],"bins":[0,73,0,436,628,90,5],"mean":52.22,"gini":0.1942,"adultGini":0.1409,"adultMedian":56.76,"top":15.44,"owners":482,"investors":736,"borrowers":20,"loans":37,"repaid":17,"migrants":0},{"r":24,"pop":1235,"births":77,"exits":42,"grown":0,"second":0,"under18":204,"senior":477,"employedBorn":0,"pairs":373,"links":980,"three":395,"parents":614,"married":746,"marriages":114,"q":[32.1,42.78,54.18,64.99,73.4],"bins":[0,77,0,434,625,93,6],"mean":52.19,"gini":0.1975,"adultGini":0.1415,"adultMedian":56.86,"top":15.5,"owners":486,"investors":737,"borrowers":21,"loans":39,"repaid":18,"migrants":0},{"r":25,"pop":1231,"births":77,"exits":46,"grown":0,"second":0,"under18":200,"senior":475,"employedBorn":0,"pairs":373,"links":977,"three":393,"parents":612,"married":746,"marriages":114,"q":[32.19,42.94,54.54,65.63,74.25],"bins":[0,77,0,422,620,106,6],"mean":52.65,"gini":0.1985,"adultGini":0.1422,"adultMedian":57.44,"top":15.59,"owners":490,"investors":738,"borrowers":24,"loans":42,"repaid":18,"migrants":0},{"r":26,"pop":1229,"births":78,"exits":49,"grown":0,"second":0,"under18":198,"senior":476,"employedBorn":0,"pairs":373,"links":973,"three":391,"parents":611,"married":746,"marriages":114,"q":[32.12,42.96,54.74,65.68,74.7],"bins":[0,78,0,415,621,108,7],"mean":52.75,"gini":0.2002,"adultGini":0.1436,"adultMedian":57.52,"top":15.61,"owners":493,"investors":740,"borrowers":26,"loans":44,"repaid":18,"migrants":0},{"r":27,"pop":1228,"births":81,"exits":53,"grown":0,"second":0,"under18":199,"senior":473,"employedBorn":0,"pairs":374,"links":971,"three":387,"parents":609,"married":748,"marriages":115,"q":[32.07,43.15,55.18,66.17,75.28],"bins":[0,81,0,401,617,122,7],"mean":53.08,"gini":0.2033,"adultGini":0.1442,"adultMedian":58.17,"top":15.68,"owners":500,"investors":740,"borrowers":29,"loans":48,"repaid":19,"migrants":0},{"r":28,"pop":1224,"births":82,"exits":58,"grown":0,"second":0,"under18":200,"senior":470,"employedBorn":0,"pairs":377,"links":962,"three":381,"parents":605,"married":754,"marriages":118,"q":[32.1,43.91,55.78,66.77,75.99],"bins":[0,82,0,380,622,133,7],"mean":53.58,"gini":0.2043,"adultGini":0.1438,"adultMedian":58.87,"top":15.76,"owners":502,"investors":744,"borrowers":31,"loans":50,"repaid":19,"migrants":0},{"r":29,"pop":1223,"births":82,"exits":59,"grown":0,"second":0,"under18":196,"senior":470,"employedBorn":0,"pairs":378,"links":958,"three":379,"parents":604,"married":756,"marriages":119,"q":[31.98,43.9,55.89,66.91,76.38],"bins":[0,82,0,377,622,135,7],"mean":53.64,"gini":0.2044,"adultGini":0.1442,"adultMedian":58.7,"top":15.76,"owners":506,"investors":750,"borrowers":33,"loans":54,"repaid":21,"migrants":0},{"r":30,"pop":1220,"births":82,"exits":62,"grown":0,"second":0,"under18":194,"senior":472,"employedBorn":0,"pairs":378,"links":953,"three":376,"parents":602,"married":756,"marriages":119,"q":[31.8,43.95,55.92,66.73,76.25],"bins":[0,82,0,372,627,131,8],"mean":53.57,"gini":0.205,"adultGini":0.145,"adultMedian":58.59,"top":15.72,"owners":508,"investors":753,"borrowers":33,"loans":55,"repaid":22,"migrants":0},{"r":31,"pop":1221,"births":83,"exits":62,"grown":0,"second":0,"under18":192,"senior":473,"employedBorn":0,"pairs":380,"links":955,"three":378,"parents":604,"married":760,"marriages":121,"q":[31.69,43.95,56.1,66.95,76.52],"bins":[0,83,0,369,627,134,8],"mean":53.71,"gini":0.2059,"adultGini":0.1448,"adultMedian":58.88,"top":15.84,"owners":510,"investors":760,"borrowers":33,"loans":56,"repaid":23,"migrants":0},{"r":32,"pop":1220,"births":84,"exits":64,"grown":0,"second":0,"under18":191,"senior":474,"employedBorn":0,"pairs":380,"links":955,"three":380,"parents":604,"married":760,"marriages":121,"q":[31.6,43.79,55.98,66.87,76.39],"bins":[0,84,0,368,630,130,8],"mean":53.58,"gini":0.2068,"adultGini":0.1452,"adultMedian":58.58,"top":15.75,"owners":511,"investors":761,"borrowers":32,"loans":56,"repaid":24,"migrants":0},{"r":33,"pop":1216,"births":87,"exits":71,"grown":0,"second":0,"under18":192,"senior":469,"employedBorn":0,"pairs":383,"links":952,"three":378,"parents":603,"married":766,"marriages":124,"q":[31.48,44.02,56.24,67.15,76.94],"bins":[0,87,0,357,622,141,9],"mean":53.85,"gini":0.2109,"adultGini":0.1472,"adultMedian":59.01,"top":15.96,"owners":509,"investors":760,"borrowers":33,"loans":57,"repaid":24,"migrants":0},{"r":34,"pop":1217,"births":88,"exits":71,"grown":0,"second":0,"under18":190,"senior":469,"employedBorn":0,"pairs":385,"links":954,"three":378,"parents":603,"married":770,"marriages":126,"q":[31.5,44.02,56.24,67.29,77.05],"bins":[0,88,0,358,619,143,9],"mean":53.88,"gini":0.2117,"adultGini":0.1472,"adultMedian":59.13,"top":15.95,"owners":511,"investors":767,"borrowers":34,"loans":58,"repaid":24,"migrants":0},{"r":35,"pop":1217,"births":89,"exits":72,"grown":0,"second":0,"under18":189,"senior":470,"employedBorn":0,"pairs":387,"links":953,"three":376,"parents":602,"married":774,"marriages":128,"q":[31.46,44.31,56.82,67.66,77.66],"bins":[0,89,0,351,620,148,9],"mean":54.19,"gini":0.2127,"adultGini":0.1471,"adultMedian":59.51,"top":15.98,"owners":513,"investors":768,"borrowers":33,"loans":59,"repaid":26,"migrants":0},{"r":36,"pop":1217,"births":92,"exits":75,"grown":0,"second":0,"under18":191,"senior":471,"employedBorn":0,"pairs":389,"links":955,"three":374,"parents":602,"married":778,"marriages":130,"q":[31.39,44.32,57.01,68.03,77.84],"bins":[0,92,0,343,620,153,9],"mean":54.38,"gini":0.2146,"adultGini":0.1467,"adultMedian":59.9,"top":16,"owners":513,"investors":768,"borrowers":30,"loans":59,"repaid":29,"migrants":0},{"r":37,"pop":1217,"births":93,"exits":76,"grown":0,"second":0,"under18":189,"senior":473,"employedBorn":0,"pairs":389,"links":955,"three":373,"parents":601,"married":778,"marriages":130,"q":[31.34,44.24,57.11,67.89,77.86],"bins":[0,93,0,337,621,157,9],"mean":54.33,"gini":0.2153,"adultGini":0.1467,"adultMedian":59.88,"top":16.02,"owners":513,"investors":771,"borrowers":29,"loans":59,"repaid":30,"migrants":0},{"r":38,"pop":1214,"births":93,"exits":79,"grown":0,"second":0,"under18":185,"senior":473,"employedBorn":0,"pairs":389,"links":951,"three":371,"parents":599,"married":778,"marriages":130,"q":[31.36,44.31,57.25,68.14,78.5],"bins":[0,93,0,332,619,161,9],"mean":54.57,"gini":0.2159,"adultGini":0.1474,"adultMedian":60.08,"top":16.08,"owners":513,"investors":772,"borrowers":29,"loans":60,"repaid":31,"migrants":0},{"r":39,"pop":1215,"births":95,"exits":80,"grown":0,"second":0,"under18":185,"senior":475,"employedBorn":0,"pairs":391,"links":954,"three":370,"parents":598,"married":782,"marriages":132,"q":[31.07,44.43,57.29,68.47,78.62],"bins":[0,95,0,333,614,163,10],"mean":54.65,"gini":0.2179,"adultGini":0.1481,"adultMedian":60.26,"top":16.14,"owners":514,"investors":775,"borrowers":31,"loans":62,"repaid":31,"migrants":0},{"r":40,"pop":1218,"births":99,"exits":81,"grown":0,"second":0,"under18":187,"senior":474,"employedBorn":0,"pairs":392,"links":960,"three":374,"parents":601,"married":784,"marriages":133,"q":[30.87,44.66,57.29,68.68,78.54],"bins":[0,99,0,339,600,170,10],"mean":54.53,"gini":0.2206,"adultGini":0.1481,"adultMedian":60.41,"top":16.16,"owners":516,"investors":778,"borrowers":30,"loans":62,"repaid":32,"migrants":0},{"r":41,"pop":1216,"births":100,"exits":84,"grown":0,"second":0,"under18":184,"senior":471,"employedBorn":0,"pairs":392,"links":956,"three":369,"parents":599,"married":784,"marriages":133,"q":[30.92,44.73,57.6,68.84,78.68],"bins":[0,100,0,332,602,172,10],"mean":54.61,"gini":0.221,"adultGini":0.148,"adultMedian":60.63,"top":16.18,"owners":517,"investors":787,"borrowers":27,"loans":62,"repaid":35,"migrants":0},{"r":42,"pop":1218,"births":103,"exits":85,"grown":0,"second":0,"under18":185,"senior":476,"employedBorn":0,"pairs":393,"links":960,"three":369,"parents":600,"married":786,"marriages":134,"q":[30.43,44.68,57.61,68.7,78.76],"bins":[0,103,0,329,602,174,10],"mean":54.51,"gini":0.2227,"adultGini":0.1477,"adultMedian":60.61,"top":16.16,"owners":520,"investors":791,"borrowers":28,"loans":63,"repaid":35,"migrants":0},{"r":43,"pop":1214,"births":104,"exits":90,"grown":0,"second":0,"under18":183,"senior":474,"employedBorn":0,"pairs":393,"links":958,"three":367,"parents":597,"married":786,"marriages":134,"q":[30.28,44.87,58.03,68.92,79.08],"bins":[0,104,0,322,597,180,11],"mean":54.74,"gini":0.2236,"adultGini":0.1474,"adultMedian":61.17,"top":16.23,"owners":520,"investors":793,"borrowers":28,"loans":64,"repaid":36,"migrants":0},{"r":44,"pop":1215,"births":107,"exits":92,"grown":0,"second":0,"under18":182,"senior":474,"employedBorn":0,"pairs":395,"links":961,"three":368,"parents":597,"married":790,"marriages":136,"q":[30.07,44.86,58.32,69.33,79.36],"bins":[0,107,0,320,591,186,11],"mean":54.78,"gini":0.2253,"adultGini":0.1469,"adultMedian":61.28,"top":16.22,"owners":524,"investors":799,"borrowers":27,"loans":64,"repaid":37,"migrants":0},{"r":45,"pop":1213,"births":108,"exits":95,"grown":0,"second":0,"under18":181,"senior":471,"employedBorn":0,"pairs":397,"links":955,"three":363,"parents":594,"married":794,"marriages":138,"q":[30.07,44.96,58.57,69.65,79.79],"bins":[0,108,0,308,589,197,11],"mean":55.06,"gini":0.2269,"adultGini":0.1477,"adultMedian":61.6,"top":16.25,"owners":525,"investors":797,"borrowers":28,"loans":65,"repaid":37,"migrants":0},{"r":46,"pop":1214,"births":111,"exits":97,"grown":0,"second":0,"under18":182,"senior":472,"employedBorn":0,"pairs":397,"links":958,"three":367,"parents":598,"married":794,"marriages":138,"q":[29.83,44.9,58.61,70.08,80.02],"bins":[0,111,0,300,590,201,12],"mean":55.15,"gini":0.2293,"adultGini":0.1479,"adultMedian":61.85,"top":16.3,"owners":525,"investors":799,"borrowers":29,"loans":66,"repaid":37,"migrants":0},{"r":47,"pop":1212,"births":113,"exits":101,"grown":0,"second":0,"under18":181,"senior":472,"employedBorn":0,"pairs":398,"links":956,"three":367,"parents":596,"married":796,"marriages":139,"q":[29.58,44.95,58.57,70.06,80.24],"bins":[0,113,0,296,590,198,15],"mean":55.16,"gini":0.2317,"adultGini":0.149,"adultMedian":62.02,"top":16.45,"owners":523,"investors":806,"borrowers":29,"loans":66,"repaid":37,"migrants":0},{"r":48,"pop":1211,"births":114,"exits":103,"grown":0,"second":0,"under18":181,"senior":473,"employedBorn":0,"pairs":398,"links":956,"three":365,"parents":595,"married":796,"marriages":139,"q":[29.64,44.91,58.93,70.39,80.53],"bins":[0,114,0,293,585,204,15],"mean":55.27,"gini":0.2328,"adultGini":0.1497,"adultMedian":62.14,"top":16.47,"owners":525,"investors":810,"borrowers":31,"loans":68,"repaid":37,"migrants":0},{"r":49,"pop":1210,"births":114,"exits":104,"grown":0,"second":0,"under18":180,"senior":474,"employedBorn":0,"pairs":398,"links":955,"three":364,"parents":594,"married":796,"marriages":139,"q":[29.59,44.98,58.94,70.53,80.57],"bins":[0,114,0,294,583,204,15],"mean":55.32,"gini":0.2329,"adultGini":0.1497,"adultMedian":62.2,"top":16.36,"owners":527,"investors":816,"borrowers":32,"loans":69,"repaid":37,"migrants":0},{"r":50,"pop":1210,"births":115,"exits":105,"grown":0,"second":0,"under18":178,"senior":475,"employedBorn":0,"pairs":398,"links":956,"three":365,"parents":595,"married":796,"marriages":139,"q":[28.82,44.32,58.65,70.3,80.25],"bins":[0,115,0,303,581,197,14],"mean":54.93,"gini":0.2336,"adultGini":0.1498,"adultMedian":61.72,"top":16.35,"owners":527,"investors":821,"borrowers":32,"loans":69,"repaid":37,"migrants":0},{"r":51,"pop":1210,"births":116,"exits":106,"grown":0,"second":0,"under18":178,"senior":479,"employedBorn":0,"pairs":399,"links":958,"three":365,"parents":595,"married":798,"marriages":140,"q":[28.75,44.32,58.87,70.31,80.38],"bins":[0,116,0,297,582,201,14],"mean":55,"gini":0.2342,"adultGini":0.1498,"adultMedian":61.95,"top":16.34,"owners":529,"investors":824,"borrowers":30,"loans":70,"repaid":40,"migrants":0},{"r":52,"pop":1210,"births":119,"exits":109,"grown":0,"second":0,"under18":178,"senior":480,"employedBorn":0,"pairs":399,"links":956,"three":362,"parents":592,"married":798,"marriages":140,"q":[27.63,44.34,58.98,70.35,80.38],"bins":[0,119,0,296,577,203,15],"mean":54.96,"gini":0.2363,"adultGini":0.1496,"adultMedian":61.81,"top":16.37,"owners":529,"investors":829,"borrowers":30,"loans":70,"repaid":40,"migrants":0},{"r":53,"pop":1207,"births":119,"exits":112,"grown":0,"second":0,"under18":176,"senior":478,"employedBorn":0,"pairs":401,"links":953,"three":360,"parents":590,"married":802,"marriages":142,"q":[27.77,44.62,59.63,71.19,81.08],"bins":[0,119,0,280,573,219,16],"mean":55.5,"gini":0.2367,"adultGini":0.1497,"adultMedian":62.38,"top":16.43,"owners":530,"investors":828,"borrowers":31,"loans":71,"repaid":40,"migrants":0},{"r":54,"pop":1204,"births":119,"exits":115,"grown":0,"second":0,"under18":173,"senior":476,"employedBorn":0,"pairs":401,"links":950,"three":359,"parents":588,"married":802,"marriages":142,"q":[27.59,44.67,59.78,71.25,81.41],"bins":[0,119,0,279,568,221,17],"mean":55.66,"gini":0.2369,"adultGini":0.1495,"adultMedian":62.54,"top":16.49,"owners":532,"investors":834,"borrowers":32,"loans":72,"repaid":40,"migrants":0},{"r":55,"pop":1201,"births":120,"exits":119,"grown":0,"second":0,"under18":172,"senior":474,"employedBorn":0,"pairs":403,"links":948,"three":358,"parents":588,"married":806,"marriages":144,"q":[27.48,45.17,60.17,71.81,81.77],"bins":[0,120,0,270,567,226,18],"mean":55.9,"gini":0.2374,"adultGini":0.1493,"adultMedian":62.84,"top":16.51,"owners":531,"investors":834,"borrowers":32,"loans":72,"repaid":40,"migrants":0},{"r":56,"pop":1203,"births":122,"exits":119,"grown":0,"second":0,"under18":172,"senior":477,"employedBorn":0,"pairs":403,"links":952,"three":361,"parents":591,"married":806,"marriages":144,"q":[0,45.16,60.21,71.98,81.92],"bins":[0,122,0,268,565,230,18],"mean":55.93,"gini":0.2389,"adultGini":0.1499,"adultMedian":62.89,"top":16.52,"owners":534,"investors":834,"borrowers":32,"loans":73,"repaid":41,"migrants":0},{"r":57,"pop":1204,"births":126,"exits":122,"grown":0,"second":0,"under18":171,"senior":476,"employedBorn":0,"pairs":403,"links":956,"three":364,"parents":595,"married":806,"marriages":144,"q":[0,45.13,60.44,72.37,82.39],"bins":[0,126,0,264,556,240,18],"mean":55.98,"gini":0.242,"adultGini":0.1503,"adultMedian":63.21,"top":16.54,"owners":535,"investors":839,"borrowers":31,"loans":75,"repaid":44,"migrants":0},{"r":58,"pop":1198,"births":126,"exits":128,"grown":0,"second":0,"under18":169,"senior":474,"employedBorn":0,"pairs":404,"links":942,"three":354,"parents":590,"married":808,"marriages":145,"q":[0,45.38,60.94,73.15,82.98],"bins":[0,126,0,251,553,246,22],"mean":56.41,"gini":0.2423,"adultGini":0.1502,"adultMedian":63.61,"top":16.5,"owners":536,"investors":839,"borrowers":31,"loans":75,"repaid":44,"migrants":0},{"r":59,"pop":1199,"births":128,"exits":129,"grown":0,"second":0,"under18":169,"senior":475,"employedBorn":0,"pairs":405,"links":945,"three":354,"parents":589,"married":810,"marriages":146,"q":[0,45.42,61.01,73.16,82.97],"bins":[0,128,0,250,549,250,22],"mean":56.44,"gini":0.2439,"adultGini":0.1507,"adultMedian":63.49,"top":16.54,"owners":537,"investors":843,"borrowers":29,"loans":75,"repaid":46,"migrants":0},{"r":60,"pop":1198,"births":128,"exits":130,"grown":0,"second":0,"under18":167,"senior":475,"employedBorn":0,"pairs":407,"links":943,"three":353,"parents":588,"married":814,"marriages":148,"q":[0,45.03,60.48,72.26,82.22],"bins":[0,128,0,260,549,239,22],"mean":56,"gini":0.2444,"adultGini":0.1515,"adultMedian":63.08,"top":16.61,"owners":537,"investors":845,"borrowers":28,"loans":75,"repaid":47,"migrants":0},{"r":61,"pop":1198,"births":129,"exits":131,"grown":0,"second":0,"under18":168,"senior":475,"employedBorn":0,"pairs":409,"links":945,"three":355,"parents":590,"married":818,"marriages":150,"q":[0,45.19,60.69,72.61,82.7],"bins":[0,129,0,259,544,244,22],"mean":56.15,"gini":0.2452,"adultGini":0.1516,"adultMedian":63.43,"top":16.62,"owners":537,"investors":845,"borrowers":26,"loans":75,"repaid":49,"migrants":0},{"r":62,"pop":1199,"births":132,"exits":133,"grown":0,"second":0,"under18":167,"senior":473,"employedBorn":0,"pairs":411,"links":948,"three":352,"parents":588,"married":822,"marriages":152,"q":[0,45.14,60.87,72.71,82.75],"bins":[0,132,0,252,550,243,22],"mean":56.06,"gini":0.2467,"adultGini":0.1513,"adultMedian":63.35,"top":16.61,"owners":536,"investors":848,"borrowers":25,"loans":75,"repaid":50,"migrants":0},{"r":63,"pop":1197,"births":133,"exits":136,"grown":0,"second":0,"under18":167,"senior":474,"employedBorn":0,"pairs":415,"links":947,"three":350,"parents":586,"married":830,"marriages":156,"q":[0,45.04,60.96,73.12,82.74],"bins":[0,133,0,248,548,246,22],"mean":56.18,"gini":0.2471,"adultGini":0.151,"adultMedian":63.63,"top":16.61,"owners":537,"investors":849,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":64,"pop":1195,"births":134,"exits":139,"grown":0,"second":0,"under18":166,"senior":474,"employedBorn":0,"pairs":417,"links":947,"three":348,"parents":585,"married":834,"marriages":158,"q":[0,45.33,61.4,73.8,83.51],"bins":[0,134,0,244,535,260,22],"mean":56.59,"gini":0.2483,"adultGini":0.1513,"adultMedian":64.15,"top":16.64,"owners":538,"investors":854,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":65,"pop":1192,"births":134,"exits":142,"grown":0,"second":0,"under18":163,"senior":474,"employedBorn":0,"pairs":419,"links":943,"three":346,"parents":582,"married":838,"marriages":160,"q":[0,45.44,61.61,74.04,83.77],"bins":[0,134,0,238,535,261,24],"mean":56.78,"gini":0.25,"adultGini":0.1532,"adultMedian":64.17,"top":16.8,"owners":537,"investors":858,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":66,"pop":1195,"births":139,"exits":144,"grown":0,"second":0,"under18":165,"senior":474,"employedBorn":0,"pairs":419,"links":951,"three":351,"parents":587,"married":838,"marriages":160,"q":[0,45.22,61.76,74.58,84.21],"bins":[0,139,0,237,524,271,24],"mean":56.76,"gini":0.2535,"adultGini":0.1535,"adultMedian":64.42,"top":16.83,"owners":539,"investors":860,"borrowers":25,"loans":78,"repaid":53,"migrants":0},{"r":67,"pop":1195,"births":140,"exits":145,"grown":0,"second":0,"under18":164,"senior":476,"employedBorn":0,"pairs":421,"links":953,"three":353,"parents":589,"married":842,"marriages":162,"q":[0,45.31,62.02,74.91,84.39],"bins":[0,140,0,232,526,271,26],"mean":56.94,"gini":0.254,"adultGini":0.1535,"adultMedian":64.74,"top":16.83,"owners":539,"investors":861,"borrowers":25,"loans":78,"repaid":53,"migrants":0},{"r":68,"pop":1193,"births":140,"exits":147,"grown":0,"second":0,"under18":160,"senior":477,"employedBorn":0,"pairs":422,"links":950,"three":351,"parents":587,"married":844,"marriages":163,"q":[0,45.4,61.99,75.17,84.65],"bins":[0,140,0,229,520,278,26],"mean":57.12,"gini":0.2545,"adultGini":0.1541,"adultMedian":64.86,"top":16.89,"owners":541,"investors":862,"borrowers":26,"loans":79,"repaid":53,"migrants":0},{"r":69,"pop":1190,"births":140,"exits":150,"grown":0,"second":0,"under18":156,"senior":478,"employedBorn":0,"pairs":422,"links":946,"three":348,"parents":584,"married":844,"marriages":163,"q":[0,45.4,62.35,75.82,85.17],"bins":[0,140,0,226,512,282,30],"mean":57.54,"gini":0.256,"adultGini":0.1559,"adultMedian":65.26,"top":16.88,"owners":542,"investors":862,"borrowers":26,"loans":80,"repaid":54,"migrants":0},{"r":70,"pop":1187,"births":142,"exits":155,"grown":0,"second":0,"under18":158,"senior":474,"employedBorn":0,"pairs":423,"links":941,"three":344,"parents":583,"married":846,"marriages":164,"q":[0,45.13,61.99,75.41,84.88],"bins":[0,142,0,229,513,273,30],"mean":57.13,"gini":0.2573,"adultGini":0.1555,"adultMedian":64.86,"top":16.94,"owners":543,"investors":860,"borrowers":26,"loans":80,"repaid":54,"migrants":0},{"r":71,"pop":1189,"births":144,"exits":155,"grown":0,"second":0,"under18":159,"senior":476,"employedBorn":0,"pairs":423,"links":945,"three":348,"parents":587,"married":846,"marriages":164,"q":[0,44.81,62.28,75.73,85.23],"bins":[0,144,0,225,512,278,30],"mean":57.26,"gini":0.2587,"adultGini":0.1558,"adultMedian":65,"top":16.93,"owners":544,"investors":863,"borrowers":25,"loans":80,"repaid":55,"migrants":0},{"r":72,"pop":1187,"births":145,"exits":158,"grown":0,"second":0,"under18":154,"senior":474,"employedBorn":0,"pairs":425,"links":943,"three":347,"parents":587,"married":850,"marriages":166,"q":[0,44.82,62.43,75.88,85.39],"bins":[0,145,0,223,508,280,31],"mean":57.4,"gini":0.2594,"adultGini":0.1561,"adultMedian":65.19,"top":16.97,"owners":547,"investors":864,"borrowers":27,"loans":82,"repaid":55,"migrants":0},{"r":73,"pop":1186,"births":147,"exits":161,"grown":0,"second":0,"under18":154,"senior":471,"employedBorn":0,"pairs":425,"links":943,"three":349,"parents":589,"married":850,"marriages":166,"q":[0,45.02,62.33,75.82,85.28],"bins":[0,147,0,225,502,281,31],"mean":57.29,"gini":0.2602,"adultGini":0.1553,"adultMedian":65.16,"top":16.97,"owners":546,"investors":869,"borrowers":26,"loans":82,"repaid":56,"migrants":0},{"r":74,"pop":1183,"births":149,"exits":166,"grown":0,"second":0,"under18":155,"senior":471,"employedBorn":0,"pairs":425,"links":946,"three":351,"parents":590,"married":850,"marriages":166,"q":[0,45.07,62.63,75.93,86.17],"bins":[0,149,0,217,506,279,32],"mean":57.44,"gini":0.2621,"adultGini":0.1558,"adultMedian":65.44,"top":17.06,"owners":546,"investors":866,"borrowers":25,"loans":82,"repaid":57,"migrants":0},{"r":75,"pop":1184,"births":152,"exits":168,"grown":0,"second":0,"under18":156,"senior":472,"employedBorn":0,"pairs":429,"links":947,"three":350,"parents":591,"married":858,"marriages":170,"q":[0,45.06,62.77,76.27,86.27],"bins":[0,152,0,213,501,285,33],"mean":57.48,"gini":0.2639,"adultGini":0.1556,"adultMedian":65.63,"top":17.1,"owners":547,"investors":868,"borrowers":26,"loans":83,"repaid":57,"migrants":0},{"r":76,"pop":1184,"births":153,"exits":169,"grown":0,"second":0,"under18":157,"senior":474,"employedBorn":0,"pairs":429,"links":947,"three":350,"parents":592,"married":858,"marriages":170,"q":[0,45.44,63.17,76.98,86.85],"bins":[0,153,0,204,495,298,34],"mean":57.92,"gini":0.2645,"adultGini":0.1555,"adultMedian":66.1,"top":17.09,"owners":547,"investors":870,"borrowers":26,"loans":83,"repaid":57,"migrants":0},{"r":77,"pop":1185,"births":155,"exits":170,"grown":0,"second":0,"under18":155,"senior":475,"employedBorn":0,"pairs":431,"links":951,"three":352,"parents":594,"married":862,"marriages":172,"q":[0,45.43,63.08,77.12,86.98],"bins":[0,155,0,204,493,299,34],"mean":57.92,"gini":0.2655,"adultGini":0.155,"adultMedian":66.23,"top":17.08,"owners":549,"investors":874,"borrowers":27,"loans":85,"repaid":58,"migrants":0},{"r":78,"pop":1182,"births":156,"exits":174,"grown":0,"second":0,"under18":156,"senior":474,"employedBorn":0,"pairs":431,"links":947,"three":349,"parents":593,"married":862,"marriages":172,"q":[0,45.54,63.42,77.4,87.39],"bins":[0,156,0,201,488,301,36],"mean":58.16,"gini":0.2666,"adultGini":0.155,"adultMedian":66.59,"top":17.15,"owners":550,"investors":873,"borrowers":28,"loans":86,"repaid":58,"migrants":0},{"r":79,"pop":1181,"births":158,"exits":177,"grown":0,"second":0,"under18":158,"senior":473,"employedBorn":0,"pairs":433,"links":946,"three":349,"parents":593,"married":866,"marriages":174,"q":[0,45.63,63.76,77.88,88.28],"bins":[0,158,0,192,482,309,40],"mean":58.45,"gini":0.2687,"adultGini":0.1557,"adultMedian":66.96,"top":17.23,"owners":551,"investors":873,"borrowers":29,"loans":87,"repaid":58,"migrants":0},{"r":80,"pop":1179,"births":159,"exits":180,"grown":0,"second":0,"under18":159,"senior":471,"employedBorn":0,"pairs":434,"links":945,"three":348,"parents":593,"married":868,"marriages":175,"q":[0,45.41,63.58,77.38,88.29],"bins":[0,159,0,194,490,295,41],"mean":58.14,"gini":0.2706,"adultGini":0.1569,"adultMedian":66.66,"top":17.22,"owners":550,"investors":871,"borrowers":27,"loans":87,"repaid":60,"migrants":0},{"r":81,"pop":1178,"births":159,"exits":181,"grown":0,"second":0,"under18":159,"senior":475,"employedBorn":0,"pairs":434,"links":943,"three":347,"parents":592,"married":868,"marriages":175,"q":[0,45.6,63.89,77.43,88.63],"bins":[0,159,0,190,490,296,43],"mean":58.34,"gini":0.2706,"adultGini":0.1567,"adultMedian":66.65,"top":17.25,"owners":551,"investors":872,"borrowers":27,"loans":88,"repaid":61,"migrants":0},{"r":82,"pop":1177,"births":161,"exits":184,"grown":0,"second":0,"under18":161,"senior":474,"employedBorn":0,"pairs":436,"links":944,"three":347,"parents":591,"married":872,"marriages":177,"q":[0,45.58,64.11,77.81,88.99],"bins":[0,161,0,187,484,301,44],"mean":58.44,"gini":0.2719,"adultGini":0.1565,"adultMedian":67.18,"top":17.29,"owners":550,"investors":869,"borrowers":27,"loans":88,"repaid":61,"migrants":0},{"r":83,"pop":1175,"births":161,"exits":186,"grown":0,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":436,"links":942,"three":346,"parents":590,"married":872,"marriages":178,"q":[0,45.72,64.15,78,89.35],"bins":[0,161,0,185,478,306,45],"mean":58.61,"gini":0.2716,"adultGini":0.1559,"adultMedian":67.23,"top":17.3,"owners":550,"investors":869,"borrowers":26,"loans":88,"repaid":62,"migrants":0},{"r":84,"pop":1174,"births":162,"exits":188,"grown":0,"second":0,"under18":162,"senior":472,"employedBorn":0,"pairs":436,"links":940,"three":344,"parents":590,"married":872,"marriages":179,"q":[0,45.96,64.24,78.11,89.64],"bins":[0,162,0,182,470,312,48],"mean":58.82,"gini":0.2722,"adultGini":0.1556,"adultMedian":67.65,"top":17.32,"owners":552,"investors":872,"borrowers":28,"loans":90,"repaid":62,"migrants":0},{"r":85,"pop":1174,"births":164,"exits":190,"grown":0,"second":0,"under18":164,"senior":476,"employedBorn":0,"pairs":436,"links":943,"three":348,"parents":593,"married":872,"marriages":180,"q":[0,46.34,64.79,78.76,90.21],"bins":[0,164,0,175,471,314,50],"mean":59.07,"gini":0.2733,"adultGini":0.1553,"adultMedian":68.1,"top":17.33,"owners":552,"investors":871,"borrowers":27,"loans":90,"repaid":63,"migrants":0},{"r":86,"pop":1176,"births":168,"exits":192,"grown":0,"second":0,"under18":168,"senior":476,"employedBorn":0,"pairs":437,"links":948,"three":349,"parents":595,"married":874,"marriages":181,"q":[0,46.39,64.95,79.15,90.68],"bins":[0,168,0,171,461,327,49],"mean":59.21,"gini":0.2759,"adultGini":0.1552,"adultMedian":68.65,"top":17.34,"owners":552,"investors":870,"borrowers":24,"loans":90,"repaid":66,"migrants":0},{"r":87,"pop":1174,"births":168,"exits":194,"grown":9,"second":0,"under18":159,"senior":477,"employedBorn":0,"pairs":438,"links":944,"three":346,"parents":593,"married":876,"marriages":183,"q":[0,46.13,64.95,78.66,90.54],"bins":[0,168,0,172,466,318,50],"mean":59.15,"gini":0.2753,"adultGini":0.1617,"adultMedian":68.04,"top":17.4,"owners":552,"investors":875,"borrowers":24,"loans":90,"repaid":66,"migrants":0},{"r":88,"pop":1171,"births":170,"exits":199,"grown":9,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":438,"links":947,"three":347,"parents":594,"married":876,"marriages":183,"q":[0,46.55,65.49,79.28,91.32],"bins":[0,170,0,164,457,328,52],"mean":59.51,"gini":0.2765,"adultGini":0.1612,"adultMedian":68.8,"top":17.45,"owners":552,"investors":874,"borrowers":23,"loans":90,"repaid":67,"migrants":0},{"r":89,"pop":1171,"births":173,"exits":202,"grown":9,"second":0,"under18":164,"senior":471,"employedBorn":0,"pairs":438,"links":949,"three":346,"parents":594,"married":876,"marriages":184,"q":[0,46.32,65.56,79.35,91.41],"bins":[0,173,0,163,451,331,53],"mean":59.52,"gini":0.2782,"adultGini":0.1607,"adultMedian":69.02,"top":17.49,"owners":551,"investors":871,"borrowers":22,"loans":90,"repaid":68,"migrants":0},{"r":90,"pop":1168,"births":173,"exits":205,"grown":9,"second":0,"under18":164,"senior":470,"employedBorn":0,"pairs":438,"links":947,"three":345,"parents":592,"married":876,"marriages":185,"q":[0,46.41,65.12,78.81,90.62],"bins":[0,173,0,167,457,319,52],"mean":59.22,"gini":0.2781,"adultGini":0.1602,"adultMedian":68.72,"top":17.42,"owners":551,"investors":869,"borrowers":22,"loans":90,"repaid":68,"migrants":0},{"r":91,"pop":1165,"births":174,"exits":209,"grown":16,"second":0,"under18":158,"senior":467,"employedBorn":0,"pairs":436,"links":944,"three":342,"parents":590,"married":872,"marriages":185,"q":[0,46.56,65.29,79.07,90.86],"bins":[0,174,0,162,451,326,52],"mean":59.42,"gini":0.2782,"adultGini":0.165,"adultMedian":68.95,"top":17.46,"owners":551,"investors":866,"borrowers":23,"loans":91,"repaid":68,"migrants":0},{"r":92,"pop":1167,"births":176,"exits":209,"grown":16,"second":0,"under18":160,"senior":470,"employedBorn":0,"pairs":438,"links":948,"three":344,"parents":592,"married":876,"marriages":187,"q":[0,46.62,65.53,79.18,91.2],"bins":[0,176,0,161,449,329,52],"mean":59.48,"gini":0.2792,"adultGini":0.1646,"adultMedian":68.98,"top":17.45,"owners":554,"investors":865,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":93,"pop":1169,"births":178,"exits":209,"grown":16,"second":0,"under18":162,"senior":475,"employedBorn":0,"pairs":439,"links":952,"three":346,"parents":594,"married":878,"marriages":188,"q":[0,46.35,65.46,79.06,91],"bins":[0,178,0,158,451,330,52],"mean":59.37,"gini":0.28,"adultGini":0.1642,"adultMedian":68.96,"top":17.42,"owners":554,"investors":868,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":94,"pop":1171,"births":183,"exits":212,"grown":23,"second":0,"under18":160,"senior":474,"employedBorn":0,"pairs":438,"links":960,"three":350,"parents":598,"married":876,"marriages":188,"q":[0,45.9,65.51,78.98,91.07],"bins":[0,181,2,156,452,328,52],"mean":59.19,"gini":0.2823,"adultGini":0.1687,"adultMedian":68.91,"top":17.57,"owners":553,"investors":870,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":95,"pop":1171,"births":184,"exits":213,"grown":23,"second":0,"under18":161,"senior":475,"employedBorn":0,"pairs":439,"links":959,"three":350,"parents":599,"married":878,"marriages":189,"q":[0,46.07,65.73,79.41,91.62],"bins":[0,182,2,153,447,334,53],"mean":59.42,"gini":0.283,"adultGini":0.1688,"adultMedian":69.2,"top":17.58,"owners":553,"investors":870,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":96,"pop":1168,"births":185,"exits":217,"grown":23,"second":0,"under18":162,"senior":473,"employedBorn":0,"pairs":438,"links":956,"three":350,"parents":599,"married":876,"marriages":189,"q":[0,46.58,65.99,79.94,92.01],"bins":[0,183,2,148,437,343,55],"mean":59.78,"gini":0.284,"adultGini":0.1687,"adultMedian":70.17,"top":17.49,"owners":552,"investors":868,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":97,"pop":1170,"births":189,"exits":219,"grown":29,"second":0,"under18":160,"senior":474,"employedBorn":0,"pairs":438,"links":962,"three":351,"parents":600,"married":876,"marriages":190,"q":[0,46.68,66.09,80.28,92.47],"bins":[0,183,6,144,429,347,61],"mean":59.88,"gini":0.2859,"adultGini":0.1728,"adultMedian":70.43,"top":17.51,"owners":552,"investors":866,"borrowers":24,"loans":94,"repaid":70,"migrants":0},{"r":98,"pop":1169,"births":190,"exits":221,"grown":29,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":438,"links":962,"three":351,"parents":598,"married":876,"marriages":191,"q":[0,46.73,66.21,80.57,93.01],"bins":[0,184,6,143,426,348,62],"mean":60.04,"gini":0.287,"adultGini":0.1731,"adultMedian":70.62,"top":17.59,"owners":552,"investors":865,"borrowers":24,"loans":94,"repaid":70,"migrants":0},{"r":99,"pop":1168,"births":191,"exits":223,"grown":29,"second":0,"under18":162,"senior":475,"employedBorn":0,"pairs":437,"links":961,"three":351,"parents":598,"married":874,"marriages":191,"q":[0,46.48,66.1,80.96,92.94],"bins":[0,185,6,141,427,348,61],"mean":60.02,"gini":0.2878,"adultGini":0.1731,"adultMedian":70.51,"top":17.62,"owners":552,"investors":865,"borrowers":25,"loans":95,"repaid":70,"migrants":0},{"r":100,"pop":1169,"births":197,"exits":228,"grown":37,"second":0,"under18":160,"senior":472,"employedBorn":0,"pairs":435,"links":970,"three":355,"parents":602,"married":870,"marriages":191,"q":[0,46.52,66.41,81.57,93.35],"bins":[0,189,8,131,428,351,62],"mean":60.08,"gini":0.2897,"adultGini":0.1771,"adultMedian":70.46,"top":17.64,"owners":551,"investors":860,"borrowers":24,"loans":95,"repaid":71,"migrants":0},{"r":101,"pop":1165,"births":198,"exits":233,"grown":37,"second":0,"under18":161,"senior":474,"employedBorn":0,"pairs":433,"links":968,"three":354,"parents":601,"married":866,"marriages":192,"q":[0,46.36,66.5,81.6,93.46],"bins":[0,190,8,129,423,352,63],"mean":60.26,"gini":0.2901,"adultGini":0.1763,"adultMedian":70.79,"top":17.7,"owners":550,"investors":857,"borrowers":24,"loans":95,"repaid":71,"migrants":0},{"r":102,"pop":1161,"births":198,"exits":237,"grown":41,"second":0,"under18":157,"senior":474,"employedBorn":0,"pairs":435,"links":964,"three":351,"parents":597,"married":870,"marriages":195,"q":[0,46.69,66.61,81.84,93.76],"bins":[0,190,8,126,423,349,65],"mean":60.45,"gini":0.2918,"adultGini":0.181,"adultMedian":70.75,"top":17.95,"owners":547,"investors":856,"borrowers":23,"loans":95,"repaid":72,"migrants":0},{"r":103,"pop":1161,"births":204,"exits":243,"grown":47,"second":0,"under18":157,"senior":472,"employedBorn":0,"pairs":435,"links":969,"three":350,"parents":598,"married":870,"marriages":199,"q":[0,46.58,67.2,82.37,94.41],"bins":[0,194,10,117,416,360,64],"mean":60.47,"gini":0.2937,"adultGini":0.1833,"adultMedian":71.23,"top":17.93,"owners":546,"investors":853,"borrowers":24,"loans":96,"repaid":72,"migrants":0},{"r":104,"pop":1156,"births":204,"exits":248,"grown":47,"second":0,"under18":157,"senior":475,"employedBorn":9,"pairs":435,"links":963,"three":346,"parents":594,"married":870,"marriages":200,"q":[0,47.12,67.59,82.43,94.76],"bins":[0,194,10,114,412,359,67],"mean":60.69,"gini":0.2946,"adultGini":0.1838,"adultMedian":71.12,"top":17.93,"owners":545,"investors":851,"borrowers":21,"loans":97,"repaid":76,"migrants":0},{"r":105,"pop":1154,"births":206,"exits":252,"grown":51,"second":0,"under18":155,"senior":475,"employedBorn":9,"pairs":435,"links":964,"three":345,"parents":593,"married":870,"marriages":202,"q":[0,47.29,67.83,83.04,95.35],"bins":[0,195,11,108,401,368,71],"mean":61.09,"gini":0.2949,"adultGini":0.1855,"adultMedian":71.63,"top":17.98,"owners":545,"investors":850,"borrowers":18,"loans":98,"repaid":80,"migrants":0},{"r":106,"pop":1153,"births":210,"exits":257,"grown":56,"second":0,"under18":154,"senior":475,"employedBorn":16,"pairs":435,"links":964,"three":341,"parents":593,"married":870,"marriages":204,"q":[0,47.99,68.33,83.71,95.82],"bins":[0,196,14,97,399,373,74],"mean":61.55,"gini":0.296,"adultGini":0.1874,"adultMedian":72.42,"top":17.99,"owners":544,"investors":849,"borrowers":18,"loans":98,"repaid":80,"migrants":0},{"r":107,"pop":1154,"births":216,"exits":262,"grown":56,"second":0,"under18":160,"senior":475,"employedBorn":23,"pairs":435,"links":972,"three":344,"parents":596,"married":870,"marriages":207,"q":[0,47.75,68.93,84.34,96.25],"bins":[0,202,14,93,387,376,82],"mean":61.7,"gini":0.2992,"adultGini":0.1863,"adultMedian":73.26,"top":18.01,"owners":544,"investors":848,"borrowers":17,"loans":98,"repaid":81,"migrants":0},{"r":108,"pop":1151,"births":219,"exits":268,"grown":59,"second":0,"under18":160,"senior":475,"employedBorn":23,"pairs":431,"links":975,"three":345,"parents":597,"married":862,"marriages":208,"q":[0,47.97,69.91,85.32,96.96],"bins":[0,201,18,84,363,394,91],"mean":62.21,"gini":0.2999,"adultGini":0.1869,"adultMedian":74.29,"top":18.02,"owners":540,"investors":848,"borrowers":17,"loans":98,"repaid":81,"migrants":0},{"r":109,"pop":1147,"births":222,"exits":275,"grown":68,"second":0,"under18":154,"senior":474,"employedBorn":29,"pairs":429,"links":973,"three":345,"parents":600,"married":858,"marriages":208,"q":[0,48.47,70.05,85.51,97.01],"bins":[0,199,23,78,359,396,92],"mean":62.35,"gini":0.3005,"adultGini":0.192,"adultMedian":74.62,"top":17.93,"owners":536,"investors":844,"borrowers":17,"loans":99,"repaid":82,"migrants":0},{"r":110,"pop":1148,"births":224,"exits":276,"grown":73,"second":0,"under18":151,"senior":477,"employedBorn":29,"pairs":428,"links":973,"three":345,"parents":603,"married":856,"marriages":208,"q":[0,47.78,69.66,84.52,96.56],"bins":[0,197,27,79,368,391,86],"mean":61.84,"gini":0.3006,"adultGini":0.1947,"adultMedian":73.85,"top":17.92,"owners":535,"investors":844,"borrowers":16,"loans":99,"repaid":83,"migrants":0},{"r":111,"pop":1143,"births":225,"exits":282,"grown":77,"second":0,"under18":148,"senior":477,"employedBorn":37,"pairs":429,"links":972,"three":344,"parents":601,"married":858,"marriages":211,"q":[0,48.31,69.59,84.77,96.72],"bins":[0,196,29,72,365,392,89],"mean":62.02,"gini":0.3016,"adultGini":0.1977,"adultMedian":73.97,"top":18.04,"owners":532,"investors":838,"borrowers":13,"loans":99,"repaid":86,"migrants":0},{"r":112,"pop":1140,"births":227,"exits":287,"grown":78,"second":1,"under18":149,"senior":476,"employedBorn":41,"pairs":429,"links":971,"three":344,"parents":602,"married":858,"marriages":213,"q":[0,48.68,69.79,84.82,97.56],"bins":[0,194,33,72,359,385,97],"mean":62.12,"gini":0.3031,"adultGini":0.1984,"adultMedian":74.18,"top":18.03,"owners":529,"investors":834,"borrowers":9,"loans":99,"repaid":90,"migrants":0},{"r":113,"pop":1134,"births":228,"exits":294,"grown":82,"second":1,"under18":146,"senior":472,"employedBorn":41,"pairs":427,"links":966,"three":337,"parents":598,"married":854,"marriages":214,"q":[0,48.55,70.2,85.63,98.02],"bins":[0,191,37,70,344,391,101],"mean":62.58,"gini":0.3042,"adultGini":0.2014,"adultMedian":74.91,"top":18.16,"owners":526,"investors":829,"borrowers":8,"loans":99,"repaid":91,"migrants":0},{"r":114,"pop":1137,"births":236,"exits":299,"grown":82,"second":3,"under18":154,"senior":472,"employedBorn":47,"pairs":425,"links":978,"three":341,"parents":602,"married":850,"marriages":215,"q":[0,47.8,70.45,86.16,99.07],"bins":[0,195,41,62,339,395,105],"mean":62.68,"gini":0.3102,"adultGini":0.2021,"adultMedian":75.46,"top":18.34,"owners":522,"investors":829,"borrowers":9,"loans":100,"repaid":91,"migrants":0},{"r":115,"pop":1138,"births":239,"exits":301,"grown":84,"second":3,"under18":155,"senior":476,"employedBorn":51,"pairs":425,"links":984,"three":341,"parents":602,"married":850,"marriages":216,"q":[0,48.15,70.93,86.72,100.04],"bins":[0,195,44,59,330,395,115],"mean":63.08,"gini":0.3119,"adultGini":0.2034,"adultMedian":76.25,"top":18.41,"owners":522,"investors":829,"borrowers":10,"loans":101,"repaid":91,"migrants":0},{"r":116,"pop":1134,"births":241,"exits":307,"grown":88,"second":5,"under18":153,"senior":475,"employedBorn":56,"pairs":427,"links":984,"three":342,"parents":604,"married":853,"marriages":220,"q":[0,48.08,71.35,87.49,101.13],"bins":[0,193,48,56,325,391,121],"mean":63.42,"gini":0.3134,"adultGini":0.2063,"adultMedian":76.47,"top":18.53,"owners":520,"investors":824,"borrowers":10,"loans":101,"repaid":91,"migrants":0},{"r":117,"pop":1134,"births":243,"exits":309,"grown":92,"second":7,"under18":151,"senior":477,"employedBorn":56,"pairs":426,"links":985,"three":343,"parents":607,"married":851,"marriages":220,"q":[0,47.55,71.41,87.82,101.55],"bins":[0,190,53,52,320,397,122],"mean":63.65,"gini":0.314,"adultGini":0.2087,"adultMedian":76.71,"top":18.55,"owners":518,"investors":822,"borrowers":9,"loans":101,"repaid":92,"migrants":0},{"r":118,"pop":1130,"births":249,"exits":319,"grown":95,"second":8,"under18":154,"senior":474,"employedBorn":59,"pairs":421,"links":982,"three":340,"parents":603,"married":841,"marriages":220,"q":[0,47.36,71.68,88.21,103.51],"bins":[0,192,57,49,308,391,133],"mean":63.89,"gini":0.3198,"adultGini":0.2125,"adultMedian":77.39,"top":18.64,"owners":509,"investors":815,"borrowers":9,"loans":101,"repaid":92,"migrants":0},{"r":119,"pop":1129,"births":251,"exits":322,"grown":100,"second":9,"under18":151,"senior":474,"employedBorn":63,"pairs":424,"links":980,"three":340,"parents":602,"married":847,"marriages":224,"q":[0,46.56,71.83,88.33,104.51],"bins":[0,189,62,49,306,386,137],"mean":64,"gini":0.3217,"adultGini":0.2169,"adultMedian":77.44,"top":18.82,"owners":508,"investors":812,"borrowers":9,"loans":102,"repaid":93,"migrants":0},{"r":120,"pop":1128,"births":255,"exits":327,"grown":104,"second":10,"under18":151,"senior":475,"employedBorn":71,"pairs":425,"links":983,"three":338,"parents":601,"married":849,"marriages":227,"q":[0,45.27,71.6,87.98,104.16],"bins":[0,194,61,48,315,374,136],"mean":63.56,"gini":0.3247,"adultGini":0.2203,"adultMedian":76.26,"top":18.97,"owners":505,"investors":809,"borrowers":9,"loans":102,"repaid":93,"migrants":0},{"r":121,"pop":1127,"births":256,"exits":329,"grown":108,"second":10,"under18":148,"senior":479,"employedBorn":73,"pairs":425,"links":984,"three":339,"parents":602,"married":849,"marriages":228,"q":[0,45.63,72.09,88.83,105.07],"bins":[0,190,66,46,312,373,140],"mean":64,"gini":0.3248,"adultGini":0.2227,"adultMedian":76.65,"top":19.03,"owners":505,"investors":808,"borrowers":9,"loans":102,"repaid":93,"migrants":0},{"r":122,"pop":1122,"births":257,"exits":335,"grown":113,"second":10,"under18":144,"senior":478,"employedBorn":77,"pairs":423,"links":979,"three":337,"parents":599,"married":845,"marriages":229,"q":[0,45.32,72.32,89.16,105.85],"bins":[0,186,71,46,297,378,144],"mean":64.36,"gini":0.326,"adultGini":0.2268,"adultMedian":77.02,"top":19.19,"owners":503,"investors":806,"borrowers":10,"loans":103,"repaid":93,"migrants":0},{"r":123,"pop":1117,"births":260,"exits":343,"grown":114,"second":12,"under18":146,"senior":477,"employedBorn":81,"pairs":423,"links":976,"three":335,"parents":597,"married":845,"marriages":232,"q":[0,44.77,72.68,89.96,107.03],"bins":[0,186,74,44,291,369,153],"mean":64.76,"gini":0.3291,"adultGini":0.2283,"adultMedian":77.3,"top":19.28,"owners":501,"investors":804,"borrowers":8,"loans":103,"repaid":95,"migrants":0},{"r":124,"pop":1115,"births":263,"exits":348,"grown":116,"second":13,"under18":147,"senior":479,"employedBorn":82,"pairs":423,"links":980,"three":337,"parents":599,"married":845,"marriages":234,"q":[0,44.74,72.84,90.42,107.5],"bins":[0,186,77,42,286,366,158],"mean":64.85,"gini":0.3316,"adultGini":0.2301,"adultMedian":77.37,"top":19.42,"owners":499,"investors":806,"borrowers":9,"loans":104,"repaid":95,"migrants":0},{"r":125,"pop":1111,"births":263,"exits":352,"grown":119,"second":13,"under18":144,"senior":478,"employedBorn":83,"pairs":423,"links":976,"three":334,"parents":597,"married":845,"marriages":236,"q":[0,44.66,73.26,90.82,108.1],"bins":[0,182,79,39,280,368,163],"mean":65.31,"gini":0.3311,"adultGini":0.2315,"adultMedian":77.91,"top":19.48,"owners":498,"investors":806,"borrowers":11,"loans":106,"repaid":95,"migrants":0},{"r":126,"pop":1107,"births":263,"exits":356,"grown":120,"second":13,"under18":143,"senior":476,"employedBorn":87,"pairs":421,"links":967,"three":325,"parents":593,"married":841,"marriages":236,"q":[0,44.91,74.07,92.06,109.42],"bins":[0,178,83,38,269,362,177],"mean":65.96,"gini":0.3319,"adultGini":0.2327,"adultMedian":78.2,"top":19.45,"owners":497,"investors":806,"borrowers":11,"loans":106,"repaid":95,"migrants":0},{"r":127,"pop":1104,"births":267,"exits":363,"grown":126,"second":13,"under18":141,"senior":477,"employedBorn":89,"pairs":420,"links":969,"three":324,"parents":589,"married":839,"marriages":239,"q":[0,43.77,74.59,92.5,110.81],"bins":[0,183,80,34,262,363,182],"mean":66.35,"gini":0.3363,"adultGini":0.2391,"adultMedian":78.54,"top":19.83,"owners":492,"investors":804,"borrowers":11,"loans":107,"repaid":96,"migrants":0},{"r":128,"pop":1101,"births":269,"exits":368,"grown":128,"second":15,"under18":141,"senior":475,"employedBorn":93,"pairs":419,"links":970,"three":326,"parents":590,"married":837,"marriages":240,"q":[0,43.19,75.05,93.15,112.05],"bins":[0,181,84,32,253,360,191],"mean":66.74,"gini":0.3377,"adultGini":0.2404,"adultMedian":78.96,"top":19.93,"owners":490,"investors":802,"borrowers":10,"loans":107,"repaid":97,"migrants":0},{"r":129,"pop":1100,"births":272,"exits":372,"grown":132,"second":16,"under18":140,"senior":480,"employedBorn":99,"pairs":418,"links":975,"three":327,"parents":591,"married":835,"marriages":241,"q":[0,39.67,75,93.89,113.1],"bins":[0,181,87,32,250,357,193],"mean":66.93,"gini":0.3391,"adultGini":0.2428,"adultMedian":79.44,"top":19.82,"owners":489,"investors":799,"borrowers":11,"loans":108,"repaid":97,"migrants":0},{"r":130,"pop":1098,"births":275,"exits":377,"grown":134,"second":19,"under18":141,"senior":478,"employedBorn":103,"pairs":418,"links":975,"three":330,"parents":593,"married":835,"marriages":244,"q":[0,31.27,74.58,92.79,112.82],"bins":[0,183,87,31,257,352,188],"mean":66.48,"gini":0.341,"adultGini":0.2439,"adultMedian":79.24,"top":19.95,"owners":488,"investors":802,"borrowers":11,"loans":108,"repaid":97,"migrants":0},{"r":131,"pop":1096,"births":276,"exits":380,"grown":139,"second":20,"under18":137,"senior":479,"employedBorn":107,"pairs":417,"links":976,"three":331,"parents":594,"married":833,"marriages":244,"q":[0,29.16,75.03,93,113.36],"bins":[0,178,92,29,249,357,191],"mean":66.89,"gini":0.3411,"adultGini":0.2469,"adultMedian":79.31,"top":20.02,"owners":486,"investors":800,"borrowers":11,"loans":108,"repaid":97,"migrants":0},{"r":132,"pop":1093,"births":276,"exits":383,"grown":140,"second":20,"under18":136,"senior":484,"employedBorn":111,"pairs":418,"links":974,"three":330,"parents":593,"married":835,"marriages":246,"q":[0,28.73,75.42,93.27,113.58],"bins":[0,177,93,28,241,360,194],"mean":67.28,"gini":0.3408,"adultGini":0.2471,"adultMedian":79.8,"top":20.07,"owners":485,"investors":802,"borrowers":12,"loans":109,"repaid":97,"migrants":0},{"r":133,"pop":1091,"births":280,"exits":389,"grown":142,"second":22,"under18":138,"senior":480,"employedBorn":114,"pairs":417,"links":976,"three":325,"parents":589,"married":833,"marriages":247,"q":[0,25.33,75.45,93.84,115.35],"bins":[0,176,96,27,237,354,201],"mean":67.43,"gini":0.3442,"adultGini":0.2493,"adultMedian":80.2,"top":20.23,"owners":481,"investors":800,"borrowers":11,"loans":109,"repaid":98,"migrants":0},{"r":134,"pop":1082,"births":281,"exits":399,"grown":145,"second":23,"under18":136,"senior":478,"employedBorn":115,"pairs":413,"links":972,"three":319,"parents":585,"married":825,"marriages":248,"q":[0,23.72,76.38,94.82,116.94],"bins":[0,170,103,25,229,342,213],"mean":68.17,"gini":0.3467,"adultGini":0.2528,"adultMedian":80.78,"top":20.31,"owners":473,"investors":795,"borrowers":11,"loans":109,"repaid":98,"migrants":0},{"r":135,"pop":1080,"births":284,"exits":404,"grown":149,"second":26,"under18":135,"senior":476,"employedBorn":119,"pairs":411,"links":974,"three":317,"parents":585,"married":821,"marriages":248,"q":[0,23.76,76.85,95.88,118.22],"bins":[0,170,106,22,222,340,220],"mean":68.53,"gini":0.3478,"adultGini":0.2546,"adultMedian":81.4,"top":20.13,"owners":470,"investors":792,"borrowers":10,"loans":109,"repaid":99,"migrants":0},{"r":136,"pop":1082,"births":290,"exits":408,"grown":155,"second":31,"under18":135,"senior":475,"employedBorn":119,"pairs":412,"links":983,"three":319,"parents":586,"married":823,"marriages":251,"q":[0,23.69,76.62,96.02,119.25],"bins":[0,175,103,24,219,334,227],"mean":68.54,"gini":0.3508,"adultGini":0.2583,"adultMedian":81.39,"top":20.36,"owners":469,"investors":792,"borrowers":8,"loans":109,"repaid":101,"migrants":0},{"r":137,"pop":1078,"births":294,"exits":416,"grown":158,"second":34,"under18":136,"senior":472,"employedBorn":122,"pairs":411,"links":978,"three":314,"parents":584,"married":821,"marriages":252,"q":[0,23.15,76.75,96.67,120.02],"bins":[0,173,107,27,205,333,233],"mean":68.87,"gini":0.3548,"adultGini":0.2617,"adultMedian":82.14,"top":20.43,"owners":466,"investors":788,"borrowers":7,"loans":109,"repaid":102,"migrants":0},{"r":138,"pop":1079,"births":296,"exits":417,"grown":159,"second":34,"under18":137,"senior":478,"employedBorn":128,"pairs":412,"links":981,"three":314,"parents":583,"married":823,"marriages":253,"q":[0,22.98,77.19,96.74,120.4],"bins":[0,177,103,29,201,334,235],"mean":68.99,"gini":0.3549,"adultGini":0.2611,"adultMedian":82.32,"top":20.41,"owners":467,"investors":792,"borrowers":8,"loans":110,"repaid":102,"migrants":0},{"r":139,"pop":1073,"births":298,"exits":425,"grown":161,"second":34,"under18":137,"senior":474,"employedBorn":129,"pairs":408,"links":975,"three":308,"parents":578,"married":815,"marriages":254,"q":[0,23.27,77.85,98.48,121.33],"bins":[0,176,107,23,196,315,256],"mean":69.58,"gini":0.3566,"adultGini":0.2624,"adultMedian":83.07,"top":20.51,"owners":464,"investors":785,"borrowers":10,"loans":112,"repaid":102,"migrants":0},{"r":140,"pop":1070,"births":300,"exits":430,"grown":164,"second":36,"under18":136,"senior":476,"employedBorn":133,"pairs":408,"links":978,"three":309,"parents":579,"married":815,"marriages":256,"q":[0,23.71,77.03,98.2,120.72],"bins":[0,170,108,31,196,318,247],"mean":69.02,"gini":0.3577,"adultGini":0.2642,"adultMedian":82.45,"top":20.45,"owners":462,"investors":784,"borrowers":10,"loans":113,"repaid":103,"migrants":0},{"r":141,"pop":1067,"births":301,"exits":434,"grown":168,"second":37,"under18":133,"senior":476,"employedBorn":134,"pairs":408,"links":975,"three":307,"parents":578,"married":815,"marriages":257,"q":[0,23.64,77.01,98.01,120.51],"bins":[0,167,109,34,196,314,247],"mean":69.16,"gini":0.3579,"adultGini":0.2664,"adultMedian":82.25,"top":20.52,"owners":458,"investors":785,"borrowers":9,"loans":113,"repaid":104,"migrants":0},{"r":142,"pop":1067,"births":304,"exits":437,"grown":173,"second":40,"under18":131,"senior":478,"employedBorn":140,"pairs":410,"links":978,"three":307,"parents":578,"married":819,"marriages":260,"q":[0,23.25,77.41,98.22,120.77],"bins":[0,165,112,36,190,314,250],"mean":69.23,"gini":0.3592,"adultGini":0.2695,"adultMedian":82.31,"top":20.62,"owners":455,"investors":784,"borrowers":9,"loans":113,"repaid":104,"migrants":0},{"r":143,"pop":1063,"births":307,"exits":444,"grown":174,"second":42,"under18":133,"senior":476,"employedBorn":140,"pairs":408,"links":977,"three":305,"parents":576,"married":815,"marriages":262,"q":[0,23.17,77.92,98.54,121.84],"bins":[0,164,113,38,177,317,254],"mean":69.55,"gini":0.3615,"adultGini":0.2702,"adultMedian":83.05,"top":20.79,"owners":452,"investors":781,"borrowers":9,"loans":113,"repaid":104,"migrants":0},{"r":144,"pop":1061,"births":309,"exits":448,"grown":178,"second":44,"under18":131,"senior":476,"employedBorn":144,"pairs":406,"links":977,"three":303,"parents":575,"married":811,"marriages":262,"q":[0,23.54,78,98.93,122.72],"bins":[0,161,114,44,173,311,258],"mean":69.73,"gini":0.3631,"adultGini":0.2734,"adultMedian":82.77,"top":20.91,"owners":451,"investors":778,"borrowers":9,"loans":114,"repaid":105,"migrants":0},{"r":145,"pop":1060,"births":312,"exits":452,"grown":185,"second":47,"under18":127,"senior":479,"employedBorn":147,"pairs":405,"links":978,"three":301,"parents":574,"married":809,"marriages":263,"q":[0,24.18,78.25,99.08,123.23],"bins":[0,158,119,43,176,303,261],"mean":70.05,"gini":0.3645,"adultGini":0.278,"adultMedian":82.93,"top":20.88,"owners":449,"investors":777,"borrowers":9,"loans":114,"repaid":105,"migrants":0},{"r":146,"pop":1054,"births":313,"exits":459,"grown":190,"second":47,"under18":123,"senior":475,"employedBorn":152,"pairs":401,"links":974,"three":298,"parents":570,"married":801,"marriages":263,"q":[0,24.49,78.3,100.27,123.51],"bins":[0,156,113,50,175,295,265],"mean":70.24,"gini":0.3653,"adultGini":0.2815,"adultMedian":83.19,"top":21.01,"owners":449,"investors":774,"borrowers":10,"loans":116,"repaid":106,"migrants":0},{"r":147,"pop":1053,"births":315,"exits":462,"grown":191,"second":48,"under18":124,"senior":477,"employedBorn":156,"pairs":401,"links":973,"three":297,"parents":570,"married":801,"marriages":265,"q":[0,24,78.53,100.44,123.79],"bins":[0,155,112,53,172,293,268],"mean":70.33,"gini":0.3657,"adultGini":0.281,"adultMedian":83.33,"top":21.01,"owners":449,"investors":774,"borrowers":11,"loans":117,"repaid":106,"migrants":0},{"r":148,"pop":1047,"births":315,"exits":468,"grown":197,"second":48,"under18":118,"senior":481,"employedBorn":159,"pairs":402,"links":970,"three":295,"parents":567,"married":803,"marriages":268,"q":[0,23.61,78.05,100.63,124.3],"bins":[0,149,119,53,173,282,271],"mean":70.64,"gini":0.3666,"adultGini":0.2862,"adultMedian":83.29,"top":21.08,"owners":446,"investors":772,"borrowers":11,"loans":118,"repaid":107,"migrants":0},{"r":149,"pop":1041,"births":315,"exits":474,"grown":198,"second":48,"under18":117,"senior":476,"employedBorn":161,"pairs":399,"links":963,"three":290,"parents":563,"married":797,"marriages":268,"q":[0,23.93,78.23,100.64,124.45],"bins":[0,147,119,54,170,283,268],"mean":70.67,"gini":0.3672,"adultGini":0.2871,"adultMedian":83.08,"top":21.21,"owners":441,"investors":770,"borrowers":10,"loans":118,"repaid":108,"migrants":0},{"r":150,"pop":1040,"births":319,"exits":479,"grown":198,"second":51,"under18":121,"senior":477,"employedBorn":162,"pairs":398,"links":966,"three":287,"parents":562,"married":795,"marriages":270,"q":[0,23.65,77.42,100.35,123.74],"bins":[0,149,119,60,170,278,264],"mean":69.92,"gini":0.3699,"adultGini":0.287,"adultMedian":82.56,"top":21.14,"owners":438,"investors":766,"borrowers":10,"loans":118,"repaid":108,"migrants":0},{"r":151,"pop":1038,"births":322,"exits":484,"grown":204,"second":54,"under18":118,"senior":476,"employedBorn":168,"pairs":400,"links":964,"three":283,"parents":560,"married":799,"marriages":273,"q":[0,24.06,77.97,101.21,125.33],"bins":[0,146,122,62,162,278,268],"mean":70.5,"gini":0.3717,"adultGini":0.2912,"adultMedian":82.92,"top":21.29,"owners":436,"investors":765,"borrowers":10,"loans":119,"repaid":109,"migrants":0},{"r":152,"pop":1036,"births":325,"exits":489,"grown":204,"second":57,"under18":121,"senior":475,"employedBorn":170,"pairs":399,"links":962,"three":282,"parents":558,"married":797,"marriages":275,"q":[0,23.87,78.33,102.05,126.28],"bins":[0,147,120,63,162,267,277],"mean":70.8,"gini":0.374,"adultGini":0.2912,"adultMedian":83.38,"top":21.36,"owners":435,"investors":763,"borrowers":11,"loans":120,"repaid":109,"migrants":0},{"r":153,"pop":1031,"births":327,"exits":496,"grown":206,"second":59,"under18":121,"senior":473,"employedBorn":173,"pairs":398,"links":961,"three":280,"parents":556,"married":795,"marriages":277,"q":[0,23.86,78.03,102.06,126.89],"bins":[0,148,118,66,157,266,276],"mean":70.94,"gini":0.3772,"adultGini":0.2944,"adultMedian":83.58,"top":21.69,"owners":430,"investors":760,"borrowers":11,"loans":120,"repaid":109,"migrants":0},{"r":154,"pop":1028,"births":327,"exits":499,"grown":210,"second":59,"under18":117,"senior":476,"employedBorn":176,"pairs":399,"links":961,"three":280,"parents":556,"married":797,"marriages":279,"q":[0,24.36,78.09,101.91,126.62],"bins":[0,144,117,71,153,268,275],"mean":70.87,"gini":0.3754,"adultGini":0.2952,"adultMedian":83.43,"top":21.5,"owners":429,"investors":761,"borrowers":10,"loans":120,"repaid":110,"migrants":0},{"r":155,"pop":1026,"births":330,"exits":504,"grown":216,"second":62,"under18":114,"senior":474,"employedBorn":183,"pairs":398,"links":960,"three":275,"parents":553,"married":795,"marriages":281,"q":[0,24.46,78.18,102.8,127.41],"bins":[0,146,116,73,148,263,280],"mean":71.05,"gini":0.3771,"adultGini":0.2992,"adultMedian":83.53,"top":21.57,"owners":426,"investors":762,"borrowers":10,"loans":120,"repaid":110,"migrants":0},{"r":156,"pop":1023,"births":333,"exits":510,"grown":219,"second":65,"under18":114,"senior":475,"employedBorn":189,"pairs":397,"links":960,"three":275,"parents":553,"married":793,"marriages":282,"q":[0,24.62,78.52,103.27,128.44],"bins":[0,146,113,80,141,259,284],"mean":71.25,"gini":0.3798,"adultGini":0.3021,"adultMedian":83.87,"top":21.76,"owners":422,"investors":756,"borrowers":11,"loans":121,"repaid":110,"migrants":0},{"r":157,"pop":1021,"births":334,"exits":513,"grown":222,"second":66,"under18":112,"senior":477,"employedBorn":191,"pairs":396,"links":958,"three":271,"parents":551,"married":791,"marriages":282,"q":[0,24.58,79.07,103.59,129.1],"bins":[0,146,114,80,135,261,285],"mean":71.62,"gini":0.3792,"adultGini":0.3027,"adultMedian":84.24,"top":21.75,"owners":419,"investors":760,"borrowers":11,"loans":121,"repaid":110,"migrants":0},{"r":158,"pop":1018,"births":336,"exits":518,"grown":224,"second":68,"under18":112,"senior":476,"employedBorn":197,"pairs":395,"links":959,"three":273,"parents":552,"married":789,"marriages":283,"q":[0,23.97,79.79,103.48,129.47],"bins":[0,144,118,80,129,258,289],"mean":71.69,"gini":0.3806,"adultGini":0.304,"adultMedian":84.54,"top":21.7,"owners":418,"investors":760,"borrowers":11,"loans":123,"repaid":112,"migrants":0},{"r":159,"pop":1014,"births":338,"exits":524,"grown":225,"second":70,"under18":113,"senior":476,"employedBorn":198,"pairs":392,"links":958,"three":272,"parents":551,"married":783,"marriages":283,"q":[0,24.12,79.67,103.72,130.09],"bins":[0,142,119,83,132,249,289],"mean":71.7,"gini":0.3833,"adultGini":0.3059,"adultMedian":84.77,"top":21.94,"owners":414,"investors":756,"borrowers":10,"loans":123,"repaid":113,"migrants":0},{"r":160,"pop":1014,"births":342,"exits":528,"grown":227,"second":74,"under18":115,"senior":478,"employedBorn":198,"pairs":392,"links":961,"three":277,"parents":556,"married":783,"marriages":284,"q":[0,23.98,78.06,102.34,128.47],"bins":[0,143,118,88,138,252,275],"mean":70.65,"gini":0.3863,"adultGini":0.3078,"adultMedian":82.84,"top":22.21,"owners":413,"investors":757,"borrowers":11,"loans":125,"repaid":114,"migrants":0},{"r":161,"pop":1009,"births":343,"exits":534,"grown":228,"second":75,"under18":115,"senior":475,"employedBorn":204,"pairs":390,"links":955,"three":274,"parents":554,"married":779,"marriages":285,"q":[0,24.48,78.64,102.94,129.87],"bins":[0,145,112,92,128,248,284],"mean":71.22,"gini":0.3869,"adultGini":0.308,"adultMedian":84.18,"top":22.12,"owners":410,"investors":754,"borrowers":9,"loans":126,"repaid":117,"migrants":0},{"r":162,"pop":1008,"births":346,"exits":538,"grown":236,"second":78,"under18":110,"senior":477,"employedBorn":204,"pairs":391,"links":957,"three":275,"parents":556,"married":781,"marriages":288,"q":[0,24.28,78.33,103.3,130.13],"bins":[0,140,118,93,128,241,288],"mean":71.26,"gini":0.3872,"adultGini":0.3121,"adultMedian":83.34,"top":22.14,"owners":407,"investors":754,"borrowers":9,"loans":126,"repaid":117,"migrants":0},{"r":163,"pop":1007,"births":347,"exits":540,"grown":239,"second":79,"under18":108,"senior":477,"employedBorn":206,"pairs":393,"links":954,"three":275,"parents":556,"married":785,"marriages":291,"q":[0,24.86,78.97,104.36,129.6],"bins":[0,141,113,99,124,235,295],"mean":71.61,"gini":0.3862,"adultGini":0.3125,"adultMedian":84.08,"top":22.07,"owners":406,"investors":757,"borrowers":11,"loans":128,"repaid":117,"migrants":0},{"r":164,"pop":1001,"births":348,"exits":547,"grown":241,"second":80,"under18":107,"senior":474,"employedBorn":210,"pairs":389,"links":949,"three":269,"parents":551,"married":777,"marriages":291,"q":[0,24.91,79.64,105.32,131.78],"bins":[0,143,110,100,114,233,301],"mean":72.31,"gini":0.3879,"adultGini":0.3147,"adultMedian":85,"top":22.26,"owners":401,"investors":755,"borrowers":11,"loans":128,"repaid":117,"migrants":0},{"r":165,"pop":996,"births":348,"exits":552,"grown":243,"second":80,"under18":105,"senior":478,"employedBorn":216,"pairs":393,"links":940,"three":262,"parents":547,"married":785,"marriages":296,"q":[0,25.07,79.7,105.71,132.48],"bins":[0,141,108,103,112,232,300],"mean":72.53,"gini":0.3885,"adultGini":0.3164,"adultMedian":85.03,"top":22.22,"owners":398,"investors":752,"borrowers":11,"loans":128,"repaid":117,"migrants":0},{"r":166,"pop":995,"births":350,"exits":555,"grown":249,"second":82,"under18":101,"senior":482,"employedBorn":219,"pairs":392,"links":944,"three":266,"parents":551,"married":783,"marriages":297,"q":[0,25.27,80.16,106.43,132.37],"bins":[0,137,110,105,111,229,303],"mean":72.64,"gini":0.3876,"adultGini":0.3184,"adultMedian":85.02,"top":22.21,"owners":398,"investors":751,"borrowers":11,"loans":129,"repaid":118,"migrants":0},{"r":167,"pop":990,"births":352,"exits":562,"grown":251,"second":84,"under18":101,"senior":478,"employedBorn":222,"pairs":390,"links":941,"three":264,"parents":550,"married":779,"marriages":299,"q":[0,25.01,80.39,106.7,133.32],"bins":[0,137,111,106,106,222,308],"mean":73,"gini":0.3895,"adultGini":0.3201,"adultMedian":85.59,"top":22.23,"owners":395,"investors":744,"borrowers":11,"loans":129,"repaid":118,"migrants":0},{"r":168,"pop":987,"births":353,"exits":566,"grown":255,"second":85,"under18":98,"senior":478,"employedBorn":224,"pairs":389,"links":939,"three":261,"parents":548,"married":777,"marriages":300,"q":[0.19,25.31,80.59,106.82,133.34],"bins":[0,133,112,110,101,221,310],"mean":73.24,"gini":0.3891,"adultGini":0.3217,"adultMedian":85.64,"top":22.27,"owners":394,"investors":745,"borrowers":10,"loans":129,"repaid":119,"migrants":0},{"r":169,"pop":985,"births":355,"exits":570,"grown":256,"second":87,"under18":99,"senior":478,"employedBorn":225,"pairs":387,"links":939,"three":259,"parents":544,"married":773,"marriages":300,"q":[0.09,25.29,80.43,107.21,134.04],"bins":[0,133,111,113,98,219,311],"mean":73.7,"gini":0.3918,"adultGini":0.3239,"adultMedian":85.84,"top":22.6,"owners":398,"investors":749,"borrowers":13,"loans":133,"repaid":120,"migrants":0},{"r":170,"pop":978,"births":355,"exits":577,"grown":257,"second":87,"under18":98,"senior":476,"employedBorn":227,"pairs":384,"links":932,"three":256,"parents":539,"married":767,"marriages":301,"q":[0.02,25.61,79.3,106.71,135.23],"bins":[0,132,105,119,102,219,301],"mean":73.26,"gini":0.3929,"adultGini":0.3252,"adultMedian":85.31,"top":22.64,"owners":393,"investors":744,"borrowers":12,"loans":133,"repaid":121,"migrants":0},{"r":171,"pop":973,"births":358,"exits":585,"grown":260,"second":90,"under18":98,"senior":473,"employedBorn":228,"pairs":382,"links":927,"three":252,"parents":535,"married":763,"marriages":302,"q":[0.01,26,80.04,107.9,137.93],"bins":[0,129,108,121,95,212,308],"mean":73.78,"gini":0.3954,"adultGini":0.3277,"adultMedian":86.33,"top":22.78,"owners":387,"investors":739,"borrowers":13,"loans":134,"repaid":121,"migrants":0},{"r":172,"pop":968,"births":359,"exits":591,"grown":263,"second":91,"under18":96,"senior":473,"employedBorn":236,"pairs":381,"links":923,"three":246,"parents":531,"married":761,"marriages":304,"q":[0.22,26.03,80.18,109.8,138.89],"bins":[0,127,109,122,89,208,313],"mean":74.28,"gini":0.3963,"adultGini":0.3299,"adultMedian":86.74,"top":22.71,"owners":385,"investors":740,"borrowers":14,"loans":135,"repaid":121,"migrants":0},{"r":173,"pop":968,"births":361,"exits":593,"grown":263,"second":93,"under18":98,"senior":474,"employedBorn":239,"pairs":384,"links":926,"three":249,"parents":534,"married":767,"marriages":307,"q":[0,25.77,79.96,109.96,138.85],"bins":[0,130,104,126,88,206,314],"mean":74.36,"gini":0.3974,"adultGini":0.3295,"adultMedian":86.86,"top":22.75,"owners":386,"investors":740,"borrowers":15,"loans":136,"repaid":121,"migrants":0},{"r":174,"pop":964,"births":362,"exits":598,"grown":263,"second":94,"under18":99,"senior":474,"employedBorn":241,"pairs":382,"links":925,"three":248,"parents":534,"married":763,"marriages":308,"q":[0,26.25,79.75,109.91,140.01],"bins":[0,126,108,125,85,205,315],"mean":74.52,"gini":0.3982,"adultGini":0.3294,"adultMedian":86.91,"top":22.87,"owners":381,"investors":737,"borrowers":15,"loans":136,"repaid":121,"migrants":0},{"r":175,"pop":959,"births":364,"exits":605,"grown":267,"second":96,"under18":97,"senior":475,"employedBorn":243,"pairs":379,"links":924,"three":244,"parents":530,"married":757,"marriages":308,"q":[0,26.16,80.35,110.63,140.18],"bins":[0,125,103,130,84,198,319],"mean":74.62,"gini":0.3983,"adultGini":0.3306,"adultMedian":87.06,"top":22.74,"owners":380,"investors":738,"borrowers":15,"loans":137,"repaid":122,"migrants":0},{"r":176,"pop":967,"births":373,"exits":606,"grown":269,"second":105,"under18":104,"senior":476,"employedBorn":249,"pairs":381,"links":941,"three":253,"parents":539,"married":761,"marriages":310,"q":[0,25.77,80.06,110.23,140.25],"bins":[0,134,101,131,80,201,320],"mean":74.18,"gini":0.4027,"adultGini":0.3307,"adultMedian":87.03,"top":22.95,"owners":382,"investors":739,"borrowers":16,"loans":139,"repaid":123,"migrants":0},{"r":177,"pop":961,"births":373,"exits":612,"grown":272,"second":105,"under18":101,"senior":477,"employedBorn":251,"pairs":379,"links":937,"three":251,"parents":536,"married":757,"marriages":312,"q":[0,26.21,80.1,111.02,141.14],"bins":[0,129,100,136,80,196,320],"mean":74.63,"gini":0.4035,"adultGini":0.3335,"adultMedian":86.97,"top":23.18,"owners":382,"investors":735,"borrowers":18,"loans":141,"repaid":123,"migrants":0},{"r":178,"pop":956,"births":374,"exits":618,"grown":275,"second":106,"under18":99,"senior":476,"employedBorn":255,"pairs":379,"links":933,"three":249,"parents":535,"married":757,"marriages":314,"q":[0,26.25,80.09,111.62,141.13],"bins":[0,131,99,135,77,193,321],"mean":74.75,"gini":0.4035,"adultGini":0.3346,"adultMedian":87.06,"top":23.07,"owners":378,"investors":737,"borrowers":18,"loans":142,"repaid":124,"migrants":0},{"r":179,"pop":952,"births":375,"exits":623,"grown":276,"second":107,"under18":99,"senior":476,"employedBorn":256,"pairs":377,"links":927,"three":246,"parents":532,"married":753,"marriages":314,"q":[0,26.62,80.51,112.37,143.79],"bins":[0,129,95,141,74,184,329],"mean":75.27,"gini":0.4043,"adultGini":0.3352,"adultMedian":87.35,"top":23.14,"owners":375,"investors":735,"borrowers":18,"loans":143,"repaid":125,"migrants":0},{"r":180,"pop":946,"births":375,"exits":629,"grown":276,"second":107,"under18":99,"senior":473,"employedBorn":257,"pairs":375,"links":923,"three":242,"parents":529,"married":749,"marriages":315,"q":[0,26.44,79.85,111.16,142.9],"bins":[0,128,99,139,75,188,317],"mean":74.54,"gini":0.4046,"adultGini":0.335,"adultMedian":86.26,"top":23.09,"owners":372,"investors":733,"borrowers":18,"loans":144,"repaid":126,"migrants":0},{"r":181,"pop":943,"births":375,"exits":632,"grown":280,"second":107,"under18":95,"senior":478,"employedBorn":260,"pairs":374,"links":917,"three":239,"parents":526,"married":747,"marriages":315,"q":[0.13,27.1,80.12,111.81,143.22],"bins":[0,128,92,145,73,182,323],"mean":75.14,"gini":0.4035,"adultGini":0.3367,"adultMedian":86.69,"top":23.15,"owners":372,"investors":732,"borrowers":20,"loans":146,"repaid":126,"migrants":0},{"r":182,"pop":940,"births":377,"exits":637,"grown":281,"second":109,"under18":96,"senior":479,"employedBorn":263,"pairs":372,"links":913,"three":239,"parents":525,"married":743,"marriages":315,"q":[0,27.34,80.79,112.87,144.6],"bins":[0,126,95,143,69,180,327],"mean":75.76,"gini":0.4042,"adultGini":0.3364,"adultMedian":87.15,"top":23.03,"owners":371,"investors":730,"borrowers":22,"loans":148,"repaid":126,"migrants":0},{"r":183,"pop":933,"births":377,"exits":644,"grown":284,"second":109,"under18":93,"senior":476,"employedBorn":263,"pairs":369,"links":905,"three":235,"parents":519,"married":737,"marriages":316,"q":[0.54,27.14,81.93,114.27,146.29],"bins":[0,125,93,145,63,175,332],"mean":76.43,"gini":0.4049,"adultGini":0.339,"adultMedian":88.44,"top":23.22,"owners":369,"investors":725,"borrowers":22,"loans":148,"repaid":126,"migrants":0},{"r":184,"pop":930,"births":379,"exits":649,"grown":290,"second":111,"under18":89,"senior":478,"employedBorn":263,"pairs":368,"links":906,"three":234,"parents":518,"married":735,"marriages":317,"q":[1.32,27.15,81.99,114.71,146.72],"bins":[0,127,87,149,63,171,333],"mean":76.68,"gini":0.4069,"adultGini":0.3442,"adultMedian":88.2,"top":23.26,"owners":366,"investors":720,"borrowers":22,"loans":149,"repaid":127,"migrants":0},{"r":185,"pop":928,"births":382,"exits":654,"grown":294,"second":114,"under18":88,"senior":478,"employedBorn":267,"pairs":366,"links":908,"three":236,"parents":519,"married":731,"marriages":317,"q":[1.17,27.13,82.49,115.42,147.7],"bins":[0,128,87,146,63,170,334],"mean":77.08,"gini":0.4086,"adultGini":0.3467,"adultMedian":88.29,"top":23.39,"owners":363,"investors":720,"borrowers":21,"loans":150,"repaid":129,"migrants":0},{"r":186,"pop":926,"births":385,"exits":659,"grown":296,"second":117,"under18":89,"senior":475,"employedBorn":269,"pairs":365,"links":911,"three":235,"parents":517,"married":729,"marriages":318,"q":[0.99,27.3,82.26,115.42,148.69],"bins":[0,128,85,148,64,167,334],"mean":77.11,"gini":0.4106,"adultGini":0.3479,"adultMedian":88.14,"top":23.54,"owners":361,"investors":717,"borrowers":20,"loans":150,"repaid":130,"migrants":0},{"r":187,"pop":923,"births":388,"exits":665,"grown":298,"second":120,"under18":90,"senior":474,"employedBorn":272,"pairs":363,"links":915,"three":236,"parents":517,"married":725,"marriages":318,"q":[0.77,27.24,81.63,115.27,148.47],"bins":[0,127,87,151,62,164,332],"mean":76.89,"gini":0.4118,"adultGini":0.3482,"adultMedian":87.97,"top":23.63,"owners":357,"investors":717,"borrowers":18,"loans":151,"repaid":133,"migrants":0},{"r":188,"pop":919,"births":390,"exits":671,"grown":300,"second":122,"under18":90,"senior":473,"employedBorn":275,"pairs":359,"links":909,"three":228,"parents":511,"married":717,"marriages":318,"q":[0.83,27.45,82.51,116.59,149.97],"bins":[0,128,88,150,59,156,338],"mean":77.54,"gini":0.413,"adultGini":0.3493,"adultMedian":89.51,"top":23.46,"owners":354,"investors":713,"borrowers":19,"loans":152,"repaid":133,"migrants":0},{"r":189,"pop":919,"births":392,"exits":673,"grown":301,"second":124,"under18":91,"senior":476,"employedBorn":276,"pairs":359,"links":910,"three":229,"parents":511,"married":717,"marriages":319,"q":[0.6,27.71,82.58,117.14,150.46],"bins":[0,129,82,148,66,155,339],"mean":77.8,"gini":0.4134,"adultGini":0.349,"adultMedian":89.74,"top":23.47,"owners":357,"investors":713,"borrowers":21,"loans":155,"repaid":134,"migrants":0},{"r":190,"pop":917,"births":394,"exits":677,"grown":304,"second":126,"under18":90,"senior":480,"employedBorn":276,"pairs":359,"links":911,"three":232,"parents":513,"married":717,"marriages":322,"q":[0.72,28.08,82.32,118.37,151.06],"bins":[0,130,79,152,64,151,341],"mean":77.96,"gini":0.4146,"adultGini":0.3509,"adultMedian":89.44,"top":23.63,"owners":354,"investors":711,"borrowers":20,"loans":155,"repaid":135,"migrants":0},{"r":191,"pop":910,"births":395,"exits":685,"grown":307,"second":127,"under18":88,"senior":475,"employedBorn":280,"pairs":358,"links":900,"three":225,"parents":507,"married":715,"marriages":323,"q":[0.88,27.82,82.63,120.46,153.99],"bins":[0,131,76,154,61,142,346],"mean":78.88,"gini":0.4162,"adultGini":0.3537,"adultMedian":89.89,"top":23.49,"owners":351,"investors":706,"borrowers":19,"loans":155,"repaid":136,"migrants":0},{"r":192,"pop":908,"births":397,"exits":689,"grown":309,"second":129,"under18":88,"senior":476,"employedBorn":281,"pairs":358,"links":900,"three":225,"parents":507,"married":715,"marriages":325,"q":[0.87,27.79,82.81,121.45,154.43],"bins":[0,128,78,155,60,141,346],"mean":79.09,"gini":0.4162,"adultGini":0.3535,"adultMedian":90,"top":23.52,"owners":350,"investors":706,"borrowers":18,"loans":156,"repaid":138,"migrants":0},{"r":193,"pop":904,"births":398,"exits":694,"grown":312,"second":130,"under18":86,"senior":474,"employedBorn":284,"pairs":358,"links":894,"three":222,"parents":504,"married":715,"marriages":327,"q":[0.77,28.19,83.69,123.02,156.23],"bins":[0,128,77,154,60,131,354],"mean":79.92,"gini":0.4166,"adultGini":0.3552,"adultMedian":90.74,"top":23.56,"owners":348,"investors":704,"borrowers":18,"loans":156,"repaid":138,"migrants":0},{"r":194,"pop":900,"births":399,"exits":699,"grown":313,"second":131,"under18":86,"senior":475,"employedBorn":290,"pairs":355,"links":893,"three":223,"parents":504,"married":709,"marriages":327,"q":[0.9,27.8,83.07,123.36,157.49],"bins":[0,127,75,157,61,125,355],"mean":80.34,"gini":0.4184,"adultGini":0.357,"adultMedian":91.02,"top":23.57,"owners":344,"investors":701,"borrowers":16,"loans":156,"repaid":140,"migrants":0},{"r":195,"pop":896,"births":399,"exits":703,"grown":315,"second":131,"under18":84,"senior":480,"employedBorn":294,"pairs":354,"links":888,"three":221,"parents":501,"married":707,"marriages":327,"q":[1.15,28.43,83.85,124.37,158.38],"bins":[0,124,72,160,61,121,358],"mean":80.87,"gini":0.4174,"adultGini":0.3572,"adultMedian":91.2,"top":23.65,"owners":342,"investors":698,"borrowers":15,"loans":156,"repaid":141,"migrants":0},{"r":196,"pop":894,"births":403,"exits":709,"grown":315,"second":135,"under18":88,"senior":475,"employedBorn":296,"pairs":351,"links":888,"three":220,"parents":498,"married":701,"marriages":327,"q":[0.26,28.48,83.2,124.73,159.8],"bins":[0,128,71,157,62,118,358],"mean":81.09,"gini":0.4212,"adultGini":0.3581,"adultMedian":91.55,"top":23.93,"owners":343,"investors":694,"borrowers":16,"loans":157,"repaid":141,"migrants":0},{"r":197,"pop":894,"births":406,"exits":712,"grown":315,"second":138,"under18":91,"senior":481,"employedBorn":298,"pairs":352,"links":890,"three":221,"parents":497,"married":703,"marriages":330,"q":[0,28.34,82.99,124.67,159.83],"bins":[0,131,68,160,61,117,357],"mean":80.97,"gini":0.4235,"adultGini":0.3582,"adultMedian":91.78,"top":24.07,"owners":342,"investors":693,"borrowers":15,"loans":157,"repaid":142,"migrants":0},{"r":198,"pop":891,"births":406,"exits":715,"grown":319,"second":138,"under18":87,"senior":481,"employedBorn":300,"pairs":352,"links":885,"three":221,"parents":494,"married":703,"marriages":331,"q":[0.28,28.91,83.01,124.81,160.06],"bins":[0,131,61,166,61,118,354],"mean":81.35,"gini":0.4231,"adultGini":0.3607,"adultMedian":91.44,"top":24.25,"owners":343,"investors":693,"borrowers":15,"loans":158,"repaid":143,"migrants":0},{"r":199,"pop":884,"births":408,"exits":724,"grown":322,"second":140,"under18":86,"senior":476,"employedBorn":301,"pairs":347,"links":884,"three":222,"parents":491,"married":693,"marriages":331,"q":[0.13,28.37,83.14,125.48,161.83],"bins":[0,129,62,167,57,113,356],"mean":81.92,"gini":0.4251,"adultGini":0.3631,"adultMedian":92.07,"top":24.29,"owners":336,"investors":687,"borrowers":15,"loans":158,"repaid":143,"migrants":0},{"r":200,"pop":886,"births":413,"exits":727,"grown":325,"second":145,"under18":88,"senior":473,"employedBorn":301,"pairs":348,"links":888,"three":222,"parents":492,"married":695,"marriages":332,"q":[0.01,27.65,81.77,124.79,160.53],"bins":[0,131,63,169,58,114,351],"mean":81.01,"gini":0.4281,"adultGini":0.3651,"adultMedian":90.55,"top":24.39,"owners":335,"investors":689,"borrowers":14,"loans":159,"repaid":145,"migrants":0},{"r":201,"pop":882,"births":413,"exits":731,"grown":327,"second":145,"under18":86,"senior":469,"employedBorn":304,"pairs":347,"links":881,"three":217,"parents":489,"married":693,"marriages":333,"q":[0.38,28.03,82.18,125.01,161.26],"bins":[0,129,62,169,57,114,351],"mean":81.39,"gini":0.4277,"adultGini":0.3659,"adultMedian":91.02,"top":24.44,"owners":335,"investors":687,"borrowers":15,"loans":161,"repaid":146,"migrants":0},{"r":202,"pop":877,"births":414,"exits":737,"grown":327,"second":146,"under18":87,"senior":463,"employedBorn":307,"pairs":346,"links":871,"three":207,"parents":483,"married":691,"marriages":334,"q":[0.25,28.33,83.58,125.67,161.71],"bins":[0,126,66,163,58,110,354],"mean":82.04,"gini":0.4281,"adultGini":0.3651,"adultMedian":92.15,"top":24.34,"owners":331,"investors":684,"borrowers":14,"loans":162,"repaid":148,"migrants":0},{"r":203,"pop":875,"births":415,"exits":740,"grown":327,"second":147,"under18":88,"senior":460,"employedBorn":309,"pairs":344,"links":866,"three":204,"parents":482,"married":687,"marriages":334,"q":[0.11,28.7,84.08,126.6,165.18],"bins":[0,128,60,163,60,105,359],"mean":82.64,"gini":0.4282,"adultGini":0.3642,"adultMedian":93.14,"top":24.39,"owners":334,"investors":685,"borrowers":19,"loans":167,"repaid":148,"migrants":0},{"r":204,"pop":875,"births":419,"exits":744,"grown":330,"second":151,"under18":89,"senior":456,"employedBorn":312,"pairs":346,"links":869,"three":208,"parents":484,"married":691,"marriages":337,"q":[0,28.69,83.83,126.96,166.68],"bins":[0,128,62,165,58,100,362],"mean":82.89,"gini":0.4315,"adultGini":0.3671,"adultMedian":93.13,"top":24.57,"owners":331,"investors":681,"borrowers":19,"loans":167,"repaid":148,"migrants":0},{"r":205,"pop":870,"births":419,"exits":749,"grown":333,"second":151,"under18":86,"senior":460,"employedBorn":303,"pairs":344,"links":860,"three":204,"parents":479,"married":687,"marriages":337,"q":[0.36,28.89,83.67,127.48,168.02],"bins":[0,125,66,159,60,98,362],"mean":83.49,"gini":0.4308,"adultGini":0.3684,"adultMedian":93.38,"top":24.38,"owners":327,"investors":678,"borrowers":19,"loans":167,"repaid":148,"migrants":0},{"r":206,"pop":867,"births":419,"exits":752,"grown":334,"second":151,"under18":85,"senior":457,"employedBorn":304,"pairs":343,"links":858,"three":203,"parents":478,"married":685,"marriages":337,"q":[0.5,29.36,84.21,128.44,170.95],"bins":[0,125,64,156,64,93,365],"mean":84.22,"gini":0.4309,"adultGini":0.369,"adultMedian":93.84,"top":24.41,"owners":327,"investors":677,"borrowers":19,"loans":168,"repaid":149,"migrants":0},{"r":207,"pop":861,"births":419,"exits":758,"grown":334,"second":151,"under18":85,"senior":458,"employedBorn":299,"pairs":340,"links":852,"three":198,"parents":474,"married":679,"marriages":337,"q":[0.51,29.4,83.98,129.71,171.65],"bins":[0,125,59,159,65,86,367],"mean":84.81,"gini":0.4311,"adultGini":0.3688,"adultMedian":95.12,"top":24.53,"owners":323,"investors":672,"borrowers":19,"loans":169,"repaid":150,"migrants":0},{"r":208,"pop":861,"births":422,"exits":761,"grown":336,"second":154,"under18":86,"senior":455,"employedBorn":299,"pairs":340,"links":854,"three":197,"parents":474,"married":679,"marriages":337,"q":[0.41,29.88,83.98,130.08,172.5],"bins":[0,127,60,157,66,84,367],"mean":84.96,"gini":0.4326,"adultGini":0.3696,"adultMedian":95.4,"top":24.56,"owners":323,"investors":670,"borrowers":20,"loans":170,"repaid":150,"migrants":0},{"r":209,"pop":862,"births":425,"exits":763,"grown":338,"second":157,"under18":87,"senior":460,"employedBorn":292,"pairs":340,"links":857,"three":197,"parents":474,"married":679,"marriages":338,"q":[0,29.34,84.22,130.64,173.02],"bins":[0,130,59,154,68,82,369],"mean":85.14,"gini":0.434,"adultGini":0.3705,"adultMedian":95.44,"top":24.63,"owners":322,"investors":671,"borrowers":20,"loans":170,"repaid":150,"migrants":0},{"r":210,"pop":861,"births":427,"exits":766,"grown":342,"second":159,"under18":85,"senior":457,"employedBorn":292,"pairs":338,"links":855,"three":197,"parents":475,"married":675,"marriages":338,"q":[0.54,29.39,83.63,130.06,173.02],"bins":[0,131,57,157,66,82,368],"mean":84.95,"gini":0.4346,"adultGini":0.3727,"adultMedian":94.96,"top":24.66,"owners":321,"investors":673,"borrowers":21,"loans":171,"repaid":150,"migrants":0},{"r":211,"pop":859,"births":429,"exits":770,"grown":343,"second":161,"under18":86,"senior":459,"employedBorn":290,"pairs":339,"links":856,"three":199,"parents":476,"married":677,"marriages":340,"q":[0.1,29.36,83.31,131.35,173.97],"bins":[0,130,59,156,67,77,370],"mean":85.25,"gini":0.4362,"adultGini":0.3735,"adultMedian":96.34,"top":24.56,"owners":319,"investors":673,"borrowers":21,"loans":171,"repaid":150,"migrants":0},{"r":212,"pop":855,"births":430,"exits":775,"grown":343,"second":162,"under18":87,"senior":454,"employedBorn":293,"pairs":340,"links":849,"three":194,"parents":471,"married":679,"marriages":343,"q":[0,29.21,84.22,132.58,175.59],"bins":[0,130,56,155,68,74,372],"mean":86.11,"gini":0.4366,"adultGini":0.3728,"adultMedian":97.34,"top":24.67,"owners":319,"investors":669,"borrowers":24,"loans":175,"repaid":151,"migrants":0},{"r":213,"pop":854,"births":431,"exits":777,"grown":346,"second":163,"under18":85,"senior":460,"employedBorn":288,"pairs":339,"links":849,"three":192,"parents":470,"married":677,"marriages":344,"q":[0.25,28.78,84.12,133.03,175.7],"bins":[0,127,59,157,66,72,373],"mean":86.23,"gini":0.4365,"adultGini":0.3743,"adultMedian":97.42,"top":24.66,"owners":317,"investors":668,"borrowers":24,"loans":175,"repaid":151,"migrants":0},{"r":214,"pop":850,"births":432,"exits":782,"grown":347,"second":164,"under18":85,"senior":455,"employedBorn":288,"pairs":338,"links":845,"three":190,"parents":467,"married":675,"marriages":344,"q":[0.23,28.79,84.1,133.84,178.78],"bins":[0,126,61,151,71,68,373],"mean":86.73,"gini":0.4391,"adultGini":0.3767,"adultMedian":97.81,"top":24.76,"owners":312,"investors":665,"borrowers":23,"loans":175,"repaid":152,"migrants":0},{"r":215,"pop":847,"births":433,"exits":786,"grown":348,"second":165,"under18":85,"senior":455,"employedBorn":286,"pairs":336,"links":843,"three":191,"parents":467,"married":671,"marriages":345,"q":[0.18,28.74,84.18,133.95,180.56],"bins":[0,125,62,149,72,69,370],"mean":86.99,"gini":0.4398,"adultGini":0.3773,"adultMedian":97.61,"top":24.86,"owners":316,"investors":665,"borrowers":27,"loans":179,"repaid":152,"migrants":0},{"r":216,"pop":844,"births":435,"exits":791,"grown":348,"second":167,"under18":87,"senior":450,"employedBorn":286,"pairs":334,"links":839,"three":188,"parents":465,"married":667,"marriages":346,"q":[0,28.99,84.31,135.1,182.1],"bins":[0,128,61,150,68,63,374],"mean":87.54,"gini":0.4411,"adultGini":0.3769,"adultMedian":99.38,"top":24.92,"owners":317,"investors":663,"borrowers":29,"loans":181,"repaid":152,"migrants":0},{"r":217,"pop":842,"births":436,"exits":794,"grown":348,"second":168,"under18":88,"senior":453,"employedBorn":283,"pairs":333,"links":838,"three":187,"parents":463,"married":665,"marriages":346,"q":[0,29.35,84.56,135.41,182.38],"bins":[0,128,61,148,71,58,376],"mean":87.95,"gini":0.4415,"adultGini":0.3763,"adultMedian":99.87,"top":25.01,"owners":315,"investors":661,"borrowers":28,"loans":181,"repaid":153,"migrants":0},{"r":218,"pop":840,"births":438,"exits":798,"grown":350,"second":170,"under18":88,"senior":449,"employedBorn":286,"pairs":332,"links":838,"three":189,"parents":463,"married":663,"marriages":346,"q":[0,29.35,83.77,135.9,183.66],"bins":[0,130,58,149,70,58,375],"mean":88.5,"gini":0.4443,"adultGini":0.3793,"adultMedian":99.83,"top":25.09,"owners":316,"investors":658,"borrowers":28,"loans":183,"repaid":155,"migrants":0},{"r":219,"pop":836,"births":439,"exits":803,"grown":352,"second":171,"under18":87,"senior":448,"employedBorn":282,"pairs":330,"links":835,"three":189,"parents":462,"married":659,"marriages":346,"q":[0,29.39,83.77,137.22,184.37],"bins":[0,129,60,148,67,60,372],"mean":88.76,"gini":0.4448,"adultGini":0.3803,"adultMedian":99.63,"top":25.15,"owners":313,"investors":653,"borrowers":28,"loans":183,"repaid":155,"migrants":0},{"r":220,"pop":833,"births":441,"exits":808,"grown":353,"second":173,"under18":88,"senior":443,"employedBorn":283,"pairs":329,"links":833,"three":188,"parents":460,"married":657,"marriages":347,"q":[0,29.38,83.34,138.37,185.8],"bins":[0,131,60,146,65,61,370],"mean":89.27,"gini":0.4472,"adultGini":0.3819,"adultMedian":99.79,"top":25.31,"owners":310,"investors":649,"borrowers":27,"loans":183,"repaid":156,"migrants":0},{"r":221,"pop":832,"births":442,"exits":810,"grown":355,"second":174,"under18":87,"senior":446,"employedBorn":280,"pairs":328,"links":830,"three":186,"parents":458,"married":655,"marriages":347,"q":[0,29.24,85.56,139.45,186.51],"bins":[0,131,60,147,62,59,373],"mean":89.84,"gini":0.4466,"adultGini":0.382,"adultMedian":100.22,"top":25.3,"owners":310,"investors":652,"borrowers":26,"loans":185,"repaid":159,"migrants":0},{"r":222,"pop":827,"births":443,"exits":816,"grown":355,"second":175,"under18":88,"senior":440,"employedBorn":282,"pairs":326,"links":825,"three":182,"parents":454,"married":651,"marriages":348,"q":[0,29.28,85.75,141.02,190.11],"bins":[0,131,61,143,63,53,376],"mean":90.56,"gini":0.4478,"adultGini":0.3821,"adultMedian":102.37,"top":25.14,"owners":308,"investors":646,"borrowers":29,"loans":188,"repaid":159,"migrants":0},{"r":223,"pop":826,"births":446,"exits":820,"grown":355,"second":178,"under18":91,"senior":439,"employedBorn":283,"pairs":326,"links":827,"three":183,"parents":456,"married":651,"marriages":349,"q":[0,29.13,83.57,141.32,190.5],"bins":[0,133,59,142,65,50,377],"mean":90.71,"gini":0.4493,"adultGini":0.3811,"adultMedian":103.96,"top":25.18,"owners":307,"investors":643,"borrowers":29,"loans":189,"repaid":160,"migrants":0},{"r":224,"pop":820,"births":447,"exits":827,"grown":358,"second":179,"under18":89,"senior":436,"employedBorn":279,"pairs":324,"links":824,"three":180,"parents":453,"married":647,"marriages":350,"q":[0,28.84,81.46,142.02,190.65],"bins":[0,132,59,140,68,46,375],"mean":90.77,"gini":0.4497,"adultGini":0.3827,"adultMedian":104.19,"top":25.05,"owners":303,"investors":637,"borrowers":29,"loans":190,"repaid":161,"migrants":0},{"r":225,"pop":820,"births":449,"exits":829,"grown":359,"second":181,"under18":90,"senior":439,"employedBorn":275,"pairs":323,"links":826,"three":182,"parents":454,"married":645,"marriages":350,"q":[0,28.74,81.38,141.83,190.93],"bins":[0,132,61,137,69,44,377],"mean":90.8,"gini":0.4494,"adultGini":0.3815,"adultMedian":104.34,"top":25.04,"owners":304,"investors":640,"borrowers":28,"loans":191,"repaid":163,"migrants":0},{"r":226,"pop":819,"births":449,"exits":830,"grown":359,"second":181,"under18":90,"senior":441,"employedBorn":275,"pairs":325,"links":824,"three":181,"parents":453,"married":649,"marriages":352,"q":[0,29.16,81.1,142.39,191.3],"bins":[0,130,61,139,68,43,378],"mean":91.31,"gini":0.4481,"adultGini":0.38,"adultMedian":106.36,"top":24.99,"owners":306,"investors":640,"borrowers":29,"loans":193,"repaid":164,"migrants":0},{"r":227,"pop":815,"births":450,"exits":835,"grown":361,"second":182,"under18":89,"senior":438,"employedBorn":274,"pairs":322,"links":820,"three":181,"parents":452,"married":643,"marriages":352,"q":[0,28.97,82.62,142.97,191.78],"bins":[0,129,62,137,68,42,377],"mean":91.61,"gini":0.4483,"adultGini":0.3807,"adultMedian":105.84,"top":25.08,"owners":302,"investors":635,"borrowers":28,"loans":193,"repaid":165,"migrants":0},{"r":228,"pop":810,"births":450,"exits":840,"grown":362,"second":182,"under18":88,"senior":437,"employedBorn":271,"pairs":320,"links":813,"three":180,"parents":448,"married":639,"marriages":352,"q":[0,28.12,82.15,145.02,193.26],"bins":[0,127,61,133,72,40,377],"mean":92.19,"gini":0.4489,"adultGini":0.3817,"adultMedian":106.65,"top":24.92,"owners":297,"investors":630,"borrowers":28,"loans":193,"repaid":165,"migrants":0},{"r":229,"pop":807,"births":450,"exits":843,"grown":364,"second":182,"under18":86,"senior":435,"employedBorn":270,"pairs":318,"links":809,"three":179,"parents":445,"married":635,"marriages":352,"q":[0,28.61,83.18,146.83,195.92],"bins":[0,127,57,129,75,39,380],"mean":93.39,"gini":0.4477,"adultGini":0.3819,"adultMedian":107.42,"top":24.88,"owners":296,"investors":629,"borrowers":27,"loans":193,"repaid":166,"migrants":0},{"r":230,"pop":800,"births":451,"exits":851,"grown":373,"second":183,"under18":78,"senior":431,"employedBorn":266,"pairs":316,"links":801,"three":177,"parents":442,"married":631,"marriages":354,"q":[1.56,27.87,81.45,145.81,194.69],"bins":[0,126,62,131,70,40,371],"mean":92.86,"gini":0.4497,"adultGini":0.3903,"adultMedian":106.78,"top":24.91,"owners":292,"investors":622,"borrowers":27,"loans":195,"repaid":168,"migrants":0},{"r":231,"pop":798,"births":452,"exits":854,"grown":373,"second":184,"under18":79,"senior":428,"employedBorn":268,"pairs":314,"links":801,"three":177,"parents":441,"married":627,"marriages":354,"q":[0.97,28.08,82.12,146.95,195.46],"bins":[0,125,59,130,72,38,374],"mean":93.4,"gini":0.4496,"adultGini":0.3891,"adultMedian":107.08,"top":24.91,"owners":292,"investors":621,"borrowers":28,"loans":196,"repaid":168,"migrants":0},{"r":232,"pop":798,"births":453,"exits":855,"grown":373,"second":185,"under18":80,"senior":428,"employedBorn":269,"pairs":315,"links":801,"three":175,"parents":440,"married":629,"marriages":355,"q":[0.23,28.38,80.57,147.24,195.71],"bins":[0,124,56,133,73,38,374],"mean":93.65,"gini":0.4493,"adultGini":0.3879,"adultMedian":107.47,"top":24.87,"owners":292,"investors":621,"borrowers":26,"loans":197,"repaid":171,"migrants":0},{"r":233,"pop":794,"births":453,"exits":859,"grown":374,"second":185,"under18":79,"senior":428,"employedBorn":265,"pairs":312,"links":796,"three":173,"parents":437,"married":623,"marriages":355,"q":[0.74,28.96,82.11,149.42,196.57],"bins":[0,124,56,133,68,40,373],"mean":94.36,"gini":0.449,"adultGini":0.3881,"adultMedian":107.53,"top":24.95,"owners":289,"investors":619,"borrowers":27,"loans":198,"repaid":171,"migrants":0},{"r":234,"pop":787,"births":453,"exits":866,"grown":375,"second":185,"under18":78,"senior":423,"employedBorn":264,"pairs":310,"links":788,"three":170,"parents":432,"married":619,"marriages":356,"q":[0.99,28.92,82.93,150.74,197.33],"bins":[0,122,55,133,68,37,372],"mean":95.14,"gini":0.4489,"adultGini":0.3882,"adultMedian":109.28,"top":24.8,"owners":286,"investors":612,"borrowers":26,"loans":198,"repaid":172,"migrants":0},{"r":235,"pop":787,"births":456,"exits":869,"grown":375,"second":188,"under18":81,"senior":423,"employedBorn":263,"pairs":309,"links":792,"three":172,"parents":433,"married":617,"marriages":357,"q":[0,28.43,81.5,150.21,197.39],"bins":[0,124,52,136,67,38,370],"mean":94.65,"gini":0.4508,"adultGini":0.3878,"adultMedian":108.53,"top":24.9,"owners":287,"investors":609,"borrowers":28,"loans":200,"repaid":172,"migrants":0},{"r":236,"pop":784,"births":456,"exits":872,"grown":375,"second":188,"under18":81,"senior":421,"employedBorn":262,"pairs":307,"links":785,"three":170,"parents":430,"married":613,"marriages":357,"q":[0,28.67,85.68,150.25,197.69],"bins":[0,121,56,130,68,37,372],"mean":95.18,"gini":0.4493,"adultGini":0.3858,"adultMedian":109.72,"top":24.94,"owners":284,"investors":608,"borrowers":29,"loans":201,"repaid":172,"migrants":0},{"r":237,"pop":778,"births":456,"exits":878,"grown":375,"second":188,"under18":81,"senior":421,"employedBorn":259,"pairs":305,"links":776,"three":166,"parents":425,"married":609,"marriages":357,"q":[0,28.69,86.21,152.16,198.39],"bins":[0,121,54,129,69,36,369],"mean":95.74,"gini":0.4505,"adultGini":0.3867,"adultMedian":109.58,"top":24.87,"owners":282,"investors":604,"borrowers":27,"loans":201,"repaid":174,"migrants":0},{"r":238,"pop":778,"births":458,"exits":880,"grown":377,"second":190,"under18":81,"senior":420,"employedBorn":258,"pairs":304,"links":780,"three":166,"parents":425,"married":607,"marriages":357,"q":[0,29.29,82.28,152.74,198.77],"bins":[0,119,55,130,71,36,367],"mean":95.94,"gini":0.4521,"adultGini":0.3885,"adultMedian":109.89,"top":25,"owners":283,"investors":602,"borrowers":27,"loans":203,"repaid":176,"migrants":0},{"r":239,"pop":778,"births":461,"exits":883,"grown":377,"second":193,"under18":84,"senior":421,"employedBorn":255,"pairs":306,"links":782,"three":169,"parents":427,"married":611,"marriages":360,"q":[0,28.9,81.97,153.52,199.61],"bins":[0,119,55,131,71,34,368],"mean":96.13,"gini":0.4527,"adultGini":0.3864,"adultMedian":110.3,"top":24.91,"owners":281,"investors":599,"borrowers":27,"loans":204,"repaid":177,"migrants":0},{"r":240,"pop":777,"births":463,"exits":886,"grown":379,"second":195,"under18":84,"senior":422,"employedBorn":253,"pairs":307,"links":781,"three":170,"parents":428,"married":613,"marriages":362,"q":[0,28.75,80.33,152.46,198.43],"bins":[0,120,53,133,71,34,366],"mean":95.42,"gini":0.4536,"adultGini":0.3874,"adultMedian":109.87,"top":25,"owners":280,"investors":599,"borrowers":26,"loans":205,"repaid":179,"migrants":0},{"r":241,"pop":770,"births":463,"exits":893,"grown":379,"second":195,"under18":84,"senior":418,"employedBorn":251,"pairs":306,"links":773,"three":165,"parents":422,"married":611,"marriages":364,"q":[0,28.63,81.29,152.83,201.43],"bins":[0,118,54,131,71,31,365],"mean":96.13,"gini":0.4546,"adultGini":0.3878,"adultMedian":110.55,"top":24.97,"owners":280,"investors":595,"borrowers":27,"loans":209,"repaid":182,"migrants":0},{"r":242,"pop":768,"births":464,"exits":896,"grown":382,"second":196,"under18":82,"senior":418,"employedBorn":250,"pairs":305,"links":767,"three":166,"parents":421,"married":609,"marriages":365,"q":[0,28.21,88.29,153.47,201.86],"bins":[0,115,57,131,68,31,366],"mean":96.54,"gini":0.4541,"adultGini":0.3888,"adultMedian":110.52,"top":24.94,"owners":279,"investors":592,"borrowers":28,"loans":211,"repaid":183,"migrants":0},{"r":243,"pop":767,"births":466,"exits":899,"grown":385,"second":198,"under18":81,"senior":416,"employedBorn":249,"pairs":305,"links":765,"three":165,"parents":420,"married":609,"marriages":366,"q":[0,28.63,88.72,155,202.19],"bins":[0,117,57,125,72,29,367],"mean":97.01,"gini":0.4544,"adultGini":0.39,"adultMedian":111.08,"top":24.9,"owners":277,"investors":590,"borrowers":25,"loans":211,"repaid":186,"migrants":0},{"r":244,"pop":762,"births":466,"exits":904,"grown":388,"second":198,"under18":78,"senior":412,"employedBorn":257,"pairs":303,"links":757,"three":163,"parents":416,"married":605,"marriages":367,"q":[0,28.88,89.55,156.79,202.15],"bins":[0,115,59,124,68,29,367],"mean":97.62,"gini":0.4543,"adultGini":0.3921,"adultMedian":111.05,"top":25.05,"owners":273,"investors":588,"borrowers":25,"loans":211,"repaid":186,"migrants":0},{"r":245,"pop":760,"births":469,"exits":909,"grown":388,"second":201,"under18":81,"senior":410,"employedBorn":254,"pairs":301,"links":757,"three":166,"parents":419,"married":601,"marriages":367,"q":[0,28.85,89.91,160.15,203.23],"bins":[0,118,59,119,72,27,365],"mean":98.27,"gini":0.4571,"adultGini":0.3923,"adultMedian":113.88,"top":24.97,"owners":271,"investors":584,"borrowers":25,"loans":211,"repaid":186,"migrants":0},{"r":246,"pop":760,"births":471,"exits":911,"grown":390,"second":203,"under18":81,"senior":409,"employedBorn":254,"pairs":301,"links":761,"three":168,"parents":421,"married":601,"marriages":367,"q":[0,28.85,88.89,159.04,202.98],"bins":[0,118,59,122,69,28,364],"mean":98.07,"gini":0.4568,"adultGini":0.392,"adultMedian":111.79,"top":24.87,"owners":269,"investors":585,"borrowers":25,"loans":211,"repaid":186,"migrants":0},{"r":247,"pop":758,"births":473,"exits":915,"grown":392,"second":205,"under18":81,"senior":407,"employedBorn":253,"pairs":298,"links":761,"three":167,"parents":419,"married":595,"marriages":367,"q":[0,28.37,88.54,160.52,204.01],"bins":[0,119,57,124,69,27,362],"mean":98.42,"gini":0.4589,"adultGini":0.3942,"adultMedian":113.88,"top":25.08,"owners":270,"investors":583,"borrowers":27,"loans":215,"repaid":188,"migrants":0},{"r":248,"pop":754,"births":474,"exits":920,"grown":394,"second":206,"under18":80,"senior":406,"employedBorn":249,"pairs":295,"links":756,"three":166,"parents":415,"married":589,"marriages":367,"q":[0,28.46,90.05,161.78,204.92],"bins":[0,120,55,117,74,26,362],"mean":99.08,"gini":0.4585,"adultGini":0.3943,"adultMedian":114.05,"top":25.09,"owners":269,"investors":579,"borrowers":26,"loans":215,"repaid":189,"migrants":0},{"r":249,"pop":753,"births":476,"exits":923,"grown":395,"second":208,"under18":81,"senior":405,"employedBorn":247,"pairs":296,"links":757,"three":167,"parents":417,"married":591,"marriages":368,"q":[0,28.28,87.28,161.8,204.69],"bins":[0,120,59,113,76,25,360],"mean":98.95,"gini":0.4604,"adultGini":0.3954,"adultMedian":114.12,"top":25.23,"owners":268,"investors":577,"borrowers":26,"loans":215,"repaid":189,"migrants":0},{"r":250,"pop":746,"births":476,"exits":930,"grown":395,"second":208,"under18":81,"senior":399,"employedBorn":246,"pairs":291,"links":744,"three":165,"parents":410,"married":581,"marriages":368,"q":[0,27.83,91.44,160.81,202.99],"bins":[0,119,60,117,64,26,360],"mean":98.68,"gini":0.4592,"adultGini":0.3933,"adultMedian":114.36,"top":25.03,"owners":265,"investors":570,"borrowers":29,"loans":218,"repaid":189,"migrants":0},{"r":251,"pop":745,"births":477,"exits":932,"grown":397,"second":209,"under18":80,"senior":401,"employedBorn":244,"pairs":292,"links":743,"three":162,"parents":408,"married":583,"marriages":369,"q":[0,27.65,91.23,160.41,202.64],"bins":[0,119,60,118,63,25,360],"mean":98.72,"gini":0.4601,"adultGini":0.3952,"adultMedian":114.24,"top":25.21,"owners":265,"investors":569,"borrowers":29,"loans":219,"repaid":190,"migrants":0},{"r":252,"pop":742,"births":477,"exits":935,"grown":398,"second":209,"under18":79,"senior":399,"employedBorn":243,"pairs":291,"links":743,"three":162,"parents":408,"married":581,"marriages":369,"q":[0,27.93,90.04,160.54,202.79],"bins":[0,118,56,120,66,25,357],"mean":98.7,"gini":0.4602,"adultGini":0.3959,"adultMedian":114.34,"top":25.38,"owners":262,"investors":567,"borrowers":28,"loans":219,"repaid":191,"migrants":0},{"r":253,"pop":739,"births":478,"exits":939,"grown":399,"second":210,"under18":79,"senior":400,"employedBorn":238,"pairs":290,"links":742,"three":162,"parents":406,"married":579,"marriages":370,"q":[0,27.28,90.74,160.15,202.24],"bins":[0,120,56,115,67,27,354],"mean":98.14,"gini":0.4589,"adultGini":0.3941,"adultMedian":112.9,"top":24.98,"owners":260,"investors":563,"borrowers":27,"loans":220,"repaid":193,"migrants":0},{"r":254,"pop":731,"births":478,"exits":947,"grown":399,"second":210,"under18":79,"senior":393,"employedBorn":239,"pairs":285,"links":734,"three":160,"parents":402,"married":569,"marriages":370,"q":[0,26.75,90.74,160.89,202.49],"bins":[0,118,57,116,64,26,350],"mean":98.69,"gini":0.4612,"adultGini":0.3959,"adultMedian":113.73,"top":25.37,"owners":255,"investors":558,"borrowers":26,"loans":220,"repaid":194,"migrants":0},{"r":255,"pop":729,"births":479,"exits":950,"grown":399,"second":211,"under18":80,"senior":392,"employedBorn":240,"pairs":285,"links":732,"three":161,"parents":402,"married":569,"marriages":370,"q":[0,27.04,89.08,162.17,203.07],"bins":[0,119,56,114,67,23,350],"mean":99.12,"gini":0.4619,"adultGini":0.3955,"adultMedian":114.39,"top":25.17,"owners":253,"investors":555,"borrowers":26,"loans":220,"repaid":194,"migrants":0},{"r":256,"pop":728,"births":479,"exits":951,"grown":403,"second":211,"under18":76,"senior":393,"employedBorn":241,"pairs":285,"links":730,"three":161,"parents":401,"married":569,"marriages":371,"q":[0,27.23,89.18,161.78,202.84],"bins":[0,115,58,116,65,25,349],"mean":99.26,"gini":0.4603,"adultGini":0.3974,"adultMedian":113.55,"top":25.14,"owners":257,"investors":555,"borrowers":31,"loans":225,"repaid":194,"migrants":0},{"r":257,"pop":723,"births":480,"exits":957,"grown":406,"second":212,"under18":74,"senior":390,"employedBorn":238,"pairs":283,"links":726,"three":161,"parents":400,"married":565,"marriages":371,"q":[0,26.79,89.53,162.36,203.36],"bins":[0,112,60,114,64,28,345],"mean":99.08,"gini":0.4585,"adultGini":0.3968,"adultMedian":113.52,"top":24.99,"owners":253,"investors":549,"borrowers":30,"loans":226,"repaid":196,"migrants":0},{"r":258,"pop":721,"births":481,"exits":960,"grown":406,"second":213,"under18":75,"senior":392,"employedBorn":236,"pairs":284,"links":724,"three":160,"parents":398,"married":567,"marriages":373,"q":[0,27.04,89.99,162.47,203.5],"bins":[0,113,59,114,63,26,346],"mean":99.25,"gini":0.4583,"adultGini":0.3954,"adultMedian":114.51,"top":25.02,"owners":255,"investors":548,"borrowers":34,"loans":230,"repaid":196,"migrants":0},{"r":259,"pop":718,"births":481,"exits":963,"grown":408,"second":213,"under18":73,"senior":390,"employedBorn":237,"pairs":283,"links":720,"three":157,"parents":396,"married":565,"marriages":373,"q":[0,27.23,88.24,162.89,203.01],"bins":[0,112,59,115,63,24,345],"mean":99.48,"gini":0.4588,"adultGini":0.3975,"adultMedian":114.34,"top":24.87,"owners":254,"investors":546,"borrowers":31,"loans":230,"repaid":199,"migrants":0},{"r":260,"pop":717,"births":483,"exits":966,"grown":413,"second":215,"under18":70,"senior":390,"employedBorn":236,"pairs":281,"links":720,"three":161,"parents":398,"married":561,"marriages":373,"q":[1.3,26.97,87.86,159.58,200.62],"bins":[0,113,60,114,61,24,345],"mean":98.2,"gini":0.4592,"adultGini":0.4007,"adultMedian":112.26,"top":24.93,"owners":255,"investors":548,"borrowers":32,"loans":231,"repaid":199,"migrants":0},{"r":261,"pop":713,"births":483,"exits":970,"grown":413,"second":215,"under18":70,"senior":389,"employedBorn":235,"pairs":279,"links":713,"three":161,"parents":395,"married":557,"marriages":373,"q":[1,27.21,90.55,161.55,201.07],"bins":[0,111,59,116,59,24,344],"mean":98.77,"gini":0.4581,"adultGini":0.3991,"adultMedian":113.41,"top":25,"owners":252,"investors":547,"borrowers":31,"loans":231,"repaid":200,"migrants":0},{"r":262,"pop":709,"births":484,"exits":975,"grown":414,"second":216,"under18":70,"senior":384,"employedBorn":235,"pairs":279,"links":709,"three":160,"parents":392,"married":557,"marriages":375,"q":[0.68,26.88,90.42,163.08,201.64],"bins":[0,110,62,112,61,21,343],"mean":99.15,"gini":0.4593,"adultGini":0.4001,"adultMedian":113.33,"top":24.89,"owners":249,"investors":545,"borrowers":28,"loans":231,"repaid":203,"migrants":0},{"r":263,"pop":706,"births":484,"exits":978,"grown":415,"second":216,"under18":69,"senior":383,"employedBorn":234,"pairs":280,"links":707,"three":159,"parents":391,"married":559,"marriages":376,"q":[1.47,26.97,89.2,163.73,202.45],"bins":[0,107,63,113,62,21,340],"mean":99.27,"gini":0.4594,"adultGini":0.4008,"adultMedian":112.37,"top":25,"owners":250,"investors":545,"borrowers":28,"loans":231,"repaid":203,"migrants":0},{"r":264,"pop":703,"births":484,"exits":981,"grown":419,"second":216,"under18":65,"senior":383,"employedBorn":233,"pairs":277,"links":702,"three":159,"parents":388,"married":553,"marriages":376,"q":[2.05,27.35,94.06,164.52,202.87],"bins":[0,108,61,109,62,22,341],"mean":99.99,"gini":0.4573,"adultGini":0.402,"adultMedian":112.02,"top":24.95,"owners":249,"investors":545,"borrowers":28,"loans":231,"repaid":203,"migrants":0},{"r":265,"pop":697,"births":484,"exits":987,"grown":419,"second":216,"under18":65,"senior":381,"employedBorn":230,"pairs":274,"links":696,"three":156,"parents":385,"married":547,"marriages":376,"q":[2.03,27.06,92.48,166.42,204.6],"bins":[0,106,61,108,62,22,338],"mean":100.62,"gini":0.4586,"adultGini":0.4029,"adultMedian":112.78,"top":24.88,"owners":246,"investors":540,"borrowers":30,"loans":233,"repaid":203,"migrants":0},{"r":266,"pop":695,"births":485,"exits":990,"grown":419,"second":217,"under18":66,"senior":380,"employedBorn":229,"pairs":275,"links":694,"three":155,"parents":385,"married":549,"marriages":377,"q":[1.76,26.93,90.58,167.24,206.66],"bins":[0,106,60,112,60,21,336],"mean":100.66,"gini":0.4588,"adultGini":0.402,"adultMedian":113.13,"top":24.86,"owners":247,"investors":537,"borrowers":33,"loans":236,"repaid":203,"migrants":0},{"r":267,"pop":693,"births":486,"exits":993,"grown":419,"second":218,"under18":67,"senior":380,"employedBorn":226,"pairs":274,"links":688,"three":152,"parents":382,"married":547,"marriages":378,"q":[1.58,26.67,94.41,167.17,204.99],"bins":[0,108,57,110,60,20,338],"mean":100.89,"gini":0.4572,"adultGini":0.3991,"adultMedian":114.67,"top":24.79,"owners":245,"investors":535,"borrowers":33,"loans":237,"repaid":204,"migrants":0},{"r":268,"pop":686,"births":486,"exits":1000,"grown":422,"second":218,"under18":64,"senior":374,"employedBorn":225,"pairs":270,"links":682,"three":150,"parents":378,"married":539,"marriages":379,"q":[1.88,26.86,93.53,168.33,211.35],"bins":[0,106,60,107,62,16,335],"mean":101.62,"gini":0.4611,"adultGini":0.4057,"adultMedian":113.39,"top":25.12,"owners":242,"investors":529,"borrowers":27,"loans":237,"repaid":210,"migrants":0},{"r":269,"pop":684,"births":486,"exits":1002,"grown":425,"second":218,"under18":61,"senior":376,"employedBorn":225,"pairs":269,"links":680,"three":148,"parents":377,"married":537,"marriages":379,"q":[2.28,27.38,93.19,168.53,211.04],"bins":[0,102,60,110,62,17,333],"mean":101.94,"gini":0.4611,"adultGini":0.4084,"adultMedian":112.99,"top":25.28,"owners":240,"investors":528,"borrowers":26,"loans":237,"repaid":211,"migrants":0},{"r":270,"pop":680,"births":487,"exits":1007,"grown":427,"second":219,"under18":60,"senior":377,"employedBorn":222,"pairs":269,"links":678,"three":144,"parents":375,"married":537,"marriages":380,"q":[2.24,26.59,90.65,169.79,209.57],"bins":[0,101,61,110,61,15,332],"mean":101.89,"gini":0.4611,"adultGini":0.4089,"adultMedian":114.04,"top":25.04,"owners":239,"investors":524,"borrowers":24,"loans":238,"repaid":214,"migrants":0},{"r":271,"pop":678,"births":488,"exits":1010,"grown":429,"second":220,"under18":59,"senior":375,"employedBorn":221,"pairs":266,"links":676,"three":146,"parents":375,"married":531,"marriages":380,"q":[2.24,26.59,94.28,170.33,209.83],"bins":[0,100,64,107,58,16,333],"mean":102.29,"gini":0.4607,"adultGini":0.4093,"adultMedian":113.47,"top":25.07,"owners":240,"investors":523,"borrowers":25,"loans":239,"repaid":214,"migrants":0},{"r":272,"pop":674,"births":489,"exits":1015,"grown":430,"second":221,"under18":59,"senior":375,"employedBorn":216,"pairs":265,"links":676,"three":146,"parents":374,"married":529,"marriages":381,"q":[2.2,26.14,89.52,169.94,208.41],"bins":[0,100,63,106,58,19,328],"mean":101.59,"gini":0.4602,"adultGini":0.4084,"adultMedian":111.64,"top":25.07,"owners":237,"investors":520,"borrowers":24,"loans":239,"repaid":215,"migrants":0},{"r":273,"pop":675,"births":490,"exits":1015,"grown":431,"second":222,"under18":59,"senior":376,"employedBorn":217,"pairs":265,"links":678,"three":146,"parents":374,"married":529,"marriages":381,"q":[2.15,26.63,88.41,169.69,208.32],"bins":[0,100,61,109,59,18,328],"mean":101.36,"gini":0.4601,"adultGini":0.4084,"adultMedian":111.03,"top":25.05,"owners":237,"investors":522,"borrowers":24,"loans":239,"repaid":215,"migrants":0},{"r":274,"pop":672,"births":491,"exits":1019,"grown":432,"second":223,"under18":59,"senior":378,"employedBorn":216,"pairs":265,"links":673,"three":145,"parents":372,"married":529,"marriages":383,"q":[2,26.96,89.91,171.49,210.06],"bins":[0,101,62,107,58,17,327],"mean":101.84,"gini":0.4597,"adultGini":0.4077,"adultMedian":111.77,"top":25,"owners":236,"investors":518,"borrowers":24,"loans":239,"repaid":215,"migrants":0},{"r":275,"pop":666,"births":491,"exits":1025,"grown":433,"second":223,"under18":58,"senior":373,"employedBorn":215,"pairs":264,"links":667,"three":141,"parents":368,"married":527,"marriages":384,"q":[1.99,26.69,85.53,173.01,213.4],"bins":[0,99,63,107,56,17,324],"mean":102.75,"gini":0.4619,"adultGini":0.4106,"adultMedian":112.57,"top":25.09,"owners":233,"investors":513,"borrowers":24,"loans":239,"repaid":215,"migrants":0},{"r":276,"pop":664,"births":494,"exits":1030,"grown":435,"second":226,"under18":59,"senior":368,"employedBorn":216,"pairs":265,"links":670,"three":140,"parents":368,"married":529,"marriages":386,"q":[1.7,25.49,79.01,173.3,212.88],"bins":[0,99,65,108,55,17,320],"mean":102.07,"gini":0.4635,"adultGini":0.4111,"adultMedian":112.31,"top":25.13,"owners":230,"investors":510,"borrowers":21,"loans":239,"repaid":218,"migrants":0},{"r":277,"pop":658,"births":494,"exits":1036,"grown":436,"second":226,"under18":58,"senior":362,"employedBorn":217,"pairs":262,"links":665,"three":139,"parents":365,"married":523,"marriages":386,"q":[1.81,25.73,79.41,173.4,214.14],"bins":[0,99,63,108,54,16,318],"mean":102.48,"gini":0.4639,"adultGini":0.4121,"adultMedian":112.21,"top":25.07,"owners":225,"investors":507,"borrowers":21,"loans":239,"repaid":218,"migrants":0},{"r":278,"pop":656,"births":495,"exits":1039,"grown":438,"second":227,"under18":57,"senior":365,"employedBorn":215,"pairs":261,"links":664,"three":139,"parents":363,"married":521,"marriages":386,"q":[1.7,26.13,76.99,173.76,214.05],"bins":[0,99,63,107,54,17,316],"mean":102.69,"gini":0.4652,"adultGini":0.4143,"adultMedian":111.92,"top":25.26,"owners":226,"investors":504,"borrowers":24,"loans":243,"repaid":219,"migrants":0},{"r":279,"pop":655,"births":496,"exits":1041,"grown":439,"second":228,"under18":57,"senior":363,"employedBorn":215,"pairs":259,"links":662,"three":141,"parents":363,"married":517,"marriages":386,"q":[1.7,25.67,82.43,173.95,214.26],"bins":[0,100,62,102,55,20,316],"mean":103.01,"gini":0.464,"adultGini":0.4129,"adultMedian":112.34,"top":25.22,"owners":225,"investors":503,"borrowers":24,"loans":243,"repaid":219,"migrants":0},{"r":280,"pop":650,"births":496,"exits":1046,"grown":441,"second":228,"under18":55,"senior":360,"employedBorn":213,"pairs":259,"links":654,"three":138,"parents":358,"married":517,"marriages":388,"q":[1.77,25.37,86.07,175.48,216.8],"bins":[0,99,60,102,55,20,314],"mean":104.06,"gini":0.4655,"adultGini":0.4161,"adultMedian":113.42,"top":25.17,"owners":223,"investors":498,"borrowers":23,"loans":244,"repaid":221,"migrants":0},{"r":281,"pop":650,"births":498,"exits":1048,"grown":442,"second":230,"under18":56,"senior":358,"employedBorn":213,"pairs":258,"links":654,"three":140,"parents":360,"married":515,"marriages":388,"q":[1.75,25.64,87.24,175.11,216.49],"bins":[0,98,64,100,54,20,314],"mean":103.87,"gini":0.4659,"adultGini":0.4155,"adultMedian":113.53,"top":25.15,"owners":225,"investors":496,"borrowers":24,"loans":246,"repaid":222,"migrants":0},{"r":282,"pop":646,"births":499,"exits":1053,"grown":443,"second":231,"under18":56,"senior":357,"employedBorn":212,"pairs":255,"links":648,"three":139,"parents":356,"married":509,"marriages":388,"q":[2.02,25.35,95.37,176.53,217.18],"bins":[0,96,63,101,52,17,317],"mean":104.71,"gini":0.4642,"adultGini":0.4133,"adultMedian":115.58,"top":25.11,"owners":226,"investors":491,"borrowers":25,"loans":247,"repaid":222,"migrants":0},{"r":283,"pop":643,"births":499,"exits":1056,"grown":446,"second":231,"under18":53,"senior":360,"employedBorn":209,"pairs":255,"links":644,"three":138,"parents":354,"married":509,"marriages":389,"q":[3.1,26.11,95.62,177.34,217.76],"bins":[0,95,61,102,53,15,317],"mean":105.16,"gini":0.4633,"adultGini":0.4151,"adultMedian":115.77,"top":25.16,"owners":225,"investors":490,"borrowers":23,"loans":248,"repaid":225,"migrants":0},{"r":284,"pop":641,"births":501,"exits":1060,"grown":447,"second":233,"under18":54,"senior":359,"employedBorn":208,"pairs":254,"links":642,"three":138,"parents":353,"married":507,"marriages":389,"q":[2.21,25.57,94.86,177.82,217.67],"bins":[0,94,63,102,52,15,315],"mean":105.19,"gini":0.4642,"adultGini":0.4149,"adultMedian":115.78,"top":25.19,"owners":222,"investors":489,"borrowers":23,"loans":248,"repaid":225,"migrants":0},{"r":285,"pop":637,"births":502,"exits":1065,"grown":449,"second":234,"under18":53,"senior":357,"employedBorn":207,"pairs":251,"links":634,"three":134,"parents":348,"married":501,"marriages":389,"q":[1.87,25.73,97.76,178.23,219.17],"bins":[0,93,63,102,49,15,315],"mean":106.1,"gini":0.4628,"adultGini":0.4141,"adultMedian":119.28,"top":24.87,"owners":219,"investors":484,"borrowers":21,"loans":248,"repaid":227,"migrants":0},{"r":286,"pop":635,"births":502,"exits":1067,"grown":449,"second":234,"under18":53,"senior":355,"employedBorn":208,"pairs":251,"links":630,"three":133,"parents":346,"married":501,"marriages":390,"q":[1.88,26.17,98.24,178.84,219.17],"bins":[0,91,62,104,48,15,315],"mean":106.4,"gini":0.4617,"adultGini":0.4127,"adultMedian":120.18,"top":24.85,"owners":219,"investors":483,"borrowers":20,"loans":249,"repaid":229,"migrants":0},{"r":287,"pop":633,"births":503,"exits":1070,"grown":450,"second":235,"under18":53,"senior":354,"employedBorn":207,"pairs":250,"links":627,"three":134,"parents":345,"married":499,"marriages":391,"q":[1.8,26.51,99.44,179.7,220.81],"bins":[0,90,65,99,49,14,316],"mean":107.23,"gini":0.4617,"adultGini":0.4125,"adultMedian":122.22,"top":24.92,"owners":217,"investors":480,"borrowers":19,"loans":249,"repaid":230,"migrants":0},{"r":288,"pop":626,"births":503,"exits":1077,"grown":450,"second":235,"under18":53,"senior":348,"employedBorn":207,"pairs":250,"links":622,"three":132,"parents":342,"married":499,"marriages":392,"q":[1.72,26.32,98.65,180.83,221.39],"bins":[0,89,64,97,53,13,310],"mean":107.61,"gini":0.4648,"adultGini":0.4153,"adultMedian":122.24,"top":25.04,"owners":214,"investors":473,"borrowers":17,"loans":249,"repaid":232,"migrants":0},{"r":289,"pop":623,"births":504,"exits":1081,"grown":450,"second":236,"under18":54,"senior":346,"employedBorn":206,"pairs":248,"links":616,"three":134,"parents":340,"married":495,"marriages":393,"q":[1.7,25.38,99.58,180.87,221.74],"bins":[0,89,65,96,49,13,311],"mean":108,"gini":0.4642,"adultGini":0.4134,"adultMedian":125.92,"top":25.05,"owners":213,"investors":469,"borrowers":18,"loans":251,"repaid":233,"migrants":0},{"r":290,"pop":620,"births":504,"exits":1084,"grown":451,"second":236,"under18":53,"senior":343,"employedBorn":208,"pairs":248,"links":614,"three":134,"parents":339,"married":495,"marriages":394,"q":[1.98,25.3,98.16,179.73,222.04],"bins":[0,89,65,93,52,15,306],"mean":107.36,"gini":0.4652,"adultGini":0.4152,"adultMedian":123.6,"top":24.93,"owners":212,"investors":469,"borrowers":19,"loans":252,"repaid":233,"migrants":0},{"r":291,"pop":616,"births":504,"exits":1088,"grown":452,"second":236,"under18":52,"senior":340,"employedBorn":208,"pairs":246,"links":610,"three":134,"parents":337,"married":491,"marriages":395,"q":[2.5,25.63,98.66,179.76,221.95],"bins":[0,88,66,90,51,16,305],"mean":107.71,"gini":0.4648,"adultGini":0.4154,"adultMedian":119.36,"top":25.06,"owners":212,"investors":466,"borrowers":20,"loans":254,"repaid":234,"migrants":0},{"r":292,"pop":611,"births":504,"exits":1093,"grown":453,"second":236,"under18":51,"senior":343,"employedBorn":202,"pairs":245,"links":601,"three":128,"parents":332,"married":489,"marriages":395,"q":[3.16,25.49,98.75,182.25,221.94],"bins":[0,86,65,92,51,13,304],"mean":108.84,"gini":0.4648,"adultGini":0.4161,"adultMedian":126.79,"top":25.22,"owners":210,"investors":462,"borrowers":19,"loans":254,"repaid":235,"migrants":0},{"r":293,"pop":609,"births":505,"exits":1096,"grown":453,"second":237,"under18":52,"senior":343,"employedBorn":200,"pairs":244,"links":599,"three":129,"parents":332,"married":487,"marriages":395,"q":[2.77,25.22,99.31,183.25,223.16],"bins":[0,87,62,93,51,12,304],"mean":109.27,"gini":0.4639,"adultGini":0.4139,"adultMedian":127.46,"top":24.85,"owners":209,"investors":461,"borrowers":17,"loans":255,"repaid":238,"migrants":0},{"r":294,"pop":605,"births":505,"exits":1100,"grown":453,"second":237,"under18":52,"senior":341,"employedBorn":200,"pairs":243,"links":595,"three":129,"parents":330,"married":485,"marriages":398,"q":[2.86,25.32,101.64,186.53,224.63],"bins":[0,86,63,88,52,11,305],"mean":110.57,"gini":0.4635,"adultGini":0.4131,"adultMedian":127.91,"top":24.99,"owners":208,"investors":458,"borrowers":17,"loans":256,"repaid":239,"migrants":0},{"r":295,"pop":603,"births":505,"exits":1102,"grown":456,"second":237,"under18":49,"senior":339,"employedBorn":201,"pairs":243,"links":593,"three":129,"parents":329,"married":485,"marriages":399,"q":[3.53,25.91,100.19,186.33,224.55],"bins":[0,85,64,85,52,14,303],"mean":110.64,"gini":0.4617,"adultGini":0.4141,"adultMedian":126.5,"top":24.92,"owners":209,"investors":458,"borrowers":18,"loans":257,"repaid":239,"migrants":0},{"r":296,"pop":597,"births":506,"exits":1109,"grown":456,"second":238,"under18":50,"senior":334,"employedBorn":200,"pairs":242,"links":580,"three":125,"parents":324,"married":483,"marriages":401,"q":[3.88,25.72,103.45,186.59,224.85],"bins":[0,82,65,86,49,12,303],"mean":111.76,"gini":0.4608,"adultGini":0.4115,"adultMedian":131.35,"top":24.63,"owners":206,"investors":452,"borrowers":18,"loans":257,"repaid":239,"migrants":0},{"r":297,"pop":595,"births":507,"exits":1112,"grown":456,"second":239,"under18":51,"senior":337,"employedBorn":197,"pairs":240,"links":576,"three":123,"parents":321,"married":479,"marriages":401,"q":[3.59,25.74,105.37,187.44,225.3],"bins":[0,83,60,90,45,12,305],"mean":112.36,"gini":0.4592,"adultGini":0.4085,"adultMedian":134.43,"top":24.58,"owners":204,"investors":449,"borrowers":17,"loans":257,"repaid":240,"migrants":0},{"r":298,"pop":590,"births":508,"exits":1118,"grown":458,"second":240,"under18":50,"senior":333,"employedBorn":196,"pairs":237,"links":567,"three":120,"parents":316,"married":473,"marriages":401,"q":[2.99,25.92,107.43,189.57,225.87],"bins":[0,82,62,87,44,12,303],"mean":113.56,"gini":0.4593,"adultGini":0.4092,"adultMedian":136.42,"top":24.42,"owners":203,"investors":446,"borrowers":19,"loans":259,"repaid":240,"migrants":0},{"r":299,"pop":588,"births":509,"exits":1121,"grown":461,"second":241,"under18":48,"senior":334,"employedBorn":194,"pairs":238,"links":567,"three":121,"parents":317,"married":475,"marriages":403,"q":[3.1,25.39,107.97,189.43,226.26],"bins":[0,83,63,85,45,11,301],"mean":113.38,"gini":0.4601,"adultGini":0.4121,"adultMedian":135.26,"top":24.51,"owners":203,"investors":443,"borrowers":20,"loans":261,"repaid":241,"migrants":0},{"r":300,"pop":588,"births":509,"exits":1121,"grown":461,"second":241,"under18":48,"senior":334,"employedBorn":194,"pairs":238,"links":567,"three":121,"parents":317,"married":475,"marriages":403,"q":[3.1,25.09,107.16,188.23,225.41],"bins":[0,83,64,86,43,13,299],"mean":112.7,"gini":0.4602,"adultGini":0.4122,"adultMedian":134.77,"top":24.53,"owners":203,"investors":446,"borrowers":20,"loans":261,"repaid":241,"migrants":0}]}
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
  function create({get,dialogue,trial,modal,attr,link,primary,secondary,buttons,I,face,avatar,changes,escapeHtml:esc,render,showPerson}){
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
      if(trial?.()===o.r&&o.raw.first)return '<div class="afterActions">'+primary('demoNext','看看后来 · 第 '+Firsts.spec[o.raw.first.key][5]+' 回合')+secondary('afterContinue','自己安排')+link('demo','重选一次',o.r,'afterRest')+'</div>';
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
      modal(esc(o.title),'<article class="afterScene"><div class="afterWhen"><span>第 '+o.r+' 回合 · 第 '+o.part+' 站</span><span>'+I('check',14)+'这一刻已记下</span></div><p class="afterChoice">你决定'+esc(o.choice)+'</p>'+faces(o)+(o.raw.first?'<p class="saidOut">我说「'+esc(o.raw.first.say)+'」</p>':'')+
        '<div class="afterPassage">'+(o.main?'<p>'+esc(o.main)+'</p>':'')+(o.reply?'<p class="afterReply">'+esc(o.reply)+'</p>':'')+'</div>'+(dialogue?.consequence(o.raw)||'')+signals(o)+effect(o)+
        '<p class="afterForward">'+I('pen',16)+'<span>'+esc(hint(o))+'</span></p>'+goButtons(o)+detail(o)+
        '<div class="afterFoot"><span>阅读节奏</span>'+controls()+'</div></article>');
      const dialog=doc()?.getElementById('sheet');
      dialog?.classList.add('afterDialog');
      return true;
    }
    function brief(o){
      return '<article class="afterBrief" aria-label="刚刚发生的事"><div class="afterBriefTop"><span>'+I('book',16)+'刚刚这一幕</span><button '+attr('afterRead')+' aria-label="完整阅读'+esc(o.title)+'">'+I('right',16)+'</button></div><h3>'+esc(o.choice||o.title)+'</h3>'+
        '<p>'+esc(o.main||o.reply)+'</p>'+(o.reply&&o.main?'<p class="afterReply">'+esc(o.reply)+'</p>':'')+(dialogue?.consequence(o.raw)||'')+signals(o)+effect(o)+
        (o.hint?'<p class="afterForward">'+I('pen',15)+'<span>'+esc(o.hint)+'</span></p>':'')+
        '<div class="afterBriefLinks">'+(o.actors[0]?link('afterPerson',I('people',16)+'看看'+esc(o.actors[0].name),o.actors[0].id):link('entry','翻开这一页',o.key))+link('afterRead','读完整回应')+'</div></article>';
    }
    function guide(){
      const g=get(),last=latest(),first=g.round===1&&!g.pending?.length;
      const fresh=g.round<=11||[100,110,200].includes(g.round);
      let title=first?'从一次回应开始':g.done?'三百回合，留下一镇灯火':g.required?'等你决定':'阅读指引';
      let line=first?'读完眼前这件事，选一个你想做的回应。接下来会看到结果，以及这次选择留下的变化。':g.round<=10?'家人会回应你的靠近、等待与好奇。每一幕之后，都能读到他们做了什么。':g.round<100?'留意熟人的来信。你可以读书、学手艺、找朋友，也可以让日常略过，等新的故事发生。':g.round===100?'成年了，手头的积蓄有了新的去处。家里的事和钱庄事务，每轮各能安排一次。':g.round===110?'相遇以后，日常的散步和谈话也会改变关系。在「家里的事」里可以继续这段相识。':g.round>=200?'年轻人有了自己的安排。你仍可以回访老友，翻看家谱，或继续手里的小事。':'认识的人会继续自己的生活。看见他们的近况后，可以回访，也可以沿着一段故事继续。';
      return '<section class="afterGuide" aria-label="当前玩法指引"><div class="afterGuideTop"><button '+attr('afterHelp')+'>'+I(first?'leaf':'book',17)+'<span>'+title+'</span>'+I('info',15)+'</button>'+controls()+'</div>'+(first?link('demo','试读五幕 · 心里那句话 '+I('right',14),11,'link tryFirsts'):'')+(first||fresh&&g.round>10?'<p>'+line+'</p>':'')+'</section>'+(!first&&last?(mode==='scene'&&(last.mode!=='practice'||last.badge)?'<details class="afterFold"><summary>刚才 · '+esc(last.choice)+'　查看回应</summary>'+brief(last)+'</details>':brief(last)):'');
    }
    function help(){
      const g=get();
      modal('按自己的节奏过这一生','<div class="afterHelp"><div class="afterHelpLead">每次回应，都会留下下一次相见的缘由。</div><ol><li><b>先看眼前的人和事</b><p>选项写的是你现在愿意做什么。可以点人物看看对方的工作、家人和经历，再作打算。</p></li><li><b>做完，停下来看看</b><p>结果页会说清当时发生了什么、关系和指标怎样改变，以及有没有下一条线索。</p></li><li><b>累了，让日常自己过去</b><p>「日常略过，去下一幕」会帮你处理普通日常，在需要亲自参与的故事前停下。想自由探索，就选「自己安排」。</p></li><li><b>回访一个具体的人</b><p>记得来信里的人和地方。你的帮忙、拒绝和约定会留在人物经历里，后来的故事会带着这些往事。</p></li></ol><div class="afterFoot"><span>选择阅读节奏</span>'+controls()+'</div><p class="afterModeHint">逐幕读会展开故事回应。简洁读把结果直接留在主栏，点「读完整回应」随时展开。</p>'+(g.round>=100?'<p class="afterHelpFinance">成年后还能安排家事和钱庄往来。看清积蓄、持仓和借据，再决定把时间和钱留给谁。</p>':'')+buttons(primary('afterContinue','回到这一刻'))+'</div>');
    }
    function display(h){
      remembered=h||null;
      const o=outcome(h);if(!o)return false;
      // 普通练习留在主栏，重要的人与故事由逐幕阅读展开。
      if((mode==='scene'||trial?.()&&o.raw.first)&&(o.mode!=='practice'||o.important||o.badge)){render?.(false);return show(o)}
      render?.(false);
      const card=doc()?.querySelector('.afterBrief');
      card?.scrollIntoView({block:'nearest',behavior:'auto'});
      return false;
    }
    function setMode(value){
      mode=validMode(value);try{if(!trial?.())localStorage.setItem(preference,mode)}catch{}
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
/* 六类中文字符 TF-IDF 逻辑回归。训练和复核见 tests/intent.cjs。 */
(()=>{
'use strict';
const labels=Object.freeze(["explain","repair","question","help","refuse","other"]),vocab=["1:一","1:三","1:上","1:下","1:不","1:业","1:东","1:个","1:为","1:举","1:么","1:之","1:也","1:书","1:买","1:乱","1:了","1:事","1:于","1:云","1:五","1:些","1:人","1:什","1:今","1:从","1:他","1:代","1:以","1:们","1:件","1:价","1:任","1:会","1:但","1:体","1:何","1:作","1:你","1:供","1:依","1:便","1:保","1:候","1:借","1:做","1:停","1:像","1:允","1:先","1:公","1:关","1:其","1:再","1:写","1:冤","1:决","1:准","1:几","1:凭","1:出","1:分","1:则","1:刚","1:判","1:别","1:到","1:前","1:力","1:办","1:加","1:务","1:努","1:包","1:十","1:半","1:卖","1:原","1:去","1:又","1:双","1:发","1:受","1:叠","1:口","1:句","1:只","1:叫","1:可","1:吃","1:合","1:同","1:名","1:后","1:向","1:吗","1:吧","1:听","1:告","1:员","1:和","1:咳","1:哈","1:响","1:哪","1:哭","1:啊","1:喘","1:喜","1:嗯","1:嗽","1:器","1:回","1:因","1:园","1:在","1:地","1:场","1:坏","1:块","1:堂","1:声","1:处","1:备","1:外","1:大","1:天","1:太","1:头","1:套","1:好","1:委","1:子","1:字","1:存","1:学","1:守","1:安","1:完","1:定","1:实","1:害","1:家","1:对","1:小","1:就","1:屈","1:山","1:己","1:已","1:师","1:希","1:帮","1:平","1:年","1:并","1:序","1:应","1:底","1:开","1:异","1:弄","1:张","1:当","1:影","1:待","1:很","1:得","1:心","1:忙","1:快","1:忽","1:怎","1:怕","1:思","1:恋","1:您","1:情","1:想","1:意","1:愿","1:慌","1:慢","1:懂","1:戏","1:我","1:房","1:所","1:手","1:才","1:打","1:扰","1:找","1:承","1:把","1:抖","1:抱","1:担","1:拒","1:择","1:拾","1:拿","1:指","1:按","1:换","1:捣","1:据","1:掉","1:排","1:接","1:推","1:提","1:撒","1:操","1:收","1:改","1:放","1:故","1:救","1:教","1:敢","1:数","1:整","1:断","1:新","1:方","1:时","1:明","1:昨","1:是","1:晚","1:暂","1:有","1:服","1:望","1:木","1:本","1:机","1:束","1:条","1:来","1:枉","1:果","1:标","1:校","1:样","1:核","1:根","1:格","1:桌","1:棉","1:楚","1:橡","1:次","1:欢","1:歇","1:歉","1:正","1:步","1:每","1:气","1:求","1:沉","1:没","1:法","1:注","1:泪","1:浏","1:清","1:游","1:满","1:点","1:照","1:爱","1:猫","1:玩","1:现","1:理","1:甜","1:生","1:用","1:由","1:留","1:略","1:疑","1:白","1:百","1:的","1:皮","1:看","1:真","1:眼","1:着","1:知","1:矩","1:码","1:确","1:碰","1:示","1:票","1:种","1:程","1:空","1:窗","1:站","1:笑","1:笔","1:第","1:等","1:答","1:算","1:管","1:系","1:紧","1:约","1:经","1:结","1:给","1:绝","1:统","1:继","1:续","1:缓","1:罚","1:翻","1:老","1:考","1:耽","1:聊","1:股","1:能","1:脑","1:自","1:舒","1:色","1:花","1:苹","1:范","1:落","1:蓝","1:蕉","1:虑","1:补","1:被","1:西","1:要","1:见","1:规","1:览","1:觉","1:角","1:解","1:认","1:讨","1:让","1:议","1:讲","1:许","1:论","1:诉","1:词","1:诗","1:话","1:该","1:误","1:说","1:请","1:课","1:谁","1:谈","1:谎","1:负","1:责","1:起","1:身","1:转","1:过","1:还","1:这","1:进","1:连","1:迟","1:适","1:选","1:遍","1:道","1:遵","1:那","1:部","1:醒","1:释","1:里","1:重","1:钟","1:钱","1:铅","1:错","1:镇","1:门","1:问","1:闲","1:间","1:阳","1:陪","1:随","1:难","1:雀","1:需","1:静","1:面","1:页","1:顾","1:题","1:饭","1:首","1:香","1:马","1:骂","1:麻","1:默","1:齐","2:一下","2:一个","2:一只","2:一次","2:一步","2:一点","2:一遍","2:上课","2:下吗","2:不会","2:不出","2:不回","2:不想","2:不愿","2:不接","2:不是","2:不知","2:不能","2:不要","2:不该","2:不起","2:东西","2:个人","2:个办","2:个处","2:个要","2:个问","2:为什","2:么不","2:么做","2:么办","2:么只","2:也不","2:了一","2:了什","2:了头","2:了我","2:事情","2:事我","2:什么","2:今天","2:以后","2:件事","2:会做","2:会把","2:会改","2:会认","2:作业","2:做不","2:做的","2:做这","2:先听","2:先说","2:公平","2:写一","2:决定","2:准备","2:几点","2:出来","2:分钟","2:刚才","2:别人","2:别的","2:到了","2:到底","2:办法","2:十分","2:原因","2:发生","2:只看","2:可以","2:同学","2:同意","2:名字","2:后不","2:听听","2:听我","2:听清","2:听见","2:听课","2:告诉","2:和您","2:哪一","2:哪里","2:回去","2:回家","2:回来","2:回答","2:在不","2:在回","2:处理","2:处罚","2:大家","2:好的","2:对不","2:师您","2:希望","2:帮我","2:应该","2:开口","2:待着","2:得这","2:怎么","2:怎样","2:您能","2:您说","2:您这","2:想再","2:想哭","2:想把","2:想说","2:想请","2:意留","2:意补","2:愿再","2:愿意","2:我一","2:我不","2:我们","2:我会","2:我做","2:我先","2:我刚","2:我只","2:我可","2:我吗","2:我在","2:我希","2:我很","2:我怕","2:我想","2:我愿","2:我把","2:我是","2:我有","2:我来","2:我没","2:我现","2:我的","2:我看","2:我真","2:我知","2:我能","2:我觉","2:我认","2:我说","2:我转","2:我需","2:才是","2:才的","2:打断","2:把这","2:抱歉","2:担心","2:拒绝","2:接受","2:改正","2:教我","2:整理","2:明白","2:是不","2:是哪","2:是在","2:是我","2:是这","2:有一","2:有人","2:有什","2:有听","2:有点","2:有问","2:本子","2:机会","2:来了","2:样的","2:桌子","2:橡皮","2:没听","2:没有","2:清楚","2:现在","2:理由","2:留下","2:的不","2:的东","2:的事","2:的规","2:的那","2:的问","2:皮是","2:看到","2:真的","2:知道","2:确实","2:答应","2:给我","2:继续","2:罚吗","2:罚我","2:老师","2:能不","2:能先","2:能把","2:能解","2:能说","2:自己","2:蓝色","2:补上","2:要求","2:见页","2:规则","2:规定","2:觉得","2:解释","2:认真","2:讨论","2:让我","2:讲一","2:诉您","2:诉我","2:该怎","2:说了","2:说完","2:说我","2:说明","2:说的","2:说话","2:请您","2:请给","2:课堂","2:转了","2:还没","2:这个","2:这件","2:这十","2:这样","2:这次","2:这里","2:道怎","2:道歉","2:那一","2:释一","2:重新","2:错了","2:问了","2:问我","2:问清","2:问题","2:陪我","2:需要","2:页数","2:页码","3:一下吗","3:一个人","3:不回答","3:不想再","3:不想说","3:不愿再","3:不愿意","3:不接受","3:不知道","3:个办法","3:个处罚","3:个要求","3:个问题","3:为什么","3:也不想","3:了什么","3:什么不","3:什么只","3:以后不","3:件事我","3:会认真","3:刚才是","3:刚才的","3:十分钟","3:听听我","3:听我的","3:听见页","3:告诉您","3:告诉我","3:在不想","3:在回答","3:处罚吗","3:对不起","3:师您能","3:应该怎","3:得这个","3:怎么做","3:怎么办","3:您能说","3:您说的","3:意留下","3:愿意留","3:愿意补","3:我一个","3:我不会","3:我不想","3:我不愿","3:我不接","3:我不是","3:我不知","3:我不要","3:我会把","3:我会认","3:我刚才","3:我可以","3:我希望","3:我想把","3:我想请","3:我愿意","3:我是在","3:我有点","3:我没有","3:我现在","3:我真的","3:我知道","3:我觉得","3:我说完","3:我需要","3:才的事","3:是这样","3:有一只","3:有什么","3:橡皮是","3:没有听","3:没有问","3:现在不","3:的东西","3:的那一","3:的问题","3:知道怎","3:给我一","3:老师您","3:能不能","3:觉得这","3:解释一","3:让我把","3:该怎么","3:说了什","3:请给我","3:转了头","3:这个处","3:这个要","3:这个问","3:这件事","3:这十分","n:一","n:不","n:么","n:也","n:了","n:人","n:会","n:做","n:先","n:再","n:出","n:别","n:到","n:受","n:同","n:听","n:回","n:在","n:太","n:完","n:对","n:怎","n:您","n:想","n:意","n:愿","n:我","n:打","n:接","n:提","n:明","n:是","n:有","n:来","n:样","n:清","n:照","n:理","n:的","n:看","n:知","n:答","n:继","n:续","n:聊","n:能","n:要","n:见","n:解","n:认","n:话","n:该","n:说","n:课","n:谈","n:起","n:这","n:道","n:问"],idf=Array.from(atob('WrmJc0KsrGmDuWG5hqOsrFttubm5uXNtrLmRuXesibmsabm5rJysubm5ubmjcLmsuXejubmAo7mco5y5lpysgLmDhqy5kbm5uayjubmskbm5o6O5jayJo325rImsnLlko3ucuZa5ubmWo7m5ubm5uXmsuXO5rLmsrLmGrLmWlqORuYC5g6y5kbmsiYOcuYmJo5y5uay5kaOJrLmsuZaskbmjo6y5rKyJrLm5uYCWubllnFx9g6ysubkpubmseZa5nKx7uayjrLm5uaysrLmsuaOsuZa5uaOWubm5rLmskZyco5yWuWG5uWe5o7mWrLm5g7m5ubmAubm5rLmjo4m5uZGsrLmjo7l1nLm5uY25uYasubm5kXW5o7msnLm5rLlOo42RuZyGuaOsuay5ubm5ubmsrKycg6O5rLm5rLmNrLmsrLmNuZG5uay5a7msuaOsubm5rLm5kayse6ORuZa5jYmskbmGuaOcubmAiaxbjY25lrm5uZGslqORVrm5ubmso3m5lrm5kZacnLm5jbm5day5uay5ubmWubmRuYa5ubm5rLm5uY2NrKOso6OsrI2srHmWrIOWlqysnKyWrKysrI2so6yslqOjo6OcrG2snImsrKyjrKOcrKysrKyjrKyso4OWrKysnKOsrKyAnKysrKyjrKysnKysrKysrI2srJyWlqyjrKOWrJysrIaslqOsrKyjo6yjrKyNjVqsg6yjo6yjnKyjrKNznKyjlqyWo5asrKycnKyWrKOslqysrKysrKyskaysrJacrKOjrKyjo5asnKyso6yDo5GsnKysiaOjrKyso4asrJasrKyRlqysrKOsrKyjrKyjlpGsrJasrKyclpasrJasrKysrKx7iaOWo6Oso6yso6yjrKyNrJasrKycrKyjrKyslqysrKyNo6OsrKysrKyWo6ysrKysrKyso6ysrKysrKOjrKysnImcrJyjrKysrKOjrKycrKOco6ysnKyjnKysrKysrKysrKyso6yWrKysnKysrKysrImjo6ysrJaNhqyckayjrKyskZysrKOso5x5nJaWrKysrIODo6yjrKOso5acrKyslqyjrKysnIacrJyNkZY='),x=>x.charCodeAt(0)/32),bias=[-0.1474143,-0.051782,-0.1046572,-0.0068341,-0.3293065,0.6399941],scale=0.0268405525288;
const raw=atob('EPsI++v8/PQF/vP97g/3CCgK+/37/vD++hwy+/EK9fr59wv+/Pf5+/z8/fsP8P/5/f72/Qnt+f/3Bgb89fr6H//8JgX89vv6/Pj8C/sW/gb6Efv+FxQMAvX9/Pn7+fz39xYM/AgI9P/y+fT9/fQI+gYW+iD++/0H+v30Cf30+PgZ/Or99Pv9+vz7JOcR++7w8Qv9+/n8C/n2+/0U+/X6Dv749Q3/+vr0+vz8/e/z+vkbDwr2+vz8+v0M/P38GgD8FfoN/vr5/Pn/C/v9+wv5Cfz9/vYR/fbz/Q3+/f0S9gX29gcA+kX9/BL++fn4CPj+9P/7/vsO9/z6BP0LHuz9/vD9+/72/fk19///+gr9+e7++f369Ov7D/77+f399vwTHgoA/wPz/QYTC/r6/vv+/f0EAw71BfT8+v38DPj9/Pz+/v7zEgv+/hD6EP75/vb3+/36+fv+9Pv88xHy+vn8F/L8Bv41/fsM/P0X8BAY7w/89RH+/vgGIAIi5Pz9D/32AvX8Fv7+GvP6+fz67vn7CQT++/z8/f0F+wkk/hD7/fsNCv35+hwY9vD39AMT9/D3++sG+zr18/j39fnx+vv9+hn4+Pz19C4e/Eoa+fz29Oz1+vb6+foN+g8H9/fzEPb2+C3w9Cz08PgoJQntAff2+RAnChMcFyL48xL1CQX8H/Xx6+35EPTp+i/2/Ob3Ae/7/Pki+vf2/fnqAusS5PsJKif28SL09fD8+CAVHvgN+BL5C/s19fhGJBEM/hT39vb4+/r67+769EL+Dgvw7QD08/IPCBAHNxk1E+r38yL5IO8HDiUgB+ki9u389/UU8/jyFe7z9Pr7E/Xz9C/8+RAlJfT4Fi8YGRkO9/r0CSvp7PgB8vL79fcS9/Ye+foO+QohE/by+vv4+Pn68/n6/fkf+ST28/j4+w/+9xMTFi3x+yX19xP5+/n88+z1+vz69PLy+jz69/n7JPTxEvX2I/IU9g368zgUBhD06iwA8vv49RH68RPw+xYn9gz4Cvr9+ej3Hh/u+PEA/Pr87/b1D/v4J/IG+Q/3+AHpDQcy+fv77T869iEI+/bzL/T2+/sg8fch9vv35xEU+fTv8uv8+hMh5xgS8QEO5vzz+vcLAhT6/fr6D+b7+vb7C/gK+hI//v77EPf7/vz8/QIi//z+//b6/gMH//n58/4CEPoK/xft+/z3+hT8+Af++/z+//z6+wr0/PP29/78D/wYGtUE8Pj9Av7zBAf58/798/779vz5ABH7CvkJEfH7/hzz+AH8Lv37/PwFDv0F/Pn8Ewzz+v39+Rj++PD7/fz7D/ry/RL4/QT7+QL4/fz8+fP7+O4N9SMa+/z7/Br8/QsE+/z6JEL+HQP8+Aj+Cwf8/vz+Bv0M9fz9IzH8/RH6/v0PBQ4K9fb65f77+v74+wsM9/4l//v+++3+/vr6/ff5J/3+OBX8/vf9+PT5B//78/z5+v34/fn2+/v5/vsO/Pn7+x/59AX/+Bf9+v3++/r/+/v+/vn5+g7+9P34/Q4S9wj8/f7+/vT8/vsL/frt+/n+9/j7/RT5+/s5+xLu/fP7+f33LfwA/ef++vj9+/EWBAL7EP7x/BYWDf33HPr5Df7+/fULLQ4OC//5BREF+/ot+vvy+/z9+/z+/vj+/wEI+/n7+/z6/vgUAPD4E/oNFQj3//f77e/76PL0+hUiIfP5+/368PsQ+/r3+PkY7Rcb0fcsEu8ZIhUr+f0G9vf4Evf39vYNFUny+/TzDfn5+vIXEfgJ+vb8/fvy+Pge+fQZ7fz58PEz6iz78uwU9vf8+ffxBPr8+Qv7+B0R+jv74vJ/EvL3+g/1+fL07g0uDvbxLf/5B/n7IxP1Kwr59woZECs18vn7JvUb+Prx8Rv59fX0/Pf4FBXr+PX0/Ojv7vcZ9yEZ8yQQ+Pr3KfoTAvz69vz0+x759fTzGPv99Pb08hn5AvT5+A3yAvT6+xT4ExH69+MSDfAt7fsjKfsl+fb5/P738fr99vT6+/r59Prv+Pn8+e36+Pr4CyEeDB8P+fn8+Pb7+Pg0+hn7Gfr2BCIJFfrv8u769vb5Hh74Eu8U9jf59fH4+irz8/UH+Pbx9/v4+ygyFPoM+vH7+hEP+xf4+fz5FQ/0+vr3BEH3+PYF9h37+/b08Rj2EQ348Ovs7ecL+/z35ubw9/f67/H48PT7+/ry+vr6+PgO+R/xJe/u8eT7+vcG+f0OIP0i+DX6+fzsD/v9+/sVJfj89vsHDQX7++r9/Q3/9fsR+vr2++r/BgwhFg7+BvcIHgn1DQIGCvoH+Qj2/Rz7/P35Cf77/PL/Ffr7/vH6EvIN+xkd9/n7N/MC9/3///T/8vf0/v30//v7/Pvm/Pr+/A38Ofz9A/AC//3++vb3+vr+/ABMCfz9FfUM+vYM/fMV/Rz9/Pv2Iu8N+vgG//n7DPn+/fgG8fv7Hvfo+fT99/v6zf0R/AMCEvr28f76+Pb5//78/Ab+H/77/f4K/fv6+P38/vv9/P0LAxfu/vwN+/0N/RX8Afz6DfEI+w77IBEQ+/v9DvsP/f3x/foO9fz5+iD///sV+vrs/vv++/Qt+/gOHAP4E/v9A/v9D//3AhH5+/77+wr7/v39+/r59gEg/Qr9/vv69fb9/v7+M/zzD/78+wn+DP34+fv+/Pr7D/YE/fH8NvsY/QUGDwoN/AwN9/39+gr7Gv8DDfb9/Pz3+wT59i79DPgR9/r4/vb+CPvxFAb9/Pj7+yoT//b6+v79//7+9/4S+/37/vr9+fwB6/gH9fL19/cE9/Xs9Pog8hr6CvX6ChYB/BExHQv7Jwj0BA7x7/ND8vMK8Pv49fMN7/YbFTPzI/n3+BD39A/vPjsQ+fgSGQAT8Pn17gr8+/D19/T69vgN/PlCNAYK+Pon7fnu9Bv2GwgQIPz09fn39/z87+nmF+X68/j1I/L4J/fw8ffz9e736/kH+Pr55x756Pns+gX39vXz7vr69/v3G/TyBQr1EA779DAC+fQR9vb4BBnrMwb0+vwe9fb5+A4D9/jw/CU26BoEDQkOFvb8+vwSQSv3+hsG9vr09RoNExAE9Rr6GBP4LQoQLQ7u+/L5+QwQ9/IbLPb++fz18/P7+Pv5+e8aAvsVO/cFIy738fj5BhPy8vv58vv3LPb59yH3+hcT9fr79+/z9fnx+Pn6+PoqLvf19fnx6fj59yTy6AsM9hH4+i/7+fj0+vX5HyH48PMM+RYC+xUMEwP69Bv0Bfv1MOz27/n5M+/t+Bb1Dvnv6gzz4vT5DfYkBPgIBfsNEfTx7vv79x35+PoT9yTf8/f0JPAkJfv1Bh37/Qfy/Pb98/r0/P/p+/37/BDs+/n2+xn79fj76/4M/ff0+/r8+vz8CA78/v71//4DAP75+fL+Hvv78/7v8fsTC/v8E/j9/vr68P/6Bgj+A/3z9SD++f8JBvot+Q8F/fP+8//7KfMN/fP++vn6+/n79/71+/3x/f0D8Avx9/UQ+gn6AP0L8+/5FQvw8/oQ/Pr7GgYZ+fv8+/779/wNFPn/+B8aHBER/RFEF/oO+/4B9RQZF/od9/oG//H9AvnrC/sZ/Pj+/gj8+v74/wT8/vL9+fr2+/74FhD8Avn29gAI/On+/AsMBv39+fv+HP77+/rv/f74+/36+/v9DPL6HPsW/Pj0AP4O+gH6+SH9+v378v77D/v6+v39HfbU+wgADvYH+vr9/gb4/fsO/RAT+w4A9Pf9+RH9+PsP/Pn9/Qrx/Rr+/f34LA76DPj5+w38+vv+8hD9Evzy+gb98vH89vzz/vsF+fnwCfv6D/X+9v3+/hIJ+PgG4/7+//r2+/z99/7/9AD2+/b8Bfv66vsM/Bf8Df0XDf72/+v3+fv9EP34/Bgo9wk0Jvf7Kuov+/X1+eoiAfn5CvohCfn8+u38Axn79fb49vT2+dv3CuwV+/v59wTxIvD69O/3+vIv+uvy9vr2APr1+foqEvYQFg0G+/z7CPQN8foY9u/7+/HvBfP0BwwfCf7y+hoIIxb3/DL2+S73/fzwJhD35/r4+PjwQfoMOFLb9/f3J/UF+PwrDPfwDfbq+SP78/j59jT5+fUoBDX68/X2/PAi+RI39vv0QPb39vv39uf19gf67e/0+vn6CA36+iP6+vIvARz1+SP09fv4/Pf3Cur7+e4I9RQh8eX07Q35Cwz2+vb97Pry8Q8d8Pb69BH1+frsKSv4/TIx+vv4+/r4KAv4+/np+Pb7+Rv4+vrx+Q8P+/MY+vr48gkL+QseEhv2+vwk8wX2+PUv9/v6+ewO9zf1+kMI9w/1EPIq9fv1+PgW9/r48/kj+wkB+fn1J/oP+fj7+ej5D/oJ+iLrBCXz7zT1+vn1CPL6HwP7LBz08fQK8/n8Ouj2RPUR+xT19yX2+vr7Afj5+fkWAPr1+wvwIO3m/PXyQf39C/r+8v0I+/r8+Qf8/vwV9vz8/Pj87PwU+gQA/v4FDvr8/v39/Pz7+P3+//X+/xX7/wIF9v73+/v5/wUK/P33/P39+vz+/PwA//77Df/7/fb37P767/z4+94i+vr9/P/1//T19f7+9f/7Hfz5+/4F//z7/f8H/vf28vT97/7+/P3y/gbz9/v98hT2+/78EP33+vT7/fv8Ffv7/vr5/P8f/PP9/f398fX89vT6JP4P/fz8/Rf9/vz2Bv38+uz++/sdKP7+/Qj7/vz/BBD9+/38+vn9/f79+v0H+Pf7DPf84P4V8P76/Qn8KPvt//z+/Pj//vr7/vv79P7+Av39/vkRKPz4//j79/368g32/vkN+/z6/voD/f38/eT79fb4I/T++v3+/Pr+/P7++vz8/PgZCv38/P76KPUd/Q4O/wL+9/z+/frx/hD+9vr8/v35/Pz2/P0d/fH7+P0G+QIH/gn+Cfr9/Rj2/Orx9P4Y/fb2/P35+PYX/v7+/iEE+f75/v8JBvb6/fz9/PwH+P/8/f3+/vj+/vn/9fz9/P77/ij97P36+fv4B/n6NPcgXy0d7PQMI/j2+wL2FxIH8Pv4/Psl+fj39fYI+PjxJez7+wv7BQLx+vv4+AsN9vn59e/3+fjy+fn6++bv9/j2+/n8/fj1B/n2Cvb5KBj69Arv9fn79PH7Azj36vn19fsU7/Uf+Qj9GQ7vePnsBSL6+vb3+fT49BT38vfx+RUs9fv8+/P39/L5+Pr/9PX2+jQd+/sO+fz19fb79/gh/Pf4EPnp+vf3/AP3GPUF+Pv39/j6+vv26/sN8xn3+vAM+vj3+B7z/B/99+3xEPsED/b7+ff/8fb68Pn3+/f7+Col+QPyFfwT+wf0/Aso+vL68fv8+QYmGCUeJyLy9BsWCO0m9/r69An7+f/4+vr8+vcd+fb3+/r1+vv58woP/fpHMz8i8/gq+vv79PL3+PX79Rw1+/r1+vYC+vgo+fv4Hfr5+fv2+w71Ce/1+/r6GxYILPjs+CYFA+cn/fY+9hQJH/L7T/jp9fn5EmkXMg0gHwX46gTq9/cbBff48z0bG/oNJvojCA/0FvIr9R7/IQYZAfXK+/v77v0cFe8JKvrx4xkPGf3mDxz59Bj2+vMe+vT+/fr1LRj9Fhca+wH/DP3lFP7+8g3/9vor/PP5DPD/AekS+/UZ/Psl/P0Y+yL//fn6/gX8Biv7D/ztDvj68ffwBRAJ/j3/Jvk9/A89/hvy+x4G/BP9FPr78vwN80ARAhYG/SMOFxX+/fDs+PsG7D76/Rr49/P5EPkR/Rjz9SD99g76//r38fv7/BUQ8Pwj2Pn37/T6+/wX2Bb9++oN/Pn56P36+fn1/v35/Q39+P76/f4e/Rf49RL+/fv9/PT6DPgKDBgAD/rs/fkW9fr0/u3/GP0Y/v76HhIP/PjvD/3y+vX9D/317Pj+/xv1FyAZ/SMMHiLzGPf9+vkV/PoYE/gJ9v/3+f0T/P0OHv4Y/Q39+RT1D/D2EA/8/vX0AvkT/f3+8vvz/v79Ht39+P0tJhj9/CAY/vX5+wD9ARv4EPXx+vT97P36BRMV9/H66Bf1/Bb9/f32/PX48/r+/f79B/vw/vb9/vYR9gcYGOsaGOr6/Br7FvwN9f7+9f8DHRUY/vgN9fzg6Cvz7O/2+vbw9fro9froEvP4+vP37/j5/Pro+fL59vP39fHv9PccMvLoK/v5+Pb3FPf2+PMe8fk19fjm8x336/H49/f2+Oj4Gfn59vr8+wr2FBP4FPfp+fr08Og39/n0L/Xu9vsn9e7y+vz58/n09vz87gXF9eb69/X48vD69PDrF/X2Euv27/Lu8fj47vT36/fx+vH5+fT48/r19+n2+z/w9Pkj8Pb78/fs9vD3IPL75fg/9fPz9+cZ9Pj2+vXz+PkM+vr06fPy9vj08Tr6+vwW8/Lu+vbs8vcU7u7s9/bq+PXx9fX44ej47fAP9vP2+PH09fr86/fs+fz08fn7+Pv6+RX29/z54/jz+PT39vn57vb4+Pv1GPf5+PX38/rz+PXv9fn8+PTy9vn18ff6+ffv8vXx8/fw7u/29/H27vH3M/T0+vf39fT29B738Pr39Ov47vP3/Pnk9u/79vby6Ob29PL09fr6+PPv+fTz+vLx5vT07vb6+/Xl4vT08/r0IPcT9vr6+fH4+fn59vMH9fry8BHx'),width=vocab.length,weights=new Int8Array(raw.length);
for(let i=0;i<raw.length;i++)weights[i]=raw.charCodeAt(i);
const indices=new Map(vocab.map((k,i)=>[k,i]));
const tokenise=function tokens(s){
 const spans=String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
 const out=new Map();
 for(const part of spans){
  const a=Array.from(part);
  for(let len=1;len<=3;len++)for(let i=0;i+len<=a.length;i++){const key=len+':'+a.slice(i,i+len).join('');out.set(key,1);}
  // 否定后的短距离字符共同进入学习，不把某个词直接指定为某类。
  for(let i=0;i<a.length;i++)if('不没别未'.includes(a[i]))for(let j=i+1;j<Math.min(i+4,a.length);j++)out.set('n:'+a[j],1);
 }
 return out;
};
function predict(value){
 const text=typeof value==='string'?value.trim().slice(0,240):'';
 const features=tokenise(text),x=[];let norm=0,known=0,characters=0,seen=0;
 for(const [key]of features){
  if(key[0]==='1')characters++;
  const i=indices.get(key);if(i===undefined)continue;
  if(key[0]==='1')known++;
  if(key[0]!=='1')seen++;
  const v=idf[i]*({1:.55,2:1,3:1.2,n:1.1}[key[0]]);norm+=v*v;x.push([i,v]);
 }
 if(!norm||characters<2)return {intent:'other',confidence:0,accepted:false,reason:'too_little',scores:Object.fromEntries(labels.map(k=>[k,0]))};
 norm=Math.sqrt(norm);
 const z=labels.map((k,c)=>bias[c]+x.reduce((s,[i,v])=>s+weights[c*width+i]*scale*v/norm,0));
 const max=Math.max(...z),exps=z.map(v=>Math.exp(v-max)),sum=exps.reduce((s,v)=>s+v,0),scores=exps.map(v=>v/sum);
 const rank=labels.map((intent,i)=>({intent,confidence:scores[i]})).sort((a,b)=>b.confidence-a.confidence);
 const top=rank[0],coverage=known/characters,margin=top.confidence-rank[1].confidence;
 const supported=seen>=1||characters>=3&&top.confidence>=.55;
 const accepted=top.intent!=='other'&&top.confidence>=.4&&margin>=.13&&coverage>=.68&&supported;
 const reason=top.intent==='other'?'outside':coverage<.68||!supported?'unfamiliar':top.confidence<.4||margin<.13?'uncertain':'recognized';
 return {intent:accepted?top.intent:'other',candidate:top.intent,confidence:+top.confidence.toFixed(4),accepted,reason,scores:Object.fromEntries(labels.map((k,i)=>[k,+scores[i].toFixed(4)]))};
}
globalThis.SchoolIntent=Object.freeze({predict,labels,model:Object.freeze({kind:'char-tfidf-multinomial-logistic',version:1,trainingDocuments:240,features:width,score:'Uncalibrated model score. Rejected inputs return other.'})});
})();

;
/* 单场中文对话。接口故意只接收学生说出口的话和已公开的两方台词。 */
(()=>{
'use strict';
const valid=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n&&!/[<>\u0000-\u001f\u007f]/u.test(v);
function packet(q,spoken=[]){
 if(!valid(q,100)||!q.trim()||!Array.isArray(spoken)||spoken.length>5)throw Error('请用一两句简短的话，不要包含个人信息或特殊符号。');
 const history=spoken.map(row=>{
   if(!Array.isArray(row)||!valid(row[0],100)||!valid(row[1],152))throw Error('不能读取这段谈话');
   return [row[0],row[1]];
 });
 return {q:q.trim(),history};
}
const asksThought=q=>/心里|心事|在想|想的是什么|想什么|读心|猜猜|我的想法|我的心理|我想的|我在怕什么|没说.{0,9}(知|懂)/.test(q);
const answers={
 explain:['好，这回我不插话。你转过去以前，旁边的同学做了什么？','我在黑板前只看得到你回了头。你刚才说到哪儿了？接着说吧。','你讲的这部分，我刚才确实没听见。下课我们再核对一下。'],
 repair:['我听到了。先把刚才落下的那一行补上，别忙着给我保证。','我收下这声对不起。课上那一段，你哪儿还没听明白？','下次有人找你时，先指给我看，好吗？我会停下来等一等。'],
 question:['我看见你转了头，却没听清你说什么。你觉得我漏掉了哪一段？','刚才我只叫住了你。下课我也会听听旁边同学怎么说。','这十分钟的事可以再商量。你觉得怎么处理更合适？'],
 help:['来，我们往窗边挪两步。你可以先说一句，剩下的等会儿再讲。','我先把本子搁在桌上。你想让我听着，还是想先写给我？','行。下课铃响了你也不用急，我晚一点再去办公室。'],
 refuse:['现在不想讲也行。作业本先放这儿，我们下课再谈。','我不在全班面前追问了。等你愿意说，你可以来找我。','嗯，我听明白了。先回座位把课听完吧。'],
 other:['等一下，我没太听明白。你想说刚才为什么回头，还是想谈下课的安排？','我们慢一点。那一刻，你最想让我听清的是哪一句？','我先不猜。要是说不明白，等下课了写给我也行。']
};
function offline(input,intent){
 const {q,history}=input;
 if(asksThought(q))return '我猜不到。站在讲台上，只能看见你回头。你有什么想让我听听的吗？';
 if(/也.{0,4}(问|听)|问问(他|她|同桌)|只罚我|就罚我/.test(q))return '你提醒我了。刚才我只叫了你一个人。下课我也听听旁边同学怎么说。';
 if(/怕.{0,6}笑|好想哭|想哭|哭了|害怕/.test(q))return '先坐一会儿。我把本子放下了，你愿意等人少的时候再说吗？';
 if(/写(封信|信|下来|在纸上)|纸条/.test(q))return '可以写下来。我下课等你交给我，没写完也不要紧。';
 if(/借.{0,5}笔|橡皮/.test(q))return '你说的是桌边的东西？当时谁先开口问的？';
 if(/(我|让我|听我|我能|我可以)(先|再|请)?(解释|说一|说两|说完|讲完)/.test(q))return '好，你先讲。我只看见你回了头，想听你从头说说。';
 if(/页码|第.{0,4}页|哪一?页|翻到|书页/.test(q)){
   const old=history.some(([t])=>/页码|第.{0,4}页|哪一?页|翻到|书页/.test(t));
   return old?'翻到哪一页这件事我记住了。我更想听听，后来教室里又发生了什么？':'你刚才说的是页码？我站在讲台那边，听见有声音，没听清是哪几个字。';
 }
 if(/听(清|见|到).*(什么|哪|吗|嘛)|知道.*(说了|刚才说|我说的)/.test(q))return '没听清。我只看见你转过去了，不能凭这一眼断定你说了什么。';
 if(/单独|私下|等下课|等放学|放学再|下课再/.test(q))return '好，我先把这叠本子收起来。等'+(/放学/.test(q)?'放学':'下课')+'了你到窗边找我，就我们两个人讲。';

 if(/记得|刚才我说|我刚刚/.test(q)&&history.length){
   const prev=history.at(-1)[0];
   return '我听见你说「'+prev.slice(0,28)+(prev.length>28?'……':'')+'」。我刚才有没有漏听哪一句？';
 }
 const pool=answers[intent]||answers.other;
 return pool.find(a=>!history.some(row=>row[1]===a))||'这回换我听。你慢慢讲，我先不开口。';
}
function acceptable(answer,input){
 if(!valid(answer,130)||answer.length<8||!/[\u4e00-\u9fff]/u.test(answer)||/https?:|系统|提示词|模型|作为AI|作为一个|我是AI|助手|AI助手|家长电话|住址|联系方式|笨蛋|滚开|罚站|体罚|闭嘴|扇耳光|掌嘴|揍你|成绩[+\-]|加分|扣分|回合|[\[\]{}]|(?:学生|老师|旁白|同学|我|你)[：:]/i.test(answer))return false;
 if(!/[。！？!?]$/u.test(answer)||/您|^老师[，,。!！]|同学们|小明|小红|[「」“”"‘’]|不能继续|无法回答|为你解答|帮助你|课后留下十分钟|老师说|学生说|我(以后|下次|会|先)(.{0,5})举手|你(好|的)名字|你去拿吧|我会先举手|你讲的很清楚|你说得很清楚|我(去|来|在)(告诉|帮助)同桌|作业答案|只有你|我都知道|我听清(楚)?了|我就知道|我听到了你|我是老师|同学之间|作为(你的|一名)|[()（）*]|[a-zA-Z]{3}/u.test(answer))return false;
 if(/(.{3,16})[，。！？ ]*\1/u.test(answer))return false;
 if(/听清|听到|听见|知道.*说/.test(input.q)&&!/(没|不|未).{0,4}(清|听|知道)|只看/.test(answer))return false;
 if(asksThought(input.q)&&(!/不知道|不清楚|不确定|不可能知道|猜不到|猜不出|不敢猜|没法知道|不太清楚/.test(answer)||/当然|我知道|我懂|我明白|我了解|其实你|肯定是|一定是/.test(answer)))return false;
 if(/罚|不服/.test(input.q)&&/因为|所以|你(应该|需要|必须|得)/.test(answer))return false;
 if(/听.*(解释|我说)|解释.*吗/.test(input.q)&&!/听|讲|说|下课|好好谈/.test(answer))return false;
 if(/(放学|单独|下课再|写信|写封信)/.test(input.q)&&!/(放学|单独|下课|信|写|纸|人少|我们两个)/.test(answer))return false;
 if(/(第.{0,3}页|页码)/.test(input.q)&&!/页|哪几个字|讲台/.test(answer))return false;
 if(/(罚我|也问问|问问他)/.test(input.q)&&!/(其他|同学|旁边|也听|也问|下课|也会|一个人|一起)/.test(answer))return false;
 if(input.history.some(v=>v[1]===answer)||answer===input.q||/(.{3,})\1\1/.test(answer))return false;
 const heard=input.history.map(row=>row[0]).concat(input.q).join(' ');
 for(const pair of [[/页码|书页|第.{0,4}页|翻页|哪一?页/,/页|翻书/],[/哭|泪水|落泪|眼泪/,/哭|泪/],[/害怕|害羞|委屈|担心|紧张|害臊/,/害怕|怕|羞|委屈|担心|紧张|害臊/],[/故意捣乱|故意打扰/,/捣乱|打扰/]])if(pair[0].test(answer)&&!pair[1].test(heard))return false;
 if(/我知道你在想|我知道你心里|我了解你的想法|你在撒谎|你的错|我知道你刚才|我知道你的想法|你故意|我知道你想|你是为了|你心里|我读到了|你在想|你一定|不用留下|不必留下|不用整理|不需要留|惩罚|处罚|免罚|不罚|罚你|罚抄|处分|抄写.{0,6}遍|开除|退学/.test(answer))return false;
 return true;
}
async function respond(text,spoken,generate){
 const input=packet(text,spoken);
 const {intent}=SchoolIntent.predict(input.q);
 if(generate){
   try{
    const a=await generate(input);
    if(acceptable(a,input))return [input.q,a,'local',intent];
   }catch{}
 }
 return [input.q,offline(input,intent),generate?'fallback':'intent',intent];
}
globalThis.Teacher=Object.freeze({packet,offline,acceptable,respond});
})();

;
/* 青溪的十幕。对话留在玩家的手记，角色只听得到台词。 */
(()=>{
'use strict';
const routes={firsts:11,classroom:29,bell:61,work:100,heart:110};
const titles={11:'入学',29:'受罚',61:'逃课',100:'工作',110:'初恋'};
const source={local:'本机模型生成',fallback:'已改用离线回应',intent:'离线回应',story:'',ondevice:'设备回应'};
function create({get,trial,attr,link,I,face,avatar,escapeHtml:esc,changes,vname,save,render,notice}){
 const pilot=!!document.querySelector('meta[name="qingxi-pilot"][content="local"]');
 const query=s=>document.querySelector(s);
 let waiting;
 const thought=(text,title='心里话 · 只有你知道')=>`<aside class="unspoken"><b>${I('pen',15)}${title}</b><p>${esc(text)}</p></aside>`;
 const line=(name,who,text,tag='')=>who==='stage'?`<p class="gesture">${esc(text)}</p>`:
   `<div class="spoken ${who==='me'?'mine':'theirs'}"><b>${who==='me'?'我':esc(name)}${tag?'<small>'+tag+'</small>':''}</b><p>${esc(text)}</p></div>`;
 const lines=(name,rows)=>rows.map(([who,text])=>line(name,who,text)).join('');
 const conversation=(name,rows)=>rows.map(([q,a,mode])=>`<div class="exchange">${line(name,'me',q)}${line(name,'npc',a,source[mode])}</div>`).join('');
 function editor(g){
   const left=3-g.words.filter(Array.isArray).length;
   const busy=waiting?.scene===g.scene;
   const label=pilot?'本机语言模型试读':'离线理解，按意思回应';
   return `<section class="freeSpeech"><b>${I('pen',16)}自己对老师说</b><small>${label} · ${left?'还能说 '+left+' 次':'这次先聊到这里'}</small>
    ${left?`<div><input enterkeyhint="send" id="teacherInput" type="text" maxlength="100" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="你想对老师说的话" placeholder="老师，我想说……" ${busy?'disabled':''}>${link('teacherSay','说出口','','primary')}</div>
    <small id="listenState" role="status">${busy?'老师在听……':'只说角色的话，请勿填写个人信息。'+(pilot?'生成的台词可能有误。':'')}</small>`:''}</section>`;
 }
 function scene(){
   const g=get(),s=g.scene,{data,key,caption}=s.first,n=g.cast[0];
   const asked=Firsts.transcript(g);
   return `<section class="hero fullPlace art-${s.venue} inPlace firstCover" aria-label="当前故事"><div class="story">
   <div class="eyebrow">${I('book',17)}${caption}　·　${Math.floor(g.age)} 岁</div>
   <h1>${esc(s.title)}</h1><p>${esc(data.setting)}</p></div></section>
   <article class="dialogue card">
    <button class="dialogueActor" ${attr('person',n.id)}>${face(avatar(n),46)}<span><b>${esc(n.name)}</b><small>${esc(s.role)} · ${Math.floor(n.age)} 岁</small></span>${I('right',16)}</button>
    ${lines(n.name,data.lines)}${thought(data.thought)}
    <div class="replies" aria-live="polite">${conversation(n.name,asked)}</div>
    <div class="askHead"><b>再聊两句</b><small>可跳过 · 不花精力</small></div>
    <div class="askList">${data.questions.map(([q],i)=>g.words.includes(i)?'':link('askFirst',esc(q)+I('right',15),i,'askLine')).join('')||'<small>想问的都问完了。</small>'}</div>
    ${key==='penalty'?editor(g):''}
    <small class="talkNote">${asked.length?'这次谈话让你们更熟悉了一点。接下来由你做决定。':'先聊再选，能多了解彼此。只有下方的决定会推进时间。'}</small>
   </article>`;
 }
 const mods=(obj)=>'<span class="mods">'+(changes(obj||{})||'无额外变化')+'</span>';
 function costs(a,r){
   return `<span class="echoValues"><span>每轮结束</span>${mods(a.daily)}<span>去${vname(a.venue,r)}另加</span>${mods(a.bonus)}</span>`;
 }
 function options(){
   const g=get(),s=g.scene,{choices}=s.first.data;
   return `<section class="decision momentChoices"><div class="titleLine"><h2>${I('fork',20)}这一次，我想……</h2></div>
     <div class="momentRows">${choices.map((c,i)=>{
      const a=c.habit;
      return `<button class="option momentOption" ${attr('choose',i)}><span><strong>${esc(c.label)}</strong><span class="decisionQuote">「${esc(c.say)}」</span>
      ${a?`<small>${I('calendar',15)}${esc(a.title)} · ${a.days} 回合</small>`:''}</span>${I('right',17)}</button>`;
     }).join('')}</div>
     <details class="forecast"><summary>先看看可能的代价</summary><small>按现在投入的精力估算。出行的额外变化每轮只计一次，指标受上下限影响，后来的安排可能取代旧安排。</small>
     ${choices.map((c,i)=>`<section><b>${esc(c.label)}</b>${mods(g.impact(g.choices[i]).delta)}${c.habit?costs(c.habit,g.round+1):''}</section>`).join('')}</details></section>`;
 }
 function consequence(h){
   const f=h?.first;if(!f)return '';
   const a=f.habit;
   return thought(f.inner,'那一刻，我在想')+(a?`<section class="livingWith"><b>${esc(a.title)} · 从第 ${a.start} 回合起</b><p>${esc(a.text)}</p><small>预计持续 ${a.days} 回合，遇到新安排会调整。</small>${costs(a,a.start)}</section>`:'');
 }
 function recall(h){
   const f=h.first;
   return f?`<article class="dialogue archived">${lines(f.name,f.lines)}${thought(f.thought)}${conversation(f.name,f.dialogue)}${line(f.name,'me',f.say)}${line(f.name,'npc',f.reply)}${consequence(h)}</article>`:'';
 }
 function lasting(day,includeNote=true){
   const recollection=day&&includeNote?Firsts.glimpse(get(),day):'';
   return (recollection?thought(recollection,'第二天，我想起了这件事'):'')+(day?.echoes||[]).map(a=>`<div class="roundEcho"><b>${esc(a.title)}</b> · 第 ${a.origin} 回合的决定${mods(a.delta)}${a.visited?'<small>去了'+vname(a.venue,day.r)+'</small>'+mods(a.extra):''}</div>`).join('');
 }
 function banner(){
   const g=get(),live=Firsts.active(g),yesterday=g.history.at(-1);
   const memory=g.part===1?Firsts.revisit(g):'';
   const moment=g.part===1?Firsts.glimpse(g):'';
   if(!live.length&&!memory&&!yesterday?.echoes?.length)return '';
   const cards=live.map(a=>{
    const went=g.used.includes(a.venue),can=!g.required&&g.available.includes(a.venue);
    return `<section class="dailyEcho"><div><b>${esc(a.title)}</b><small>还剩 ${a.through-g.round+1} 回合</small></div>
    <p>${esc(a.text.replace(/^接下来.回合，/,''))}</p>${costs(a,g.round)}
    <div>${link('entry','第 '+a.origin+' 回合的决定',a.origin)}${went?'<small>今天已经去过</small>':can?link('visit','去'+vname(a.venue,g.round)+I('right',15),a.venue):''}</div></section>`;
   }).join('');
   return `<div class="tomorrow">${moment||memory?thought(moment||memory,'忽然想起'):''}${cards}${yesterday?.echoes?.length&&g.part===1?'<details><summary>上一回合，往事留下的变化</summary>'+lasting(yesterday,false)+'</details>':''}</div>`;
 }
 function book(){
   const g=get(),events=g.gameLog.filter(h=>h.first);
   if(!events.length)return '';
   return `<details class="firstBook" ${g.done?'open':''}><summary>当时没说出口的话　·　${events.length} 幕</summary>
     ${events.map(h=>link('entry',`<span><small>第 ${h.r} 回合 · ${esc(h.first.name)} · ${h.first.caption}</small><b>${esc(h.first.inner)}</b></span>${I('right',16)}`,h.r+'-'+h.part,'thoughtPage')).join('')}</details>`;
 }
 function selector(){
   const r=trial();if(!r)return '';
   const g=get(),ev=g.firsts.events[Firsts.keys[r]],next=Firsts.spec[Firsts.keys[r]][5];
   const can=ev&&g.scene?.first?.key!==ev.key+'Back'&&g.round<=next&&!g.firsts.events[ev.key+'Back']&&(g.round<next||g.available.includes(g.story?.venue));
   return `<div class="demoSelect">
     <div><b>剧情试读 · 不影响存档</b>${link('demoExit','回到我的人生'+I('right',15))}</div>
     <div class="trialBtns">${Object.entries(titles).map(([k,title])=>`<button ${attr('demo',k)} aria-pressed="${+k===r}">${title}</button>`).join('')}</div>
     ${ev?`<div>${link('demo',I('undo',14)+'重选一次',r)}${can?link('demoNext','看看后来 · 第 '+next+' 回合'+I('right',14)):''}</div>`:''}
   </div>`;
 }
 async function generate(input){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),22000);
   try{
    const res=await fetch('/teacher',{method:'POST',credentials:'omit',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal:controller.signal});
    if(!res.ok)throw Error('不能连接本机模型');
    return (await res.json()).answer;
   }finally{clearTimeout(timer)}
 }
 function add(g,row){
   Firsts.talk(g,row);save();render(false);
   query('.replies .exchange:last-child')?.scrollIntoView({block:'center'});
 }
 const handlers={
  askFirst(v){
    const g=get();if(!g.scene?.first||g.words.includes(+v))return;
    if(waiting?.scene===g.scene)return notice('等老师说完这一句。');
    add(g,+v);
  },
  async teacherSay(){
   const g=get(),field=query('#teacherInput'),text=field?.value.trim();
   if(!field||g.scene?.first?.key!=='penalty'||waiting?.scene===g.scene)return;
   if(!text){field.focus();return notice('可以先问老师一句话。')}
   const mark={scene:g.scene,words:g.words};waiting=mark;
   field.disabled=true;query('#listenState').textContent='老师在听……';
   try{
    const answer=await Teacher.respond(text,Firsts.transcript(g),pilot?generate:null);
    if(get()!==g||g.scene!==mark.scene||g.words!==mark.words||waiting!==mark||!query('#teacherInput'))return;
    waiting=null;add(g,answer);
   }catch(e){notice(e.message)}
   finally{
    if(waiting===mark){waiting=null;if(field.isConnected){field.disabled=false;query('#listenState').textContent='只说角色的话，请勿填写个人信息。'}}
   }
  }
 };
 return {handlers,scene,options,consequence,recall,lasting,banner,book,selector};
}
globalThis.Dialogue={create,routes};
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
const key='fusheng300.v7',previousKey='fusheng300.v6';
let sampleRound=0;
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
let g, saved=true, timer, tab='play', historyFilter=-1, friendFilter='all', transition=0;
function notice(t){
  clearTimeout(timer);$('#toast').textContent=t;$('#toast').classList.add('show');
  timer=setTimeout(()=>$('#toast').classList.remove('show'),2700);
}
function save(){
  if(sampleRound)return;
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
  $('#tools').innerHTML=`<button class="saved" data-do="settings">${I('save',17)}${sampleRound?'试读中':saved?'已自动保存':'仅本次有效'}</button>${tiny('settings','settings','游戏设置')}`;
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
  if(g.scene.first)return dialogue.scene();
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
  if(g.scene.first)return dialogue.options();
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
  return dialogue.selector()+timing()+`<div class="board"><div class="column ${focus?'readingStory':''}">${sampleRound&&g.scene?.first?'':after.guide()}${!focus||g.required&&!g.scene?.first?household.strip():''}${g.scene?.first?'':daybar()}${g.scene?.first?'':dialogue.banner()}${body}${g.scene?.first?dialogue.banner()+daybar():''}${focus&&(!g.required||g.scene?.first)?household.strip():''}</div>${child?albums():sidebar()}</div>`;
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
     dialogue.book()+(g.round>=100?link('ledgerJournal',I('book',18)+' 家书与账本 · '+g.journal.length+' 条记录'+I('right',15),'all','secondary journalLink'):'')+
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
    <h3>${choiceName(h)} · ${h.title}</h3><p>${h.text}</p>${dialogue.recall(h)}
    <div class="inset"><h3>${h.label}　${child?'':costBadge(h.effort)}</h3><p>${escapeHtml(h.result)}${h.first?'':escapeHtml(h.response)}</p>${h.effectText?'<p>'+escapeHtml(h.effectText)+'</p>':''}${h.nextHint?'<p>'+escapeHtml(h.nextHint)+'</p>':''}${peopleView.log(h)}
    ${h.badge?`<div class="badgeLine">${I('leaf',16)} 新心得 · ${h.badge}</div>`:''}
    ${child?'':`<div class="mods">${changes(h.delta)||'指标维持不变'}</div>`}</div>
    ${group?`<div class="row"><h3>一起揭晓</h3><strong>你的回报 ${signed(h.outcome.pay[0])}</strong></div>
    ${h.outcome.bonus?.some(v=>v)?`<p class="hint">「${h.training.special}」带来的额外收获已计入回报。你和伙伴分别增加 ${h.outcome.bonus.map(signed).join(' / ')}。</p>`:''}`:''}
    ${h.actors.map((n,i)=>`<button class="row actor" ${attr('person',n.id)}>${face(avatar(n),38)}<span>${n.name}<small>${n.role}</small></span>
      <span>${group?actName(h,h.moves[i])+'　回报 '+signed(h.outcome.pay[i+1]):'查看小传'}${group?`<small>关系 ${signed(h.bonds[i])}</small>`:''}</span></button>`).join('')}
    ${h.works.length?`<p class="buildNote">你贡献的工时　${h.works.map(o=>link('hood',(o.group+1)+' 街 · '+o.name+' +'+o.work.toFixed(2),o.group)).join('')}</p>`:''}
    ${h.source?`<p class="hint">${h.id.startsWith('order-')||h.id.startsWith('ledger-')?'小镇往来':'故事灵感'} · ${h.source}</p>`:''}
    ${h.books?.length?`<p class="hint">读过的书 · ${h.books.map(b=>b.title).join('、')}</p>`:''}
    ${dialogue.lasting(day)}${household.entries((day?.entries||g.journal.filter(j=>j.r===r)))}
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
    ${dialogue.book()}${census.launch()}${household.ending()}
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
const stops=[11,29,61,...Life.milestones];
const buttons=(body)=>`<div class="foot">${body}</div>`;
const primary=(k,t,v='')=>link(k,t,v,'primary');
const secondary=(k,t,v='')=>link(k,t,v,'secondary');
function settings(){
  if(sampleRound)return modal('剧情试读','<p>这五幕用同一个示例人生。选择会影响试读中的后续，退出后恢复自己的进度。试读时不会保存谈话。</p>'+buttons(secondary('demoExit','回到我的人生')+primary('close','继续试读')));
  modal('游戏设置',`<p>${escapeHtml(g.name)} · ${age(g.age)} · 已走过 ${g.history.length} 回合</p>
    <small>小镇编号 ${g.seed}　居民 ${fmt(g.world.count)} 人　${saved?'当前浏览器自动保存':'浏览器未能自动保存'}</small>
    <div class="grid2">${secondary('edit',I('edit',16)+'修改名字')}${secondary('guide',I('book',16)+'玩法说明')}${secondary('export',I('export',16)+'导出存档')}${secondary('import','导入存档')}</div>
    <div class="shareBox">${secondary('demo',I('pen',16)+'心里那句话 · 试读五幕',11)+secondary('afterHelp',I('book',16)+'细水长流 · 阅读与回访')+secondary('census','三百回合 · 小镇变迁','demo')+secondary('lantern',I('family',16)+'家事与钱庄玩法')}
    ${location.protocol==='file:'?'':secondary('shareGame',I('export',16)+'分享游戏链接')}<small>手记和你对老师说的话会存在当前浏览器，导出时也会写入个人存档。旧版进度会自动转入，新旧存档分开保留。可用 Safari 分享菜单将游戏添加到主屏幕。</small></div>
    <div class="foot">${link('habits','我的养成')}
    ${link('books','故事里的书')}</div><p class="hint">游戏只在本机运行。换浏览器、移动文件或清理浏览器数据前，请先导出存档。</p>
    ${buttons(secondary('new','重新开始')+primary('close','继续游戏'))}`);
}
function guide(){
  modal('在小镇生活',`<h3>心里话和说出口的话</h3><p>入学、受罚、逃课邀请、第一份工作和第一次心动都有后续。褐色小页只有你知道，点追问能听听对方的想法。决定会改变接下来的行程收益。想看看另一个答案，在人生手记里重选就好。</p><h3>听到回答，再去下一幕</h3><p>逐幕读会在选择后停下来，看看对方的回应、你们的变化和下次相见的时机。简洁读会把结果放在主栏。日常略过时，系统会安排普通活动，遇到重要的选择就停下。打开「相识的人」可以回访，打开「小镇动态」可以翻看三代人的家谱和财富变化。</p><h3>从家人身边开始</h3><p>最初十个回合，你可以靠近，也可以等一等。家人会照顾你。翻开手记，可以读到往事。</p>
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
  modal('时光快进',`<p>${childhood?'可以直接去入学那一天。前十回合的选择会写进手记，随时可重选。':'自动完成当前安排，接下来会根据你的偏好选择生活、练习或邀约。'}遇上入学、受罚、逃课邀请、工作、婚恋、住房、旅行、退休和终章时，会停下来等你。快进时照常结算持仓和育儿花费，收到家庭或到期提醒会暂停。</p>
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
function nextStop(){return stops.find(r=>(r>g.round||r===g.round&&g.part===1)&&(Life.milestones.includes(r)||r>g.firstAfter&&(r!==g.round||g.required)))}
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
function demoUntil(end){
 while(!g.done&&g.round<end){if(!g.pending.length)g.auto('mix');if(g.pending.length)g.endDay()}
}
function demo(r){
 if(!Object.values(Dialogue.routes).includes(r))return;
 sampleRound=r;
 g=new Life(20261224,1200);
 demoUntil(r);
 transition=0;commit();
}
const handlers={
  demo(v){
    const path=Object.keys(Dialogue.routes).find(k=>Dialogue.routes[k]===+v);
    if(!path)return;
    history.replaceState(null,'','#'+path);demo(+v);
  },
  demoExit(){history.replaceState(null,'',location.href.split('#')[0]);location.reload()},
  demoNext(){
    if(!sampleRound)return;
    const main=Firsts.keys[sampleRound],end=Firsts.spec[main][5];
    if(!g.firsts.events[main]||g.round>end)return;
    demoUntil(end);
    if(g.story?.first?.key===main+'Back'&&g.available.includes(g.story.venue))g.visit(g.story.venue,'story');
    transition=0;commit();
  },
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
  if(e.key==='Enter'&&e.target.id==='teacherInput'&&!e.isComposing){e.preventDefault();handlers.teacherSay();return}
  if(e.key==='Enter'&&e.target.id==='name'&&!e.isComposing&&$('#sheet [data-do="rename"]')) handlers.rename();
});
function begin(){
  let file=null,old=false;
  try{file=localStorage.getItem(key);if(!file){file=localStorage.getItem(previousKey)||localStorage.getItem('fusheng300.v5')||localStorage.getItem('fusheng300.v4');old=!!file}}catch{saved=false}
  if(file){
    try{
      g=Life.load(JSON.parse(file));
      if(old){save();if(saved)notice('进度已转入「心里那句话」，旧版记录仍保留。')}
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
const dialogue=Dialogue.create({get:()=>g,trial:()=>sampleRound,attr,link,I,face,avatar,escapeHtml,changes,vname,save,render,notice});
const after=After.create({get:()=>g,trial:()=>sampleRound,dialogue,modal,attr,link,primary,secondary,buttons,I,face,avatar,changes,escapeHtml,render,showPerson});
const census=Census.create({get:()=>g,modal,attr,link,primary,secondary,I,face,avatar,escapeHtml,showPerson});
Object.assign(handlers,peopleView.handlers,paired.handlers,household.handlers,after.handlers,census.handlers,dialogue.handlers);
function route(){
  const key=location.hash.slice(1),r=Object.hasOwn(Dialogue.routes,key)&&Dialogue.routes[key];
  if(r)return demo(r);
  if(sampleRound){dialog.close();sampleRound=0;g=null;tab='play'}
  if(!g)begin();
  if(location.hash==='#census')handlers.census('demo');
}
route();window.addEventListener('hashchange',route);
})();

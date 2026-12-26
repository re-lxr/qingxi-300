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
const sample={"seed":20261224,"routes":[{"name":"郑新木","round":84,"chosen":"请对方说说最舍不得放下什么","job":"自行车修理师","first":96},{"name":"郑新木","round":84,"chosen":"陪着把做过的事整理成作品集","job":"社区报编辑","first":96}],"runs":9,"span":[589,688],"family":[{"id":979,"name":"郑听晚","text":"长辈 · 开局居民 · 95 岁 · 退休鱼塘养殖员 · 2 个子女 · 净资产 164.65 份"},{"id":1355,"name":"张秋墨","text":"子女 · 第 78 回合出生 · 71 岁 · 退休水暖工 · 3 个子女 · 净资产 76.14 份"},{"id":1521,"name":"何向远","text":"孙辈 · 第 154 回合出生 · 47 岁 · 社区警务员 · 净资产 42.81 份"}],"rows":[{"r":0,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":237,"senior":407,"employedBorn":0,"pairs":259,"links":923,"three":345,"parents":546,"married":518,"marriages":0,"q":[34.4,39.74,49.95,59.45,65.23],"bins":[0,0,0,602,598,0,0],"mean":49.79,"gini":0.1312,"adultGini":0.132,"adultMedian":49.88,"top":13.58,"owners":153,"investors":0,"borrowers":0,"loans":0,"repaid":0,"migrants":0},{"r":1,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":230,"senior":416,"employedBorn":0,"pairs":290,"links":923,"three":345,"parents":546,"married":580,"marriages":31,"q":[34.62,40.12,50.38,59.89,65.66],"bins":[0,0,0,588,612,0,0],"mean":50.09,"gini":0.1304,"adultGini":0.1306,"adultMedian":50.46,"top":13.56,"owners":216,"investors":103,"borrowers":11,"loans":11,"repaid":0,"migrants":0},{"r":2,"pop":1200,"births":0,"exits":0,"grown":0,"second":0,"under18":222,"senior":425,"employedBorn":0,"pairs":306,"links":923,"three":345,"parents":546,"married":612,"marriages":47,"q":[35,40.6,50.65,60.11,65.89],"bins":[0,0,0,577,623,0,0],"mean":50.4,"gini":0.1303,"adultGini":0.1301,"adultMedian":50.98,"top":13.56,"owners":281,"investors":212,"borrowers":12,"loans":12,"repaid":0,"migrants":0},{"r":3,"pop":1209,"births":9,"exits":0,"grown":0,"second":0,"under18":222,"senior":432,"employedBorn":0,"pairs":321,"links":941,"three":351,"parents":552,"married":642,"marriages":62,"q":[35.1,40.54,50.74,60.33,66.39],"bins":[0,9,0,573,627,0,0],"mean":50.35,"gini":0.1371,"adultGini":0.1301,"adultMedian":51.43,"top":13.68,"owners":347,"investors":328,"borrowers":18,"loans":18,"repaid":0,"migrants":0},{"r":4,"pop":1216,"births":16,"exits":0,"grown":0,"second":0,"under18":223,"senior":437,"employedBorn":0,"pairs":331,"links":955,"three":358,"parents":559,"married":662,"marriages":72,"q":[34.92,40.62,50.88,60.82,66.67],"bins":[0,16,0,564,634,2,0],"mean":50.37,"gini":0.1423,"adultGini":0.13,"adultMedian":51.59,"top":13.81,"owners":398,"investors":435,"borrowers":20,"loans":20,"repaid":0,"migrants":0},{"r":5,"pop":1223,"births":23,"exits":0,"grown":0,"second":0,"under18":221,"senior":448,"employedBorn":0,"pairs":339,"links":969,"three":368,"parents":569,"married":678,"marriages":80,"q":[34.93,40.89,51.06,61.06,66.87],"bins":[0,23,0,557,639,4,0],"mean":50.39,"gini":0.1473,"adultGini":0.1299,"adultMedian":51.95,"top":13.95,"owners":408,"investors":459,"borrowers":20,"loans":20,"repaid":0,"migrants":0},{"r":6,"pop":1229,"births":29,"exits":0,"grown":0,"second":0,"under18":219,"senior":454,"employedBorn":0,"pairs":341,"links":981,"three":378,"parents":579,"married":682,"marriages":82,"q":[34.98,41.12,51.32,61.21,67.19],"bins":[0,29,0,550,643,7,0],"mean":50.42,"gini":0.1517,"adultGini":0.1303,"adultMedian":52.16,"top":13.99,"owners":412,"investors":495,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":7,"pop":1237,"births":37,"exits":0,"grown":0,"second":0,"under18":222,"senior":461,"employedBorn":0,"pairs":344,"links":997,"three":392,"parents":593,"married":688,"marriages":85,"q":[34.76,41.35,51.23,61.9,67.23],"bins":[0,37,0,540,647,13,0],"mean":50.38,"gini":0.1577,"adultGini":0.1305,"adultMedian":52.54,"top":14.14,"owners":421,"investors":528,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":8,"pop":1241,"births":41,"exits":0,"grown":0,"second":0,"under18":216,"senior":472,"employedBorn":0,"pairs":349,"links":1005,"three":398,"parents":599,"married":698,"marriages":90,"q":[34.57,41.53,51.62,62.04,67.76],"bins":[0,41,1,526,656,17,0],"mean":50.55,"gini":0.1608,"adultGini":0.1305,"adultMedian":53.13,"top":14.27,"owners":431,"investors":572,"borrowers":21,"loans":21,"repaid":0,"migrants":0},{"r":9,"pop":1243,"births":47,"exits":4,"grown":0,"second":0,"under18":211,"senior":475,"employedBorn":0,"pairs":351,"links":1001,"three":400,"parents":604,"married":702,"marriages":92,"q":[34.22,41.8,51.97,62.34,68.55],"bins":[0,47,1,522,643,30,0],"mean":50.84,"gini":0.1661,"adultGini":0.1311,"adultMedian":53.99,"top":14.43,"owners":435,"investors":588,"borrowers":20,"loans":23,"repaid":3,"migrants":0},{"r":10,"pop":1238,"births":51,"exits":13,"grown":0,"second":0,"under18":210,"senior":474,"employedBorn":0,"pairs":354,"links":985,"three":394,"parents":603,"married":708,"marriages":95,"q":[33.98,41.98,52.29,62.76,69.5],"bins":[0,51,0,509,627,50,1],"mean":51.23,"gini":0.1725,"adultGini":0.1351,"adultMedian":54.59,"top":14.67,"owners":438,"investors":609,"borrowers":19,"loans":23,"repaid":4,"migrants":0},{"r":11,"pop":1237,"births":51,"exits":14,"grown":0,"second":0,"under18":208,"senior":476,"employedBorn":0,"pairs":359,"links":983,"three":393,"parents":602,"married":718,"marriages":100,"q":[34.07,42.12,52.39,62.94,69.63],"bins":[0,51,0,502,629,54,1],"mean":51.4,"gini":0.1728,"adultGini":0.1354,"adultMedian":54.9,"top":14.69,"owners":441,"investors":631,"borrowers":17,"loans":24,"repaid":7,"migrants":0},{"r":12,"pop":1240,"births":56,"exits":16,"grown":0,"second":0,"under18":210,"senior":477,"employedBorn":0,"pairs":359,"links":986,"three":397,"parents":607,"married":718,"marriages":100,"q":[33.8,42,52.52,62.89,69.83],"bins":[0,56,1,494,634,54,1],"mean":51.24,"gini":0.1759,"adultGini":0.1348,"adultMedian":55.01,"top":14.71,"owners":449,"investors":648,"borrowers":16,"loans":24,"repaid":8,"migrants":0},{"r":13,"pop":1236,"births":56,"exits":20,"grown":0,"second":0,"under18":208,"senior":476,"employedBorn":0,"pairs":360,"links":977,"three":392,"parents":604,"married":720,"marriages":101,"q":[33.89,42.11,52.72,63.21,70.22],"bins":[0,56,1,486,631,60,2],"mean":51.49,"gini":0.177,"adultGini":0.1358,"adultMedian":55.27,"top":14.83,"owners":459,"investors":657,"borrowers":17,"loans":25,"repaid":8,"migrants":0},{"r":14,"pop":1234,"births":56,"exits":22,"grown":0,"second":0,"under18":206,"senior":475,"employedBorn":0,"pairs":362,"links":973,"three":390,"parents":602,"married":724,"marriages":103,"q":[34.04,42.13,53.06,63.44,70.42],"bins":[0,56,1,482,629,64,2],"mean":51.7,"gini":0.1777,"adultGini":0.1364,"adultMedian":55.57,"top":14.89,"owners":461,"investors":663,"borrowers":16,"loans":26,"repaid":10,"migrants":0},{"r":15,"pop":1231,"births":56,"exits":25,"grown":0,"second":0,"under18":203,"senior":474,"employedBorn":0,"pairs":363,"links":969,"three":390,"parents":600,"married":726,"marriages":104,"q":[34.01,42.24,53.33,63.66,70.77],"bins":[0,56,1,473,630,68,3],"mean":51.88,"gini":0.1786,"adultGini":0.1373,"adultMedian":55.71,"top":15,"owners":463,"investors":674,"borrowers":16,"loans":27,"repaid":11,"migrants":0},{"r":16,"pop":1231,"births":59,"exits":28,"grown":0,"second":0,"under18":205,"senior":474,"employedBorn":0,"pairs":364,"links":971,"three":389,"parents":599,"married":728,"marriages":105,"q":[33.78,42.3,53.55,63.82,71.17],"bins":[0,59,1,463,636,69,3],"mean":51.95,"gini":0.1812,"adultGini":0.1376,"adultMedian":55.8,"top":15.07,"owners":462,"investors":678,"borrowers":16,"loans":27,"repaid":11,"migrants":0},{"r":17,"pop":1226,"births":59,"exits":33,"grown":0,"second":0,"under18":203,"senior":471,"employedBorn":0,"pairs":365,"links":959,"three":380,"parents":594,"married":730,"marriages":106,"q":[33.75,42.62,53.73,64.39,71.62],"bins":[0,59,1,456,629,77,4],"mean":52.24,"gini":0.182,"adultGini":0.1382,"adultMedian":56.03,"top":15.07,"owners":461,"investors":683,"borrowers":15,"loans":28,"repaid":13,"migrants":0},{"r":18,"pop":1225,"births":63,"exits":38,"grown":0,"second":0,"under18":204,"senior":468,"employedBorn":0,"pairs":365,"links":956,"three":378,"parents":596,"married":730,"marriages":106,"q":[33.51,42.74,53.88,64.49,72.57],"bins":[0,63,1,441,632,84,4],"mean":52.35,"gini":0.1859,"adultGini":0.1391,"adultMedian":56.22,"top":15.2,"owners":462,"investors":692,"borrowers":13,"loans":28,"repaid":15,"migrants":0},{"r":19,"pop":1227,"births":66,"exits":39,"grown":0,"second":0,"under18":205,"senior":469,"employedBorn":0,"pairs":365,"links":962,"three":383,"parents":601,"married":730,"marriages":106,"q":[33.5,42.77,54.08,64.68,72.88],"bins":[0,66,1,435,634,87,4],"mean":52.42,"gini":0.1882,"adultGini":0.1391,"adultMedian":56.57,"top":15.22,"owners":464,"investors":699,"borrowers":14,"loans":29,"repaid":15,"migrants":0},{"r":20,"pop":1229,"births":68,"exits":39,"grown":0,"second":0,"under18":203,"senior":472,"employedBorn":0,"pairs":365,"links":966,"three":387,"parents":605,"married":730,"marriages":106,"q":[32.68,42.62,53.68,64.49,72.38],"bins":[0,68,1,440,636,80,4],"mean":52.02,"gini":0.1893,"adultGini":0.1392,"adultMedian":56.27,"top":15.2,"owners":465,"investors":720,"borrowers":14,"loans":29,"repaid":15,"migrants":0},{"r":21,"pop":1232,"births":71,"exits":39,"grown":0,"second":0,"under18":204,"senior":474,"employedBorn":0,"pairs":367,"links":972,"three":391,"parents":609,"married":734,"marriages":108,"q":[32.47,42.6,53.72,64.58,72.28],"bins":[0,71,0,444,629,84,4],"mean":51.92,"gini":0.1915,"adultGini":0.1395,"adultMedian":56.3,"top":15.32,"owners":475,"investors":725,"borrowers":17,"loans":33,"repaid":16,"migrants":0},{"r":22,"pop":1234,"births":73,"exits":39,"grown":0,"second":0,"under18":206,"senior":475,"employedBorn":0,"pairs":369,"links":976,"three":395,"parents":613,"married":738,"marriages":110,"q":[32.4,42.79,54,64.97,72.83],"bins":[0,73,0,438,628,91,4],"mean":52.12,"gini":0.1931,"adultGini":0.1396,"adultMedian":56.65,"top":15.33,"owners":479,"investors":728,"borrowers":17,"loans":34,"repaid":17,"migrants":0},{"r":23,"pop":1232,"births":73,"exits":41,"grown":0,"second":0,"under18":203,"senior":476,"employedBorn":0,"pairs":371,"links":974,"three":393,"parents":611,"married":742,"marriages":112,"q":[32.53,42.74,54.16,64.96,73.14],"bins":[0,73,0,436,628,90,5],"mean":52.22,"gini":0.1942,"adultGini":0.1409,"adultMedian":56.76,"top":15.44,"owners":482,"investors":736,"borrowers":20,"loans":37,"repaid":17,"migrants":0},{"r":24,"pop":1235,"births":77,"exits":42,"grown":0,"second":0,"under18":204,"senior":477,"employedBorn":0,"pairs":373,"links":980,"three":395,"parents":614,"married":746,"marriages":114,"q":[32.1,42.78,54.18,64.99,73.4],"bins":[0,77,0,434,625,93,6],"mean":52.19,"gini":0.1975,"adultGini":0.1415,"adultMedian":56.86,"top":15.5,"owners":486,"investors":737,"borrowers":21,"loans":39,"repaid":18,"migrants":0},{"r":25,"pop":1231,"births":77,"exits":46,"grown":0,"second":0,"under18":200,"senior":475,"employedBorn":0,"pairs":373,"links":977,"three":393,"parents":612,"married":746,"marriages":114,"q":[32.19,42.93,54.54,65.63,74.25],"bins":[0,77,0,422,620,106,6],"mean":52.65,"gini":0.1985,"adultGini":0.1422,"adultMedian":57.44,"top":15.59,"owners":490,"investors":738,"borrowers":24,"loans":42,"repaid":18,"migrants":0},{"r":26,"pop":1229,"births":78,"exits":49,"grown":0,"second":0,"under18":198,"senior":476,"employedBorn":0,"pairs":373,"links":973,"three":391,"parents":611,"married":746,"marriages":114,"q":[32.12,42.96,54.74,65.68,74.63],"bins":[0,78,0,415,621,108,7],"mean":52.75,"gini":0.2002,"adultGini":0.1436,"adultMedian":57.52,"top":15.61,"owners":493,"investors":740,"borrowers":26,"loans":44,"repaid":18,"migrants":0},{"r":27,"pop":1228,"births":81,"exits":53,"grown":0,"second":0,"under18":199,"senior":473,"employedBorn":0,"pairs":374,"links":971,"three":387,"parents":609,"married":748,"marriages":115,"q":[32.07,43.15,55.18,66.17,75.28],"bins":[0,81,0,401,617,122,7],"mean":53.08,"gini":0.2033,"adultGini":0.1442,"adultMedian":58.17,"top":15.68,"owners":500,"investors":740,"borrowers":29,"loans":48,"repaid":19,"migrants":0},{"r":28,"pop":1224,"births":82,"exits":58,"grown":0,"second":0,"under18":200,"senior":470,"employedBorn":0,"pairs":377,"links":962,"three":381,"parents":605,"married":754,"marriages":118,"q":[32.1,43.91,55.78,66.78,75.99],"bins":[0,82,0,380,622,133,7],"mean":53.58,"gini":0.2043,"adultGini":0.1438,"adultMedian":58.87,"top":15.76,"owners":502,"investors":744,"borrowers":31,"loans":50,"repaid":19,"migrants":0},{"r":29,"pop":1223,"births":82,"exits":59,"grown":0,"second":0,"under18":196,"senior":470,"employedBorn":0,"pairs":378,"links":958,"three":379,"parents":604,"married":756,"marriages":119,"q":[31.98,43.92,55.89,66.91,76.38],"bins":[0,82,0,377,622,135,7],"mean":53.64,"gini":0.2044,"adultGini":0.1442,"adultMedian":58.7,"top":15.76,"owners":506,"investors":750,"borrowers":33,"loans":54,"repaid":21,"migrants":0},{"r":30,"pop":1220,"births":82,"exits":62,"grown":0,"second":0,"under18":194,"senior":472,"employedBorn":0,"pairs":378,"links":953,"three":376,"parents":602,"married":756,"marriages":119,"q":[31.8,43.93,55.92,66.73,76.25],"bins":[0,82,0,372,627,131,8],"mean":53.57,"gini":0.205,"adultGini":0.145,"adultMedian":58.59,"top":15.72,"owners":508,"investors":753,"borrowers":33,"loans":55,"repaid":22,"migrants":0},{"r":31,"pop":1221,"births":83,"exits":62,"grown":0,"second":0,"under18":192,"senior":473,"employedBorn":0,"pairs":380,"links":955,"three":378,"parents":604,"married":760,"marriages":121,"q":[31.69,43.87,56.1,66.95,76.51],"bins":[0,83,0,369,627,134,8],"mean":53.71,"gini":0.2059,"adultGini":0.1448,"adultMedian":58.88,"top":15.84,"owners":510,"investors":760,"borrowers":33,"loans":56,"repaid":23,"migrants":0},{"r":32,"pop":1220,"births":84,"exits":64,"grown":0,"second":0,"under18":191,"senior":474,"employedBorn":0,"pairs":380,"links":955,"three":380,"parents":604,"married":760,"marriages":121,"q":[31.6,43.79,55.98,66.87,76.37],"bins":[0,84,0,368,630,130,8],"mean":53.58,"gini":0.2068,"adultGini":0.1452,"adultMedian":58.58,"top":15.75,"owners":511,"investors":761,"borrowers":32,"loans":56,"repaid":24,"migrants":0},{"r":33,"pop":1216,"births":87,"exits":71,"grown":0,"second":0,"under18":192,"senior":469,"employedBorn":0,"pairs":383,"links":952,"three":378,"parents":603,"married":766,"marriages":124,"q":[31.46,43.96,56.24,67.16,76.94],"bins":[0,87,0,358,621,141,9],"mean":53.85,"gini":0.2109,"adultGini":0.1472,"adultMedian":59,"top":15.95,"owners":509,"investors":760,"borrowers":33,"loans":57,"repaid":24,"migrants":0},{"r":34,"pop":1217,"births":88,"exits":71,"grown":0,"second":0,"under18":190,"senior":469,"employedBorn":0,"pairs":385,"links":954,"three":378,"parents":603,"married":770,"marriages":126,"q":[31.5,44.02,56.24,67.27,77.04],"bins":[0,88,0,359,619,142,9],"mean":53.87,"gini":0.2117,"adultGini":0.1472,"adultMedian":59.12,"top":15.95,"owners":511,"investors":768,"borrowers":34,"loans":58,"repaid":24,"migrants":0},{"r":35,"pop":1217,"births":89,"exits":72,"grown":0,"second":0,"under18":189,"senior":470,"employedBorn":0,"pairs":387,"links":953,"three":376,"parents":602,"married":774,"marriages":128,"q":[31.45,44.28,56.82,67.58,77.65],"bins":[0,89,0,351,620,148,9],"mean":54.18,"gini":0.2127,"adultGini":0.1471,"adultMedian":59.5,"top":15.98,"owners":513,"investors":769,"borrowers":33,"loans":59,"repaid":26,"migrants":0},{"r":36,"pop":1217,"births":92,"exits":75,"grown":0,"second":0,"under18":191,"senior":471,"employedBorn":0,"pairs":389,"links":955,"three":374,"parents":602,"married":778,"marriages":130,"q":[31.37,44.31,56.99,67.99,77.8],"bins":[0,92,0,343,621,152,9],"mean":54.37,"gini":0.2146,"adultGini":0.1467,"adultMedian":59.89,"top":16,"owners":513,"investors":769,"borrowers":30,"loans":59,"repaid":29,"migrants":0},{"r":37,"pop":1217,"births":93,"exits":76,"grown":0,"second":0,"under18":189,"senior":473,"employedBorn":0,"pairs":389,"links":955,"three":373,"parents":601,"married":778,"marriages":130,"q":[31.33,44.29,57.09,67.9,77.85],"bins":[0,93,0,337,622,156,9],"mean":54.33,"gini":0.2153,"adultGini":0.1467,"adultMedian":59.84,"top":16.02,"owners":513,"investors":772,"borrowers":29,"loans":59,"repaid":30,"migrants":0},{"r":38,"pop":1214,"births":93,"exits":79,"grown":0,"second":0,"under18":185,"senior":473,"employedBorn":0,"pairs":389,"links":951,"three":371,"parents":599,"married":778,"marriages":130,"q":[31.33,44.31,57.25,68.12,78.5],"bins":[0,93,0,332,619,161,9],"mean":54.57,"gini":0.2159,"adultGini":0.1474,"adultMedian":59.99,"top":16.08,"owners":513,"investors":773,"borrowers":29,"loans":60,"repaid":31,"migrants":0},{"r":39,"pop":1215,"births":95,"exits":80,"grown":0,"second":0,"under18":185,"senior":475,"employedBorn":0,"pairs":391,"links":954,"three":370,"parents":598,"married":782,"marriages":132,"q":[31.1,44.46,57.29,68.47,78.62],"bins":[0,95,0,333,612,165,10],"mean":54.65,"gini":0.2179,"adultGini":0.1481,"adultMedian":60.22,"top":16.14,"owners":514,"investors":776,"borrowers":31,"loans":62,"repaid":31,"migrants":0},{"r":40,"pop":1218,"births":99,"exits":81,"grown":0,"second":0,"under18":187,"senior":474,"employedBorn":0,"pairs":392,"links":960,"three":374,"parents":601,"married":784,"marriages":133,"q":[30.89,44.65,57.3,68.68,78.58],"bins":[0,99,0,337,603,169,10],"mean":54.53,"gini":0.2206,"adultGini":0.1481,"adultMedian":60.44,"top":16.16,"owners":516,"investors":779,"borrowers":30,"loans":62,"repaid":32,"migrants":0},{"r":41,"pop":1216,"births":100,"exits":84,"grown":0,"second":0,"under18":184,"senior":471,"employedBorn":0,"pairs":392,"links":956,"three":369,"parents":599,"married":784,"marriages":133,"q":[30.96,44.72,57.59,68.82,78.72],"bins":[0,100,0,330,602,174,10],"mean":54.61,"gini":0.221,"adultGini":0.148,"adultMedian":60.64,"top":16.18,"owners":517,"investors":788,"borrowers":27,"loans":62,"repaid":35,"migrants":0},{"r":42,"pop":1218,"births":103,"exits":85,"grown":0,"second":0,"under18":185,"senior":476,"employedBorn":0,"pairs":393,"links":960,"three":369,"parents":600,"married":786,"marriages":134,"q":[30.43,44.66,57.65,68.67,78.74],"bins":[0,103,0,328,602,175,10],"mean":54.51,"gini":0.2227,"adultGini":0.1477,"adultMedian":60.61,"top":16.16,"owners":520,"investors":792,"borrowers":28,"loans":63,"repaid":35,"migrants":0},{"r":43,"pop":1214,"births":104,"exits":90,"grown":0,"second":0,"under18":183,"senior":474,"employedBorn":0,"pairs":393,"links":958,"three":367,"parents":597,"married":786,"marriages":134,"q":[30.28,44.86,58.06,68.94,79.04],"bins":[0,104,0,323,595,181,11],"mean":54.74,"gini":0.2236,"adultGini":0.1474,"adultMedian":61.08,"top":16.23,"owners":520,"investors":794,"borrowers":28,"loans":64,"repaid":36,"migrants":0},{"r":44,"pop":1215,"births":107,"exits":92,"grown":0,"second":0,"under18":182,"senior":474,"employedBorn":0,"pairs":395,"links":961,"three":368,"parents":597,"married":790,"marriages":136,"q":[30.13,44.88,58.32,69.24,79.29],"bins":[0,107,0,321,591,185,11],"mean":54.78,"gini":0.2253,"adultGini":0.1469,"adultMedian":61.34,"top":16.22,"owners":524,"investors":800,"borrowers":27,"loans":64,"repaid":37,"migrants":0},{"r":45,"pop":1213,"births":108,"exits":95,"grown":0,"second":0,"under18":181,"senior":471,"employedBorn":0,"pairs":397,"links":955,"three":363,"parents":594,"married":794,"marriages":138,"q":[30.08,44.96,58.48,69.68,79.75],"bins":[0,108,0,307,591,196,11],"mean":55.06,"gini":0.2269,"adultGini":0.1477,"adultMedian":61.62,"top":16.25,"owners":525,"investors":798,"borrowers":28,"loans":65,"repaid":37,"migrants":0},{"r":46,"pop":1214,"births":111,"exits":97,"grown":0,"second":0,"under18":182,"senior":472,"employedBorn":0,"pairs":397,"links":958,"three":367,"parents":598,"married":794,"marriages":138,"q":[29.88,44.94,58.58,69.97,79.94],"bins":[0,111,0,299,591,201,12],"mean":55.14,"gini":0.2293,"adultGini":0.148,"adultMedian":61.86,"top":16.3,"owners":525,"investors":800,"borrowers":29,"loans":66,"repaid":37,"migrants":0},{"r":47,"pop":1212,"births":113,"exits":101,"grown":0,"second":0,"under18":181,"senior":472,"employedBorn":0,"pairs":398,"links":956,"three":367,"parents":596,"married":796,"marriages":139,"q":[29.58,44.94,58.55,70.03,80.32],"bins":[0,113,0,298,589,197,15],"mean":55.16,"gini":0.2317,"adultGini":0.1491,"adultMedian":62.05,"top":16.45,"owners":523,"investors":806,"borrowers":29,"loans":66,"repaid":37,"migrants":0},{"r":48,"pop":1211,"births":114,"exits":103,"grown":0,"second":0,"under18":181,"senior":473,"employedBorn":0,"pairs":398,"links":956,"three":365,"parents":595,"married":796,"marriages":139,"q":[29.56,44.93,58.78,70.22,80.55],"bins":[0,114,0,294,585,203,15],"mean":55.27,"gini":0.2329,"adultGini":0.1497,"adultMedian":62.11,"top":16.47,"owners":524,"investors":810,"borrowers":30,"loans":67,"repaid":37,"migrants":0},{"r":49,"pop":1210,"births":114,"exits":104,"grown":0,"second":0,"under18":180,"senior":474,"employedBorn":0,"pairs":398,"links":955,"three":364,"parents":594,"married":796,"marriages":139,"q":[29.51,45.01,58.99,70.41,80.52],"bins":[0,114,0,293,583,205,15],"mean":55.32,"gini":0.2329,"adultGini":0.1497,"adultMedian":62.11,"top":16.36,"owners":526,"investors":817,"borrowers":31,"loans":68,"repaid":37,"migrants":0},{"r":50,"pop":1210,"births":115,"exits":105,"grown":0,"second":0,"under18":178,"senior":475,"employedBorn":0,"pairs":398,"links":956,"three":365,"parents":595,"married":796,"marriages":139,"q":[28.8,44.37,58.64,70.27,80.27],"bins":[0,115,0,301,582,198,14],"mean":54.92,"gini":0.2335,"adultGini":0.1498,"adultMedian":61.74,"top":16.34,"owners":526,"investors":821,"borrowers":31,"loans":68,"repaid":37,"migrants":0},{"r":51,"pop":1210,"births":116,"exits":106,"grown":0,"second":0,"under18":178,"senior":479,"employedBorn":0,"pairs":399,"links":958,"three":365,"parents":595,"married":798,"marriages":140,"q":[28.73,44.33,58.87,70.26,80.41],"bins":[0,116,0,299,579,202,14],"mean":54.98,"gini":0.2342,"adultGini":0.1498,"adultMedian":61.89,"top":16.34,"owners":528,"investors":824,"borrowers":29,"loans":69,"repaid":40,"migrants":0},{"r":52,"pop":1210,"births":119,"exits":109,"grown":0,"second":0,"under18":178,"senior":480,"employedBorn":0,"pairs":399,"links":956,"three":362,"parents":592,"married":798,"marriages":140,"q":[27.65,44.29,58.93,70.29,80.41],"bins":[0,119,0,295,577,204,15],"mean":54.94,"gini":0.2363,"adultGini":0.1496,"adultMedian":61.84,"top":16.37,"owners":528,"investors":829,"borrowers":29,"loans":69,"repaid":40,"migrants":0},{"r":53,"pop":1207,"births":119,"exits":112,"grown":0,"second":0,"under18":176,"senior":478,"employedBorn":0,"pairs":401,"links":953,"three":360,"parents":590,"married":802,"marriages":142,"q":[27.76,44.61,59.62,71.13,81.14],"bins":[0,119,0,281,574,217,16],"mean":55.47,"gini":0.2367,"adultGini":0.1497,"adultMedian":62.41,"top":16.43,"owners":528,"investors":829,"borrowers":29,"loans":69,"repaid":40,"migrants":0},{"r":54,"pop":1204,"births":119,"exits":115,"grown":0,"second":0,"under18":173,"senior":476,"employedBorn":0,"pairs":401,"links":950,"three":359,"parents":588,"married":802,"marriages":142,"q":[27.56,44.65,59.78,71.25,81.46],"bins":[0,119,0,279,568,221,17],"mean":55.65,"gini":0.2369,"adultGini":0.1495,"adultMedian":62.53,"top":16.49,"owners":530,"investors":833,"borrowers":30,"loans":70,"repaid":40,"migrants":0},{"r":55,"pop":1201,"births":120,"exits":119,"grown":0,"second":0,"under18":172,"senior":474,"employedBorn":0,"pairs":403,"links":948,"three":358,"parents":588,"married":806,"marriages":144,"q":[27.39,45.09,60.24,71.8,81.8],"bins":[0,120,0,272,564,227,18],"mean":55.9,"gini":0.2374,"adultGini":0.1493,"adultMedian":62.9,"top":16.52,"owners":529,"investors":834,"borrowers":30,"loans":70,"repaid":40,"migrants":0},{"r":56,"pop":1203,"births":122,"exits":119,"grown":0,"second":0,"under18":172,"senior":477,"employedBorn":0,"pairs":403,"links":952,"three":361,"parents":591,"married":806,"marriages":144,"q":[0,45.1,60.15,71.95,81.97],"bins":[0,122,0,268,564,231,18],"mean":55.94,"gini":0.2389,"adultGini":0.1499,"adultMedian":62.88,"top":16.52,"owners":533,"investors":834,"borrowers":30,"loans":72,"repaid":42,"migrants":0},{"r":57,"pop":1204,"births":126,"exits":122,"grown":0,"second":0,"under18":171,"senior":476,"employedBorn":0,"pairs":403,"links":956,"three":364,"parents":595,"married":806,"marriages":144,"q":[0,45.04,60.47,72.35,82.4],"bins":[0,126,0,264,557,239,18],"mean":55.99,"gini":0.2419,"adultGini":0.1503,"adultMedian":63.14,"top":16.54,"owners":534,"investors":838,"borrowers":30,"loans":74,"repaid":44,"migrants":0},{"r":58,"pop":1198,"births":126,"exits":128,"grown":0,"second":0,"under18":169,"senior":474,"employedBorn":0,"pairs":404,"links":942,"three":354,"parents":590,"married":808,"marriages":145,"q":[0,45.47,60.91,73.1,83.01],"bins":[0,126,0,251,553,246,22],"mean":56.42,"gini":0.2423,"adultGini":0.1502,"adultMedian":63.71,"top":16.5,"owners":535,"investors":838,"borrowers":30,"loans":74,"repaid":44,"migrants":0},{"r":59,"pop":1199,"births":128,"exits":129,"grown":0,"second":0,"under18":169,"senior":475,"employedBorn":0,"pairs":405,"links":945,"three":354,"parents":589,"married":810,"marriages":146,"q":[0,45.38,61,73.14,82.98],"bins":[0,128,0,250,549,251,21],"mean":56.43,"gini":0.2439,"adultGini":0.1507,"adultMedian":63.51,"top":16.54,"owners":536,"investors":842,"borrowers":28,"loans":74,"repaid":46,"migrants":0},{"r":60,"pop":1198,"births":128,"exits":130,"grown":0,"second":0,"under18":167,"senior":475,"employedBorn":0,"pairs":407,"links":943,"three":353,"parents":588,"married":814,"marriages":148,"q":[0,45.01,60.34,72.15,82.26],"bins":[0,128,0,262,547,239,22],"mean":55.97,"gini":0.2443,"adultGini":0.1515,"adultMedian":62.91,"top":16.6,"owners":536,"investors":845,"borrowers":27,"loans":74,"repaid":47,"migrants":0},{"r":61,"pop":1198,"births":129,"exits":131,"grown":0,"second":0,"under18":168,"senior":475,"employedBorn":0,"pairs":409,"links":945,"three":355,"parents":590,"married":818,"marriages":150,"q":[0,45.24,60.66,72.64,82.82],"bins":[0,129,0,261,543,243,22],"mean":56.12,"gini":0.2452,"adultGini":0.1516,"adultMedian":63.4,"top":16.62,"owners":536,"investors":845,"borrowers":25,"loans":74,"repaid":49,"migrants":0},{"r":62,"pop":1199,"births":132,"exits":133,"grown":0,"second":0,"under18":167,"senior":473,"employedBorn":0,"pairs":411,"links":948,"three":352,"parents":588,"married":822,"marriages":152,"q":[0,45.12,60.78,72.62,82.65],"bins":[0,132,0,256,545,244,22],"mean":56.03,"gini":0.2466,"adultGini":0.1513,"adultMedian":63.28,"top":16.61,"owners":535,"investors":848,"borrowers":24,"loans":74,"repaid":50,"migrants":0},{"r":63,"pop":1197,"births":133,"exits":136,"grown":0,"second":0,"under18":167,"senior":474,"employedBorn":0,"pairs":415,"links":947,"three":350,"parents":586,"married":830,"marriages":156,"q":[0,45.03,60.96,73.02,83],"bins":[0,133,0,249,546,247,22],"mean":56.17,"gini":0.2471,"adultGini":0.151,"adultMedian":63.6,"top":16.61,"owners":536,"investors":849,"borrowers":24,"loans":76,"repaid":52,"migrants":0},{"r":64,"pop":1195,"births":134,"exits":139,"grown":0,"second":0,"under18":166,"senior":474,"employedBorn":0,"pairs":417,"links":947,"three":348,"parents":585,"married":834,"marriages":158,"q":[0,45.44,61.39,73.67,83.55],"bins":[0,134,0,247,532,260,22],"mean":56.57,"gini":0.2482,"adultGini":0.1513,"adultMedian":64.15,"top":16.64,"owners":537,"investors":854,"borrowers":24,"loans":76,"repaid":52,"migrants":0},{"r":65,"pop":1192,"births":134,"exits":142,"grown":0,"second":0,"under18":163,"senior":474,"employedBorn":0,"pairs":419,"links":943,"three":346,"parents":582,"married":838,"marriages":160,"q":[0,45.4,61.57,73.99,83.83],"bins":[0,134,0,242,530,261,25],"mean":56.76,"gini":0.2499,"adultGini":0.1532,"adultMedian":64.25,"top":16.8,"owners":537,"investors":857,"borrowers":25,"loans":77,"repaid":52,"migrants":0},{"r":66,"pop":1195,"births":139,"exits":144,"grown":0,"second":0,"under18":165,"senior":474,"employedBorn":0,"pairs":419,"links":951,"three":351,"parents":587,"married":838,"marriages":160,"q":[0,45.27,61.62,74.49,84.15],"bins":[0,139,0,241,524,266,25],"mean":56.74,"gini":0.2535,"adultGini":0.1535,"adultMedian":64.52,"top":16.83,"owners":539,"investors":859,"borrowers":25,"loans":78,"repaid":53,"migrants":0},{"r":67,"pop":1195,"births":140,"exits":145,"grown":0,"second":0,"under18":164,"senior":476,"employedBorn":0,"pairs":421,"links":953,"three":353,"parents":589,"married":842,"marriages":162,"q":[0,45.38,61.94,74.81,84.5],"bins":[0,140,0,234,526,269,26],"mean":56.92,"gini":0.254,"adultGini":0.1535,"adultMedian":64.65,"top":16.83,"owners":539,"investors":861,"borrowers":25,"loans":78,"repaid":53,"migrants":0},{"r":68,"pop":1193,"births":140,"exits":147,"grown":0,"second":0,"under18":160,"senior":477,"employedBorn":0,"pairs":422,"links":950,"three":351,"parents":587,"married":844,"marriages":163,"q":[0,45.37,61.92,75.12,84.59],"bins":[0,140,0,233,517,277,26],"mean":57.1,"gini":0.2545,"adultGini":0.1541,"adultMedian":64.9,"top":16.88,"owners":540,"investors":863,"borrowers":26,"loans":79,"repaid":53,"migrants":0},{"r":69,"pop":1190,"births":140,"exits":150,"grown":0,"second":0,"under18":156,"senior":478,"employedBorn":0,"pairs":422,"links":946,"three":348,"parents":584,"married":844,"marriages":163,"q":[0,45.55,62.39,75.78,85.37],"bins":[0,140,0,229,509,281,31],"mean":57.57,"gini":0.2559,"adultGini":0.1557,"adultMedian":65.31,"top":16.87,"owners":541,"investors":863,"borrowers":27,"loans":80,"repaid":53,"migrants":0},{"r":70,"pop":1187,"births":142,"exits":155,"grown":0,"second":0,"under18":158,"senior":474,"employedBorn":0,"pairs":423,"links":941,"three":344,"parents":583,"married":846,"marriages":164,"q":[0,45.21,62,75.42,84.82],"bins":[0,142,0,227,514,274,30],"mean":57.18,"gini":0.2571,"adultGini":0.1552,"adultMedian":64.96,"top":16.92,"owners":542,"investors":862,"borrowers":27,"loans":80,"repaid":53,"migrants":0},{"r":71,"pop":1189,"births":144,"exits":155,"grown":0,"second":0,"under18":159,"senior":476,"employedBorn":0,"pairs":423,"links":945,"three":348,"parents":587,"married":846,"marriages":164,"q":[0,44.95,62.29,75.78,85.28],"bins":[0,144,0,222,513,280,30],"mean":57.37,"gini":0.2584,"adultGini":0.1554,"adultMedian":65.16,"top":16.9,"owners":543,"investors":865,"borrowers":26,"loans":80,"repaid":54,"migrants":0},{"r":72,"pop":1187,"births":145,"exits":158,"grown":0,"second":0,"under18":154,"senior":474,"employedBorn":0,"pairs":425,"links":943,"three":347,"parents":587,"married":850,"marriages":166,"q":[0,45.28,62.64,76.08,85.65],"bins":[0,145,0,220,506,285,31],"mean":57.53,"gini":0.259,"adultGini":0.1557,"adultMedian":65.45,"top":16.94,"owners":546,"investors":866,"borrowers":28,"loans":82,"repaid":54,"migrants":0},{"r":73,"pop":1186,"births":147,"exits":161,"grown":0,"second":0,"under18":154,"senior":471,"employedBorn":0,"pairs":425,"links":943,"three":349,"parents":589,"married":850,"marriages":166,"q":[0,45.41,62.64,76.18,85.56],"bins":[0,147,0,219,503,286,31],"mean":57.45,"gini":0.2599,"adultGini":0.1549,"adultMedian":65.53,"top":16.95,"owners":546,"investors":872,"borrowers":27,"loans":83,"repaid":56,"migrants":0},{"r":74,"pop":1183,"births":149,"exits":166,"grown":0,"second":0,"under18":155,"senior":471,"employedBorn":0,"pairs":425,"links":946,"three":351,"parents":590,"married":850,"marriages":166,"q":[0,45.55,63.04,76.49,86.21],"bins":[0,149,0,213,500,289,32],"mean":57.65,"gini":0.2616,"adultGini":0.1553,"adultMedian":65.69,"top":17.03,"owners":546,"investors":869,"borrowers":25,"loans":83,"repaid":58,"migrants":0},{"r":75,"pop":1184,"births":152,"exits":168,"grown":0,"second":0,"under18":156,"senior":472,"employedBorn":0,"pairs":429,"links":947,"three":350,"parents":591,"married":858,"marriages":170,"q":[0,45.47,63.05,76.57,86.38],"bins":[0,152,0,208,499,292,33],"mean":57.71,"gini":0.2634,"adultGini":0.155,"adultMedian":65.8,"top":17.07,"owners":547,"investors":870,"borrowers":26,"loans":84,"repaid":58,"migrants":0},{"r":76,"pop":1184,"births":153,"exits":169,"grown":0,"second":0,"under18":157,"senior":474,"employedBorn":0,"pairs":429,"links":947,"three":350,"parents":592,"married":858,"marriages":170,"q":[0,45.77,63.49,77.23,86.99],"bins":[0,153,0,205,486,305,35],"mean":58.18,"gini":0.2641,"adultGini":0.155,"adultMedian":66.41,"top":17.05,"owners":548,"investors":872,"borrowers":27,"loans":85,"repaid":58,"migrants":0},{"r":77,"pop":1185,"births":155,"exits":170,"grown":0,"second":0,"under18":155,"senior":475,"employedBorn":0,"pairs":431,"links":951,"three":352,"parents":594,"married":862,"marriages":172,"q":[0,45.79,63.58,77.59,87.27],"bins":[0,155,0,203,486,307,34],"mean":58.2,"gini":0.2649,"adultGini":0.1543,"adultMedian":66.57,"top":17.04,"owners":549,"investors":874,"borrowers":27,"loans":86,"repaid":59,"migrants":0},{"r":78,"pop":1182,"births":156,"exits":174,"grown":0,"second":0,"under18":156,"senior":474,"employedBorn":0,"pairs":431,"links":947,"three":349,"parents":593,"married":862,"marriages":172,"q":[0,45.9,63.98,77.76,87.73],"bins":[0,156,0,199,479,311,37],"mean":58.5,"gini":0.2659,"adultGini":0.1543,"adultMedian":66.99,"top":17.11,"owners":550,"investors":874,"borrowers":28,"loans":87,"repaid":59,"migrants":0},{"r":79,"pop":1181,"births":158,"exits":177,"grown":0,"second":0,"under18":158,"senior":473,"employedBorn":0,"pairs":433,"links":946,"three":349,"parents":593,"married":866,"marriages":174,"q":[0,45.98,64.34,78.48,88.71],"bins":[0,158,0,191,476,315,41],"mean":58.83,"gini":0.2679,"adultGini":0.1548,"adultMedian":67.43,"top":17.18,"owners":551,"investors":874,"borrowers":29,"loans":88,"repaid":59,"migrants":0},{"r":80,"pop":1179,"births":159,"exits":180,"grown":0,"second":0,"under18":159,"senior":471,"employedBorn":0,"pairs":434,"links":945,"three":348,"parents":593,"married":868,"marriages":175,"q":[0,45.74,64.14,78.11,88.56],"bins":[0,159,0,193,477,309,41],"mean":58.56,"gini":0.2698,"adultGini":0.156,"adultMedian":67.12,"top":17.18,"owners":551,"investors":873,"borrowers":27,"loans":88,"repaid":61,"migrants":0},{"r":81,"pop":1178,"births":159,"exits":181,"grown":0,"second":0,"under18":159,"senior":475,"employedBorn":0,"pairs":434,"links":943,"three":347,"parents":592,"married":868,"marriages":175,"q":[0,46,64.55,78.51,89.09],"bins":[0,159,0,190,474,311,44],"mean":58.82,"gini":0.2697,"adultGini":0.1557,"adultMedian":67.34,"top":17.2,"owners":552,"investors":875,"borrowers":27,"loans":89,"repaid":62,"migrants":0},{"r":82,"pop":1177,"births":161,"exits":184,"grown":0,"second":0,"under18":161,"senior":474,"employedBorn":0,"pairs":436,"links":944,"three":347,"parents":591,"married":872,"marriages":177,"q":[0,45.92,64.76,78.87,89.39],"bins":[0,161,0,185,467,318,46],"mean":58.97,"gini":0.271,"adultGini":0.1555,"adultMedian":67.8,"top":17.23,"owners":551,"investors":872,"borrowers":27,"loans":89,"repaid":62,"migrants":0},{"r":83,"pop":1175,"births":161,"exits":186,"grown":0,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":436,"links":942,"three":346,"parents":590,"married":872,"marriages":178,"q":[0,46.25,64.89,79.15,89.85],"bins":[0,161,0,180,465,322,47],"mean":59.17,"gini":0.2706,"adultGini":0.1548,"adultMedian":68.02,"top":17.25,"owners":551,"investors":872,"borrowers":27,"loans":89,"repaid":62,"migrants":0},{"r":84,"pop":1174,"births":162,"exits":188,"grown":0,"second":0,"under18":162,"senior":472,"employedBorn":0,"pairs":436,"links":940,"three":344,"parents":590,"married":872,"marriages":179,"q":[0,46.62,65.13,79.49,90.37],"bins":[0,162,0,175,460,327,50],"mean":59.44,"gini":0.2711,"adultGini":0.1545,"adultMedian":68.58,"top":17.26,"owners":553,"investors":873,"borrowers":29,"loans":91,"repaid":62,"migrants":0},{"r":85,"pop":1174,"births":164,"exits":190,"grown":0,"second":0,"under18":164,"senior":476,"employedBorn":0,"pairs":436,"links":943,"three":348,"parents":593,"married":872,"marriages":180,"q":[0,46.87,65.59,79.77,90.89],"bins":[0,164,0,171,451,337,51],"mean":59.72,"gini":0.2722,"adultGini":0.154,"adultMedian":69.09,"top":17.26,"owners":553,"investors":871,"borrowers":28,"loans":91,"repaid":63,"migrants":0},{"r":86,"pop":1176,"births":168,"exits":192,"grown":0,"second":0,"under18":168,"senior":476,"employedBorn":0,"pairs":437,"links":948,"three":349,"parents":595,"married":874,"marriages":181,"q":[0,47,66.04,80.19,91.54],"bins":[0,168,0,165,446,346,51],"mean":59.92,"gini":0.2746,"adultGini":0.1538,"adultMedian":69.67,"top":17.27,"owners":553,"investors":869,"borrowers":25,"loans":91,"repaid":66,"migrants":0},{"r":87,"pop":1174,"births":168,"exits":194,"grown":9,"second":0,"under18":159,"senior":477,"employedBorn":0,"pairs":438,"links":944,"three":346,"parents":593,"married":876,"marriages":183,"q":[0,47,65.73,79.97,91.32],"bins":[0,168,0,165,447,343,51],"mean":59.86,"gini":0.2741,"adultGini":0.1604,"adultMedian":69.08,"top":17.33,"owners":553,"investors":873,"borrowers":25,"loans":91,"repaid":66,"migrants":0},{"r":88,"pop":1171,"births":170,"exits":199,"grown":9,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":438,"links":947,"three":347,"parents":594,"married":876,"marriages":183,"q":[0,47.2,66.32,80.53,92.05],"bins":[0,170,0,158,441,349,53],"mean":60.22,"gini":0.2754,"adultGini":0.1599,"adultMedian":69.76,"top":17.38,"owners":553,"investors":870,"borrowers":24,"loans":91,"repaid":67,"migrants":0},{"r":89,"pop":1171,"births":173,"exits":202,"grown":9,"second":0,"under18":164,"senior":471,"employedBorn":0,"pairs":438,"links":949,"three":346,"parents":594,"married":876,"marriages":184,"q":[0,47.24,66.27,80.44,92.06],"bins":[0,173,0,156,436,352,54],"mean":60.23,"gini":0.2772,"adultGini":0.1595,"adultMedian":69.99,"top":17.42,"owners":552,"investors":867,"borrowers":23,"loans":91,"repaid":68,"migrants":0},{"r":90,"pop":1168,"births":173,"exits":205,"grown":9,"second":0,"under18":164,"senior":470,"employedBorn":0,"pairs":438,"links":947,"three":345,"parents":592,"married":876,"marriages":185,"q":[0,47.03,66.01,79.59,91.7],"bins":[0,173,0,157,444,342,52],"mean":59.89,"gini":0.2771,"adultGini":0.159,"adultMedian":69.36,"top":17.35,"owners":552,"investors":865,"borrowers":23,"loans":91,"repaid":68,"migrants":0},{"r":91,"pop":1165,"births":174,"exits":209,"grown":16,"second":0,"under18":158,"senior":467,"employedBorn":0,"pairs":436,"links":944,"three":342,"parents":590,"married":872,"marriages":185,"q":[0,47.28,66.14,79.96,91.82],"bins":[0,174,0,153,438,346,54],"mean":60.07,"gini":0.2772,"adultGini":0.1637,"adultMedian":69.62,"top":17.4,"owners":552,"investors":861,"borrowers":24,"loans":92,"repaid":68,"migrants":0},{"r":92,"pop":1167,"births":176,"exits":209,"grown":16,"second":0,"under18":160,"senior":470,"employedBorn":0,"pairs":438,"links":948,"three":344,"parents":592,"married":876,"marriages":187,"q":[0,47.29,66.24,80.15,91.87],"bins":[0,176,0,148,442,347,54],"mean":60.13,"gini":0.2781,"adultGini":0.1634,"adultMedian":69.9,"top":17.38,"owners":554,"investors":860,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":93,"pop":1169,"births":178,"exits":209,"grown":16,"second":0,"under18":162,"senior":475,"employedBorn":0,"pairs":439,"links":952,"three":346,"parents":594,"married":878,"marriages":188,"q":[0,47.14,66.13,80.1,91.88],"bins":[0,178,0,145,444,350,52],"mean":60.02,"gini":0.279,"adultGini":0.1631,"adultMedian":69.95,"top":17.35,"owners":554,"investors":862,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":94,"pop":1171,"births":183,"exits":212,"grown":23,"second":0,"under18":160,"senior":474,"employedBorn":0,"pairs":438,"links":960,"three":350,"parents":598,"married":876,"marriages":188,"q":[0,47.08,66.13,80.03,91.9],"bins":[0,181,2,145,441,349,53],"mean":59.84,"gini":0.2813,"adultGini":0.1676,"adultMedian":69.78,"top":17.51,"owners":553,"investors":861,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":95,"pop":1171,"births":184,"exits":213,"grown":23,"second":0,"under18":161,"senior":475,"employedBorn":0,"pairs":439,"links":959,"three":350,"parents":599,"married":878,"marriages":189,"q":[0,46.98,66.51,80.32,92.26],"bins":[0,182,2,143,439,350,55],"mean":60.05,"gini":0.2821,"adultGini":0.1676,"adultMedian":70,"top":17.52,"owners":553,"investors":862,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":96,"pop":1168,"births":185,"exits":217,"grown":23,"second":0,"under18":162,"senior":473,"employedBorn":0,"pairs":439,"links":956,"three":350,"parents":599,"married":878,"marriages":190,"q":[0,47.29,66.93,80.98,92.99],"bins":[0,183,2,136,432,354,61],"mean":60.37,"gini":0.283,"adultGini":0.1675,"adultMedian":70.63,"top":17.43,"owners":552,"investors":860,"borrowers":26,"loans":94,"repaid":68,"migrants":0},{"r":97,"pop":1170,"births":189,"exits":219,"grown":29,"second":0,"under18":160,"senior":474,"employedBorn":0,"pairs":439,"links":962,"three":351,"parents":600,"married":878,"marriages":191,"q":[0,47.23,66.86,81.26,93.2],"bins":[0,183,6,135,423,361,62],"mean":60.46,"gini":0.2849,"adultGini":0.1716,"adultMedian":70.89,"top":17.44,"owners":552,"investors":859,"borrowers":25,"loans":94,"repaid":69,"migrants":0},{"r":98,"pop":1169,"births":190,"exits":221,"grown":29,"second":0,"under18":161,"senior":473,"employedBorn":0,"pairs":439,"links":962,"three":351,"parents":598,"married":878,"marriages":192,"q":[0,47.07,67.01,81.54,93.18],"bins":[0,184,6,134,423,358,64],"mean":60.59,"gini":0.286,"adultGini":0.172,"adultMedian":71.12,"top":17.53,"owners":552,"investors":859,"borrowers":25,"loans":94,"repaid":69,"migrants":0},{"r":99,"pop":1168,"births":191,"exits":223,"grown":29,"second":0,"under18":162,"senior":475,"employedBorn":0,"pairs":438,"links":961,"three":351,"parents":598,"married":876,"marriages":192,"q":[0,47.23,67.12,81.53,93.63],"bins":[0,185,6,130,423,359,65],"mean":60.64,"gini":0.2867,"adultGini":0.1719,"adultMedian":71.15,"top":17.55,"owners":552,"investors":859,"borrowers":26,"loans":95,"repaid":69,"migrants":0},{"r":100,"pop":1169,"births":197,"exits":228,"grown":37,"second":0,"under18":160,"senior":472,"employedBorn":0,"pairs":437,"links":970,"three":355,"parents":602,"married":874,"marriages":193,"q":[0,47.41,67.59,82.08,93.89],"bins":[0,189,8,123,413,370,66],"mean":60.75,"gini":0.2886,"adultGini":0.1758,"adultMedian":71.45,"top":17.56,"owners":551,"investors":854,"borrowers":24,"loans":95,"repaid":71,"migrants":0},{"r":101,"pop":1165,"births":198,"exits":233,"grown":37,"second":0,"under18":161,"senior":474,"employedBorn":0,"pairs":434,"links":968,"three":354,"parents":601,"married":868,"marriages":193,"q":[0,47.74,68,82.42,94.27],"bins":[0,190,8,118,405,375,69],"mean":61.04,"gini":0.289,"adultGini":0.175,"adultMedian":71.86,"top":17.62,"owners":550,"investors":851,"borrowers":24,"loans":95,"repaid":71,"migrants":0},{"r":102,"pop":1161,"births":198,"exits":237,"grown":41,"second":0,"under18":157,"senior":474,"employedBorn":0,"pairs":436,"links":964,"three":351,"parents":597,"married":872,"marriages":196,"q":[0,47.96,67.94,82.64,95.1],"bins":[0,190,8,117,401,375,70],"mean":61.31,"gini":0.2906,"adultGini":0.1797,"adultMedian":71.89,"top":17.86,"owners":547,"investors":849,"borrowers":23,"loans":95,"repaid":72,"migrants":0},{"r":103,"pop":1161,"births":204,"exits":243,"grown":47,"second":0,"under18":157,"senior":472,"employedBorn":0,"pairs":436,"links":969,"three":350,"parents":598,"married":872,"marriages":200,"q":[0,48.17,68.46,83.5,95.63],"bins":[0,194,10,108,398,378,73],"mean":61.42,"gini":0.2926,"adultGini":0.182,"adultMedian":72.34,"top":17.84,"owners":545,"investors":846,"borrowers":23,"loans":95,"repaid":72,"migrants":0},{"r":104,"pop":1157,"births":205,"exits":248,"grown":47,"second":0,"under18":158,"senior":475,"employedBorn":9,"pairs":436,"links":965,"three":348,"parents":596,"married":872,"marriages":201,"q":[0,48.6,68.9,83.76,96.04],"bins":[0,195,10,101,393,381,77],"mean":61.74,"gini":0.2941,"adultGini":0.1824,"adultMedian":72.7,"top":17.84,"owners":544,"investors":844,"borrowers":22,"loans":96,"repaid":74,"migrants":0},{"r":105,"pop":1155,"births":207,"exits":252,"grown":51,"second":0,"under18":156,"senior":475,"employedBorn":9,"pairs":435,"links":966,"three":347,"parents":595,"married":870,"marriages":202,"q":[0,49.16,69.51,84.58,96.7],"bins":[0,195,12,97,381,387,83],"mean":62.24,"gini":0.2943,"adultGini":0.1841,"adultMedian":73.54,"top":17.89,"owners":544,"investors":844,"borrowers":20,"loans":97,"repaid":77,"migrants":0},{"r":106,"pop":1153,"births":210,"exits":257,"grown":56,"second":0,"under18":154,"senior":475,"employedBorn":16,"pairs":434,"links":964,"three":341,"parents":593,"married":868,"marriages":203,"q":[0,49.61,70.28,85.57,97.59],"bins":[0,195,15,83,373,397,90],"mean":62.9,"gini":0.2947,"adultGini":0.186,"adultMedian":74.57,"top":17.89,"owners":544,"investors":844,"borrowers":19,"loans":98,"repaid":79,"migrants":0},{"r":107,"pop":1154,"births":216,"exits":262,"grown":56,"second":0,"under18":160,"senior":475,"employedBorn":23,"pairs":434,"links":972,"three":344,"parents":596,"married":868,"marriages":206,"q":[0,49.62,70.75,86.27,98.04],"bins":[0,200,16,76,357,408,97],"mean":63.05,"gini":0.298,"adultGini":0.185,"adultMedian":75.38,"top":17.92,"owners":544,"investors":842,"borrowers":19,"loans":99,"repaid":80,"migrants":0},{"r":108,"pop":1150,"births":218,"exits":268,"grown":59,"second":0,"under18":159,"senior":475,"employedBorn":23,"pairs":430,"links":973,"three":343,"parents":595,"married":860,"marriages":207,"q":[0,50.06,71.5,86.78,98.4],"bins":[0,200,18,69,345,413,105],"mean":63.52,"gini":0.2981,"adultGini":0.1855,"adultMedian":76.31,"top":17.79,"owners":540,"investors":839,"borrowers":17,"loans":99,"repaid":82,"migrants":0},{"r":109,"pop":1145,"births":220,"exits":275,"grown":68,"second":0,"under18":152,"senior":474,"employedBorn":29,"pairs":429,"links":969,"three":341,"parents":596,"married":858,"marriages":208,"q":[0,50.35,71.83,87.19,98.82],"bins":[0,197,23,64,334,424,103],"mean":63.77,"gini":0.298,"adultGini":0.1905,"adultMedian":76.53,"top":17.82,"owners":536,"investors":835,"borrowers":17,"loans":100,"repaid":83,"migrants":0},{"r":110,"pop":1147,"births":223,"exits":276,"grown":73,"second":1,"under18":150,"senior":477,"employedBorn":29,"pairs":428,"links":971,"three":343,"parents":601,"married":856,"marriages":208,"q":[0,49.31,71.34,86.45,97.81],"bins":[0,195,28,68,349,412,95],"mean":63.14,"gini":0.2987,"adultGini":0.1932,"adultMedian":75.72,"top":17.81,"owners":535,"investors":836,"borrowers":16,"loans":100,"repaid":84,"migrants":0},{"r":111,"pop":1143,"births":225,"exits":282,"grown":77,"second":2,"under18":148,"senior":477,"employedBorn":37,"pairs":429,"links":972,"three":344,"parents":601,"married":858,"marriages":211,"q":[0,49.48,71.34,86.69,98.5],"bins":[0,197,28,65,342,410,101],"mean":63.24,"gini":0.3002,"adultGini":0.1962,"adultMedian":75.83,"top":17.93,"owners":533,"investors":832,"borrowers":14,"loans":101,"repaid":87,"migrants":0},{"r":112,"pop":1140,"births":227,"exits":287,"grown":78,"second":3,"under18":149,"senior":476,"employedBorn":41,"pairs":427,"links":971,"three":344,"parents":602,"married":854,"marriages":211,"q":[0,49.55,71.43,86.88,99.09],"bins":[0,192,35,61,331,413,108],"mean":63.51,"gini":0.3018,"adultGini":0.1969,"adultMedian":76.58,"top":17.92,"owners":530,"investors":831,"borrowers":12,"loans":101,"repaid":89,"migrants":0},{"r":113,"pop":1135,"births":229,"exits":294,"grown":82,"second":4,"under18":147,"senior":472,"employedBorn":41,"pairs":425,"links":968,"three":339,"parents":600,"married":850,"marriages":212,"q":[0,49.44,72.17,87.66,99.93],"bins":[0,192,37,59,318,415,114],"mean":63.93,"gini":0.3034,"adultGini":0.1997,"adultMedian":76.9,"top":18.04,"owners":527,"investors":824,"borrowers":12,"loans":101,"repaid":89,"migrants":0},{"r":114,"pop":1138,"births":237,"exits":299,"grown":82,"second":5,"under18":155,"senior":472,"employedBorn":47,"pairs":422,"links":980,"three":343,"parents":604,"married":844,"marriages":212,"q":[0,49.18,72.84,88.55,100.61],"bins":[0,196,41,53,310,421,117],"mean":64.18,"gini":0.3092,"adultGini":0.2003,"adultMedian":77.68,"top":18.22,"owners":522,"investors":822,"borrowers":11,"loans":101,"repaid":90,"migrants":0},{"r":115,"pop":1140,"births":241,"exits":301,"grown":84,"second":5,"under18":157,"senior":476,"employedBorn":51,"pairs":424,"links":988,"three":345,"parents":606,"married":847,"marriages":215,"q":[0,49.03,73.18,88.96,101.4],"bins":[0,198,43,51,301,420,127],"mean":64.52,"gini":0.3115,"adultGini":0.2016,"adultMedian":78.23,"top":18.28,"owners":523,"investors":823,"borrowers":13,"loans":103,"repaid":90,"migrants":0},{"r":116,"pop":1135,"births":242,"exits":307,"grown":88,"second":6,"under18":154,"senior":475,"employedBorn":56,"pairs":425,"links":986,"three":344,"parents":606,"married":849,"marriages":218,"q":[0,49.08,73.31,89.47,102.76],"bins":[0,195,47,51,290,418,134],"mean":64.85,"gini":0.3125,"adultGini":0.2045,"adultMedian":78.56,"top":18.4,"owners":521,"investors":820,"borrowers":12,"loans":103,"repaid":91,"migrants":0},{"r":117,"pop":1135,"births":244,"exits":309,"grown":92,"second":8,"under18":152,"senior":477,"employedBorn":56,"pairs":424,"links":987,"three":345,"parents":609,"married":847,"marriages":218,"q":[0,49.37,74.07,90.05,103.72],"bins":[0,195,49,46,284,421,140],"mean":65.2,"gini":0.3131,"adultGini":0.2069,"adultMedian":79.08,"top":18.4,"owners":520,"investors":819,"borrowers":13,"loans":104,"repaid":91,"migrants":0},{"r":118,"pop":1131,"births":250,"exits":319,"grown":95,"second":9,"under18":155,"senior":474,"employedBorn":59,"pairs":421,"links":984,"three":342,"parents":605,"married":841,"marriages":220,"q":[0,48.63,74.79,90.82,105.19],"bins":[0,196,54,41,275,412,153],"mean":65.46,"gini":0.3189,"adultGini":0.2107,"adultMedian":79.6,"top":18.63,"owners":511,"investors":813,"borrowers":13,"loans":104,"repaid":91,"migrants":0},{"r":119,"pop":1129,"births":251,"exits":322,"grown":100,"second":10,"under18":151,"senior":474,"employedBorn":63,"pairs":422,"links":980,"three":342,"parents":604,"married":843,"marriages":222,"q":[0,48.93,75.06,90.77,105.7],"bins":[0,191,60,40,273,408,157],"mean":65.64,"gini":0.32,"adultGini":0.215,"adultMedian":79.74,"top":18.67,"owners":509,"investors":810,"borrowers":12,"loans":104,"repaid":92,"migrants":0},{"r":120,"pop":1128,"births":255,"exits":327,"grown":104,"second":11,"under18":151,"senior":475,"employedBorn":71,"pairs":424,"links":983,"three":338,"parents":601,"married":847,"marriages":226,"q":[0,48.19,74,90.47,105.54],"bins":[0,191,64,42,280,401,150],"mean":65.21,"gini":0.3228,"adultGini":0.2182,"adultMedian":78.8,"top":18.82,"owners":506,"investors":807,"borrowers":12,"loans":104,"repaid":92,"migrants":0},{"r":121,"pop":1128,"births":257,"exits":329,"grown":108,"second":12,"under18":149,"senior":479,"employedBorn":73,"pairs":424,"links":985,"three":340,"parents":603,"married":847,"marriages":227,"q":[0,48.02,74.59,91.2,106.26],"bins":[0,190,67,40,272,402,157],"mean":65.6,"gini":0.3237,"adultGini":0.2208,"adultMedian":78.98,"top":18.88,"owners":506,"investors":806,"borrowers":12,"loans":104,"repaid":92,"migrants":0},{"r":122,"pop":1122,"births":257,"exits":335,"grown":113,"second":12,"under18":144,"senior":478,"employedBorn":77,"pairs":422,"links":979,"three":337,"parents":599,"married":843,"marriages":228,"q":[0,48.06,75.12,91.79,107.99],"bins":[0,184,73,39,264,396,166],"mean":66.1,"gini":0.3243,"adultGini":0.2248,"adultMedian":79.43,"top":19.05,"owners":504,"investors":807,"borrowers":12,"loans":105,"repaid":93,"migrants":0},{"r":123,"pop":1115,"births":258,"exits":343,"grown":114,"second":12,"under18":144,"senior":477,"employedBorn":81,"pairs":422,"links":972,"three":331,"parents":593,"married":843,"marriages":231,"q":[0,47.48,75.62,92.47,108.83],"bins":[0,183,75,36,257,394,170],"mean":66.54,"gini":0.3267,"adultGini":0.2268,"adultMedian":79.61,"top":19.16,"owners":502,"investors":805,"borrowers":10,"loans":105,"repaid":95,"migrants":0},{"r":124,"pop":1115,"births":263,"exits":348,"grown":116,"second":13,"under18":147,"senior":479,"employedBorn":82,"pairs":422,"links":980,"three":333,"parents":595,"married":843,"marriages":233,"q":[0,46.83,75.57,92.74,109.62],"bins":[0,185,78,35,253,391,173],"mean":66.53,"gini":0.3304,"adultGini":0.2287,"adultMedian":80.11,"top":19.3,"owners":500,"investors":806,"borrowers":11,"loans":106,"repaid":95,"migrants":0},{"r":125,"pop":1111,"births":263,"exits":352,"grown":119,"second":13,"under18":144,"senior":478,"employedBorn":83,"pairs":422,"links":976,"three":330,"parents":593,"married":843,"marriages":235,"q":[0,46.87,75.73,93.33,110.11],"bins":[0,180,83,32,246,388,182],"mean":66.99,"gini":0.33,"adultGini":0.2302,"adultMedian":80.42,"top":19.36,"owners":498,"investors":806,"borrowers":12,"loans":107,"repaid":95,"migrants":0},{"r":126,"pop":1110,"births":266,"exits":356,"grown":120,"second":15,"under18":146,"senior":476,"employedBorn":87,"pairs":421,"links":973,"three":327,"parents":595,"married":841,"marriages":236,"q":[0,45.94,76.17,94.15,112.06],"bins":[0,181,85,29,237,385,193],"mean":67.45,"gini":0.3325,"adultGini":0.2314,"adultMedian":80.61,"top":19.32,"owners":497,"investors":805,"borrowers":11,"loans":107,"repaid":96,"migrants":0},{"r":127,"pop":1107,"births":270,"exits":363,"grown":126,"second":15,"under18":144,"senior":477,"employedBorn":89,"pairs":418,"links":975,"three":324,"parents":589,"married":835,"marriages":237,"q":[0,44.92,76.74,94.69,113.08],"bins":[0,185,84,27,228,380,203],"mean":67.88,"gini":0.337,"adultGini":0.2378,"adultMedian":80.97,"top":19.71,"owners":492,"investors":801,"borrowers":11,"loans":108,"repaid":97,"migrants":0},{"r":128,"pop":1103,"births":271,"exits":368,"grown":128,"second":16,"under18":143,"senior":475,"employedBorn":93,"pairs":417,"links":974,"three":324,"parents":588,"married":833,"marriages":238,"q":[0,42.36,77.35,95.19,113.95],"bins":[0,181,89,24,225,374,210],"mean":68.31,"gini":0.3378,"adultGini":0.2391,"adultMedian":81.56,"top":19.82,"owners":490,"investors":797,"borrowers":10,"loans":108,"repaid":98,"migrants":0},{"r":129,"pop":1100,"births":272,"exits":372,"grown":132,"second":17,"under18":140,"senior":480,"employedBorn":99,"pairs":417,"links":975,"three":325,"parents":589,"married":833,"marriages":240,"q":[0,41.49,77.41,95.5,115.06],"bins":[0,179,92,22,225,367,215],"mean":68.58,"gini":0.3382,"adultGini":0.2416,"adultMedian":81.81,"top":19.71,"owners":488,"investors":795,"borrowers":10,"loans":108,"repaid":98,"migrants":0},{"r":130,"pop":1097,"births":274,"exits":377,"grown":134,"second":19,"under18":140,"senior":478,"employedBorn":103,"pairs":416,"links":973,"three":326,"parents":589,"married":831,"marriages":242,"q":[0,38.33,76.41,94.47,113.87],"bins":[0,180,91,25,228,372,201],"mean":68.05,"gini":0.3394,"adultGini":0.2427,"adultMedian":81.63,"top":19.85,"owners":487,"investors":796,"borrowers":10,"loans":108,"repaid":98,"migrants":0},{"r":131,"pop":1094,"births":274,"exits":380,"grown":139,"second":19,"under18":135,"senior":479,"employedBorn":107,"pairs":415,"links":972,"three":325,"parents":588,"married":829,"marriages":242,"q":[0,30.13,76.73,95.11,114.59],"bins":[0,174,95,27,220,369,209],"mean":68.46,"gini":0.3391,"adultGini":0.246,"adultMedian":81.51,"top":19.93,"owners":486,"investors":794,"borrowers":11,"loans":109,"repaid":98,"migrants":0},{"r":132,"pop":1092,"births":275,"exits":383,"grown":140,"second":20,"under18":135,"senior":484,"employedBorn":111,"pairs":416,"links":972,"three":326,"parents":589,"married":831,"marriages":244,"q":[0,27,77.44,95.63,114.86],"bins":[0,174,95,25,216,370,212],"mean":68.76,"gini":0.3396,"adultGini":0.2464,"adultMedian":81.91,"top":19.99,"owners":484,"investors":794,"borrowers":10,"loans":109,"repaid":99,"migrants":0},{"r":133,"pop":1089,"births":278,"exits":389,"grown":142,"second":21,"under18":136,"senior":480,"employedBorn":114,"pairs":416,"links":972,"three":321,"parents":585,"married":831,"marriages":246,"q":[0,26.3,77.53,95.7,116.48],"bins":[0,171,100,23,216,362,217],"mean":68.94,"gini":0.3422,"adultGini":0.2483,"adultMedian":82.1,"top":19.99,"owners":481,"investors":791,"borrowers":11,"loans":110,"repaid":99,"migrants":0},{"r":134,"pop":1081,"births":280,"exits":399,"grown":145,"second":22,"under18":135,"senior":478,"employedBorn":115,"pairs":413,"links":970,"three":317,"parents":583,"married":825,"marriages":248,"q":[0,24.43,78.33,96.77,119.25],"bins":[0,168,106,20,207,351,229],"mean":69.57,"gini":0.3451,"adultGini":0.2517,"adultMedian":82.62,"top":20.21,"owners":473,"investors":785,"borrowers":11,"loans":110,"repaid":99,"migrants":0},{"r":135,"pop":1081,"births":285,"exits":404,"grown":149,"second":27,"under18":136,"senior":476,"employedBorn":119,"pairs":412,"links":976,"three":317,"parents":585,"married":823,"marriages":249,"q":[0,22.98,78.54,97.45,119.99],"bins":[0,171,106,22,198,345,239],"mean":69.81,"gini":0.3476,"adultGini":0.2537,"adultMedian":83.21,"top":20.21,"owners":470,"investors":781,"borrowers":10,"loans":110,"repaid":100,"migrants":0},{"r":136,"pop":1081,"births":289,"exits":408,"grown":155,"second":30,"under18":134,"senior":475,"employedBorn":119,"pairs":413,"links":981,"three":319,"parents":586,"married":825,"marriages":252,"q":[0,23.4,78.68,98.05,120.75],"bins":[0,171,106,24,194,342,244],"mean":69.96,"gini":0.3495,"adultGini":0.2574,"adultMedian":83.15,"top":20.28,"owners":470,"investors":781,"borrowers":10,"loans":111,"repaid":101,"migrants":0},{"r":137,"pop":1075,"births":291,"exits":416,"grown":158,"second":31,"under18":133,"senior":472,"employedBorn":122,"pairs":411,"links":972,"three":310,"parents":580,"married":821,"marriages":252,"q":[0,23.11,79.33,98.97,121.84],"bins":[0,169,108,25,186,335,252],"mean":70.48,"gini":0.3521,"adultGini":0.2607,"adultMedian":83.78,"top":20.36,"owners":467,"investors":778,"borrowers":10,"loans":111,"repaid":101,"migrants":0},{"r":138,"pop":1077,"births":294,"exits":417,"grown":159,"second":31,"under18":135,"senior":478,"employedBorn":128,"pairs":413,"links":977,"three":310,"parents":579,"married":825,"marriages":254,"q":[0,23.17,79.31,98.63,121.96],"bins":[0,169,112,24,185,332,255],"mean":70.51,"gini":0.3529,"adultGini":0.2601,"adultMedian":83.94,"top":20.34,"owners":468,"investors":781,"borrowers":11,"loans":112,"repaid":101,"migrants":0},{"r":139,"pop":1071,"births":296,"exits":425,"grown":161,"second":31,"under18":135,"senior":474,"employedBorn":129,"pairs":408,"links":971,"three":304,"parents":574,"married":815,"marriages":254,"q":[0,22.86,79.94,99.86,122.63],"bins":[0,168,113,22,178,323,267],"mean":71.01,"gini":0.3545,"adultGini":0.2614,"adultMedian":84.66,"top":20.44,"owners":463,"investors":775,"borrowers":11,"loans":112,"repaid":101,"migrants":0},{"r":140,"pop":1067,"births":297,"exits":430,"grown":164,"second":32,"under18":133,"senior":476,"employedBorn":133,"pairs":409,"links":972,"three":305,"parents":575,"married":817,"marriages":257,"q":[0,23.29,78.55,99.42,122.24],"bins":[0,164,114,26,183,319,261],"mean":70.44,"gini":0.3552,"adultGini":0.2634,"adultMedian":83.92,"top":20.39,"owners":461,"investors":773,"borrowers":11,"loans":113,"repaid":102,"migrants":0},{"r":141,"pop":1063,"births":297,"exits":434,"grown":168,"second":32,"under18":129,"senior":476,"employedBorn":134,"pairs":408,"links":967,"three":301,"parents":572,"married":815,"marriages":257,"q":[0,23.9,78.89,99.98,122.36],"bins":[0,159,116,29,172,321,266],"mean":70.7,"gini":0.3547,"adultGini":0.2656,"adultMedian":84.05,"top":20.45,"owners":458,"investors":774,"borrowers":11,"loans":114,"repaid":103,"migrants":0},{"r":142,"pop":1061,"births":298,"exits":437,"grown":173,"second":33,"under18":125,"senior":478,"employedBorn":140,"pairs":409,"links":966,"three":299,"parents":570,"married":817,"marriages":259,"q":[0,24.14,78.99,100.08,122.44],"bins":[0,157,115,32,173,317,267],"mean":70.89,"gini":0.3548,"adultGini":0.2687,"adultMedian":84.12,"top":20.55,"owners":455,"investors":775,"borrowers":10,"loans":114,"repaid":104,"migrants":0},{"r":143,"pop":1057,"births":301,"exits":444,"grown":174,"second":36,"under18":127,"senior":476,"employedBorn":140,"pairs":409,"links":965,"three":297,"parents":568,"married":817,"marriages":263,"q":[0,23.94,79.37,100.53,122.95],"bins":[0,157,113,36,164,316,271],"mean":71.21,"gini":0.3574,"adultGini":0.2696,"adultMedian":84.68,"top":20.56,"owners":452,"investors":772,"borrowers":10,"loans":114,"repaid":104,"migrants":0},{"r":144,"pop":1055,"births":303,"exits":448,"grown":178,"second":38,"under18":125,"senior":476,"employedBorn":144,"pairs":408,"links":965,"three":295,"parents":567,"married":815,"marriages":264,"q":[0,24.3,79.25,100.84,123.46],"bins":[0,155,114,40,163,309,274],"mean":71.34,"gini":0.3592,"adultGini":0.2731,"adultMedian":84.75,"top":20.69,"owners":450,"investors":770,"borrowers":9,"loans":114,"repaid":105,"migrants":0},{"r":145,"pop":1053,"births":305,"exits":452,"grown":185,"second":40,"under18":120,"senior":479,"employedBorn":147,"pairs":406,"links":964,"three":293,"parents":566,"married":811,"marriages":264,"q":[0,24.61,79.91,101.37,123.97],"bins":[0,154,111,46,160,302,280],"mean":71.69,"gini":0.36,"adultGini":0.2777,"adultMedian":84.92,"top":20.83,"owners":449,"investors":768,"borrowers":10,"loans":115,"repaid":105,"migrants":0},{"r":146,"pop":1048,"births":307,"exits":459,"grown":190,"second":41,"under18":117,"senior":475,"employedBorn":152,"pairs":402,"links":962,"three":292,"parents":564,"married":803,"marriages":264,"q":[0,24.68,79.9,101.93,124.24],"bins":[0,150,115,47,158,292,286],"mean":71.86,"gini":0.3615,"adultGini":0.2813,"adultMedian":84.89,"top":20.8,"owners":448,"investors":764,"borrowers":11,"loans":116,"repaid":105,"migrants":0},{"r":147,"pop":1051,"births":313,"exits":462,"grown":191,"second":46,"under18":122,"senior":477,"employedBorn":156,"pairs":402,"links":969,"three":297,"parents":570,"married":803,"marriages":266,"q":[0,24.1,80.03,101.86,125.14],"bins":[0,153,115,48,155,291,289],"mean":71.62,"gini":0.364,"adultGini":0.2805,"adultMedian":85.22,"top":20.97,"owners":448,"investors":766,"borrowers":12,"loans":117,"repaid":105,"migrants":0},{"r":148,"pop":1046,"births":314,"exits":468,"grown":197,"second":47,"under18":117,"senior":481,"employedBorn":159,"pairs":403,"links":968,"three":297,"parents":569,"married":805,"marriages":269,"q":[0,23.81,79.35,102.37,125.71],"bins":[0,152,114,52,157,277,294],"mean":71.88,"gini":0.3656,"adultGini":0.2857,"adultMedian":85.02,"top":21.04,"owners":444,"investors":765,"borrowers":12,"loans":117,"repaid":105,"migrants":0},{"r":149,"pop":1040,"births":314,"exits":474,"grown":198,"second":47,"under18":116,"senior":476,"employedBorn":161,"pairs":400,"links":961,"three":292,"parents":565,"married":799,"marriages":269,"q":[0,23.95,79.43,102.1,126.67],"bins":[0,149,116,52,154,279,290],"mean":71.93,"gini":0.3661,"adultGini":0.2865,"adultMedian":85.09,"top":21,"owners":439,"investors":764,"borrowers":11,"loans":117,"repaid":106,"migrants":0},{"r":150,"pop":1037,"births":316,"exits":479,"grown":198,"second":48,"under18":118,"senior":477,"employedBorn":162,"pairs":400,"links":960,"three":287,"parents":562,"married":799,"marriages":272,"q":[0,24.36,79.13,101.41,125.65],"bins":[0,148,117,54,163,280,275],"mean":71.27,"gini":0.3674,"adultGini":0.2862,"adultMedian":84.24,"top":21.09,"owners":437,"investors":759,"borrowers":11,"loans":118,"repaid":107,"migrants":0},{"r":151,"pop":1034,"births":318,"exits":484,"grown":204,"second":50,"under18":114,"senior":476,"employedBorn":168,"pairs":400,"links":956,"three":283,"parents":560,"married":799,"marriages":273,"q":[0,24.82,79.44,102.37,126.9],"bins":[0,149,114,58,152,282,279],"mean":71.85,"gini":0.3688,"adultGini":0.2905,"adultMedian":84.47,"top":21.25,"owners":435,"investors":759,"borrowers":12,"loans":119,"repaid":107,"migrants":0},{"r":152,"pop":1030,"births":319,"exits":489,"grown":205,"second":51,"under18":114,"senior":475,"employedBorn":170,"pairs":398,"links":950,"three":282,"parents":558,"married":795,"marriages":274,"q":[0,24.61,79.97,103.36,127.26],"bins":[0,147,112,63,145,276,287],"mean":72.26,"gini":0.3699,"adultGini":0.2914,"adultMedian":84.83,"top":21.15,"owners":434,"investors":760,"borrowers":12,"loans":120,"repaid":108,"migrants":0},{"r":153,"pop":1024,"births":320,"exits":496,"grown":207,"second":52,"under18":113,"senior":473,"employedBorn":173,"pairs":398,"links":947,"three":278,"parents":554,"married":795,"marriages":277,"q":[0,24.84,79.79,103.37,127.81],"bins":[0,144,114,64,145,266,291],"mean":72.48,"gini":0.3724,"adultGini":0.2945,"adultMedian":84.94,"top":21.49,"owners":429,"investors":754,"borrowers":11,"loans":120,"repaid":109,"migrants":0},{"r":154,"pop":1023,"births":322,"exits":499,"grown":210,"second":54,"under18":112,"senior":476,"employedBorn":176,"pairs":399,"links":951,"three":282,"parents":558,"married":797,"marriages":279,"q":[0,25.09,79.68,103.46,127.83],"bins":[0,142,113,69,144,266,289],"mean":72.4,"gini":0.372,"adultGini":0.2948,"adultMedian":85.01,"top":21.47,"owners":428,"investors":753,"borrowers":11,"loans":120,"repaid":109,"migrants":0},{"r":155,"pop":1023,"births":327,"exits":504,"grown":216,"second":59,"under18":111,"senior":474,"employedBorn":183,"pairs":396,"links":954,"three":281,"parents":559,"married":791,"marriages":279,"q":[0,24.93,79.37,103.89,128.93],"bins":[0,145,113,71,145,259,290],"mean":72.36,"gini":0.375,"adultGini":0.2989,"adultMedian":84.92,"top":21.56,"owners":425,"investors":751,"borrowers":10,"loans":120,"repaid":110,"migrants":0},{"r":156,"pop":1020,"births":330,"exits":510,"grown":218,"second":62,"under18":112,"senior":475,"employedBorn":189,"pairs":397,"links":954,"three":279,"parents":557,"married":793,"marriages":282,"q":[0,25.05,79.7,104.66,129.7],"bins":[0,145,110,77,140,254,294],"mean":72.53,"gini":0.3778,"adultGini":0.3011,"adultMedian":85.32,"top":21.58,"owners":421,"investors":745,"borrowers":11,"loans":121,"repaid":110,"migrants":0},{"r":157,"pop":1019,"births":332,"exits":513,"grown":220,"second":64,"under18":112,"senior":477,"employedBorn":191,"pairs":397,"links":954,"three":277,"parents":557,"married":793,"marriages":283,"q":[0,24.75,80.51,104.93,129.94],"bins":[0,147,109,78,128,259,298],"mean":72.75,"gini":0.3778,"adultGini":0.301,"adultMedian":85.56,"top":21.57,"owners":418,"investors":751,"borrowers":9,"loans":121,"repaid":112,"migrants":0},{"r":158,"pop":1016,"births":334,"exits":518,"grown":223,"second":66,"under18":111,"senior":476,"employedBorn":197,"pairs":396,"links":955,"three":277,"parents":556,"married":791,"marriages":284,"q":[0,24.83,80.88,105.49,130.54],"bins":[0,145,112,79,124,256,300],"mean":72.91,"gini":0.3793,"adultGini":0.3032,"adultMedian":85.84,"top":21.71,"owners":416,"investors":751,"borrowers":8,"loans":122,"repaid":114,"migrants":0},{"r":159,"pop":1011,"births":335,"exits":524,"grown":225,"second":67,"under18":110,"senior":476,"employedBorn":198,"pairs":393,"links":952,"three":276,"parents":555,"married":785,"marriages":284,"q":[0,25.06,80.31,105.24,131.81],"bins":[0,141,112,84,124,251,299],"mean":72.93,"gini":0.3813,"adultGini":0.3058,"adultMedian":85.37,"top":21.96,"owners":412,"investors":746,"borrowers":7,"loans":122,"repaid":115,"migrants":0},{"r":160,"pop":1011,"births":339,"exits":528,"grown":227,"second":71,"under18":112,"senior":478,"employedBorn":198,"pairs":393,"links":955,"three":279,"parents":558,"married":785,"marriages":285,"q":[0,25.07,79.99,105.15,131.64],"bins":[0,146,106,89,123,247,300],"mean":72.72,"gini":0.3845,"adultGini":0.3078,"adultMedian":85.31,"top":22.2,"owners":410,"investors":744,"borrowers":8,"loans":123,"repaid":115,"migrants":0},{"r":161,"pop":1007,"births":341,"exits":534,"grown":229,"second":73,"under18":112,"senior":475,"employedBorn":204,"pairs":391,"links":951,"three":278,"parents":558,"married":781,"marriages":286,"q":[0,25.12,80.72,105.88,133.61],"bins":[0,143,109,91,115,243,306],"mean":73.18,"gini":0.3858,"adultGini":0.3089,"adultMedian":86.07,"top":22.13,"owners":407,"investors":741,"borrowers":8,"loans":124,"repaid":116,"migrants":0},{"r":162,"pop":1004,"births":342,"exits":538,"grown":237,"second":74,"under18":105,"senior":477,"employedBorn":205,"pairs":393,"links":949,"three":277,"parents":558,"married":785,"marriages":290,"q":[0,25.08,80.82,106.15,134.05],"bins":[0,137,114,93,113,236,311],"mean":73.34,"gini":0.3848,"adultGini":0.313,"adultMedian":85.49,"top":22.15,"owners":404,"investors":743,"borrowers":8,"loans":124,"repaid":116,"migrants":0},{"r":163,"pop":1002,"births":342,"exits":540,"grown":241,"second":74,"under18":101,"senior":477,"employedBorn":207,"pairs":393,"links":944,"three":275,"parents":556,"married":785,"marriages":291,"q":[0,25.73,81.18,106.95,133.94],"bins":[0,135,113,97,106,234,317],"mean":73.73,"gini":0.3832,"adultGini":0.314,"adultMedian":85.86,"top":22.07,"owners":405,"investors":746,"borrowers":10,"loans":127,"repaid":117,"migrants":0},{"r":164,"pop":995,"births":342,"exits":547,"grown":242,"second":74,"under18":100,"senior":474,"employedBorn":210,"pairs":389,"links":937,"three":269,"parents":551,"married":777,"marriages":291,"q":[0.01,25.59,81.96,108.18,135.76],"bins":[0,133,110,101,98,233,320],"mean":74.5,"gini":0.3842,"adultGini":0.3154,"adultMedian":86.72,"top":22.06,"owners":400,"investors":747,"borrowers":10,"loans":127,"repaid":117,"migrants":0},{"r":165,"pop":991,"births":343,"exits":552,"grown":244,"second":75,"under18":99,"senior":478,"employedBorn":216,"pairs":391,"links":930,"three":264,"parents":549,"married":781,"marriages":294,"q":[0.11,25.31,82.31,108.62,135.71],"bins":[0,133,113,99,94,232,320],"mean":74.64,"gini":0.3853,"adultGini":0.3171,"adultMedian":86.74,"top":22.2,"owners":399,"investors":744,"borrowers":11,"loans":128,"repaid":117,"migrants":0},{"r":166,"pop":990,"births":345,"exits":555,"grown":250,"second":77,"under18":95,"senior":482,"employedBorn":218,"pairs":390,"links":934,"three":268,"parents":553,"married":779,"marriages":295,"q":[2.41,25.74,82.31,108.72,135.02],"bins":[0,128,114,105,94,226,323],"mean":74.62,"gini":0.3845,"adultGini":0.3191,"adultMedian":86.4,"top":22.02,"owners":399,"investors":747,"borrowers":12,"loans":129,"repaid":117,"migrants":0},{"r":167,"pop":986,"births":348,"exits":562,"grown":251,"second":80,"under18":97,"senior":478,"employedBorn":220,"pairs":387,"links":933,"three":262,"parents":548,"married":773,"marriages":296,"q":[0.57,26.14,82.84,109,136.03],"bins":[0,127,116,107,87,224,325],"mean":74.92,"gini":0.3873,"adultGini":0.3205,"adultMedian":87.2,"top":22.23,"owners":397,"investors":741,"borrowers":13,"loans":130,"repaid":117,"migrants":0},{"r":168,"pop":983,"births":349,"exits":566,"grown":255,"second":81,"under18":94,"senior":478,"employedBorn":223,"pairs":386,"links":931,"three":261,"parents":548,"married":771,"marriages":297,"q":[2.32,26.11,83.13,109.23,136.44],"bins":[0,123,118,109,84,222,327],"mean":75.04,"gini":0.387,"adultGini":0.3222,"adultMedian":87.64,"top":22.26,"owners":398,"investors":741,"borrowers":14,"loans":132,"repaid":118,"migrants":0},{"r":169,"pop":981,"births":351,"exits":570,"grown":257,"second":83,"under18":94,"senior":478,"employedBorn":225,"pairs":384,"links":931,"three":259,"parents":544,"married":767,"marriages":297,"q":[2.36,25.91,83.42,109.63,138.69],"bins":[0,124,114,114,83,213,333],"mean":75.58,"gini":0.3901,"adultGini":0.3255,"adultMedian":87.41,"top":22.6,"owners":398,"investors":742,"borrowers":14,"loans":133,"repaid":119,"migrants":0},{"r":170,"pop":978,"births":355,"exits":577,"grown":257,"second":87,"under18":98,"senior":476,"employedBorn":227,"pairs":382,"links":932,"three":262,"parents":545,"married":763,"marriages":299,"q":[0.2,26.21,83.37,110.99,140.74],"bins":[0,128,107,119,75,215,334],"mean":75.93,"gini":0.3936,"adultGini":0.326,"adultMedian":88.51,"top":22.58,"owners":394,"investors":740,"borrowers":14,"loans":134,"repaid":120,"migrants":0},{"r":171,"pop":973,"births":358,"exits":585,"grown":258,"second":90,"under18":100,"senior":473,"employedBorn":229,"pairs":380,"links":927,"three":258,"parents":541,"married":759,"marriages":300,"q":[0,26.06,83.7,112.21,141.4],"bins":[0,130,105,122,70,208,338],"mean":76.44,"gini":0.3965,"adultGini":0.3274,"adultMedian":89.14,"top":22.74,"owners":387,"investors":734,"borrowers":14,"loans":134,"repaid":120,"migrants":0},{"r":172,"pop":970,"births":361,"exits":591,"grown":263,"second":93,"under18":98,"senior":473,"employedBorn":237,"pairs":378,"links":927,"three":256,"parents":541,"married":755,"marriages":301,"q":[0,25.66,83.68,113.58,142.9],"bins":[0,127,110,122,70,198,343],"mean":76.71,"gini":0.3986,"adultGini":0.331,"adultMedian":89.57,"top":22.67,"owners":384,"investors":735,"borrowers":14,"loans":134,"repaid":120,"migrants":0},{"r":173,"pop":972,"births":365,"exits":593,"grown":263,"second":97,"under18":102,"senior":474,"employedBorn":241,"pairs":380,"links":934,"three":261,"parents":546,"married":759,"marriages":303,"q":[0,25.46,83.22,113.45,142.73],"bins":[0,131,111,117,71,201,341],"mean":76.47,"gini":0.4005,"adultGini":0.3302,"adultMedian":89.39,"top":22.91,"owners":386,"investors":735,"borrowers":15,"loans":136,"repaid":121,"migrants":0},{"r":174,"pop":968,"births":366,"exits":598,"grown":266,"second":98,"under18":100,"senior":474,"employedBorn":242,"pairs":379,"links":933,"three":260,"parents":546,"married":757,"marriages":305,"q":[0,25.66,83.14,113.87,143.9],"bins":[0,128,107,123,72,195,343],"mean":76.68,"gini":0.4014,"adultGini":0.3324,"adultMedian":89.3,"top":22.84,"owners":383,"investors":730,"borrowers":17,"loans":138,"repaid":121,"migrants":0},{"r":175,"pop":964,"births":369,"exits":605,"grown":270,"second":101,"under18":99,"senior":475,"employedBorn":244,"pairs":377,"links":934,"three":256,"parents":542,"married":753,"marriages":306,"q":[0,25.93,83.08,113.91,144.67],"bins":[0,131,102,128,68,193,342],"mean":76.63,"gini":0.4023,"adultGini":0.3339,"adultMedian":89.29,"top":22.92,"owners":382,"investors":727,"borrowers":17,"loans":139,"repaid":122,"migrants":0},{"r":176,"pop":966,"births":372,"exits":606,"grown":271,"second":104,"under18":101,"senior":476,"employedBorn":250,"pairs":380,"links":939,"three":257,"parents":543,"married":759,"marriages":309,"q":[0,25.96,82.91,113.79,145.38],"bins":[0,132,97,135,68,192,342],"mean":76.55,"gini":0.403,"adultGini":0.3333,"adultMedian":89.18,"top":22.94,"owners":383,"investors":729,"borrowers":18,"loans":140,"repaid":122,"migrants":0},{"r":177,"pop":962,"births":374,"exits":612,"grown":272,"second":106,"under18":102,"senior":477,"employedBorn":251,"pairs":380,"links":939,"three":259,"parents":544,"married":759,"marriages":313,"q":[0,26.23,82.86,114.69,146.18],"bins":[0,133,96,136,68,187,342],"mean":76.86,"gini":0.4053,"adultGini":0.3347,"adultMedian":89.28,"top":23.17,"owners":382,"investors":727,"borrowers":19,"loans":141,"repaid":122,"migrants":0},{"r":178,"pop":957,"births":375,"exits":618,"grown":274,"second":107,"under18":101,"senior":476,"employedBorn":255,"pairs":378,"links":935,"three":257,"parents":543,"married":755,"marriages":313,"q":[0,26.68,82.75,115.44,146.2],"bins":[0,132,95,138,65,183,344],"mean":76.92,"gini":0.4053,"adultGini":0.3351,"adultMedian":89.53,"top":23.06,"owners":377,"investors":722,"borrowers":17,"loans":141,"repaid":124,"migrants":0},{"r":179,"pop":952,"births":375,"exits":623,"grown":274,"second":107,"under18":101,"senior":476,"employedBorn":257,"pairs":376,"links":927,"three":252,"parents":538,"married":751,"marriages":313,"q":[0,26.68,83.43,116.47,148.52],"bins":[0,132,94,137,64,175,350],"mean":77.61,"gini":0.4057,"adultGini":0.3352,"adultMedian":89.91,"top":23.14,"owners":373,"investors":724,"borrowers":17,"loans":141,"repaid":124,"migrants":0},{"r":180,"pop":946,"births":375,"exits":629,"grown":275,"second":107,"under18":100,"senior":473,"employedBorn":257,"pairs":375,"links":923,"three":248,"parents":535,"married":749,"marriages":315,"q":[0,26.57,82.6,114.69,146.99],"bins":[0,131,93,138,70,174,340],"mean":76.71,"gini":0.4059,"adultGini":0.3356,"adultMedian":88.41,"top":23.08,"owners":370,"investors":720,"borrowers":17,"loans":142,"repaid":125,"migrants":0},{"r":181,"pop":946,"births":378,"exits":632,"grown":278,"second":110,"under18":100,"senior":478,"employedBorn":258,"pairs":374,"links":923,"three":247,"parents":534,"married":747,"marriages":315,"q":[0,26.84,82.55,115.42,147.11],"bins":[0,131,96,137,68,169,345],"mean":76.92,"gini":0.407,"adultGini":0.3369,"adultMedian":88.77,"top":23.16,"owners":371,"investors":719,"borrowers":18,"loans":145,"repaid":127,"migrants":0},{"r":182,"pop":944,"births":381,"exits":637,"grown":280,"second":113,"under18":101,"senior":479,"employedBorn":263,"pairs":373,"links":921,"three":247,"parents":533,"married":745,"marriages":316,"q":[0,26.45,82.77,116.6,147.75],"bins":[0,133,87,143,65,167,349],"mean":77.43,"gini":0.4084,"adultGini":0.3375,"adultMedian":90.04,"top":23.25,"owners":369,"investors":719,"borrowers":19,"loans":146,"repaid":127,"migrants":0},{"r":183,"pop":937,"births":381,"exits":644,"grown":285,"second":113,"under18":96,"senior":476,"employedBorn":263,"pairs":369,"links":913,"three":243,"parents":527,"married":737,"marriages":316,"q":[0,27,82.99,117.62,149.53],"bins":[0,131,91,142,60,163,350],"mean":78.02,"gini":0.4092,"adultGini":0.3418,"adultMedian":90.43,"top":23.24,"owners":368,"investors":713,"borrowers":18,"loans":146,"repaid":128,"migrants":0},{"r":184,"pop":936,"births":385,"exits":649,"grown":289,"second":117,"under18":96,"senior":478,"employedBorn":266,"pairs":368,"links":918,"three":246,"parents":530,"married":735,"marriages":317,"q":[0,26.35,82.74,117.71,150.66],"bins":[0,131,95,140,60,161,349],"mean":78.02,"gini":0.4126,"adultGini":0.3455,"adultMedian":90.32,"top":23.49,"owners":364,"investors":711,"borrowers":19,"loans":147,"repaid":128,"migrants":0},{"r":185,"pop":936,"births":390,"exits":654,"grown":291,"second":122,"under18":99,"senior":478,"employedBorn":270,"pairs":367,"links":924,"three":247,"parents":531,"married":733,"marriages":318,"q":[0,25.57,83.06,118.03,151.99],"bins":[0,135,94,136,62,159,350],"mean":78.1,"gini":0.4154,"adultGini":0.3462,"adultMedian":90.98,"top":23.59,"owners":361,"investors":708,"borrowers":20,"loans":148,"repaid":128,"migrants":0},{"r":186,"pop":935,"births":394,"exits":659,"grown":294,"second":126,"under18":100,"senior":475,"employedBorn":271,"pairs":366,"links":929,"three":248,"parents":531,"married":731,"marriages":319,"q":[0,25.74,82.37,117.98,151.97],"bins":[0,134,93,140,63,157,348],"mean":77.91,"gini":0.4182,"adultGini":0.3485,"adultMedian":90.81,"top":23.76,"owners":361,"investors":706,"borrowers":19,"loans":150,"repaid":131,"migrants":0},{"r":187,"pop":932,"births":397,"exits":665,"grown":296,"second":129,"under18":101,"senior":474,"employedBorn":272,"pairs":364,"links":933,"three":249,"parents":531,"married":727,"marriages":319,"q":[0,25.93,81.74,117.72,151.71],"bins":[0,136,93,141,63,153,346],"mean":77.64,"gini":0.4195,"adultGini":0.349,"adultMedian":90.75,"top":23.87,"owners":356,"investors":701,"borrowers":19,"loans":150,"repaid":131,"migrants":0},{"r":188,"pop":928,"births":399,"exits":671,"grown":297,"second":131,"under18":102,"senior":473,"employedBorn":274,"pairs":361,"links":927,"three":241,"parents":525,"married":721,"marriages":320,"q":[0,25.83,82.35,119.81,152.57],"bins":[0,138,89,146,59,144,352],"mean":78.2,"gini":0.421,"adultGini":0.3496,"adultMedian":91.7,"top":23.7,"owners":353,"investors":697,"borrowers":18,"loans":151,"repaid":133,"migrants":0},{"r":189,"pop":930,"births":403,"exits":673,"grown":297,"second":135,"under18":106,"senior":476,"employedBorn":274,"pairs":361,"links":932,"three":242,"parents":525,"married":721,"marriages":321,"q":[0,25.54,82.03,120.53,153.2],"bins":[0,139,92,141,61,143,354],"mean":78.27,"gini":0.4227,"adultGini":0.3485,"adultMedian":91.81,"top":23.72,"owners":354,"investors":697,"borrowers":17,"loans":152,"repaid":135,"migrants":0},{"r":190,"pop":928,"births":405,"exits":677,"grown":298,"second":137,"under18":107,"senior":480,"employedBorn":275,"pairs":358,"links":933,"three":241,"parents":523,"married":715,"marriages":321,"q":[0,25.54,80.87,119.31,151.31],"bins":[0,140,90,146,59,144,349],"mean":77.39,"gini":0.424,"adultGini":0.349,"adultMedian":90.2,"top":23.95,"owners":351,"investors":701,"borrowers":17,"loans":152,"repaid":135,"migrants":0},{"r":191,"pop":920,"births":405,"exits":685,"grown":301,"second":137,"under18":104,"senior":475,"employedBorn":278,"pairs":357,"links":920,"three":231,"parents":515,"married":713,"marriages":322,"q":[0,25.7,81.11,121.14,153.32],"bins":[0,136,91,146,58,134,355],"mean":78.3,"gini":0.4251,"adultGini":0.3519,"adultMedian":91.33,"top":23.82,"owners":349,"investors":694,"borrowers":18,"loans":153,"repaid":135,"migrants":0},{"r":192,"pop":917,"births":406,"exits":689,"grown":303,"second":138,"under18":103,"senior":476,"employedBorn":280,"pairs":357,"links":918,"three":231,"parents":515,"married":713,"marriages":324,"q":[0,25.74,81.7,121.72,153.68],"bins":[0,134,92,146,57,133,355],"mean":78.5,"gini":0.4247,"adultGini":0.352,"adultMedian":91.6,"top":23.87,"owners":347,"investors":695,"borrowers":18,"loans":153,"repaid":135,"migrants":0},{"r":193,"pop":913,"births":407,"exits":694,"grown":305,"second":139,"under18":102,"senior":474,"employedBorn":285,"pairs":356,"links":912,"three":228,"parents":512,"married":711,"marriages":325,"q":[0,25.72,81.9,122.69,155.62],"bins":[0,135,90,147,55,126,360],"mean":79.22,"gini":0.4251,"adultGini":0.3528,"adultMedian":92.23,"top":23.92,"owners":345,"investors":693,"borrowers":18,"loans":153,"repaid":135,"migrants":0},{"r":194,"pop":909,"births":408,"exits":699,"grown":307,"second":140,"under18":101,"senior":475,"employedBorn":289,"pairs":355,"links":911,"three":229,"parents":512,"married":709,"marriages":327,"q":[0,25.54,81.69,123.11,158.87],"bins":[0,134,89,148,57,121,360],"mean":79.47,"gini":0.4269,"adultGini":0.3552,"adultMedian":92.18,"top":23.92,"owners":341,"investors":689,"borrowers":16,"loans":153,"repaid":137,"migrants":0},{"r":195,"pop":907,"births":410,"exits":703,"grown":313,"second":142,"under18":97,"senior":480,"employedBorn":291,"pairs":355,"links":910,"three":229,"parents":511,"married":709,"marriages":328,"q":[0,26.09,82.05,123.81,159.57],"bins":[0,137,82,149,59,119,361],"mean":79.74,"gini":0.4274,"adultGini":0.3589,"adultMedian":92.16,"top":24.03,"owners":341,"investors":686,"borrowers":17,"loans":155,"repaid":138,"migrants":0},{"r":196,"pop":903,"births":412,"exits":709,"grown":314,"second":144,"under18":98,"senior":475,"employedBorn":294,"pairs":352,"links":906,"three":226,"parents":506,"married":703,"marriages":328,"q":[0,25.97,82.14,123.95,160.93],"bins":[0,137,74,157,58,115,362],"mean":80.1,"gini":0.4301,"adultGini":0.3607,"adultMedian":92.39,"top":24.29,"owners":340,"investors":681,"borrowers":18,"loans":156,"repaid":138,"migrants":0},{"r":197,"pop":901,"births":413,"exits":712,"grown":314,"second":145,"under18":99,"senior":481,"employedBorn":296,"pairs":350,"links":904,"three":224,"parents":503,"married":699,"marriages":328,"q":[0,26.4,81.63,123.69,160.3],"bins":[0,136,76,158,56,114,361],"mean":80.07,"gini":0.4308,"adultGini":0.3605,"adultMedian":91.76,"top":24.42,"owners":341,"investors":682,"borrowers":19,"loans":158,"repaid":139,"migrants":0},{"r":198,"pop":899,"births":414,"exits":715,"grown":316,"second":146,"under18":98,"senior":481,"employedBorn":297,"pairs":351,"links":901,"three":224,"parents":500,"married":701,"marriages":330,"q":[0,26.35,81.28,123.82,160.59],"bins":[0,134,78,155,60,114,358],"mean":80.26,"gini":0.4311,"adultGini":0.3615,"adultMedian":91.43,"top":24.36,"owners":342,"investors":684,"borrowers":19,"loans":159,"repaid":140,"migrants":0},{"r":199,"pop":894,"births":418,"exits":724,"grown":318,"second":150,"under18":100,"senior":476,"employedBorn":297,"pairs":346,"links":904,"three":223,"parents":495,"married":691,"marriages":330,"q":[0,26.27,81.38,124.34,161.49],"bins":[0,134,76,157,57,111,359],"mean":80.53,"gini":0.4343,"adultGini":0.3631,"adultMedian":91.75,"top":24.62,"owners":336,"investors":680,"borrowers":20,"loans":160,"repaid":140,"migrants":0},{"r":200,"pop":892,"births":419,"exits":727,"grown":319,"second":151,"under18":100,"senior":473,"employedBorn":297,"pairs":347,"links":900,"three":220,"parents":492,"married":693,"marriages":331,"q":[0,26.58,79.96,123.71,159.71],"bins":[0,133,72,164,58,111,354],"mean":79.98,"gini":0.4351,"adultGini":0.3638,"adultMedian":90.8,"top":24.72,"owners":334,"investors":682,"borrowers":20,"loans":160,"repaid":140,"migrants":0},{"r":201,"pop":888,"births":419,"exits":731,"grown":320,"second":151,"under18":99,"senior":469,"employedBorn":298,"pairs":345,"links":893,"three":215,"parents":489,"married":689,"marriages":331,"q":[0,26.67,80.98,123.85,159.83],"bins":[0,132,69,168,56,110,353],"mean":80.23,"gini":0.4345,"adultGini":0.3635,"adultMedian":90.87,"top":24.55,"owners":333,"investors":683,"borrowers":20,"loans":161,"repaid":141,"migrants":0},{"r":202,"pop":883,"births":420,"exits":737,"grown":322,"second":152,"under18":98,"senior":463,"employedBorn":301,"pairs":344,"links":883,"three":205,"parents":483,"married":687,"marriages":332,"q":[0,27.09,81.37,124.8,159.88],"bins":[0,131,69,170,51,105,357],"mean":80.77,"gini":0.435,"adultGini":0.3645,"adultMedian":92.11,"top":24.69,"owners":331,"investors":679,"borrowers":21,"loans":164,"repaid":143,"migrants":0},{"r":203,"pop":880,"births":420,"exits":740,"grown":322,"second":152,"under18":98,"senior":460,"employedBorn":303,"pairs":342,"links":876,"three":200,"parents":480,"married":683,"marriages":332,"q":[0,27.28,82.22,125.51,161.95],"bins":[0,131,70,163,55,102,359],"mean":81.4,"gini":0.4348,"adultGini":0.3639,"adultMedian":93.07,"top":24.53,"owners":329,"investors":679,"borrowers":20,"loans":164,"repaid":144,"migrants":0},{"r":204,"pop":877,"births":421,"exits":744,"grown":327,"second":153,"under18":94,"senior":456,"employedBorn":305,"pairs":344,"links":873,"three":200,"parents":478,"married":687,"marriages":335,"q":[0,27.33,81.63,125.83,165.23],"bins":[0,130,67,166,55,99,360],"mean":81.91,"gini":0.436,"adultGini":0.3683,"adultMedian":92.95,"top":24.71,"owners":326,"investors":678,"borrowers":18,"loans":164,"repaid":146,"migrants":0},{"r":205,"pop":873,"births":422,"exits":749,"grown":330,"second":154,"under18":92,"senior":460,"employedBorn":296,"pairs":343,"links":866,"three":197,"parents":473,"married":685,"marriages":336,"q":[0,27.25,81.43,126.17,166.35],"bins":[0,128,70,163,54,97,361],"mean":82.36,"gini":0.4364,"adultGini":0.37,"adultMedian":93.23,"top":24.77,"owners":322,"investors":675,"borrowers":18,"loans":164,"repaid":146,"migrants":0},{"r":206,"pop":871,"births":423,"exits":752,"grown":332,"second":155,"under18":91,"senior":457,"employedBorn":298,"pairs":342,"links":866,"three":198,"parents":474,"married":683,"marriages":336,"q":[0,27.72,81.79,126.89,167.82],"bins":[0,129,66,164,56,95,361],"mean":82.85,"gini":0.4368,"adultGini":0.3711,"adultMedian":93.39,"top":24.82,"owners":321,"investors":674,"borrowers":19,"loans":165,"repaid":146,"migrants":0},{"r":207,"pop":865,"births":423,"exits":758,"grown":332,"second":155,"under18":91,"senior":458,"employedBorn":297,"pairs":341,"links":860,"three":193,"parents":470,"married":681,"marriages":338,"q":[0,27.95,81.21,127.83,169.55],"bins":[0,130,63,163,57,88,364],"mean":83.34,"gini":0.4375,"adultGini":0.3714,"adultMedian":94.01,"top":24.73,"owners":321,"investors":670,"borrowers":21,"loans":167,"repaid":146,"migrants":0},{"r":208,"pop":865,"births":426,"exits":761,"grown":334,"second":158,"under18":92,"senior":455,"employedBorn":298,"pairs":341,"links":862,"three":190,"parents":468,"married":681,"marriages":338,"q":[0,28.26,80.94,128.73,170.47],"bins":[0,128,68,161,58,83,367],"mean":83.45,"gini":0.439,"adultGini":0.3722,"adultMedian":94.14,"top":24.75,"owners":324,"investors":668,"borrowers":25,"loans":171,"repaid":146,"migrants":0},{"r":209,"pop":863,"births":426,"exits":763,"grown":335,"second":158,"under18":91,"senior":460,"employedBorn":291,"pairs":340,"links":859,"three":188,"parents":466,"married":679,"marriages":338,"q":[0,28.34,81.38,128.72,170.52],"bins":[0,128,62,166,56,84,367],"mean":83.78,"gini":0.4386,"adultGini":0.3724,"adultMedian":94.45,"top":24.84,"owners":324,"investors":669,"borrowers":26,"loans":172,"repaid":146,"migrants":0},{"r":210,"pop":861,"births":427,"exits":766,"grown":339,"second":159,"under18":88,"senior":457,"employedBorn":291,"pairs":339,"links":855,"three":184,"parents":463,"married":677,"marriages":339,"q":[0,28.47,81.01,128.84,170.98],"bins":[0,128,66,163,56,82,366],"mean":83.72,"gini":0.4383,"adultGini":0.3743,"adultMedian":93.93,"top":24.85,"owners":325,"investors":668,"borrowers":28,"loans":174,"repaid":146,"migrants":0},{"r":211,"pop":858,"births":428,"exits":770,"grown":341,"second":160,"under18":87,"senior":459,"employedBorn":287,"pairs":339,"links":854,"three":184,"parents":462,"married":677,"marriages":340,"q":[0,27.99,80.8,129.2,171.83],"bins":[0,127,63,166,57,78,367],"mean":84.08,"gini":0.4391,"adultGini":0.3758,"adultMedian":94.17,"top":24.73,"owners":323,"investors":666,"borrowers":28,"loans":174,"repaid":146,"migrants":0},{"r":212,"pop":853,"births":428,"exits":775,"grown":341,"second":160,"under18":87,"senior":454,"employedBorn":289,"pairs":338,"links":845,"three":179,"parents":457,"married":675,"marriages":341,"q":[0,28,81.86,131.15,174.05],"bins":[0,127,59,165,56,77,369],"mean":85.02,"gini":0.4385,"adultGini":0.3747,"adultMedian":95.76,"top":24.83,"owners":320,"investors":662,"borrowers":26,"loans":174,"repaid":148,"migrants":0},{"r":213,"pop":853,"births":430,"exits":777,"grown":342,"second":162,"under18":88,"senior":460,"employedBorn":282,"pairs":337,"links":847,"three":179,"parents":458,"married":673,"marriages":342,"q":[0,28.03,81.67,130.94,173.71],"bins":[0,128,56,168,56,76,369],"mean":85.02,"gini":0.4392,"adultGini":0.3746,"adultMedian":95.97,"top":24.82,"owners":319,"investors":663,"borrowers":26,"loans":175,"repaid":149,"migrants":0},{"r":214,"pop":848,"births":430,"exits":782,"grown":342,"second":162,"under18":88,"senior":455,"employedBorn":282,"pairs":336,"links":841,"three":175,"parents":453,"married":671,"marriages":342,"q":[0,28.4,81.68,131.75,176.44],"bins":[0,129,55,168,55,71,370],"mean":85.4,"gini":0.441,"adultGini":0.3763,"adultMedian":96.78,"top":24.92,"owners":316,"investors":659,"borrowers":28,"loans":177,"repaid":149,"migrants":0},{"r":215,"pop":844,"births":430,"exits":786,"grown":342,"second":162,"under18":88,"senior":455,"employedBorn":279,"pairs":333,"links":837,"three":174,"parents":451,"married":665,"marriages":342,"q":[0,28.54,82.85,131.8,178.3],"bins":[0,128,55,166,56,72,367],"mean":85.65,"gini":0.4411,"adultGini":0.3761,"adultMedian":96.59,"top":25.02,"owners":316,"investors":658,"borrowers":28,"loans":177,"repaid":149,"migrants":0},{"r":216,"pop":842,"births":433,"exits":791,"grown":343,"second":165,"under18":90,"senior":450,"employedBorn":281,"pairs":330,"links":835,"three":173,"parents":451,"married":659,"marriages":342,"q":[0,27.97,82.58,132.9,178.88],"bins":[0,131,56,164,55,65,371],"mean":85.85,"gini":0.4434,"adultGini":0.3768,"adultMedian":98.77,"top":25.12,"owners":315,"investors":654,"borrowers":28,"loans":177,"repaid":149,"migrants":0},{"r":217,"pop":840,"births":434,"exits":794,"grown":343,"second":166,"under18":91,"senior":453,"employedBorn":280,"pairs":330,"links":834,"three":174,"parents":451,"married":659,"marriages":343,"q":[0,28.45,82.24,133.15,179.26],"bins":[0,130,56,163,56,63,372],"mean":86.21,"gini":0.4436,"adultGini":0.376,"adultMedian":99.18,"top":24.97,"owners":314,"investors":653,"borrowers":29,"loans":178,"repaid":149,"migrants":0},{"r":218,"pop":836,"births":434,"exits":798,"grown":345,"second":166,"under18":89,"senior":449,"employedBorn":283,"pairs":330,"links":830,"three":172,"parents":447,"married":659,"marriages":344,"q":[0,28.82,82.62,134,180.02],"bins":[0,127,58,163,55,62,371],"mean":86.94,"gini":0.4454,"adultGini":0.3793,"adultMedian":99.11,"top":25.31,"owners":313,"investors":651,"borrowers":27,"loans":178,"repaid":151,"migrants":0},{"r":219,"pop":834,"births":437,"exits":803,"grown":348,"second":169,"under18":89,"senior":448,"employedBorn":279,"pairs":330,"links":831,"three":174,"parents":448,"married":659,"marriages":346,"q":[0,29.12,82.21,134.71,180.43],"bins":[0,129,56,165,53,62,369],"mean":87,"gini":0.447,"adultGini":0.3809,"adultMedian":99.18,"top":25.37,"owners":311,"investors":650,"borrowers":28,"loans":179,"repaid":151,"migrants":0},{"r":220,"pop":830,"births":438,"exits":808,"grown":349,"second":170,"under18":89,"senior":443,"employedBorn":281,"pairs":329,"links":827,"three":173,"parents":446,"married":657,"marriages":347,"q":[0,28.65,80.7,133.67,182.48],"bins":[0,129,55,166,52,64,364],"mean":86.25,"gini":0.4489,"adultGini":0.3827,"adultMedian":97.94,"top":25.36,"owners":310,"investors":647,"borrowers":28,"loans":179,"repaid":151,"migrants":0},{"r":221,"pop":829,"births":439,"exits":810,"grown":351,"second":171,"under18":88,"senior":446,"employedBorn":278,"pairs":328,"links":824,"three":173,"parents":446,"married":655,"marriages":347,"q":[0,28.59,81.23,135.27,182.28],"bins":[0,127,56,166,51,61,368],"mean":86.64,"gini":0.4485,"adultGini":0.383,"adultMedian":97.99,"top":25.36,"owners":309,"investors":646,"borrowers":27,"loans":180,"repaid":153,"migrants":0},{"r":222,"pop":825,"births":441,"exits":816,"grown":351,"second":173,"under18":90,"senior":440,"employedBorn":279,"pairs":328,"links":821,"three":171,"parents":444,"married":655,"marriages":350,"q":[0,28.58,81.02,135.85,183.83],"bins":[0,129,55,168,47,58,368],"mean":86.93,"gini":0.4502,"adultGini":0.3828,"adultMedian":100.11,"top":25.46,"owners":304,"investors":640,"borrowers":27,"loans":180,"repaid":153,"migrants":0},{"r":223,"pop":821,"births":441,"exits":820,"grown":355,"second":173,"under18":86,"senior":439,"employedBorn":280,"pairs":327,"links":817,"three":168,"parents":442,"married":653,"marriages":350,"q":[0,28.6,80.98,136.62,184.17],"bins":[0,127,54,168,49,55,368],"mean":87.2,"gini":0.4495,"adultGini":0.3851,"adultMedian":100.3,"top":25.52,"owners":303,"investors":640,"borrowers":25,"loans":180,"repaid":155,"migrants":0},{"r":224,"pop":815,"births":442,"exits":827,"grown":358,"second":174,"under18":84,"senior":436,"employedBorn":276,"pairs":326,"links":814,"three":167,"parents":441,"married":651,"marriages":352,"q":[0,28.06,80.59,136.53,183.7],"bins":[0,126,53,171,47,55,363],"mean":87.1,"gini":0.45,"adultGini":0.3868,"adultMedian":99.67,"top":25.4,"owners":299,"investors":634,"borrowers":25,"loans":181,"repaid":156,"migrants":0},{"r":225,"pop":814,"births":443,"exits":829,"grown":361,"second":175,"under18":82,"senior":439,"employedBorn":273,"pairs":326,"links":814,"three":167,"parents":440,"married":651,"marriages":353,"q":[0.04,28.15,80,136.36,183.54],"bins":[0,123,59,167,48,54,363],"mean":86.93,"gini":0.4492,"adultGini":0.3875,"adultMedian":99.26,"top":25.41,"owners":301,"investors":633,"borrowers":24,"loans":183,"repaid":159,"migrants":0},{"r":226,"pop":813,"births":443,"exits":830,"grown":361,"second":175,"under18":82,"senior":441,"employedBorn":271,"pairs":327,"links":812,"three":166,"parents":439,"married":653,"marriages":354,"q":[0.02,28.3,80.53,136.93,184.2],"bins":[0,123,58,166,50,51,365],"mean":87.39,"gini":0.448,"adultGini":0.3861,"adultMedian":99.98,"top":25.36,"owners":302,"investors":634,"borrowers":21,"loans":184,"repaid":163,"migrants":0},{"r":227,"pop":811,"births":446,"exits":835,"grown":365,"second":178,"under18":81,"senior":438,"employedBorn":269,"pairs":324,"links":812,"three":164,"parents":436,"married":647,"marriages":354,"q":[0.03,28.2,80.17,136.87,185.15],"bins":[0,125,55,166,51,53,361],"mean":87.29,"gini":0.4494,"adultGini":0.3883,"adultMedian":98.72,"top":25.45,"owners":300,"investors":631,"borrowers":23,"loans":186,"repaid":163,"migrants":0},{"r":228,"pop":808,"births":448,"exits":840,"grown":366,"second":180,"under18":82,"senior":437,"employedBorn":265,"pairs":322,"links":809,"three":165,"parents":434,"married":643,"marriages":354,"q":[0,28.07,79.65,137.22,185.68],"bins":[0,125,56,165,52,49,361],"mean":87.45,"gini":0.4514,"adultGini":0.3894,"adultMedian":99.32,"top":25.29,"owners":295,"investors":626,"borrowers":23,"loans":186,"repaid":163,"migrants":0},{"r":229,"pop":808,"births":451,"exits":843,"grown":369,"second":183,"under18":82,"senior":435,"employedBorn":264,"pairs":320,"links":811,"three":170,"parents":437,"married":639,"marriages":354,"q":[0,28.2,79.49,138.74,187.01],"bins":[0,127,56,165,49,47,364],"mean":87.97,"gini":0.4521,"adultGini":0.3902,"adultMedian":100.37,"top":25.24,"owners":295,"investors":625,"borrowers":24,"loans":187,"repaid":163,"migrants":0},{"r":230,"pop":800,"births":451,"exits":851,"grown":372,"second":183,"under18":79,"senior":431,"employedBorn":261,"pairs":318,"links":801,"three":166,"parents":432,"married":635,"marriages":356,"q":[0.07,28.09,77.99,138.19,184.97],"bins":[0,127,56,163,48,48,358],"mean":87.49,"gini":0.454,"adultGini":0.3942,"adultMedian":98.68,"top":25.29,"owners":288,"investors":620,"borrowers":23,"loans":187,"repaid":164,"migrants":0},{"r":231,"pop":798,"births":452,"exits":854,"grown":372,"second":184,"under18":80,"senior":428,"employedBorn":263,"pairs":316,"links":801,"three":166,"parents":431,"married":631,"marriages":356,"q":[0.04,28.39,78.34,139.05,186.23],"bins":[0,127,57,159,50,48,357],"mean":87.87,"gini":0.4537,"adultGini":0.3928,"adultMedian":99.21,"top":25.3,"owners":287,"investors":618,"borrowers":23,"loans":187,"repaid":164,"migrants":0},{"r":232,"pop":800,"births":455,"exits":855,"grown":374,"second":187,"under18":81,"senior":428,"employedBorn":265,"pairs":316,"links":805,"three":168,"parents":434,"married":631,"marriages":356,"q":[0,28.58,77.63,139.19,186.22],"bins":[0,129,54,163,50,45,359],"mean":87.76,"gini":0.4544,"adultGini":0.393,"adultMedian":99.84,"top":25.25,"owners":288,"investors":619,"borrowers":25,"loans":189,"repaid":164,"migrants":0},{"r":233,"pop":797,"births":456,"exits":859,"grown":375,"second":188,"under18":81,"senior":428,"employedBorn":261,"pairs":313,"links":802,"three":168,"parents":433,"married":625,"marriages":356,"q":[0,28.43,77.21,139.57,186.67],"bins":[0,128,56,160,51,47,355],"mean":88.03,"gini":0.455,"adultGini":0.3933,"adultMedian":99.09,"top":25.34,"owners":285,"investors":619,"borrowers":25,"loans":190,"repaid":165,"migrants":0},{"r":234,"pop":790,"births":456,"exits":866,"grown":375,"second":188,"under18":81,"senior":423,"employedBorn":260,"pairs":311,"links":794,"three":166,"parents":428,"married":621,"marriages":357,"q":[0,28.19,76.99,140.61,187.05],"bins":[0,127,56,162,46,44,355],"mean":88.64,"gini":0.4552,"adultGini":0.393,"adultMedian":100.46,"top":25.18,"owners":282,"investors":615,"borrowers":25,"loans":190,"repaid":165,"migrants":0},{"r":235,"pop":787,"births":456,"exits":869,"grown":375,"second":188,"under18":81,"senior":423,"employedBorn":259,"pairs":311,"links":792,"three":166,"parents":427,"married":621,"marriages":359,"q":[0,28.33,76.79,140.41,186.99],"bins":[0,126,53,163,49,42,354],"mean":88.53,"gini":0.455,"adultGini":0.3925,"adultMedian":100.26,"top":25.28,"owners":281,"investors":615,"borrowers":25,"loans":190,"repaid":165,"migrants":0},{"r":236,"pop":785,"births":457,"exits":872,"grown":375,"second":189,"under18":82,"senior":421,"employedBorn":262,"pairs":310,"links":787,"three":165,"parents":426,"married":619,"marriages":360,"q":[0,28.33,79.06,140.22,186.79],"bins":[0,126,50,160,52,44,353],"mean":88.79,"gini":0.4539,"adultGini":0.3902,"adultMedian":100.17,"top":25.33,"owners":278,"investors":615,"borrowers":23,"loans":190,"repaid":167,"migrants":0},{"r":237,"pop":780,"births":458,"exits":878,"grown":378,"second":190,"under18":80,"senior":421,"employedBorn":259,"pairs":308,"links":780,"three":161,"parents":421,"married":615,"marriages":360,"q":[0,28.5,78.99,140.97,188.16],"bins":[0,126,51,158,51,42,352],"mean":89.11,"gini":0.4555,"adultGini":0.3932,"adultMedian":100.69,"top":25.25,"owners":276,"investors":609,"borrowers":21,"loans":191,"repaid":170,"migrants":0},{"r":238,"pop":778,"births":458,"exits":880,"grown":381,"second":190,"under18":77,"senior":420,"employedBorn":258,"pairs":308,"links":780,"three":161,"parents":421,"married":615,"marriages":361,"q":[0.05,28.6,78.04,141,188.24],"bins":[0,126,49,156,55,41,351],"mean":89.2,"gini":0.4558,"adultGini":0.396,"adultMedian":100.1,"top":25.4,"owners":276,"investors":608,"borrowers":18,"loans":192,"repaid":174,"migrants":0},{"r":239,"pop":775,"births":458,"exits":883,"grown":381,"second":190,"under18":77,"senior":421,"employedBorn":257,"pairs":309,"links":776,"three":160,"parents":419,"married":617,"marriages":363,"q":[0.07,28.84,78.93,142.18,188.42],"bins":[0,122,52,155,54,42,350],"mean":89.5,"gini":0.454,"adultGini":0.3938,"adultMedian":100.42,"top":25.32,"owners":276,"investors":606,"borrowers":20,"loans":195,"repaid":175,"migrants":0},{"r":240,"pop":773,"births":459,"exits":886,"grown":385,"second":191,"under18":74,"senior":422,"employedBorn":257,"pairs":310,"links":773,"three":158,"parents":416,"married":619,"marriages":365,"q":[0.57,28.36,77.07,140.97,187.59],"bins":[0,121,54,158,51,47,342],"mean":88.66,"gini":0.4545,"adultGini":0.3967,"adultMedian":98.78,"top":25.46,"owners":275,"investors":604,"borrowers":19,"loans":196,"repaid":177,"migrants":0},{"r":241,"pop":767,"births":460,"exits":893,"grown":385,"second":192,"under18":75,"senior":418,"employedBorn":255,"pairs":308,"links":767,"three":155,"parents":412,"married":615,"marriages":366,"q":[0.25,27.96,76.6,141.98,187.99],"bins":[0,121,56,154,49,47,340],"mean":89.09,"gini":0.456,"adultGini":0.397,"adultMedian":98.89,"top":25.4,"owners":272,"investors":600,"borrowers":19,"loans":196,"repaid":177,"migrants":0},{"r":242,"pop":765,"births":461,"exits":896,"grown":390,"second":193,"under18":71,"senior":418,"employedBorn":255,"pairs":308,"links":761,"three":155,"parents":411,"married":615,"marriages":368,"q":[1.31,27.96,80.36,142.93,187.5],"bins":[0,124,52,152,49,47,341],"mean":89.35,"gini":0.4549,"adultGini":0.3992,"adultMedian":98.82,"top":25.36,"owners":270,"investors":601,"borrowers":21,"loans":198,"repaid":177,"migrants":0},{"r":243,"pop":764,"births":463,"exits":899,"grown":394,"second":195,"under18":69,"senior":416,"employedBorn":254,"pairs":307,"links":759,"three":154,"parents":410,"married":613,"marriages":368,"q":[1.32,27.85,80.9,144.06,188.05],"bins":[0,122,50,157,46,48,341],"mean":89.61,"gini":0.4549,"adultGini":0.4008,"adultMedian":98.79,"top":25.33,"owners":271,"investors":600,"borrowers":23,"loans":200,"repaid":177,"migrants":0},{"r":244,"pop":759,"births":463,"exits":904,"grown":397,"second":195,"under18":66,"senior":412,"employedBorn":256,"pairs":304,"links":751,"three":152,"parents":406,"married":607,"marriages":368,"q":[1.65,28.22,82.8,144.4,187.81],"bins":[0,119,53,154,43,50,340],"mean":90.18,"gini":0.4548,"adultGini":0.4029,"adultMedian":98.67,"top":25.19,"owners":268,"investors":597,"borrowers":23,"loans":201,"repaid":178,"migrants":0},{"r":245,"pop":754,"births":463,"exits":909,"grown":397,"second":195,"under18":66,"senior":410,"employedBorn":255,"pairs":302,"links":745,"three":150,"parents":403,"married":603,"marriages":368,"q":[1.79,28.49,84.05,146,189.28],"bins":[0,118,53,152,44,44,343],"mean":91.05,"gini":0.4557,"adultGini":0.4035,"adultMedian":99.55,"top":25.39,"owners":266,"investors":595,"borrowers":21,"loans":201,"repaid":180,"migrants":0},{"r":246,"pop":752,"births":463,"exits":911,"grown":399,"second":195,"under18":64,"senior":409,"employedBorn":255,"pairs":303,"links":745,"three":150,"parents":403,"married":605,"marriages":369,"q":[2.12,28.85,83.15,146.31,188.49],"bins":[0,117,53,149,48,44,341],"mean":91.06,"gini":0.4538,"adultGini":0.403,"adultMedian":99.48,"top":25.29,"owners":265,"investors":594,"borrowers":21,"loans":202,"repaid":181,"migrants":0},{"r":247,"pop":749,"births":464,"exits":915,"grown":403,"second":196,"under18":61,"senior":407,"employedBorn":253,"pairs":300,"links":743,"three":149,"parents":401,"married":599,"marriages":369,"q":[2.31,29.08,82.95,146.66,190.36],"bins":[0,116,53,150,47,41,342],"mean":91.34,"gini":0.455,"adultGini":0.4066,"adultMedian":99.33,"top":25.23,"owners":263,"investors":592,"borrowers":21,"loans":203,"repaid":182,"migrants":0},{"r":248,"pop":746,"births":466,"exits":920,"grown":405,"second":198,"under18":61,"senior":406,"employedBorn":249,"pairs":298,"links":740,"three":152,"parents":401,"married":595,"marriages":370,"q":[2.35,28.73,84.02,148.32,190.39],"bins":[0,117,54,146,46,42,341],"mean":91.57,"gini":0.4551,"adultGini":0.4065,"adultMedian":99.44,"top":25.24,"owners":260,"investors":588,"borrowers":21,"loans":203,"repaid":182,"migrants":0},{"r":249,"pop":745,"births":468,"exits":923,"grown":405,"second":200,"under18":63,"senior":405,"employedBorn":247,"pairs":299,"links":741,"three":151,"parents":401,"married":597,"marriages":371,"q":[2.29,28.61,82.54,147.97,190.7],"bins":[0,119,51,149,46,40,340],"mean":91.47,"gini":0.457,"adultGini":0.4068,"adultMedian":99.35,"top":25.4,"owners":259,"investors":586,"borrowers":21,"loans":203,"repaid":182,"migrants":0},{"r":250,"pop":738,"births":468,"exits":930,"grown":405,"second":200,"under18":63,"senior":399,"employedBorn":249,"pairs":294,"links":728,"three":149,"parents":394,"married":587,"marriages":371,"q":[2.17,28.09,84.2,147.6,189.59],"bins":[0,118,52,147,42,40,339],"mean":91.46,"gini":0.4558,"adultGini":0.405,"adultMedian":100.32,"top":25.21,"owners":254,"investors":580,"borrowers":20,"loans":203,"repaid":183,"migrants":0},{"r":251,"pop":737,"births":469,"exits":932,"grown":406,"second":201,"under18":63,"senior":401,"employedBorn":248,"pairs":295,"links":727,"three":148,"parents":394,"married":589,"marriages":372,"q":[2.09,28.37,84.4,147.42,189.09],"bins":[0,117,51,150,41,40,338],"mean":91.5,"gini":0.4569,"adultGini":0.4061,"adultMedian":100.7,"top":25.4,"owners":254,"investors":579,"borrowers":19,"loans":204,"repaid":185,"migrants":0},{"r":252,"pop":735,"births":470,"exits":935,"grown":407,"second":202,"under18":63,"senior":399,"employedBorn":247,"pairs":296,"links":729,"three":150,"parents":396,"married":591,"marriages":374,"q":[2.15,28.47,83.57,147.49,188.95],"bins":[0,118,51,148,43,39,336],"mean":91.34,"gini":0.4574,"adultGini":0.4065,"adultMedian":100.09,"top":25.55,"owners":253,"investors":579,"borrowers":20,"loans":206,"repaid":186,"migrants":0},{"r":253,"pop":732,"births":471,"exits":939,"grown":408,"second":203,"under18":63,"senior":400,"employedBorn":242,"pairs":295,"links":728,"three":150,"parents":394,"married":589,"marriages":375,"q":[2.1,28.68,82.75,147.37,188.28],"bins":[0,115,55,144,44,42,332],"mean":90.93,"gini":0.456,"adultGini":0.4048,"adultMedian":98.41,"top":25.43,"owners":251,"investors":577,"borrowers":21,"loans":208,"repaid":187,"migrants":0},{"r":254,"pop":725,"births":472,"exits":947,"grown":410,"second":204,"under18":62,"senior":393,"employedBorn":245,"pairs":290,"links":722,"three":151,"parents":392,"married":579,"marriages":375,"q":[2.15,28.38,80.21,147.63,188.93],"bins":[0,115,54,144,43,40,329],"mean":91.32,"gini":0.4586,"adultGini":0.408,"adultMedian":98.2,"top":25.5,"owners":247,"investors":570,"borrowers":22,"loans":209,"repaid":187,"migrants":0},{"r":255,"pop":723,"births":473,"exits":950,"grown":410,"second":205,"under18":63,"senior":392,"employedBorn":248,"pairs":291,"links":720,"three":151,"parents":392,"married":581,"marriages":376,"q":[2.1,28.7,80.79,148.35,189.93],"bins":[0,115,51,147,43,39,328],"mean":91.76,"gini":0.4589,"adultGini":0.4072,"adultMedian":98.95,"top":25.55,"owners":246,"investors":567,"borrowers":23,"loans":210,"repaid":187,"migrants":0},{"r":256,"pop":726,"births":477,"exits":951,"grown":412,"second":209,"under18":65,"senior":393,"employedBorn":250,"pairs":291,"links":726,"three":159,"parents":399,"married":581,"marriages":377,"q":[2,27.83,79.13,147.99,189.75],"bins":[0,116,53,146,44,38,329],"mean":91.34,"gini":0.46,"adultGini":0.4069,"adultMedian":99.34,"top":25.52,"owners":245,"investors":569,"borrowers":22,"loans":210,"repaid":188,"migrants":0},{"r":257,"pop":721,"births":478,"exits":957,"grown":413,"second":210,"under18":65,"senior":390,"employedBorn":247,"pairs":290,"links":722,"three":159,"parents":398,"married":579,"marriages":378,"q":[1.91,27.95,77.2,148.16,189.85],"bins":[0,116,52,143,45,40,325],"mean":91.09,"gini":0.4578,"adultGini":0.4041,"adultMedian":98.27,"top":25.33,"owners":241,"investors":565,"borrowers":20,"loans":211,"repaid":191,"migrants":0},{"r":258,"pop":720,"births":480,"exits":960,"grown":414,"second":212,"under18":66,"senior":392,"employedBorn":245,"pairs":290,"links":722,"three":159,"parents":398,"married":579,"marriages":379,"q":[1.87,27.79,80.27,147.96,188.73],"bins":[0,114,55,143,44,38,326],"mean":91.02,"gini":0.4579,"adultGini":0.4032,"adultMedian":99.37,"top":25.07,"owners":241,"investors":562,"borrowers":22,"loans":213,"repaid":191,"migrants":0},{"r":259,"pop":717,"births":480,"exits":963,"grown":418,"second":212,"under18":62,"senior":390,"employedBorn":246,"pairs":289,"links":718,"three":156,"parents":396,"married":577,"marriages":379,"q":[2.52,27.57,80.05,148.14,187.87],"bins":[0,110,56,145,45,35,326],"mean":91.24,"gini":0.4579,"adultGini":0.4066,"adultMedian":99.13,"top":25.18,"owners":242,"investors":559,"borrowers":23,"loans":215,"repaid":192,"migrants":0},{"r":260,"pop":716,"births":482,"exits":966,"grown":419,"second":214,"under18":63,"senior":390,"employedBorn":247,"pairs":287,"links":718,"three":158,"parents":396,"married":573,"marriages":379,"q":[2.53,27.6,81.68,148.87,188.17],"bins":[0,113,53,143,46,33,328],"mean":91.32,"gini":0.4576,"adultGini":0.4053,"adultMedian":100.88,"top":25.18,"owners":244,"investors":556,"borrowers":25,"loans":217,"repaid":192,"migrants":0},{"r":261,"pop":713,"births":483,"exits":970,"grown":419,"second":215,"under18":64,"senior":389,"employedBorn":246,"pairs":285,"links":713,"three":158,"parents":393,"married":569,"marriages":379,"q":[2.46,27.65,82.04,149.15,188.34],"bins":[0,112,54,140,46,35,326],"mean":91.63,"gini":0.4574,"adultGini":0.4039,"adultMedian":100.74,"top":25.26,"owners":240,"investors":554,"borrowers":24,"loans":217,"repaid":193,"migrants":0},{"r":262,"pop":709,"births":484,"exits":975,"grown":420,"second":216,"under18":64,"senior":384,"employedBorn":246,"pairs":285,"links":709,"three":157,"parents":390,"married":569,"marriages":381,"q":[2.32,27.22,82.15,150.23,190.18],"bins":[0,109,55,142,45,33,325],"mean":92.08,"gini":0.4583,"adultGini":0.4045,"adultMedian":101.11,"top":25.1,"owners":237,"investors":550,"borrowers":23,"loans":217,"repaid":194,"migrants":0},{"r":263,"pop":706,"births":484,"exits":978,"grown":420,"second":216,"under18":64,"senior":383,"employedBorn":244,"pairs":285,"links":707,"three":156,"parents":389,"married":569,"marriages":381,"q":[2.5,27.34,81.75,150.6,191.88],"bins":[0,108,53,141,49,33,322],"mean":92.24,"gini":0.4581,"adultGini":0.4041,"adultMedian":100.75,"top":25.21,"owners":237,"investors":549,"borrowers":22,"loans":217,"repaid":195,"migrants":0},{"r":264,"pop":704,"births":485,"exits":981,"grown":421,"second":217,"under18":64,"senior":383,"employedBorn":242,"pairs":282,"links":704,"three":156,"parents":386,"married":563,"marriages":381,"q":[2.69,27.43,83.18,150.9,192.53],"bins":[0,108,53,135,51,36,321],"mean":92.74,"gini":0.4566,"adultGini":0.4022,"adultMedian":101.06,"top":25.16,"owners":236,"investors":548,"borrowers":22,"loans":217,"repaid":195,"migrants":0},{"r":265,"pop":698,"births":485,"exits":987,"grown":422,"second":217,"under18":63,"senior":381,"employedBorn":239,"pairs":281,"links":698,"three":153,"parents":383,"married":561,"marriages":383,"q":[2.96,27.82,82.69,153.63,196.03],"bins":[0,105,56,132,52,34,319],"mean":93.49,"gini":0.4576,"adultGini":0.4038,"adultMedian":101.44,"top":25.05,"owners":231,"investors":542,"borrowers":22,"loans":217,"repaid":195,"migrants":0},{"r":266,"pop":696,"births":486,"exits":990,"grown":423,"second":218,"under18":63,"senior":380,"employedBorn":238,"pairs":282,"links":696,"three":152,"parents":383,"married":563,"marriages":384,"q":[3.18,27.94,82.48,155.48,196.34],"bins":[0,104,58,130,54,30,320],"mean":93.81,"gini":0.4572,"adultGini":0.4032,"adultMedian":101.63,"top":24.98,"owners":232,"investors":541,"borrowers":24,"loans":220,"repaid":196,"migrants":0},{"r":267,"pop":694,"births":487,"exits":993,"grown":423,"second":219,"under18":64,"senior":380,"employedBorn":235,"pairs":283,"links":690,"three":152,"parents":382,"married":565,"marriages":387,"q":[3.05,27.68,85.77,155.64,196.18],"bins":[0,105,57,127,53,32,320],"mean":94.2,"gini":0.4555,"adultGini":0.4001,"adultMedian":102.85,"top":24.9,"owners":229,"investors":538,"borrowers":24,"loans":220,"repaid":196,"migrants":0},{"r":268,"pop":688,"births":488,"exits":1000,"grown":426,"second":220,"under18":62,"senior":374,"employedBorn":236,"pairs":278,"links":686,"three":150,"parents":378,"married":555,"marriages":387,"q":[3.63,28.01,83.26,158.08,197.46],"bins":[0,104,58,128,50,30,318],"mean":94.92,"gini":0.4594,"adultGini":0.4058,"adultMedian":102.04,"top":25.17,"owners":226,"investors":532,"borrowers":22,"loans":220,"repaid":198,"migrants":0},{"r":269,"pop":688,"births":490,"exits":1002,"grown":426,"second":222,"under18":64,"senior":376,"employedBorn":234,"pairs":278,"links":688,"three":151,"parents":379,"married":555,"marriages":388,"q":[2.84,28.34,82.24,158.39,197.32],"bins":[0,103,61,128,49,31,316],"mean":94.97,"gini":0.4613,"adultGini":0.4061,"adultMedian":101.82,"top":25.33,"owners":225,"investors":532,"borrowers":22,"loans":221,"repaid":199,"migrants":0},{"r":270,"pop":683,"births":490,"exits":1007,"grown":427,"second":222,"under18":63,"senior":377,"employedBorn":229,"pairs":277,"links":684,"three":148,"parents":377,"married":553,"marriages":388,"q":[2.97,28.54,82.24,158.01,197.37],"bins":[0,101,62,126,50,28,316],"mean":95.24,"gini":0.4605,"adultGini":0.4057,"adultMedian":102.96,"top":25.4,"owners":224,"investors":527,"borrowers":22,"loans":222,"repaid":200,"migrants":0},{"r":271,"pop":680,"births":490,"exits":1010,"grown":428,"second":222,"under18":62,"senior":375,"employedBorn":228,"pairs":274,"links":680,"three":148,"parents":375,"married":547,"marriages":388,"q":[2.9,28.22,83.21,158.95,197.74],"bins":[0,100,62,122,51,30,315],"mean":95.73,"gini":0.4595,"adultGini":0.4052,"adultMedian":102.64,"top":25.13,"owners":223,"investors":526,"borrowers":21,"loans":222,"repaid":201,"migrants":0},{"r":272,"pop":676,"births":491,"exits":1015,"grown":428,"second":223,"under18":63,"senior":375,"employedBorn":224,"pairs":272,"links":680,"three":148,"parents":374,"married":543,"marriages":388,"q":[2.74,27.9,81.51,159,197.01],"bins":[0,100,62,121,51,31,311],"mean":95.17,"gini":0.4591,"adultGini":0.4035,"adultMedian":101.67,"top":25.15,"owners":220,"investors":523,"borrowers":18,"loans":222,"repaid":204,"migrants":0},{"r":273,"pop":678,"births":493,"exits":1015,"grown":430,"second":225,"under18":63,"senior":376,"employedBorn":227,"pairs":272,"links":684,"three":150,"parents":376,"married":543,"marriages":388,"q":[2.83,27.93,80.67,158.38,196.9],"bins":[0,99,65,119,53,31,311],"mean":95.02,"gini":0.4593,"adultGini":0.4039,"adultMedian":100.98,"top":25.11,"owners":222,"investors":524,"borrowers":18,"loans":222,"repaid":204,"migrants":0},{"r":274,"pop":675,"births":494,"exits":1019,"grown":430,"second":226,"under18":64,"senior":378,"employedBorn":222,"pairs":271,"links":679,"three":146,"parents":372,"married":541,"marriages":389,"q":[2.29,27.98,82.56,160.7,198.04],"bins":[0,95,68,118,53,28,313],"mean":95.67,"gini":0.4585,"adultGini":0.4018,"adultMedian":102.88,"top":25.05,"owners":222,"investors":521,"borrowers":18,"loans":222,"repaid":204,"migrants":0},{"r":275,"pop":671,"births":496,"exits":1025,"grown":430,"second":228,"under18":66,"senior":373,"employedBorn":221,"pairs":270,"links":677,"three":145,"parents":370,"married":539,"marriages":390,"q":[1.36,27.08,77.2,161.86,199.59],"bins":[0,95,70,114,56,27,309],"mean":96.41,"gini":0.4622,"adultGini":0.4035,"adultMedian":103.29,"top":25.47,"owners":221,"investors":516,"borrowers":19,"loans":223,"repaid":204,"migrants":0},{"r":276,"pop":666,"births":496,"exits":1030,"grown":433,"second":228,"under18":63,"senior":368,"employedBorn":222,"pairs":270,"links":674,"three":142,"parents":368,"married":539,"marriages":391,"q":[1.83,27.06,73.11,161.98,199.41],"bins":[0,93,70,114,57,25,307],"mean":96.29,"gini":0.461,"adultGini":0.4047,"adultMedian":103.34,"top":25.19,"owners":218,"investors":513,"borrowers":18,"loans":223,"repaid":205,"migrants":0},{"r":277,"pop":661,"births":497,"exits":1036,"grown":434,"second":229,"under18":63,"senior":362,"employedBorn":222,"pairs":268,"links":671,"three":143,"parents":367,"married":535,"marriages":392,"q":[1.5,26.29,72.61,162.79,200.06],"bins":[0,94,69,112,57,25,304],"mean":96.55,"gini":0.4619,"adultGini":0.4053,"adultMedian":103.08,"top":25.42,"owners":212,"investors":510,"borrowers":18,"loans":223,"repaid":205,"migrants":0},{"r":278,"pop":658,"births":497,"exits":1039,"grown":434,"second":229,"under18":63,"senior":365,"employedBorn":217,"pairs":267,"links":668,"three":142,"parents":365,"married":533,"marriages":392,"q":[1.84,26.31,71.76,163.71,200.76],"bins":[0,92,70,113,55,25,303],"mean":97.04,"gini":0.462,"adultGini":0.405,"adultMedian":103.73,"top":25.25,"owners":210,"investors":510,"borrowers":17,"loans":223,"repaid":206,"migrants":0},{"r":279,"pop":656,"births":497,"exits":1041,"grown":437,"second":229,"under18":60,"senior":364,"employedBorn":217,"pairs":265,"links":664,"three":142,"parents":363,"married":529,"marriages":392,"q":[2.56,25.85,77.06,163.7,200.58],"bins":[0,90,67,116,54,23,306],"mean":97.48,"gini":0.4597,"adultGini":0.4053,"adultMedian":104.11,"top":25.2,"owners":210,"investors":509,"borrowers":17,"loans":224,"repaid":207,"migrants":0},{"r":280,"pop":651,"births":497,"exits":1046,"grown":438,"second":229,"under18":59,"senior":361,"employedBorn":216,"pairs":264,"links":656,"three":138,"parents":358,"married":527,"marriages":393,"q":[2.79,25.79,76.72,162.54,199.2],"bins":[0,89,68,118,49,24,303],"mean":97.51,"gini":0.4614,"adultGini":0.4077,"adultMedian":106.08,"top":25.52,"owners":209,"investors":506,"borrowers":17,"loans":224,"repaid":207,"migrants":0},{"r":281,"pop":650,"births":498,"exits":1048,"grown":439,"second":230,"under18":59,"senior":359,"employedBorn":216,"pairs":263,"links":654,"three":139,"parents":358,"married":525,"marriages":393,"q":[2.63,26.01,79.46,163.06,199.84],"bins":[0,87,72,112,52,25,302],"mean":97.79,"gini":0.461,"adultGini":0.4072,"adultMedian":105.8,"top":25.18,"owners":210,"investors":505,"borrowers":17,"loans":225,"repaid":208,"migrants":0},{"r":282,"pop":645,"births":498,"exits":1053,"grown":441,"second":230,"under18":57,"senior":357,"employedBorn":216,"pairs":260,"links":646,"three":139,"parents":354,"married":519,"marriages":393,"q":[2.73,26.06,85.65,163.96,202.27],"bins":[0,86,70,107,54,23,305],"mean":98.85,"gini":0.4585,"adultGini":0.406,"adultMedian":106.7,"top":25.16,"owners":212,"investors":501,"borrowers":19,"loans":228,"repaid":209,"migrants":0},{"r":283,"pop":644,"births":500,"exits":1056,"grown":441,"second":232,"under18":59,"senior":360,"employedBorn":210,"pairs":259,"links":646,"three":139,"parents":354,"married":517,"marriages":393,"q":[2.43,26.18,85.46,165.25,203.79],"bins":[0,86,70,106,55,22,305],"mean":99.29,"gini":0.4594,"adultGini":0.4049,"adultMedian":107.14,"top":25.21,"owners":212,"investors":499,"borrowers":21,"loans":230,"repaid":209,"migrants":0},{"r":284,"pop":642,"births":502,"exits":1060,"grown":442,"second":234,"under18":60,"senior":358,"employedBorn":209,"pairs":259,"links":644,"three":137,"parents":351,"married":517,"marriages":394,"q":[1.98,26.54,85.32,166.14,204.02],"bins":[0,86,69,108,54,21,304],"mean":99.5,"gini":0.4603,"adultGini":0.4046,"adultMedian":107.61,"top":25.22,"owners":209,"investors":499,"borrowers":22,"loans":231,"repaid":209,"migrants":0},{"r":285,"pop":637,"births":502,"exits":1065,"grown":443,"second":234,"under18":59,"senior":355,"employedBorn":208,"pairs":256,"links":634,"three":134,"parents":346,"married":511,"marriages":394,"q":[2.16,26.13,92.17,166.35,206.63],"bins":[0,86,69,106,50,21,305],"mean":100.48,"gini":0.4582,"adultGini":0.4029,"adultMedian":111.92,"top":24.89,"owners":207,"investors":495,"borrowers":23,"loans":232,"repaid":209,"migrants":0},{"r":286,"pop":636,"births":503,"exits":1067,"grown":443,"second":235,"under18":60,"senior":353,"employedBorn":208,"pairs":255,"links":632,"three":135,"parents":346,"married":509,"marriages":394,"q":[1.41,26.59,92.48,166.86,208.42],"bins":[0,84,71,104,51,20,306],"mean":100.72,"gini":0.4576,"adultGini":0.4011,"adultMedian":113.33,"top":24.86,"owners":206,"investors":494,"borrowers":21,"loans":232,"repaid":211,"migrants":0},{"r":287,"pop":635,"births":505,"exits":1070,"grown":446,"second":237,"under18":59,"senior":353,"employedBorn":207,"pairs":253,"links":631,"three":136,"parents":345,"married":505,"marriages":394,"q":[1.92,26.39,93.44,167.94,209.74],"bins":[0,85,70,104,50,18,308],"mean":101.59,"gini":0.458,"adultGini":0.4025,"adultMedian":116.32,"top":24.91,"owners":205,"investors":495,"borrowers":20,"loans":232,"repaid":212,"migrants":0},{"r":288,"pop":628,"births":505,"exits":1077,"grown":448,"second":237,"under18":57,"senior":348,"employedBorn":205,"pairs":253,"links":626,"three":133,"parents":342,"married":505,"marriages":395,"q":[2.22,26.15,87.63,169.83,210.31],"bins":[0,86,68,104,51,17,302],"mean":102.17,"gini":0.4609,"adultGini":0.4071,"adultMedian":114,"top":25.02,"owners":204,"investors":488,"borrowers":21,"loans":235,"repaid":214,"migrants":0},{"r":289,"pop":624,"births":505,"exits":1081,"grown":451,"second":237,"under18":54,"senior":346,"employedBorn":203,"pairs":252,"links":618,"three":132,"parents":338,"married":503,"marriages":397,"q":[2.45,26.18,93.18,172.29,210.25],"bins":[0,84,68,103,49,18,302],"mean":102.88,"gini":0.4589,"adultGini":0.4077,"adultMedian":114.81,"top":24.97,"owners":202,"investors":484,"borrowers":22,"loans":236,"repaid":214,"migrants":0},{"r":290,"pop":621,"births":505,"exits":1084,"grown":451,"second":237,"under18":54,"senior":343,"employedBorn":206,"pairs":251,"links":616,"three":131,"parents":337,"married":501,"marriages":397,"q":[2.47,26.38,91.43,170.07,209.79],"bins":[0,83,71,99,49,22,297],"mean":102.16,"gini":0.4598,"adultGini":0.4083,"adultMedian":113.19,"top":25.2,"owners":200,"investors":486,"borrowers":22,"loans":236,"repaid":214,"migrants":0},{"r":291,"pop":617,"births":505,"exits":1088,"grown":452,"second":237,"under18":53,"senior":341,"employedBorn":205,"pairs":248,"links":612,"three":131,"parents":335,"married":495,"marriages":397,"q":[2.3,26.12,91.28,170.37,210.14],"bins":[0,83,71,98,46,26,293],"mean":102.61,"gini":0.4596,"adultGini":0.4088,"adultMedian":111.44,"top":24.99,"owners":199,"investors":485,"borrowers":23,"loans":237,"repaid":214,"migrants":0},{"r":292,"pop":612,"births":505,"exits":1093,"grown":455,"second":237,"under18":50,"senior":344,"employedBorn":197,"pairs":249,"links":603,"three":124,"parents":330,"married":497,"marriages":399,"q":[2.76,25.47,94.51,173.24,210.94],"bins":[0,81,71,99,47,19,295],"mean":103.7,"gini":0.4592,"adultGini":0.4111,"adultMedian":116.38,"top":25.15,"owners":197,"investors":481,"borrowers":22,"loans":237,"repaid":215,"migrants":0},{"r":293,"pop":610,"births":506,"exits":1096,"grown":456,"second":238,"under18":50,"senior":345,"employedBorn":196,"pairs":248,"links":601,"three":123,"parents":328,"married":495,"marriages":399,"q":[2.6,25.76,94.9,173.64,211.27],"bins":[0,83,65,102,46,19,295],"mean":104.06,"gini":0.4584,"adultGini":0.41,"adultMedian":117.07,"top":24.78,"owners":196,"investors":483,"borrowers":23,"loans":238,"repaid":215,"migrants":0},{"r":294,"pop":606,"births":506,"exits":1100,"grown":456,"second":238,"under18":50,"senior":342,"employedBorn":196,"pairs":245,"links":597,"three":123,"parents":326,"married":489,"marriages":400,"q":[2.74,25.99,97.47,176,213.18],"bins":[0,83,63,98,48,18,296],"mean":105.22,"gini":0.4577,"adultGini":0.4089,"adultMedian":117.91,"top":24.9,"owners":195,"investors":480,"borrowers":22,"loans":238,"repaid":216,"migrants":0},{"r":295,"pop":605,"births":507,"exits":1102,"grown":456,"second":239,"under18":51,"senior":340,"employedBorn":197,"pairs":246,"links":597,"three":125,"parents":327,"married":491,"marriages":402,"q":[2.82,26.08,95.85,176.47,212.95],"bins":[0,84,63,96,48,20,294],"mean":105.14,"gini":0.4571,"adultGini":0.4071,"adultMedian":115.69,"top":24.86,"owners":197,"investors":478,"borrowers":23,"loans":240,"repaid":217,"migrants":0},{"r":296,"pop":600,"births":509,"exits":1109,"grown":457,"second":241,"under18":52,"senior":335,"employedBorn":197,"pairs":243,"links":587,"three":124,"parents":324,"married":485,"marriages":402,"q":[1.83,25.83,98.56,177.21,213.92],"bins":[0,86,56,103,43,17,295],"mean":106.13,"gini":0.4574,"adultGini":0.4059,"adultMedian":123.7,"top":24.58,"owners":198,"investors":471,"borrowers":21,"loans":240,"repaid":219,"migrants":0},{"r":297,"pop":598,"births":510,"exits":1112,"grown":458,"second":242,"under18":52,"senior":338,"employedBorn":191,"pairs":241,"links":583,"three":122,"parents":321,"married":481,"marriages":402,"q":[2.01,26.29,99.4,178,214.61],"bins":[0,85,57,101,42,15,298],"mean":106.93,"gini":0.4558,"adultGini":0.404,"adultMedian":125.74,"top":24.54,"owners":196,"investors":471,"borrowers":21,"loans":240,"repaid":219,"migrants":0},{"r":298,"pop":594,"births":512,"exits":1118,"grown":458,"second":244,"under18":54,"senior":333,"employedBorn":191,"pairs":239,"links":576,"three":118,"parents":316,"married":477,"marriages":403,"q":[1.37,26.19,99.77,179.23,215.78],"bins":[0,87,56,95,45,14,297],"mean":107.83,"gini":0.4567,"adultGini":0.4024,"adultMedian":128.43,"top":24.7,"owners":196,"investors":466,"borrowers":20,"loans":240,"repaid":220,"migrants":0},{"r":299,"pop":591,"births":512,"exits":1121,"grown":458,"second":244,"under18":54,"senior":334,"employedBorn":188,"pairs":239,"links":575,"three":118,"parents":315,"married":477,"marriages":404,"q":[1.33,26.49,99.42,179.72,216.08],"bins":[0,85,55,97,45,15,294],"mean":108.1,"gini":0.4577,"adultGini":0.4032,"adultMedian":128.25,"top":24.9,"owners":196,"investors":465,"borrowers":20,"loans":242,"repaid":222,"migrants":0},{"r":300,"pop":591,"births":512,"exits":1121,"grown":458,"second":244,"under18":54,"senior":334,"employedBorn":188,"pairs":239,"links":575,"three":118,"parents":315,"married":477,"marriages":404,"q":[1.33,26.13,99.14,178.36,214.73],"bins":[0,85,56,98,44,15,293],"mean":107.33,"gini":0.4583,"adultGini":0.4038,"adultMedian":126.75,"top":24.94,"owners":196,"investors":465,"borrowers":20,"loans":242,"repaid":222,"migrants":0}]}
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
  function create({get,dialogue,reader,trial,modal,attr,link,primary,secondary,buttons,I,face,avatar,changes,escapeHtml:esc,render,showPerson}){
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
      if(trial?.()===o.r&&o.raw.first&&!o.raw.first.caption?.endsWith('后来'))return '<div class="afterActions">'+primary('demoNext','看看后来 · 第 '+Firsts.spec[o.raw.first.key][5]+' 回合')+secondary('afterContinue','自己安排')+link('demo','重选一次',o.r,'afterRest')+'</div>';
      if(o.raw.page){
        const more=g.round===o.r&&!!g.pending.length,extra=more&&Visits.pivotal(g);
        const caption=o.r%20===0?'翻到下一章':'继续剧情 · 第 '+(o.r+1)+' 回合';
        return '<div class="afterActions">'+primary('pageNext',caption,o.r)+(more?secondary('afterContinue','自己安排'):'')+(extra?link('daily','顺路去看 · '+esc(g.story.title),'','afterRest'):'')+'</div>';
      }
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
      modal(esc(o.title),'<article class="afterScene"><div class="afterWhen"><span>第 '+o.r+' 回合 · 第 '+o.part+' 站</span><span>'+I('check',14)+'这一刻已记下</span></div><p class="afterChoice">你决定'+esc(o.choice)+'</p>'+faces(o)+(o.raw.page||o.raw.first?'<p class="saidOut">'+(o.r<4?esc(o.raw.page.say):'我说「'+esc((o.raw.page||o.raw.first).say)+'」')+'</p>':'')+
        '<div class="afterPassage">'+(o.reply?'<p class="afterReply">'+esc(o.reply)+'</p>':'')+(o.main?'<p>'+esc(o.main)+'</p>':'')+'</div>'+(dialogue?.consequence(o.raw)||'')+signals(o)+effect(o)+
        (o.raw.page?(reader?.crossing(o.raw)||'')+(get().round===o.r&&get().pending.length?'<p class="bookNote">继续剧情会把本回合余下的时间留作休息。</p>':''):'<p class="afterForward">'+I('pen',16)+'<span>'+esc(hint(o))+'</span></p>')+goButtons(o)+detail(o)+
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
      if(g.openBook)return last&&mode==='brief'?brief(last):'';
      const fresh=g.round<=11||[100,110,200].includes(g.round);
      let title=first?'从一次回应开始':g.done?'三百回合，留下一镇灯火':g.required?'等你决定':'阅读指引';
      let line=first?'读完眼前这件事，选一个你想做的回应。接下来会看到结果，以及这次选择留下的变化。':g.round<=10?'家人会回应你的靠近、等待与好奇。每一幕之后，都能读到他们做了什么。':g.round<100?'留意熟人的来信。你可以读书、学手艺、找朋友，也可以让日常略过，等新的故事发生。':g.round===100?'成年了，手头的积蓄有了新的去处。家里的事和钱庄事务，每轮各能安排一次。':g.round===110?'相遇以后，日常的散步和谈话也会改变关系。在「家里的事」里可以继续这段相识。':g.round>=200?'年轻人有了自己的安排。你仍可以回访老友，翻看家谱，或继续手里的小事。':'认识的人会继续自己的生活。看见他们的近况后，可以回访，也可以沿着一段故事继续。';
      return '<section class="afterGuide" aria-label="当前玩法指引"><div class="afterGuideTop"><button '+attr('afterHelp')+'>'+I(first?'leaf':'book',17)+'<span>'+title+'</span>'+I('info',15)+'</button>'+controls()+'</div>'+(first?link('demo','试读五幕 · 桥那头见 '+I('right',14),11,'link tryFirsts'):'')+(first||fresh&&g.round>10?'<p>'+line+'</p>':'')+'</section>'+(!first&&last?(mode==='scene'&&(last.mode!=='practice'||last.badge)?'<details class="afterFold"><summary>刚才 · '+esc(last.choice)+'　查看回应</summary>'+brief(last)+'</details>':brief(last)):'');
    }
    function help(){
      const g=get();
      modal('按自己的节奏过这一生','<div class="afterHelp"><div class="afterHelpLead">每次回应，都会留下下一次相见的缘由。</div><ol><li><b>先看眼前的人和事</b><p>选项写的是你现在愿意做什么。可以点人物看看对方的工作、家人和经历，再作打算。</p></li><li><b>做完，停下来看看</b><p>结果页会说清当时发生了什么、关系和指标怎样改变，以及有没有下一条线索。</p></li><li><b>累了，让日常自己过去</b><p>「继续剧情」会把余下时间留作休息，下一幕由你亲自选择。想去找人、办事或看支线，就选「自己安排」。</p></li><li><b>回访一个具体的人</b><p>记得来信里的人和地方。你的帮忙、拒绝和约定会留在人物经历里，后来的故事会带着这些往事。</p></li></ol><div class="afterFoot"><span>选择阅读节奏</span>'+controls()+'</div><p class="afterModeHint">逐幕读会展开故事回应。简洁读把结果直接留在主栏，点「读完整回应」随时展开。</p>'+(g.round>=100?'<p class="afterHelpFinance">成年后还能安排家事和钱庄往来。看清积蓄、持仓和借据，再决定把时间和钱留给谁。</p>':'')+buttons(primary('afterContinue','回到这一刻'))+'</div>');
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
/* 青溪的手写对白。旧存档的原话只供本人回读。 */
(()=>{
'use strict';
const routes={firsts:11,classroom:29,bell:61,work:100,heart:110};
const titles={11:'入学',29:'受罚',61:'逃课',100:'工作',110:'初恋'};
function create({get,trial,attr,link,I,face,avatar,escapeHtml:esc,changes,vname,save,render,notice,art,age}){
 const query=s=>document.querySelector(s);
 const thought=(text,title='心里话 · 只有你知道')=>text?`<aside class="unspoken"><b>${I('pen',15)}${title}</b><p>${esc(text)}</p></aside>`:'';
 const line=(name,who,text)=>who==='stage'?`<p class="gesture">${esc(text)}</p>`:
   `<div class="spoken ${who==='me'?'mine':'theirs'}"><b>${who==='me'?'我':esc(name)}</b><p>${esc(text)}</p></div>`;
 const lines=(name,rows,voices={})=>rows.map(([who,text])=>line(voices[who]||name,who,text)).join('');
 const conversation=(name,rows,early=false)=>rows.map(([q,a])=>`<div class="exchange">${line(name,early?'stage':'me',q)}${line(name,'npc',a)}</div>`).join('');
 function scene(){
   const g=get(),s=g.scene,data=s.page||s.first.data,n=g.cast[0],name=data.speaker||n.name,early=g.round<4;
   const asked=Firsts.transcript(g),intro=[s.first?.caption,g.round===1?'刚出生':age(g.age),g.round>10?vname(s.venue):''].filter(Boolean).join(' · ');
   const landscape=(g.round<=10?art(s,intro):'')||`<section class="hero fullPlace art-${s.venue} inPlace firstCover" aria-label="当前故事"><div class="story">
   <div class="eyebrow">${I('book',17)}${intro}</div>
   <h1>${esc(s.title)}</h1><p>${esc(data.setting)}</p></div></section>`;
   return landscape+`<article class="dialogue card">
    <div class="castLine">${g.cast.map(p=>`<button class="dialogueActor" ${p.guest?'disabled':attr('person',p.id)}>${face(avatar(p),42)}<span><b>${esc(p.name)}</b><small>${esc(p.role)} · ${Math.floor(p.age)} 岁</small></span>${p.guest?'':I('right',16)}</button>`).join('')}</div>
    ${lines(name,data.lines,data.voices)}${thought(data.thought,early?'眼里和耳边':undefined)}
    <div class="replies" aria-live="polite">${conversation(name,asked,early)}</div>
    <div class="askHead"><b>${early?'再听一听':'我还想问'}</b><small>可以跳过 · 不花精力</small></div>
    <div class="askList">${data.questions.map(([q],i)=>g.words.includes(i)?'':link('askFirst',esc(q)+I('right',15),i,'askLine')).join('')||'<small>这几句话会一起记在手记里。</small>'}</div>
    ${s.page?traces(data):''}
   </article>`;
 }
 function traces(p){
   const cues=p.cues.filter(c=>c?.title);if(!cues.length)return '';
   return `<details class="clues"><summary>${I('book',15)}前情 · ${esc(cues[0].title)}${cues.length>1?' 等 '+cues.length+' 幕':''}</summary>
    ${cues.map(c=>link('entry',`<span><small>第 ${c.r} 回合 · ${esc(c.title)}</small>${esc(c.asked?'我问过「'+c.asked+'」':c.label)}</span>${I('right',16)}`,c.r+'-'+(c.part||1),'cue')).join('')}</details>`;
 }
 const mods=(obj)=>'<span class="mods">'+(changes(obj||{})||'无额外变化')+'</span>';
 function costs(a,r){
   return `<span class="echoValues"><span>每轮结束</span>${mods(a.daily)}<span>去${vname(a.venue,r)}另加</span>${mods(a.bonus)}</span>`;
 }
 function options(){
   const g=get(),s=g.scene,choices=g.choices.map((row,i)=>({...(s.first?.data.choices[i]||{}),...(s.page?.options[i]||{}),label:row[0],blocked:g.blocked(row)}));
   return `<section class="decision momentChoices"><div class="titleLine"><h2>${I('fork',20)}${g.round<4?'你会怎样回应？':'这一次，我想……'}</h2>${g.round<3?link('guide','玩法'+I('info',15)):''}</div>
     <div class="momentRows">${choices.map((c,i)=>{
      const a=c.habit;
      return `<button class="option momentOption" ${attr('choose',i)} ${c.blocked?'disabled':''}><span><strong>${esc(c.label)}</strong><span class="decisionQuote">${g.round<4?esc(c.say):'「'+esc(c.say)+'」'}</span>
      ${c.blocked?'<small>'+esc(c.blocked)+'</small>':a?`<small>${I('calendar',15)}${esc(a.title)} · ${a.days} 回合</small>`:''}</span>${I('right',17)}</button>`;
     }).join('')}</div>
     <details class="forecast"><summary>先看看可能的代价</summary><small>按现在的精力分配估算，未计入休息和日常开支。</small>
     ${choices.map((c,i)=>`<section><b>${esc(c.label)}</b>${mods(g.impact(g.choices[i]).delta)}${c.habit?costs(c.habit,g.round+1):''}</section>`).join('')}</details></section>`;
 }
 function consequence(h){
   const f=h?.page||h?.first;if(!f)return '';
   const a=h.first?.habit;
   return thought(f.inner,'那一刻，我在想')+(a?`<section class="livingWith"><b>${esc(a.title)} · 从第 ${a.start} 回合起</b><p>${esc(a.text)}</p><small>预计持续 ${a.days} 回合，遇到新安排会调整。</small>${costs(a,a.start)}</section>`:'');
 }
 function recall(h){
   const f=h.page||h.first;
   if(!f)return '';
   const n=f.speaker||f.name;
   return `<article class="dialogue archived">${lines(n,f.lines,f.voices)}${thought(f.thought,h.r<4?'眼里和耳边':undefined)}${conversation(n,f.dialogue,h.r<4)}${line(n,h.r<4?'stage':'me',f.say)}${line(n,'npc',f.reply)}${consequence(h)}${h.page?traces(f):''}</article>`;
 }
 function lasting(day,includeNote=true){
   const recollection=day&&includeNote?Firsts.glimpse(get(),day):'';
   return (recollection?thought(recollection,'第二天，我想起了这件事'):'')+(day?.echoes||[]).map(a=>`<div class="roundEcho"><b>${esc(a.title)}</b> · 第 ${a.origin} 回合的决定${mods(a.delta)}${a.visited?'<small>去了'+vname(a.venue,day.r)+'</small>'+mods(a.extra):''}</div>`).join('');
 }
 function banner(){
   const g=get(),live=Firsts.active(g),yesterday=g.history.at(-1);
   const memory=g.part===1&&!g.openBook?Firsts.revisit(g):'';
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
   const g=get(),ev=g.firsts.events[Firsts.keys[r]],next=Firsts.spec[Firsts.keys[r]]?.[5],special=!location.hash.startsWith('#ch-')&&Object.hasOwn(titles,r);
   const can=ev&&next&&g.round<next&&!g.firsts.events[ev.key+'Back'];
   return `<div class="demoSelect">
     <div><b>${special?'剧情':'第'+Folio.chapter(r).num+'章'}试读 · 不影响存档</b>${link('demoExit','回到我的人生'+I('right',15))}</div>
     ${special?`<div class="trialBtns">${Object.entries(titles).map(([k,title])=>`<button ${attr('demo',k)} aria-pressed="${+k===r}">${title}</button>`).join('')}</div>`:''}
     ${special&&ev?`<div>${link('demo',I('undo',14)+'重选一次',r)}${can?link('demoNext','看看后来 · 第 '+next+' 回合'+I('right',14)):''}</div>`:''}
   </div>`;
 }
 const handlers={
   askFirst(v){
    const g=get();if(!(g.scene?.page||g.scene?.first)||g.words.includes(+v))return;
    Firsts.talk(g,+v);save();render(false);
    const last=query('.replies .exchange:last-child');last?.scrollIntoView({block:'center'});
    last?.setAttribute('tabindex','-1');last?.focus({preventScroll:true});
   }
 };
 return {handlers,scene,options,consequence,recall,lasting,banner,book,selector};
}
globalThis.Dialogue={create,routes};
})();

;
/* 目录、人物共历和章尾都只从本次游戏记录读取。 */
(()=>{
'use strict';
const {chapter,meta}=Folio;
const start=n=>(n-1)*20+1;
const route=n=>'ch-'+String(n).padStart(2,'0');
const find=key=>meta.find(x=>route(x.number)===key)?.start||0;
function create({get,trial,attr,I,modal,link,primary,secondary,buttons,face,avatar,escapeHtml:esc,trialAt,age}){
 const done=g=>Object.keys(g.pages).length;
 const caption=x=>'第'+x.num+'章';
 const pageLink=(h,body,css='folioRow')=>link('entry',body,h.r+'-'+h.part,css);
 const pages=(g,x)=>Object.values(g.pages).filter(h=>h.page.number===x.number);
 const count=(g,x)=>pages(g,x).length;
 function ribbon(){
   const g=get(),x=chapter(g.round),k=Math.min(20,g.round-x.start+1);
   const top=`<div class="chapterBar"><button ${attr('folioContents')} aria-label="打开全书目录，${caption(x)}，${x.title}">
   <span class="chapterIcon">${I('book',19)}</span><span class="chapterTitle"><small>${caption(x)}　${g.round<=g.bookAfter?'旧时光':k+' / 20'}</small><b>${x.title}</b></span>
   <span class="pageMeter" aria-hidden="true"><i style="width:${k*5}%"></i></span><span class="chapterIndex">目录 ${I('right',15)}</span></button></div>`;
   if(g.bookAfter>=g.round)return `<div class="oldStory">已接上旧存档。读完这个回合，再从下一幕接入《桥那头见》。${link('folioContents','翻开目录')}</div>`;
   if(g.bookAfter>0&&g.round===g.bookAfter+1&&k>1)return top+`<details class="oldStory" open><summary>这一章从这里接着读</summary><p>${x.hook}</p><small>保留旧存档的相遇。没有共同经历的事，只从眼前这一幕说起。</small></details>`;
   return top;
 }
 function launch(){
   const g=get();
   return `<div class="bookLaunch"><button ${attr('folioContents')}>${I('book',21)}<span><b>桥那头见　·　全书目录</b><small>十五章　已记下 ${done(g)} 幕</small></span>${I('right',17)}</button>
   ${done(g)?link('folioPeople',I('people',17)+'一起走过的人','','secondary'):''}</div>`;
 }
 function contents(){
   const g=get(),current=chapter(g.round);
   modal('桥那头见',`<div class="bookHead"><p>小时候，车子过桥总要响两声。许多年后，桥面修平了。再听见这两声，会是谁在叫你？</p>
    <div><small>十五章　·　每章二十回合</small>${done(g)?link('folioPeople',I('people',16)+'一起走过的人'):link('guide','阅读说明')}</div></div>
    <div class="bookIndex">${meta.map(x=>{
       const read=count(g,x),now=x===current&&!g.done;
       return `<button ${attr('folioSection',x.number)} ${now?'aria-current="step"':''}>
        <i class="indexNum">${String(x.number).padStart(2,'0')}</i><span><strong>${x.title}</strong><small>第 ${x.start}—${x.end} 回合${now?'　·　正在读':read===20?'　·　已读':read?'　·　已读 '+read+' 幕':''}</small></span>${I(now?'book':'right',17)}</button>`;
    }).join('')}</div><div class="quickTrials"><b>从一次交谈试读</b><div>${Object.entries({11:'入学',29:'罚留',61:'逃课',100:'工作',110:'初恋'}).map(([k,t])=>link('demo',t,k)).join('')}</div></div>
    <p class="bookNote">试读会用一份单独的示例人生。退出试读，即可回到自己的进度。</p>`,true);
 }
 function section(index){
   const g=get(),x=meta[+index-1];if(!x)return;
   const entries=pages(g,x),active=chapter(g.round)===x&&!g.done;
   modal(caption(x)+'　'+x.title,`<section class="sectionPage">
   <div class="paperTop art-${x.venue}"><div><small>第 ${x.start}—${x.end} 回合</small><p>${x.hook}</p><b>${x.question}</b></div></div>
   ${buttons(secondary('folioContents','全书目录')+primary('readChapter','试读本章',index))}
   <p class="bookNote">试读从示例人生的第 ${x.start} 回合开始，不改动自己的存档。${trial()?'切换试读会重置本次示例。':''}</p>
   ${active?link('tab','继续'+(trial()?'试读':'我的人生')+' · 第 '+g.round+' 回合 '+I('right',15),'play','nowReading'):''}
   ${entries.length?`<h3>${trial()?'这次试读的':'我的'}手记　${entries.length} / 20</h3>${entries.map(h=>pageLink(h,`<i>${h.r}</i><span><b>${esc(h.title)}</b><small>${esc(h.page.speaker)} · ${esc(h.label)}</small></span>${I('right',15)}`)).join('')}`:''}
   </section>`);
 }
 function people(){
   const g=get(),p=new Map();
   for(const h of Object.values(g.pages))for(const n of h.actors){
     if(!p.has(n.id))p.set(n.id,{n,first:h.r,roles:new Set(),chapters:new Set(),episodes:0});
     const cur=p.get(n.id);cur.last=h.r;cur.roles.add(n.role);cur.chapters.add(h.page.number);cur.episodes++;
   }
   modal('一起走过的人',`<p class="bookNote">每格是一章，绿色代表你们曾经相遇。点一个人，再听一次当时的话。</p>
    <div class="pathCast">${[...p.values()].sort((a,b)=>b.chapters.size-a.chapters.size||b.episodes-a.episodes).map(o=>`<button ${attr('folioMemory',o.n.id)}>
      ${face(avatar(o.n),42)}<span><strong>${esc(o.n.name)}</strong>　<small>${esc([...o.roles][0])} · ${o.episodes} 幕</small>
      <span class="trackbar" aria-label="在第 ${[...o.chapters].join('、')} 章出现">${meta.map(x=>'<i class="'+(o.chapters.has(x.number)?'met':'')+'"></i>').join('')}</span>
      <small>${age(g.pages[o.first].age)}${o.last>o.first?' 至 '+age(g.pages[o.last].age):''}　·　共 ${o.chapters.size} 章</small></span>${I('right',16)}</button>`).join('')}</div>
    ${buttons(secondary('folioContents','全书目录')+primary('close','继续读'))}`);
 }
 function memory(id){
   const g=get(),hits=Object.values(g.pages).filter(h=>h.page.witnesses.includes(+id));
   if(!hits.length)return people();
   const n=hits[0].actors.find(n=>n.id===+id);
   const body=meta.map(x=>{
     const rows=hits.filter(h=>h.page.number===x.number);
     if(!rows.length)return '';
     return `<details class="sharedBook" ${[hits.at(-1).page.number,hits[0].page.number].includes(x.number)?'open':''}><summary>${caption(x)}　${x.title}<small>${rows.length} 幕</small></summary>
      ${rows.map(h=>{
        const p=h.page,lead=p.lead===+id;
        const role=h.actors.find(a=>a.id===+id)?.partName;
        const word=lead?p.reply:p.lines.find(([a])=>a===role)?.[1];
        return pageLink(h,`<span><small>${age(h.age)} · 第 ${h.r} 回合 · ${esc(h.title)}</small>
        <b>${esc(h.label)}</b>
        ${lead&&p.dialogue.length?`<em>那时你问过　${esc(p.dialogue[0][0])}</em>`:''}
        ${word?`<em>${esc(n.kin?n.role:n.name)}　「${esc(word)}」</em>`:''}</span>${I('right',14)}`);
      }).join('')}</details>`;
   }).join('');
   modal('我和'+esc(n.name),`<div class="memoryHead"><span>一起经历了 ${hits.length} 幕</span>${link('folioPeople','看其他人')}</div>${body}${buttons(secondary('folioContents','全书目录')+primary('close','回到刚才'))}`);
 }
 function crossing(h){
   if(!h.page||h.r%20||h.r===300)return '';
   const x=chapter(h.r+1);
   return `<section class="turnLeaf"><small>${caption(chapter(h.r))}　完</small><h3>${caption(x)}　${x.title}</h3><p>${x.hook}</p></section>`;
 }
 function finale(){
   const g=get();if(!g.done||!g.pages[300])return '';
   const pages=g.pages;
   const pick=(r,strings)=>strings[pages[r]?.index]||'';
   const name=pages[300].page.speaker,young=pages[160]?.page.speaker;
   const fish=pick(20,['那年你们画了一条大鱼。鱼嘴前头，有个人正往那儿游。','桥中央那条鱼，嘴里衔着半块饼。你们试着把一张饼吃得很慢。','鱼身旁画了两个空白气泡，留着给你们自己填。']);
   const air=pick(50,['学校午间的喇叭静了七秒。后来才从里面传出一个「桥」字。','录了五遍，最后放出去的是笑场的那遍。笑声和「桥」字挤在一块儿。','那年午间广播只留了车轮声。采音栏里写着两个名字。']);
   const rain=pick(160,['雨棚下，'+young+'报一样材料，你记一笔垫款。说到伞上该署谁的名，两个人倒一下就说定了。',young+'坚持自己买修伞的材料。那时你只好奇一件事，等伞再撑开，还是原来的样子吗？','你和'+young+'翻出旧伞，合计还有哪几根骨架能用。一根根数过去，谁拆的，谁就记一笔。']);
   const morning=pick(200,['不用赶着上班的头一个星期一，你跟'+name+'等茶凉了才散。','不用上班的头一个星期一，你只给自己挑了一块垫木。','不用上班的头一个星期一，你拎着一小块豆腐回家，晚上才想起闹钟。']);
   const tail=[
    ['长椅上那两声敲完，'+name+'抬头看你。你指指河边卖菜的摊子。「你看，葱长这样。」','长椅上那两声刚落，'+name+'往椅背上一靠。「你慢慢想。我坐得住。」','「你自己讲。」'+name+'把手里的画夹放到一旁。你从今天早上第一件小事讲起。'],
    ['车窗的光照上墙，转眼就挪走了。你在桌上叩两下，低头看见了自己的手。','你在桌上叩了两下，像是请下午再等一等。窗外收摊的，果真又坐回去削了个梨。','光从窗台挪到桌上。你把食指弯起来，轻轻叩两下。这一回，你连答话也留给了自己。'],
    ['你拿杯子在桌上碰了两下。'+name+'一抬眼，你就把手指比成一把葱。老友笑得差点把水洒出来。','你在桌边叩了两声。'+name+'放下杯子。「上次那句话，今天想往下说了吗？」','你在桌上轻轻叩了两下。'+name+'刚想接话，笑着把杯子端了起来。你自己把后半句说完了。']
   ][pages[300].index];
   const today=pick(300,['桥栏杆的影子落在你们脚面上。','屋里只有你一个人，饭还是热的。','老友自己动手添了水，又把壶嘴转向你。']);
   const chapterEnds=[20,50,160,200,299].filter(t=>pages[t]);
   return `<article class="lastLetter"><span>桥那头见　·　尾声</span><h2>桥上没有响。</h2>
   ${[fish,air,rain,morning,today+pick(299,tail)].filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')}
   ${chapterEnds.length?'<details class="clues"><summary>再听一次当时的话</summary>'+chapterEnds.map(t=>pageLink(pages[t],'<span><small>第 '+t+' 回合 · '+esc(pages[t].title)+'</small>'+esc(pages[t].label)+'</span>'+I('right',14),'cue')).join('')+'</details>':''}
   ${launch()}</article>`;
 }
 return {ribbon,launch,finale,crossing,handlers:{
  folioContents:contents,folioSection:section,folioPeople:people,folioMemory:memory,
  readChapter:n=>{if(meta[+n-1])trialAt(start(+n),route(+n))}
 }};
}
globalThis.Reader={create,route,find};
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
const key='fusheng300.v8',previousKey='fusheng300.v7';
let sampleRound=0,trialRevision=0,fillingBook=false;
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
  return `<div class="destTop"><div><h1>今天，去哪里？</h1><p>点地点安排活动。${Places.keys.some(v=>!g.used.includes(v)&&g.say(v))?'点故事名看剧情。':''}今天还可以去 ${g.total-g.pending.length} 站。</p></div>${link('habits',I('leaf',16)+'我的养成','','secondary')}</div>
    <div class="places">${Places.keys.map(v=>{
      const seen=g.used.includes(v),n=seen?g.pending.findLastIndex(h=>h.venue===v):-1,story=g.say(v);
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
  if(g.scene.first||g.scene.page)return dialogue.scene();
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
  if(g.scene.first||g.scene.page)return dialogue.options();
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
  if(g.openBook)return dialogue.selector()+timing()+`<div class="board folioBoard"><div class="column readingStory">${reader.ribbon()}${after.guide()}${story()}${options()}${dialogue.banner()}${child?'':daybar()+household.strip()}${g.round===1?reader.launch():''}</div>${child?albums():sidebar()}</div>`;
  const move=map&&g.pages[g.round]?`<div class="storyAdvance">${primary('pageNext','继续剧情 · 第 '+(g.round+1)+' 回合 '+I('right',16),g.round)}<small>余下时间休息，或在下面自行安排</small></div>`:map&&!Visits.pivotal(g)?'<div class="storyAdvance">'+primary('nextPlot','日常略过，去下一幕 '+I('right',16))+'<small>每次最多 12 回合，重要决定会停下来</small></div>':'';
  const body=map?move+note+census.home()+townChoices():tabs()+story()+options()+(g.mode==='game'?cast():'')+(child?'':restButton());
  return dialogue.selector()+timing()+`<div class="board"><div class="column ${focus?'readingStory':''}">${reader.ribbon()}${sampleRound&&g.scene?.first?'':after.guide()}${!focus||g.required&&!g.scene?.first?household.strip():''}${g.scene?.first?'':daybar()}${g.scene?.first?'':dialogue.banner()}${body}${g.scene?.first?dialogue.banner()+daybar():''}${focus&&(!g.required||g.scene?.first)?household.strip():''}</div>${child?albums():sidebar()}</div>`;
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
     reader.launch()+dialogue.book()+(g.round>=100?link('ledgerJournal',I('book',18)+' 家书与账本 · '+g.journal.length+' 条记录'+I('right',15),'all','secondary journalLink'):'')+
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
    ${h.page?link('folioSection','第'+Folio.chapter(r).num+'章 · '+Folio.chapter(r).title+' '+I('right',14),h.page.number):''}<h3>${choiceName(h)} · ${h.title}</h3><p>${h.text}</p>${dialogue.recall(h)}
    <div class="inset"><h3>${h.label}　${child?'':costBadge(h.effort)}</h3><p>${escapeHtml(h.result)}${h.first||h.page?'':escapeHtml(h.response)}</p>${h.effectText?'<p>'+escapeHtml(h.effectText)+'</p>':''}${h.nextHint?'<p>'+escapeHtml(h.nextHint)+'</p>':''}${peopleView.log(h)}
    ${h.badge?`<div class="badgeLine">${I('leaf',16)} 新心得 · ${h.badge}</div>`:''}
    ${child?'':`<div class="mods">${changes(h.delta)||'指标维持不变'}</div>`}</div>
    ${group?`<div class="row"><h3>一起揭晓</h3><strong>你的回报 ${signed(h.outcome.pay[0])}</strong></div>
    ${h.outcome.bonus?.some(v=>v)?`<p class="hint">「${h.training.special}」带来的额外收获已计入回报。你和伙伴分别增加 ${h.outcome.bonus.map(signed).join(' / ')}。</p>`:''}`:''}
    ${h.actors.map((n,i)=>`<button class="row actor" ${n.guest?'disabled':attr('person',n.id)}>${face(avatar(n),38)}<span>${n.name}<small>${n.role}</small></span>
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
  return dialogue.selector()+`<div class="backdrop dusk end"><div class="eyebrow">第 300 回合 · 90 岁</div><h1>${escapeHtml(g.name)}的人生长卷</h1><p>${end.result}</p></div>
    ${reader.finale()}<div class="report"><div class="titleLine"><h2>${I('book')}走过三百回合，记下 ${fmt(log.length)} 件事</h2>${link('tab','翻开手记'+I('right',14),'history')}</div>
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
    <div class="foot">${sampleRound?secondary('folioContents','试读其他章节')+primary('demoExit','回到我的人生'):secondary('export',I('export')+'保存这段人生')+primary('new','再过一生')}</div></div>`;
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
  if(sampleRound)return modal('剧情试读','<p>试读从同一个示例人生出发。选择会影响试读中的后续，退出后恢复自己的进度。试读时不会写入个人存档。</p>'+buttons(secondary('demoExit','回到我的人生')+primary('close','继续试读')));
  modal('游戏设置',`<p>${escapeHtml(g.name)} · ${age(g.age)} · 已走过 ${g.history.length} 回合</p>
    <small>小镇编号 ${g.seed}　居民 ${fmt(g.world.count)} 人　${saved?'当前浏览器自动保存':'浏览器未能自动保存'}</small>
    <div class="grid2">${secondary('edit',I('edit',16)+'修改名字')}${secondary('guide',I('book',16)+'玩法说明')}${secondary('export',I('export',16)+'导出存档')}${secondary('import','导入存档')}</div>
    <div class="shareBox">${secondary('folioContents',I('book',16)+'桥那头见 · 十五章')+secondary('demo',I('pen',16)+'从一次相遇开始试读',11)+secondary('afterHelp',I('book',16)+'细水长流 · 阅读与回访')+secondary('census','三百回合 · 小镇变迁','demo')+secondary('lantern',I('family',16)+'家事与钱庄玩法')}
    ${location.protocol==='file:'?'':secondary('shareGame',I('export',16)+'分享游戏链接')}<small>选择和追问会存在当前浏览器，导出时也会写入个人存档。旧版进度会自动转入，新旧存档分开保留。可用 Safari 分享菜单将游戏添加到主屏幕。</small></div>
    <div class="foot">${link('habits','我的养成')}
    ${link('books','故事里的书')}</div><p class="hint">游戏只在本机运行。换浏览器、移动文件或清理浏览器数据前，请先导出存档。</p>
    ${buttons(secondary('new','重新开始')+primary('close','继续游戏'))}`);
}
function guide(){
  modal('在小镇生活',`<h3>十五章，每章二十回合</h3><p>点章节名打开目录，能试读任一章。只有自己的正式人生会自动保存。读到旧事时，展开「前情」可以翻到当初那一页。进入人生手记，选「一起走过的人」，按人物完整回顾你们的相遇。</p><h3>心里话和说出口的话</h3><p>入学、受罚、逃课邀请、第一份工作和第一次心动都有后续。心里话只有你知道。点一句想问的话，也许会听到意料之外的回答。有人会记住你问过什么，下一次见面，你能做的事也可能改变。想看看另一个答案，在人生手记里重选就好。</p><h3>听到回答，再去下一幕</h3><p>逐幕读会在选择后停下来，看看对方的回应、你们的变化和下次相见的时机。简洁读会把结果放在主栏。继续剧情会把剩下的时间留作休息。选择自己安排，可以去镇上看看。打开「相识的人」可以回访，打开「小镇动态」可以翻看三代人的家谱和财富变化。</p><h3>从家人身边开始</h3><p>最初十个回合，你可以靠近，也可以等一等。家人会照顾你。翻开手记，可以读到往事。</p>
    <h3>想接着读，还是去镇上走走？</h3><p>每回合的第一站都是本章剧情。点「继续剧情」，余下时间就用来休息。第 11 回合起，选「自己安排」还能在地图上读书、访友或赴约，每回合最多三站。补课等约定要亲自去一趟。第 250 回合起最多两站，第 280 回合起一站。</p>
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
function demoStep(town){
 if(!town.pending.length)town.auto('mix');
 if(town.pending.length)town.endDay();
}
function demoUntil(end){while(!g.done&&g.round<end)demoStep(g)}
function cancelPreview(){
 ++trialRevision;fillingBook=false;dialog.close();
 history.replaceState(null,'',location.href.split('#')[0]);
 location.reload();
}
function demo(r){
 if(!Object.values(Dialogue.routes).includes(r)&&!Folio.meta.some(x=>x.start===r))return;
 const id=++trialRevision,b=Folio.chapter(r);
 sampleRound=r;
 const finish=town=>{fillingBook=false;g=town;transition=0;commit()};
 if(r<=20){g=new Life(20261224,1200);demoUntil(r);return finish(g)}
 fillingBook=true;
 dialog.className='trialOpening';
 dialog.innerHTML=`<div class="dialogBody"><small>翻到第${b.num}章 · 第 ${r} 回合</small>
 <h2 id="sheetTitle">${b.title}</h2><p>${b.hook}</p>
 <progress aria-label="正在准备试读的前情" max="${r-1}" value="0"></progress>
 <small>正在备好前面的故事，不改动你的存档。</small>
 ${buttons(secondary('demoExit','回到我的人生'))}</div>`;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;dialog.querySelector('button').focus({preventScroll:true});
 const meter=dialog.querySelector('progress');
 // 每次只重演一小段，留出绘制和触屏响应时间。旧 WebView 没有通道时使用普通定时器。
 const channel=typeof MessageChannel==='function'?new MessageChannel():null;
 const stopFilling=()=>{if(channel){channel.port1.close();channel.port2.close()}};
 const resume=()=>channel?channel.port2.postMessage(null):setTimeout(fill,0);
 let town;
 const fill=()=>{
   if(id!==trialRevision)return stopFilling();
   try{
     town??=new Life(20261224,1200);
     const stop=performance.now()+32;
     while(town.round<r&&performance.now()<stop)demoStep(town);
     meter.value=town.round-1;
     if(town.round===r){stopFilling();return finish(town)}
     resume();
   }catch(e){
     stopFilling();fillingBook=false;
     modal('试读未能打开','<p>原有的存档保持不变。可以先退出试读，再从目录选择这一章。</p>'+buttons(primary('demoExit','回到我的人生')));
     console.error(e);
   }
 };
 if(channel)channel.port1.onmessage=fill;
 resume();
}
dialog.addEventListener('cancel',e=>{if(fillingBook){e.preventDefault();cancelPreview()}});
const handlers={
  demo(v){
    const path=Object.keys(Dialogue.routes).find(k=>Dialogue.routes[k]===+v);
    if(!path)return;
    history.replaceState(null,'','#'+path);demo(+v);
  },
  demoExit:cancelPreview,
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
  pageNext(r){
    if(!g.done&&+r===g.round&&g.pending.length)g.endDay();
    transition=0;commit();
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
  if(fillingBook&&b?.dataset.do!=='demoExit')return;
  if(b&&!b.disabled){handlers[b.dataset.do](b.dataset.v);return}
  if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}
});
document.addEventListener('keydown',e=>{
  
  if(e.key==='Enter'&&e.target.id==='name'&&!e.isComposing&&$('#sheet [data-do="rename"]')) handlers.rename();
});
function begin(){
  let file=null,old=false;
  try{file=localStorage.getItem(key);if(!file){file=localStorage.getItem(previousKey)||localStorage.getItem('fusheng300.v6')||localStorage.getItem('fusheng300.v5')||localStorage.getItem('fusheng300.v4');old=!!file}}catch{saved=false}
  if(file){
    try{
      g=Life.load(JSON.parse(file));
      if(old){save();if(saved)notice('进度已转入「桥那头见」，旧版记录仍保留。')}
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
const dialogue=Dialogue.create({get:()=>g,trial:()=>sampleRound,age,art:peopleView.scene,attr,link,I,face,avatar,escapeHtml,changes,vname,save,render,notice});
const reader=Reader.create({get:()=>g,trial:()=>sampleRound,attr,I,modal,link,primary,secondary,buttons,face,avatar,escapeHtml,age,trialAt:(r,key)=>{history.replaceState(null,'','#'+key);demo(r)}});
const after=After.create({get:()=>g,trial:()=>location.hash.startsWith('#ch-')?0:sampleRound,dialogue,reader,modal,attr,link,primary,secondary,buttons,I,face,avatar,changes,escapeHtml,render,showPerson});
const census=Census.create({get:()=>g,modal,attr,link,primary,secondary,I,face,avatar,escapeHtml,showPerson});
Object.assign(handlers,peopleView.handlers,paired.handlers,household.handlers,after.handlers,census.handlers,dialogue.handlers,reader.handlers);
function route(){
  if(fillingBook){++trialRevision;fillingBook=false;dialog.close()}
  const key=location.hash.slice(1),r=Object.hasOwn(Dialogue.routes,key)?Dialogue.routes[key]:Reader.find(key);
  if(r)return demo(r);
  if(sampleRound){dialog.close();sampleRound=0;g=null;tab='play'}
  if(!g)begin();
  if(location.hash==='#census')handlers.census('demo');
  if(location.hash==='#chapters')handlers.folioContents();
}
route();window.addEventListener('hashchange',route);
})();

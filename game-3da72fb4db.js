/* 同一户人的两本簿子。页面只展示快照，点击二次确认后才交给 Life 结算。 */
(()=>{
'use strict';
function create({get,modal,link,attr,I,face,avatar,escapeHtml:esc,buttons,primary,secondary,changes,refresh,rewind,showPerson}){
  const areas={family:'家里的事',market:'小镇钱庄'};
  let page='stock',quoteIndex=0,request=null;
  const icon=kind=>I(kind==='family'?'family':'money',18);
  function strip(){
    const g=get(),r=g.round;
    if(r<100)return r===1||r===11||r===99?link('lantern',I('family',16)+'灯火人家 <span>成家、育儿与小镇投资</span>'+I('right',14),'','lampIntro'):'';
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
    modal('青溪篇 · 灯火人家',`<div class="lampHero backdrop dusk"><strong>一家人，一条街</strong><small>第 5 版 · 青溪镇</small></div>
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
    ${rowActions(v.actions.filter(a=>a.key.includes(':'+c.id)),'family')}</section>`).join('')+'<small>孩子随你一起长大，单独记录在家中，不占小镇居民名额。</small>';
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
const key='fusheng300.v5',previousKey='fusheng300.v4';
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
    ${!s.dispatch&&g.available.includes(s.venue)?`<button class="noteLink" ${attr('daily')}><span class="noteIcon">${I('book',21)}</span><span><small>${s.need?'往事回响':s.letter?'人间小事':'今天的故事'} · ${vname(s.venue)}</small><strong>${s.title}</strong></span><span class="noteGo">去看看 ${I('right',15)}</span></button>`:''}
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
       const pay=game?g.preview(i).map(row=>row.pay[0]):[],blocked=g.blocked(c);
       return `<button class="option opt${i} ${extra?'skilled':''}" ${attr('choose',i)} ${blocked?'disabled':''}>${child?'':pic(icons[t])}<span class="opbody"><strong>${label}</strong>
       ${blocked?'<small>'+blocked+'</small>':game?`<span class="method">${extra?'本领 · ':''}${spec(g.rule).moves[act]}</span><span class="mods">${changes(d)}</span><span class="swing">回报 ${signed(Math.min(...pay))}${Math.min(...pay)!==Math.max(...pay)?' 至 '+signed(Math.max(...pay)):''}</span>`:child||s.letter||s.civic||s.thread?'':`${extra?'<small>因经历开启</small>':''}<span class="mods">${changes(g.impact(c).delta)||'保持现状'}</span>`}</span>${I('right',16)}</button>`;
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
  const note=map&&g.story.dispatch&&g.available.includes(g.story.venue)?link('daily',I('book',17)+' 街坊来信 · '+g.story.title+I('right',16),'','lampIntro'):'';
  const body=map?note+recap()+townChoices():tabs()+story()+recap()+options()+(g.mode==='game'?cast():'')+(child?'':restButton());
  return timing()+`<div class="board"><div class="column">${household.strip()}${daybar()}${body}</div>${child?albums():sidebar()}</div>`;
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
    <div class="inset"><h3>${h.label}　${child?'':costBadge(h.effort)}</h3><p>${h.result}${h.response}</p>${peopleView.log(h)}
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
  const filtered=people.filter(n=>friendFilter==='all'||(friendFilter==='kin'?n.kin||g.coupled&&g.family.partner===n.id:friendFilter==='old'?n.departed:n.met>1&&!n.departed));
  return pageTitle('相识的人','这一路，你已和 '+people.length+' 个人有过交集。','park')+
    (g.round>=110?link('ledgerOpen',I('family',16)+'我的家人'+I('right',15),'family','secondary journalLink'):'')+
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
    ${g.coupled&&g.family.partner===n.id?link('ledgerOpen',I('family',16)+(g.family.status==='married'?'爱人':'同行的人')+' · 看看家里的事','family'):''}
    ${g.market.stocks.some(s=>s.directorId===id)?link('bankCompany',I('chart',16)+g.market.stocks.find(s=>s.directorId===id).name+' · 看看股社消息',id):''}
    ${peopleView.profile(n)}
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
    <p>这些年你遇到了 ${people.length} 个人。${most.name} 参与了其中 ${most.met-Number(most.kin)} 场，陪你度过了 ${rounds.get(most.id)?.size||0} 个出行回合。你常选的是「${tracks[frequent]}」，也曾给自己留出 ${g.history.reduce((s,h)=>s+h.unused,0)} 点精力休息。</p>
    <div class="milestones">${[100,110,125,140].map(r=>{const h=g.history[r-1];return link('entry',`<small>${age(h.age)} · ${h.title}</small><b>${h.label}</b>`,r,'tile')}).join('')}</div>
    ${household.ending()}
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
    <small>小镇编号 ${g.seed}　居民 ${fmt(g.count)} 人　${saved?'当前浏览器自动保存':'浏览器未能自动保存'}</small>
    <div class="grid2">${secondary('edit',I('edit',16)+'修改名字')}${secondary('guide',I('book',16)+'玩法说明')}${secondary('export',I('export',16)+'导出存档')}${secondary('import','导入存档')}</div>
    <div class="shareBox">${secondary('lantern',I('family',16)+'灯火人家 · 第 5 版新玩法')}
    ${location.protocol==='file:'?'':secondary('shareGame',I('export',16)+'分享游戏链接')}<small>个人进度只存在当前浏览器。旧版进度会自动转入，新旧存档分开保留。可用 Safari 分享菜单将游戏添加到主屏幕。</small></div>
    <div class="foot">${link('habits','我的养成')}
    ${link('books','故事里的书')}</div><p class="hint">游戏只在本机运行。换浏览器、移动文件或清理浏览器数据前，请先导出存档。</p>
    ${buttons(secondary('new','重新开始')+primary('close','继续游戏'))}`);
}
function guide(){
  modal('在小镇生活',`<h3>从家人身边开始</h3><p>最初十个回合，你可以靠近，也可以等一等。家人会照顾你。翻开手记，可以读到往事。</p>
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
    <label>常住人口<select id="count">${[30,300,1200,3000].map(n=>`<option value="${n}" ${g.count===n?'selected':''}>${fmt(n)} 人</option>`).join('')}</select></label>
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
  try{file=localStorage.getItem(key);if(!file){file=localStorage.getItem(previousKey);old=!!file}}catch{saved=false}
  if(file){
    try{
      g=Life.load(JSON.parse(file));
      if(old){save();if(saved)notice('进度已转入「灯火人家」，旧版记录仍保留。')}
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
const household=Household.create({get:()=>g,modal,link,attr,I,face,avatar,escapeHtml,buttons,primary,secondary,changes,refresh:()=>{save();render(false)},rewind:next=>{g=next;transition=0;commit()},showPerson});
Object.assign(handlers,peopleView.handlers,paired.handlers,household.handlers);
begin();
})();

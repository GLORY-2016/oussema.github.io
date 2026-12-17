import {terminal,report,toCSV,questions} from './practice.js'
import {initial,interfaces,hosts,nodes,names,mac,sw,peers,physical,router,subnet,validate,advice,simulate} from './network.js'
import {lessons,faults,facts} from './lessons.js'
import {icon as I,art,defs} from './art.js'
const $=id=>document.getElementById(id)
const ar=(s,cls='')=>`<div dir="rtl" lang="ar" class="${cls}">${s}</div>`
const btn=(action,title,icon='',cls='',label=title,disabled=false)=>`<button type="button" class="${cls}" data-do="${action}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}>${icon?I(icon):''}${title}</button>`
const ico=(action,icon,title,disabled=false)=>btn(action,'',icon,'square',title,disabled)
const opt=(value,label,current)=>`<option value="${value}" ${value===current?'selected':''}>${label}</option>`
const select=(id,label,options,dis=false)=>`<label class="field"><span>${label}</span><span class="select"><select id="${id}" ${dis?'disabled':''}>${options}</select>${I('down',16)}</span></label>`
const deviceName=id=>id==='*'?'Broadcast':names[id]||id||'—'
let page='lab',mode='free',index=0,free=initial(),cfg=free,selected='a',iface='r1',src='a',dst='c',proto='Ping'
let tables={},play=null,last=null,step=-1,playing=false,timer,raf,zoom=1,speed=1,auto=false,noticeTimer,feedback='',solved=false
let completed=[],saved={}
try{
  const data=JSON.parse(localStorage.getItem('netlab:v2'))
  if(data){
    completed=data.completed||[]
    if(data.free)free=cfg=data.free
    speed=data.speed||1;saved=data.saved||{}
  }
}catch{}
function save(){
  if(mode==='lesson')saved[index]=cfg
  try{localStorage.setItem('netlab:v2',JSON.stringify({completed,free,speed,saved}))}catch{}
}
const current=()=>mode==='lesson'?lessons[index]:mode==='fault'?faults[index]:null
function toast(s,arabic=false){
  clearTimeout(noticeTimer)
  $('notices').innerHTML=`<div class="notice">${I('check')}${arabic?ar(s):s}</div>`
  noticeTimer=setTimeout(()=>$('notices').innerHTML='',3000)
}
document.body.insertAdjacentHTML('afterbegin',defs)
function navigation(){
  $('navigation').innerHTML=[['lab','topology','Simulateur'],['exercises','exercise','Exercices'],['quiz','quiz','Quiz'],['memo','book','Fiches mémo']].map(([id,icon,title])=>
    `<button data-do="${id}" class="${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${I(icon,19)}${title}${id==='exercises'?`<span class="count">${completed.length}/${lessons.length}</span>`:''}</button>`).join('')
  const dark=document.documentElement.dataset.theme==='dark'
  document.querySelector('meta[name="theme-color"]').content=dark?'#0a100f':'#ffffff'
  $('tools').innerHTML=ico('guide','help','Guide')+ico('theme',dark?'sun':'moon',dark?'Mode clair':'Mode sombre')+'<span class="divider"></span><a class="portfolio" href="../#projects" aria-label="Portfolio de Oussema Nouri">'+I('home',17)+' Portfolio</a>'
}
function show(p){
  if(playing)pause()
  page=p;$('main').classList.remove('hasRun');navigation()
  if(page==='lab')lab()
  if(page==='exercises')exercises()
  if(page==='memo')memo()
  if(page==='quiz')quiz()
  window.scrollTo(0,0)
}
function start(type,n=0,restart=false){
  stop();mode=type;index=n;feedback='';solved=false;tables={};zoom=1
  const e=current()
  if(type==='free'){if(restart)free=initial();cfg=free}
  else if(type==='lesson'&&!restart&&saved[n])cfg=saved[n]
  else{cfg=initial();e.setup(cfg)}
  proto=e?.proto||'Ping';src=e?.src||'a';dst=e?.dst||'c';selected=src;iface=router(src)
  save();show('lab')
}
const stageSize=new ResizeObserver(()=>{if($('stage'))wires()})
function lab(){
  const title=mode==='free'?'Laboratoire réseau':current().title
  $('main').innerHTML=`<div class="heading">
    <div class="title"><h1>${title}</h1><span class="badge">${mode==='free'?'Mode libre':mode==='lesson'?'Exercice '+(index+1)+'/'+lessons.length:'Diagnostic'}</span></div>
    <div class="actions">${mode!=='free'?btn('free','Mode libre','topology','outline'):''}${ico('reset','reset','Réinitialiser')}${btn('terminal','Terminal','terminal','outline')}${mode==='free'?btn('faults','Simuler une panne','bolt','outline'):''}</div>
    </div>
    <div id="mission"></div>
    <div class="workspace">
      <section class="panel mapcard">
        <div class="bar"><h2>${I('topology',20)}Topologie <span class="units">7 équipements</span></h2>
        <div class="group">${ico('zoomout','minus','Réduire')}<button class="percent" data-do="fit" title="Taille réelle" id="scale">100 %</button>${ico('zoomin','plus','Agrandir')}<span class="divider"></span>${ico('fit','fit','Ajuster au cadre')}</div></div>
        <div id="viewport"><div id="stage"></div></div>
        <div id="controls" class="controls"></div>
      </section>
      <section class="panel config" id="config"></section>
    </div>
    <section class="panel journal" id="journal"></section>`
  mission();config();controls();draw();journal()
  stageSize.disconnect();stageSize.observe($('stage'))
}
function mission(){
  if(!current()){$('mission').innerHTML='';return}
  $('mission').innerHTML=`<section class="panel mission">
    <div class="goal">${I('target',22)}${ar(current().goal)}</div>
    <div class="actions">${current().hint?btn('hint','Indice','light','quiet'):''}${btn('solution','Correction','book','outline')}${btn('verify','Vérifier','check','primary')}${solved?(mode==='fault'?btn('free','Terminer','','primary'):index===lessons.length-1?btn('exercises','Bilan','','primary'):btn('lesson-'+(index+1),'Exercice suivant','','primary')):''}</div>
    ${feedback?ar(feedback,'feedback '+(solved?'success':'')):''}</section>`
}
function verify(){
  if(playing){toast('انتظر انتهاء التبادل قبل التحقق.',true);return}
  const error=current().check(cfg,tables,last)
  solved=!error
  feedback=error||('أحسنت، نجح الاختبار. '+current().solution)
  if(solved&&mode==='lesson'&&!completed.includes(index)){
    completed.push(index);save();navigation()
  }
  mission();$('mission').scrollIntoView({behavior:'smooth',block:'nearest'})
}
function controls(){
  const choices=proto==='ARP'?peers(src):interfaces.filter(x=>x!==src)
  if(!choices.includes(dst))dst=choices.find(x=>x===router(src))||choices[0]
  $('controls').innerHTML=
    select('proto','Protocole',['Ping','Tracert','ARP','DHCP'].map(x=>opt(x,x==='Ping'?'Ping (ICMP)':x,proto)).join(''))+
    select('source','Source',hosts.map(x=>opt(x,names[x],src)).join(''))+
    '<span class="flow">'+I('arrow',18)+'</span>'+
    (proto==='DHCP'?select('destination','Serveur DHCP',opt(router(src),names[router(src)],router(src)),true):select('destination','Destination',choices.map(x=>opt(x,names[x],dst)).join('')))+
    btn('simulate',playing?'Pause':play&&step<play.rows.length-1?'Reprendre':'Simuler',playing?'pause':'play','primary run')
}
const live=id=>id==='r'?cfg.r1.up||cfg.r2.up:cfg[id].up
const positions={a:[12,26],b:[12,69],s1:[30,47.5],r:[50,47.5],s2:[70,47.5],c:[88,26],d:[88,69]}
const mobilePositions={a:[22,16],b:[78,16],s1:[50,30],r:[50,48],s2:[50,66],c:[22,81],d:[78,81]}
const edges=[['a','s1'],['b','s1'],['s1','r1'],['r2','s2'],['s2','c'],['s2','d']]
let paths={},mobile=false
function mapPoint(id){
  const [x,y]=(mobile?mobilePositions:positions)[id]
  return [x*$('stage').clientWidth/100,y*$('stage').clientHeight/100]
}
function draw(){
  if(!$('stage'))return
  const stage=$('stage')
  mobile=$('viewport').clientWidth<620
  $('viewport').classList.toggle('vertical',mobile)
  $('scale').textContent=Math.round(zoom*100)+' %'
  stage.style.width=stage.style.height=Math.round(zoom*100)+'%'
  stage.style.setProperty('--size',Math.round((mobile?57:Math.min(78,stage.clientWidth*.091))*Math.min(1,zoom))+'px')
  const labels=[1,2].map(n=>{
    const c=cfg['r'+n]
    return `<div class="lan l${n}"><strong>LAN ${n}</strong><span>${subnet(c.ip,c.p).network}/${c.p}</span></div>`
  }).join('')
  const devices=nodes.map(id=>{
    const [x,y]=(mobile?mobilePositions:positions)[id]
    const caption=cfg[id]?.ip|| (hosts.includes(id)?'Sans IP':id==='r'?'R1':id==='s1'?'SW1':'SW2')
    return `<button class="node ${id===selected?'chosen':''} ${!live(id)?'off':''}" style="left:${x}%;top:${y}%" data-do="device-${id}" aria-label="Configurer ${names[id]}" aria-pressed="${id===selected}">
    <span class="pic">${art(id)}</span><span class="caption"><strong>${names[id]}</strong>${hosts.includes(id)?`<span>${caption}</span>`:''}</span></button>`
  }).join('')
  stage.innerHTML=`<svg id="wires" width="100%" height="100%"></svg>${labels}${devices}<svg id="packets" width="100%" height="100%"></svg>`
  wires()
}
function wires(){
  if(!$('wires'))return
  const size=parseFloat($('stage').style.getPropertyValue('--size'))
  paths={}
  $('wires').innerHTML=edges.map(([a,b])=>{
    const u=physical(a),v=physical(b)
    let [x,y]=mapPoint(u),[xx,yy]=mapPoint(v)
    let dx=xx-x,dy=yy-y, dist=Math.hypot(dx,dy)
    const up=live(a)&&live(b)
    function offset(id){
      const ux=Math.abs(dx/dist),uy=Math.abs(dy/dist)
      if(id===selected)return size*Math.min(.57/ux,.52/uy)+5
      if(id==='r')return size*(mobile ? .36 : .46)+3
      if(id.startsWith('s'))return size*Math.min(.47/ux,.25/uy)+3
      if(id==='d')return size*Math.min(.34/ux,.42/uy)+3
      return size*Math.min(.45/ux,.34/uy)+3
    }
    const p1=[x+dx/dist*offset(u),y+dy/dist*offset(u)],p2=[xx-dx/dist*offset(v),yy-dy/dist*offset(v)]
    paths[u+v]=[p1,p2];paths[v+u]=[p2,p1]
    const wire=up?'#8493aa':'#e46b71'
    return `<line x1="${x}" y1="${y}" x2="${xx}" y2="${yy}" stroke="${wire}" stroke-width="2" ${up?'':'stroke-dasharray="6 5"'}/>`+
    [p1,p2].map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="4.3" fill="${up?'#19b782':'#e44e5b'}" stroke="#fff" stroke-width="1.5"/>`).join('')
  }).join('')
  if(play&&step>=0)packet(play.rows[step],playing ? .5 : 1)
}
function packet(row,t){
  if(!$('packets'))return
  const seen=new Set()
  const color=({ARP:'#df8514',DHCP:'#1677dc',ICMP:'#6944ed',Erreur:'#e44053'})[row.type]
  $('packets').innerHTML=row.paths.map(path=>{
    let seg=Math.min(path.length-2,Math.floor(t*(path.length-1)))
    const key=path[seg]+path[seg+1]
    if(!paths[key]||seen.has(key))return ''
    seen.add(key)
    const [[x,y],[xx,yy]]=paths[key],pct=t*(path.length-1)-seg
    const cx=x+(xx-x)*pct,cy=y+(yy-y)*pct
    return `<path d="M${x} ${y}L${xx} ${yy}" stroke="${color}" stroke-width="3"/><g transform="translate(${cx} ${cy})"><circle r="17" fill="${color}" opacity=".16"/><rect x="-11" y="-8" width="22" height="16" rx="3" fill="${color}" stroke="white" stroke-width="1.5"/><path d="M-9 -6 0 1 9 -6" fill="none" stroke="white" stroke-width="1.5"/></g>`
  }).join('')
}
let resize
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(draw,60)})
const maskOpts=p=>Array.from({length:30},(_,i)=>opt(i+1,subnet('0.0.0.0',i+1).mask+'  /'+(i+1),p)).join('')
const textInput=(id,label,val,ph,disabled=false)=>`<label class="field"><span>${label}</span><input type="text" autocomplete="off" spellcheck="false" inputmode="decimal" id="${id}" value="${val}" placeholder="${ph}" maxlength="15" ${disabled?'disabled':''}></label>`
function config(){
  const host=hosts.includes(selected),route=selected==='r',id=route?iface:selected
  const c=cfg[id]
  auto=!!c.auto
  $('config').innerHTML=`
    <div class="bar"><h2>${I('settings',20)}Configuration</h2>
      <button data-do="power" class="status ${c.up?'on':''}" title="${c.up?'Désactiver':'Activer'} ${names[id]}" aria-pressed="${c.up}"><i></i>${c.up?'Actif':'Inactif'}${I('power',14)}</button>
    </div>
    <div class="configBody">
      <div class="identity">${art(selected)}<div><strong>${names[selected]}</strong><small>${host?'FastEthernet0':route?'R1 · GigabitEthernet':selected==='s1'?'SW1 · LAN 1':'SW2 · LAN 2'}</small></div>
      ${host||route?btn('tables','ARP','list','arpbutton','Table ARP') :''}</div>
      ${host?'<div id="modes" class="segments"></div>':route?`<div class="segments">${['r1','r2'].map((i,k)=>btn('iface-'+i,'G0/'+k+' · LAN '+(k+1),'',id===i?'active':'')).join('')}</div>`:''}
      <form id="fields" novalidate></form>
    </div>`
  if(host||route)fields()
  else{
    const ids=interfaces.filter(x=>sw(x)===selected)
    $('fields').innerHTML=`<h3>Ports du commutateur</h3><div>${ids.map((x,n)=>`<div class="row"><span>Fa0/${n+1} · ${names[x]}</span><strong class="${c.up&&cfg[x].up?'green':'red'}">${c.up&&cfg[x].up?'Actif':'Inactif'}</strong></div>`).join('')}</div>`+
      ar('يصل المبدّل الأجهزة داخل الشبكة المحلية. لا يحتاج إلى عنوان IPv4 لتمرير الإطارات هنا.','smallnote')+btn('power',c.up?'Désactiver le switch':'Activer le switch','power','outline full')
  }
}
function fields(){
  const route=selected==='r',id=route?iface:selected,c=cfg[id]
  if(!route)$('modes').innerHTML=btn('static','Statique','',auto?'':'active')+btn('auto','DHCP','',auto?'active':'')
  const normal=!auto||route
  const msg=advice(cfg,id)
  $('fields').innerHTML=(normal?
    textInput('ip','Adresse IPv4',c.ip,'192.168.10.10')+select('mask','Masque de sous-réseau (CIDR)',maskOpts(c.p))+
    (route?`<label class="checkline">Serveur DHCP<input type="checkbox" id="service" ${c.dhcp?'checked':''}></label>`:textInput('gw','Passerelle par défaut',c.gw,'Facultative')) :
    `<div class="lease"><div class="row"><span>Adresse IPv4</span><strong>${c.auto&&c.ip?c.ip+'/'+c.p:'En attente'}</strong></div><div class="row"><span>Passerelle</span><strong>${c.auto&&c.gw?c.gw:'—'}</strong></div><div class="row"><span>Serveur</span><strong>${names[router(id)]}</strong></div></div>`+
    ar('عند الطلب يبدأ تبادل DHCP جديد ويُستبدل العنوان الحالي. يطبّق الجهاز الإعدادات عند وصول ACK.','smallnote'))+
    ar(normal&&msg?msg:'','warning')+
    `<button type="submit" class="apply">${I(normal?'check':'play')}${normal?'Appliquer':c.ip&&c.auto?'Renouveler le bail':'Demander un bail'}</button>`
  $('fields').onsubmit=e=>{e.preventDefault();apply()}
}
function edited(){
  stop();tables={};solved=false;feedback='';save();draw();controls();journal();mission()
}
function apply(){
  const route=selected==='r',id=route?iface:selected
  if(auto&&!route){
    proto='DHCP';src=selected;run();return
  }
  const c={...cfg[id],ip:$('ip').value.trim(),p:Number($('mask').value),...(route?{dhcp:$('service').checked}:{gw:$('gw').value.trim(),auto:false})}
  const msg=validate(c,route)
  if(msg){document.querySelector('.warning').textContent=msg;return}
  cfg[id]=c;edited();config();toast('Configuration appliquée')
}
function stop(){
  playing=false;clearTimeout(timer);cancelAnimationFrame(raf)
  play=null;last=null;step=-1
  if($('packets'))$('packets').innerHTML=''
}
function run(instant=false){
  stop()
  if(proto==='DHCP'){
    cfg[src]={...cfg[src],auto:true,ip:'',gw:''}
    tables={};save();config();draw()
  }
  feedback='';solved=false;mission()
  play={...simulate(cfg,tables,proto,src,dst),proto,src,dst,base:structuredClone(tables)}
  if(instant){setStep(play.rows.length-1);return}
  playing=true;setStep(0)
  if(matchMedia('(max-width: 900px)').matches)$('viewport').scrollIntoView({behavior:'smooth',block:'start'})
}
function pause(){
  playing=false;clearTimeout(timer);cancelAnimationFrame(raf)
  if(play&&step>=0)packet(play.rows[step],1)
  if($('controls')){controls();journal()}
}
function tick(){
  clearTimeout(timer);cancelAnimationFrame(raf)
  if(!play||step<0)return
  const row=play.rows[step],start=performance.now(),duration=1500/speed
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(now){
    const pct=Math.min(1,(now-start)/(duration*.86))
    packet(row,reduce?1:pct)
    if(pct<1&&!reduce)raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  timer=setTimeout(()=>{
    if(step===play.rows.length-1)pause()
    else setStep(step+1)
  },duration)
}
function setStep(n){
  if(!play)return
  step=Math.min(play.rows.length-1,Math.max(0,n))
  tables=structuredClone(play.base)
  
  for(const row of play.rows.slice(0,step+1)){
    for(const [id,ip,m] of row.learn||[]){tables[id]??={};tables[id][ip]=m}
    if(row.lease){
      const {id,ip,p,gw}=row.lease
      Object.assign(cfg[id],{ip,p,gw,auto:true})
    }
  }
  last=step===play.rows.length-1?play:null
  if(play.proto==='DHCP' && last){save();config();draw()}
  controls();journal()
  if(playing)tick()
  else packet(play.rows[step],1)
}
function journal(){
  const row=play?.rows[step]
  const count=step+1,finished=play&&count===play.rows.length&&!playing
  const label=playing?'Pause':finished?'Rejouer':'Reprendre'
  $('journal').innerHTML=`<div class="bar"><h2>${I('log',21)}Journal des paquets<span class="count">${count}</span></h2>
    <div class="group playback">
      ${ico('back','prev','Étape précédente',step<1)}
      ${ico('toggle',playing?'pause':'play',label,!play)}
      ${ico('forward','next','Étape suivante',!play||step===play.rows.length-1)}
      <span class="divider"></span>
      <span class="select speed"><select aria-label="Vitesse" id="speed">${[0.5,1,2,4].map(n=>opt(n,n+'×',speed)).join('')}</select>${I('down',15)}</span>
      <span class="divider"></span>${ico('export','download','Exporter en CSV',!play)}${ico('erase','bin','Effacer le journal',!play)}
    </div>
    </div>
    ${row?`
    <div class="current">
      <div class="step"><span class="chip ${row.type}">${row.type}</span><strong>${row.label}</strong>
      <small>${count} / ${play.rows.length}</small>
      ${finished?`<b class="${play.ok?'green':'red'}">${play.ok?'Réussi':'Échec'}</b>`:''}</div>
      ${ar(row.desc)}
    </div>
    <div class="events"><table><thead><tr><th>N°</th><th>Protocole</th><th>Source</th><th>Destination</th><th>Message</th><th></th></tr></thead><tbody>
    ${play.rows.slice(0,count).map((r,i)=>`<tr data-do="detail-${i}" class="${i===step?'now':''}"><td>${i+1}</td><td><span class="chip ${r.type}">${r.type}</span></td><td>${deviceName(r.from)}</td><td>${deviceName(r.to)}</td><td>${r.label}</td><td>${ico('detail-'+i,'info','Détails du paquet '+(i+1))}</td></tr>`).join('')}
    </tbody></table></div>`:
    `<div class="empty"><span>${I('packet',25)}</span><div><strong>En attente de simulation</strong>${ar('اضغط على « Simuler » لتتبّع الحزم وفهم كلّ مرحلة من التبادل.')}</div></div>`}`
  if(row){const list=document.querySelector('.events');list.scrollTop=list.scrollHeight}
  document.querySelector('.livepacket')?.remove()
  $('main').classList.toggle('hasRun',!!row)
  if(row)$('viewport').insertAdjacentHTML('afterend',`<button class="livepacket ${row.type}" data-do="detail-${step}">${I('packet',16)} ${row.type} · ${row.label} <b>${finished?(play.ok?'Réussi':'Échec'):count+'/'+play.rows.length}</b></button>`)
}
function detail(n){
  pause()
  const r=play.rows[n]
  const pairs=[['Protocole',r.type],['Source',deviceName(r.from)],['Destination',deviceName(r.to)],['MAC source',r.smac],['MAC destination',r.dmac],['IP source',r.sip],[r.type==='ARP'?'IP recherchée / cible':'IP destination',r.dip],['TTL',r.ttl],['Saut',r.hop],['Ports UDP',r.ports],['Adresse proposée',r.offer]]
  openModal('N° '+(n+1)+' · '+r.label,pairs.filter(([k,v])=>v).map(([k,v])=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`).join('')+ar(r.desc,'explain')+btn('inspect-'+n,'Afficher cette étape','topology','outline full'))
}
function tableModal(){
  const id=selected==='r'?iface:selected
  const t=Object.entries(tables[id]||{})
  openModal('Table ARP · '+names[id],`<div class="row"><span>MAC locale</span><strong>${mac(id)}</strong></div><h3>Adresses apprises</h3>${t.length?t.map(([ip,m])=>`<div class="row"><span>${ip}</span><strong>${m}</strong></div>`).join(''):ar('الجدول فارغ. أرسل طلب ARP أو شغّل Ping لمعرفة العنوان الفيزيائي للمحطة التالية.','explain')}`+btn('cleararp','Vider toutes les tables ARP','bin','outline full'))
}
function exercises(){
  $('main').innerHTML=`<div class="heading"><h1>Exercices guidés</h1>${btn('free','Mode libre','topology','outline')}</div>
    <div class="panel summary"><h2>${I('exercise',21)}Ma progression <span class="count">${completed.length} / ${lessons.length}</span></h2>
    <progress max="${lessons.length}" value="${completed.length}"></progress>${ar('اختر تمرينًا، عدّل إعدادات الشبكة ثم اضغط على « Vérifier ». تستطيع الرجوع إلى المختبر الحرّ دون فقدان إعداداته.')}</div>
    <section class="cards">${lessons.map((e,n)=>`<article class="panel lesson">
      <div><span class="num">${String(n+1).padStart(2,'0')}</span> <span class="level">${e.level}</span>${completed.includes(n)?'<span class="done">'+I('check',16)+' Validé</span>':''}</div>
      <h2>${e.title}</h2>${ar(e.goal)}
      ${btn('lesson-'+n,completed.includes(n)?'Revoir':saved[n]?'Continuer':'Commencer','play','outline')}</article>`).join('')}</section>`
}
function memo(){
  $('main').innerHTML=`<div class="heading"><h1>Fiches mémo</h1>${btn('lab','Simulateur','topology','outline')}</div><div class="reference">
  <section class="panel calculator"><h2>${I('layers')}Calculateur CIDR</h2>
  ${textInput('calcIP','Adresse IPv4','192.168.10.70','192.168.10.70')}
  ${select('prefix','Préfixe et masque',Array.from({length:33},(_,i)=>opt(i,'/'+i+'  ·  '+subnet('0.0.0.0',i).mask,26)).join(''))}
  <div id="result" aria-live="polite"></div></section>
  <section class="topics">${facts.map(([title,desc],i)=>`<details class="panel" ${i?'':'open'}><summary>${title}${I('down')}</summary>${ar(desc)}</details>`).join('')}</section></div>`
  $('calcIP').oninput=calc;calc()
}
function calc(){
  const ip=$('calcIP').value.trim(),p=Number($('prefix').value),s=subnet(ip,p)
  $('result').innerHTML=!s?ar('أدخل عنوان IPv4 صحيحًا من أربعة أجزاء.','warning'):
    [['Adresse réseau',s.network],['Masque',s.mask],['Broadcast',s.broadcast],['Premier hôte',s.first],['Dernier hôte',s.last],['Hôtes utilisables',s.count.toLocaleString('fr-FR')]].map(([k,v])=>`<div class="row"><span>${k}</span><strong>${v}</strong></div>`).join('')+
    ar(p<31?`بقي ${32-p} بت للمضيف. نطرح عنوان الشبكة وعنوان البثّ من مجموع العناوين فنحصل على ${s.count} عنوانًا صالحًا حسابيًا. بعض النطاقات محجوزة لاستعمال خاص.`:p===31?'تُستخدم هذه البادئة بين طرفين على وصلة نقطة إلى نقطة، دون عنوان بثّ منفصل.':'هذه بادئة عنوان واحد.','explain')
}
function openModal(title,body){
  if(playing)pause()
  const dialog=$('modal')
  dialog.innerHTML=`<div class="bar"><h2 id="dialog-title">${title}</h2>${ico('close','close','Fermer')}</div><div class="dialogbody">${body}</div>`
  if(!dialog.open)dialog.showModal()
}
const close=()=>$('modal').close()
function guide(){
  openModal('Guide du laboratoire',[
    ['Configurer un équipement','اضغط على أي جهاز في الرسم لتعديل إعداداته. اختر Statique ثم Appliquer، أو DHCP لطلب عنوان تلقائي. اضغط على حالة Actif لإيقاف الواجهة وتشغيلها.'],
    ['Suivre les paquets','اختر المصدر والوجهة والبروتوكول، ثم Simuler. افتح سطرًا من السجل لفحص عناوين IP وMAC، أو استخدم أزرار الإيقاف والتقدّم لمراجعة كل خطوة.'],
    ['Lire la topologie','النقاط الخضراء تدل على وصلة نشطة والحمراء على انقطاعها. اضغط على ARP في لوحة الجهاز لفحص الجدول. تغيير الإعدادات يمسح الجداول ويبدأ تجربة جديدة.'],
    ['Réviser et diagnostiquer','جرّب عطلًا من Simuler une panne أو اختر تمرينًا متدرّجًا في Exercices. تحفظ إعداداتك وتقدّمك في هذا المتصفّح فقط.'],
    ['Terminal et Tracert','اختر جهازًا من Terminal ثم اكتب ipconfig أو route print أو arp -a أو tracert متبوعًا بعنوان جهاز داخل المختبر. اضغط Revoir sur la topologie لمشاهدة الحزم. يمكنك تنزيل السجل بصيغة CSV.'],
    ['Limites du modèle','هذا مختبر تعليمي بشبكتين وراوتر واحد يقدّم DHCP. يعرض مرور الإطارات دون أزمنة حقيقية أو إعادة محاولات. لا يرسل أي حزم إلى شبكتك الفعلية.']
  ].map(([t,d])=>'<h3>'+t+'</h3>'+ar(d)).join(''))
}
function faultsMenu(){
  openModal('Simuler une panne',ar('اختر عطلًا للتدريب على تشخيصه. ستبقى إعدادات المختبر الحرّ محفوظة.')+
  '<div class="faults">'+faults.map((f,i)=>btn('fault-'+i,f.title,'bolt','outline')).join('')+'</div>')
}
function changeTest(){
  stop();controls();journal()
}
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const r=$('modal').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
document.addEventListener('change',e=>{
  const {id,value}=e.target
  switch(id){
    case 'speed':speed=Number(value);save();if(playing)tick();break
    case 'proto':proto=value;changeTest();break
    case 'source':src=value;changeTest();break
    case 'destination':dst=value;changeTest();break
    case 'prefix':calc();break
  }
})
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]')
  if(!b||b.disabled)return
  const [action,arg]=b.dataset.do.split('-')
  switch(action){
    case 'theme':{
      const el=document.documentElement
      el.dataset.theme=el.dataset.theme==='dark'?'light':'dark'
      try{localStorage.setItem('netlab:theme',el.dataset.theme)}catch{}
      navigation();break
    }
    case 'terminal':consoleView();break
    case 'export':exportCSV();break
    case 'replay':close();if(play){playing=true;setStep(0);$('viewport').scrollIntoView({block:'nearest',behavior:'smooth'})}break
    case 'answer':if(!answers[qIndex]){answers[qIndex]=round[qIndex].options[Number(arg)];quiz()}break
    case 'another':if(answers[qIndex]){qIndex++;quiz();window.scrollTo(0,0)}break
    case 'restartquiz':quiz(true);window.scrollTo(0,0);break
    case 'lab':case 'exercises':case 'quiz':case 'memo':close();if(page!==action)show(action);break
    case 'progress':openModal('Ma progression',`<h3>${completed.length} sur ${lessons.length} exercices validés</h3><progress max="${lessons.length}" value="${completed.length}"></progress>`+ar('تُحفظ النتائج وإعدادات المختبر محليًا في هذا المتصفّح.','explain')+btn('exercises','Voir les exercices','exercise','primary full'));break
    case 'guide':guide();break
    case 'close':close();break
    case 'free':close();start('free');break
    case 'faults':faultsMenu();break
    case 'fault':case 'lesson':close();start(action,Number(arg));break
    case 'hint':openModal('Indice',ar(current().hint));break
    case 'solution':openModal('Correction',ar(current().solution));break
    case 'verify':verify();break
    case 'reset':openModal('Réinitialiser le laboratoire',ar('هل تريد استرجاع إعدادات البداية لهذه التجربة ومسح سجلّ الحزم؟ ستبقى التمارين المنجزة محفوظة.')+'<div class="actions end">'+btn('close','Annuler','','quiet')+btn('confirm','Réinitialiser','reset','primary')+'</div>');break
    case 'confirm':close();start(mode,index,true);break
    case 'device':
      if(playing)pause()
      selected=arg;config();draw()
      if(matchMedia('(max-width: 900px)').matches)$('config').scrollIntoView({behavior:'smooth',block:'start'})
      break
    case 'iface':iface=arg;config();break
    case 'static':case 'auto':auto=action==='auto';fields();break
    case 'power':{const id=selected==='r'?iface:selected;cfg[id].up=!cfg[id].up;edited();config();break}
    case 'tables':tableModal();break
    case 'cleararp':close();stop();tables={};controls();journal();toast('Tables ARP vidées');break
    case 'zoomin':case 'zoomout':case 'fit':{
      const vp=$('viewport')
      const x=(vp.scrollLeft+vp.clientWidth/2)/zoom,y=(vp.scrollTop+vp.clientHeight/2)/zoom
      zoom=action==='fit'?1:Math.max(0.8,Math.min(2,zoom+(action==='zoomin' ? .2 : -.2)))
      draw();vp.scrollLeft=x*zoom-vp.clientWidth/2;vp.scrollTop=y*zoom-vp.clientHeight/2;break
    }
    case 'simulate':
      if(!play||!playing&&step===play.rows.length-1){run();break}
      if(playing)pause();else{playing=true;setStep(step+1)}
      break
    case 'toggle':
      if(playing)pause();else{playing=true;setStep(step===play.rows.length-1?0:step+1)}
      break
    case 'back':case 'forward':pause();setStep(step+(action==='forward'?1:-1));break
    case 'detail':detail(Number(arg));break
    case 'inspect':close();setStep(Number(arg));$('viewport').scrollIntoView({block:'nearest',behavior:'smooth'});break
    case 'erase':stop();journal();controls();break
  }
})

function consoleView(){
  const initialHost=hosts.includes(selected)?selected:src
  openModal('Terminal · réseau simulé',`
    ${select('station','Poste',hosts.map(x=>opt(x,names[x],initialHost)).join(''))}
    <div class="shell"><pre id="output" aria-live="polite"></pre>
    <form id="cli"><span id="prompt"></span><input id="command" aria-label="Commande" maxlength="100" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="help"><button type="submit" aria-label="Exécuter">Entrée</button></form></div>
    <div class="quick" id="quick"></div>
    ${ar('اختر جهازًا واكتب أمرًا أو اضغط على مثال لتشغيله. تعمل الأوامر داخل الشبكة الافتراضية فقط.','smallnote')}
    <div id="replay"></div>`)
  const station=$('station'),cmd=$('command'),out=$('output')
  let history=[],pos=0
  function boot(){
    const id=station.value
    const remote=hosts.find(x=>router(x)!==router(id)&&cfg[x].ip)
    $('prompt').textContent=names[id]+'>'
    out.textContent='NetLab  /  '+names[id]+'\n'+terminal('ipconfig',id,cfg,tables).output+'\n'
    const list=['help','ipconfig /all','route print','arp -a',...(remote?['ping '+cfg[remote].ip,'tracert '+cfg[remote].ip]:[])]
    $('quick').replaceChildren()
    list.forEach(x=>{
      const b=document.createElement('button');b.textContent=x;b.type='button'
      b.onclick=()=>{cmd.value=x;$('cli').requestSubmit()}
      $('quick').append(b)
    })
    cmd.value='';cmd.focus()
  }
  station.onchange=boot
  cmd.onkeydown=e=>{
    if(['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault();pos=Math.max(0,Math.min(history.length,pos+(e.key==='ArrowUp'?-1:1)))
      cmd.value=history[pos]||''
    }
  }
  $('cli').onsubmit=e=>{
    e.preventDefault()
    const id=station.value,line=cmd.value.trim()
    if(!line)return
    history.push(line);pos=history.length
    cmd.value=''
    const result=terminal(line,id,cfg,tables)
    out.textContent+='\n'+names[id]+'> '+line+'\n'
    if(result.clear)out.textContent=''
    if(result.flush){
      stop();delete tables[id];controls();journal();$('replay').replaceChildren()
    }
    if(result.proto){
      selected=src=id;dst=result.dst;proto=result.proto
      config();draw();run(true)
      out.textContent+=report(play,cfg)+'\n'
      $('replay').innerHTML=btn('replay','Revoir sur la topologie','play','primary full')
    }else if(result.output)out.textContent+=result.output+'\n'
    out.scrollTop=out.scrollHeight;cmd.focus()
  }
  boot()
}
function exportCSV(){
  if(!play)return
  const blob=new Blob([toCSV(play.rows.slice(0,step+1))],{type:'text/csv;charset=utf-8'})
  const url=URL.createObjectURL(blob),link=document.createElement('a')
  link.href=url;link.download='NetLab-'+play.proto+'-'+names[play.src]+'.csv'
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
let round=null,qIndex=0,answers=[],best=0
try{best=Number(localStorage.getItem('netlab:best'))||0}catch{}
function quiz(reset=false){
  if(reset||!round){round=questions();qIndex=0;answers=[]}
  const score=answers.filter((a,i)=>a===round[i].answer).length
  const q=round[qIndex],done=!q,answer=answers[qIndex]
  if(done){best=Math.max(best,score);try{localStorage.setItem('netlab:best',String(best))}catch{}}
  $('main').innerHTML=`<div class="heading"><h1>Quiz CCNA</h1><span class="badge">Meilleur score · ${best}/10</span></div>
    <section class="panel quiz">
    <div class="quizmeta"><h2>${I('quiz',22)}${done?'Résultats':q.topic}</h2><strong>${done?score:qIndex+1} / 10</strong></div>
    <progress max="10" value="${done?score:qIndex+1}"></progress>
    ${done?`<h2>${score} bonnes réponses sur 10</h2>
      ${ar(score===10?'أحسنت! جرّب مجموعة جديدة أو انتقل إلى تمرين عملي.':'راجع الإجابات أدناه. افتح أي سؤال للاطّلاع على التصحيح.','explain')}
      <div class="review">${round.map((v,i)=>`<details><summary><span class="${v.answer===answers[i]?'green':'red'}">${i+1} · ${v.topic} · ${v.answer===answers[i]?'Correct':'À revoir'}</span>${I('down')}</summary>
      ${ar(v.q)}<p>Votre réponse · ${answers[i]}</p><p>Solution · ${v.answer}</p>${ar(v.why,'explain')}</details>`).join('')}</div>
      <div class="actions end">${btn('exercises','Exercices','exercise','outline')}${btn('restartquiz','Nouveau quiz','reset','primary')}</div>`:
      `${ar(q.q,'question')}<div class="answers">${q.options.map((o,i)=>`<button class="${answer?o===q.answer?'right':o===answer?'wrong':'':''}" data-do="answer-${i}" ${answer?'disabled':''}><span>${'ABC'[i]}</span>${o}</button>`).join('')}</div>
      ${answer?`<h3 class="${answer===q.answer?'green':'red'}">${answer===q.answer?'Bonne réponse':'Réponse incorrecte'}</h3>${ar(q.why,'explain')}${btn('another',qIndex===9?'Voir les résultats':'Question suivante','','primary full')}`:''}`}
    </section>`
}


show('lab')

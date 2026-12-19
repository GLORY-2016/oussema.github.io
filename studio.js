import {icon as I,art,defs} from './netlab/art.js'
import {subnet,validate,contains} from './netlab/network.js'

'use strict'
const $=id=>document.getElementById(id),root=document.documentElement,
save=(k,v)=>{try{localStorage.setItem('on:'+k,JSON.stringify(v))}catch{}},
read=(k,d)=>{try{return JSON.parse(localStorage.getItem('on:'+k))??d}catch{return d}},
lang=['en','fr','ar'].includes(read('lang'))?read('lang'):'fr',
t=(en,fr,ar)=>({en,fr,ar})[lang]||en,
esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const btn=(action,title,icon='',cls='',label=title,disabled=false)=>`<button type="button" class="${cls}" data-do="${action}" title="${label}" aria-label="${label}" ${disabled?'disabled':''}>${icon?I(icon):''}${title}</button>`
const ico=(action,icon,title,disabled=false)=>btn(action,'',icon,'square',title,disabled)
const opt=(value,label,current)=>`<option value="${value}" ${value===current?'selected':''}>${label}</option>`
const select=(id,label,options,dis=false)=>`<label class="field"><span>${label}</span><span class="select"><select id="${id}" ${dis?'disabled':''}>${options}</select>${I('down',16)}</span></label>`
const maskOpts=p=>Array.from({length:30},(_,i)=>opt(i+1,subnet('0.0.0.0',i+1).mask+'  /'+(i+1),p)).join('')
const textInput=(id,label,val,ph,disabled=false)=>`<label class="field"><span>${label}</span><input type="text" autocomplete="off" spellcheck="false" inputmode="decimal" id="${id}" dir="ltr" value="${esc(val)}" placeholder="${ph}" maxlength="15" ${disabled?'disabled':''}></label>`
const positions={a:[12,26],b:[12,69],s1:[30,47.5],r:[50,47.5],s2:[70,47.5],c:[88,26],d:[88,69]}
const mobilePositions={a:[22,16],b:[78,16],s1:[50,30],r:[50,48],s2:[50,66],c:[22,79],d:[78,79]}
const nodeTypes=['PC','SW','R','SRV'],legacySeed=()=>({
 nodes:[['PC1','PC',110,85,10],['SW1','SW',300,145,10],['R1','R',450,260,10],['SW2','SW',600,145,20],['SRV1','SRV',790,85,20],['PC2','PC',110,305,10]].map(([id,type,x,y,v])=>({id,type,x,y,v,up:true})),
 wires:[['PC1','SW1'],['SW1','R1'],['R1','SW2'],['SW2','SRV1'],['PC2','SW1']],
 dns:true,nat:true,dhcp:true,routing:true})

root.lang=lang;root.dir=lang==='ar'?'rtl':'ltr'
const keys={PC1:'a',PC2:'b',PC3:'c',SW1:'s1',SW2:'s2',R1:'r',SRV1:'d'}
const key=n=>keys[n.id]||n.id
const image=n=>art(({PC:'a',SW:'s1',R:'r',SRV:'d'})[n.type])
const host=n=>n.type==='PC'||n.type==='SRV',isRouter=n=>n.type==='R'
const chips={routing:t('Inter-VLAN routing','Routage inter-VLAN','التوجيه بين شبكات VLAN'),dhcp:'DHCP',dns:'DNS',nat:'NAT'}
const names={PC:'PC',SW:t('Switch','Switch','مبدّل'),R:t('Router','Routeur','موجّه'),SRV:t('Server','Serveur','خادم')}
function name(n){
  const i=Number(n.id.slice(n.type.length))
  if(n.type==='PC')return 'PC-'+String.fromCharCode(64+i)
  return names[n.type]+(n.type==='SW'||i>1?' '+i:'')
}
function place(n){
  const [x,y]=positions[key(n)],[mx,my]=mobilePositions[key(n)]
  return Object.assign(n,{x,y,mx,my})
}
function seed(){
  const demo=legacySeed()
  demo.nodes.push({id:'PC3',type:'PC',v:20,up:true})
  demo.wires.push(['SW2','PC3'])
  for(const n of demo.nodes){
    place(n)
    if(host(n))Object.assign(n,{ip:`192.168.${n.v}.${n.id==='PC2'?20:n.id==='SRV1'?100:10}`,gw:`192.168.${n.v}.1`,p:24,auto:false})
  }
  return demo
}
// Keep the previous save intact. Only replace a completely untouched demo.
function migrate(old){
  if(!old?.nodes?.length||JSON.stringify(old)===JSON.stringify(legacySeed()))return seed()
  return {...old,legacy:true,nodes:old.nodes.map((n,i)=>{
    // Reserve space for the LAN labels and captions around the old canvas.
    const x=Math.min(90,Math.max(10,n.x/9)),y=Math.min(73,Math.max(26,n.y/4))
    const [mx,my]=mobilePositions[key(n)]||[Math.min(80,Math.max(20,n.y/4)),16+(x-10)*.78]
    const next={...n,x,y,mx,my}
    if(host(n))Object.assign(next,{ip:`10.0.${n.v}.${i+10}`,p:24,gw:`10.0.${n.v}.1`,auto:false})
    return next
  })}
}
let model=read('studio3',null)??migrate(read('model2',null))
let selected=model.nodes[0].id,src='PC1',dst='PC3',protocol='ping',zoom=1,mobile=false,drag
let results=read('labXP',[]),fault=model.fault||'',arp=new Map(),noticeTimer
const getNode=id=>model.nodes.find(n=>n.id===id),hosts=()=>model.nodes.filter(host)
const gateway=v=>`${model.legacy?'10.0':'192.168'}.${v}.1`
const indexOfWire=(a,b)=>model.wires.findIndex(w=>w.includes(a)&&w.includes(b))
function address(n,v){
  const gw=gateway(v),prefix=gw.slice(0,-1)
  let ip=n.ip
  if(!ip?.startsWith(prefix)||ip===gw||model.nodes.some(x=>x!==n&&x.ip===ip)){
    let i=10
    while(model.nodes.some(x=>x.ip===prefix+i))i++
    ip=prefix+i
  }
  return {ip,gw,p:24}
}
// Breadth-first traversal only crosses a VLAN boundary at a router.
function pathTo(a,b){
 let q=[[a]],seen=new Set([a.id])
 while(q.length){let p=q.shift(),u=p.at(-1)
 if(!u.up)continue
 if(b?u===b:isRouter(u))return p
 if(host(u)&&u!==a)continue
 if(isRouter(u)&&b&&(!model.routing||a.v===b.v))continue
 for(let w of model.wires.filter(w=>w.includes(u.id))){
 let v=getNode(w.find(id=>id!==u.id))
 if(seen.has(v.id)||!v.up)continue
 if(!isRouter(u)&&!isRouter(v)&&u.v!==v.v)continue
 seen.add(v.id);q.push([...p,v])
 }}return []
}


const editLabel=t('Edit network','Modifier le réseau','تعديل الشبكة')
const applyLabel=t('Apply','Appliquer','تطبيق')
const power=up=>up?t('Active','Actif','نشط'):t('Inactive','Inactif','متوقف')
const ipLabel=t('IPv4 address','Adresse IPv4','عنوان IPv4')
const gwLabel=t('Default gateway','Passerelle par défaut','البوابة الافتراضية')
const guideLabel=t('Quick guide','Guide rapide','دليل سريع')
const closeLabel=t('Close','Fermer','إغلاق')
const options=(list,value)=>list.map(n=>opt(n.id,name(n),value)).join('')
const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
let completed=0
try{completed=JSON.parse(localStorage.getItem('netlab:v2'))?.completed?.length||0}catch{}
function toast(text){
  clearTimeout(noticeTimer)
  $('notices').innerHTML=`<div class="notice">${esc(text)}</div>`
  noticeTimer=setTimeout(()=>$('notices').replaceChildren(),3000)
}
document.body.insertAdjacentHTML('afterbegin',defs)
$('navigation').innerHTML=[
  ['lab','topology',t('Simulator','Simulateur','المحاكي')],
  ['exercises','exercise',t('Exercises','Exercices','تمارين')],
  ['quiz','quiz',t('Quiz','Quiz','اختبار')],
  ['memo','book',t('Cheat sheets','Fiches mémo','ملخصات')]
].map(([id,icon,text])=>`<button data-do="${id}" ${id==='lab'?'class="active" aria-current="page"':''}>${I(icon,19)}${text}${id==='exercises'?`<span class="count">${completed}/12</span>`:''}</button>`).join('')
$('tools').innerHTML=`<select id="lang" aria-label="Language / Langue / اللغة" dir="ltr">${['fr','en','ar'].map(l=>opt(l,l.toUpperCase(),lang)).join('')}</select>${ico('guide','help',guideLabel)}`
$('lang').onchange=e=>{save('lang',e.target.value);location.reload()}
$('main').innerHTML=`
  <div class="heading">
    <div class="title"><h1>${t('Network laboratory','Laboratoire réseau','مختبر الشبكات')}</h1><span class="badge" id="mode"></span></div>
    <div class="actions">${ico('reset','reset',t('Restore demo','Restaurer la démo','استرجاع المثال'))}${btn('terminal',t('Terminal','Terminal','الطرفية'),'terminal','outline')}${btn('fault',t('Simulate a fault','Simuler une panne','محاكاة عطل'),'bolt','outline')}</div>
  </div>
  <div class="workspace">
    <section class="panel mapcard">
      <div class="bar"><h2>${I('topology',20)}${t('Topology','Topologie','الشبكة')} <span class="units" id="units"></span></h2>
        <div class="group" dir="ltr">
          ${btn('edit',t('Add','Ajouter','إضافة'),'plus','arpbutton add',editLabel)}<span class="divider"></span>
          ${ico('out','minus',t('Zoom out','Réduire','تصغير'))}<button class="percent" data-do="fit" id="scale">100 %</button>
          ${ico('in','plus',t('Zoom in','Agrandir','تكبير'))}${ico('fit','fit',t('Fit to view','Ajuster au cadre','ملاءمة العرض'))}
        </div>
      </div>
      <div id="viewport" dir="ltr"><div id="stage"></div></div>
      <div id="controls" class="controls"></div>
    </section>
    <section class="panel config" id="config"></section>
  </div>
  <section id="journal" class="panel journal" aria-live="polite" hidden></section>
  <div id="progress"></div>`
function progress(){
  $('mode').textContent=fault?t('Troubleshooting','Diagnostic','تشخيص'):t('Free mode','Mode libre','وضع حر')
  $('units').textContent=`${model.nodes.length} ${t('devices','équipements','أجهزة')}`
  $('progress').innerHTML=`<span>${t('Level','Niveau','المستوى')} ${1+Math.floor(results.length/2)} · ${results.length*50} XP</span>`+
    ['DHCP','Inter-VLAN','DNS + NAT','LAN',t('Repair','Réparation','إصلاح')].map((s,i)=>`<span>${results.includes(i)?'✓':'○'} ${s}</span>`).join('')
}
function controls(){
  const list=hosts()
  if(!list.some(n=>n.id===src))src=list[0].id
  const targets=list.filter(n=>n.id!==src)
  if(!targets.some(n=>n.id===dst))dst=targets[0]?.id
  const choice=protocol==='ping'?options(targets,dst):opt('auto',protocol==='dhcp'?'DHCP':'example.org','auto')
  $('controls').innerHTML=
    select('proto',t('Protocol','Protocole','البروتوكول'),[['ping','Ping (ICMP)'],['dhcp','DHCP'],['web','Web (DNS + NAT)']].map(([id,l])=>opt(id,l,protocol)).join(''))+
    select('source',t('Source','Source','المصدر'),options(list,src))+
    `<span class="flow">${I('arrow',18)}</span>`+
    select('destination',t('Destination','Destination','الوجهة'),choice||opt('','—',''),protocol!=='ping'||!targets.length)+
    btn('send',t('Simulate','Simuler','محاكاة'),'play','primary run')
  $('proto').onchange=e=>{protocol=e.target.value;clearTrace();controls();$('proto').focus({preventScroll:true})}
  $('source').onchange=e=>{src=e.target.value;clearTrace();controls();$('source').focus({preventScroll:true})}
  $('destination').onchange=e=>{dst=e.target.value;clearTrace()}
}
const coords=n=>mobile?[n.mx,n.my]:[n.x,n.y]
const mapPoint=id=>{
  const [x,y]=coords(getNode(id))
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
  const vlans=[...new Set(hosts().map(n=>n.v))].sort((a,b)=>a-b)
  const labels=vlans.length<=2?vlans.map((v,i)=>`<div class="lan l${i+1}"><strong>LAN ${i+1}</strong><span>${subnet(gateway(v),24).network}/24</span></div>`).join(''):''
  const devices=model.nodes.map(n=>{
    const [x,y]=coords(n),id=n.id
    return `<button class="node ${id===selected?'chosen':''} ${n.up?'':'off'}" style="left:${x}%;top:${y}%" data-id="${n.id}" data-do="device-${key(n)}" aria-pressed="${id===selected}">
    <span class="pic">${image(n)}</span><span class="caption"><strong>${name(n)}${n.up?'':' ↓'}</strong>${host(n)?`<span>${esc(n.ip)}</span>`:''}</span></button>`
  }).join('')
  stage.innerHTML=`<svg id="wires" width="100%" height="100%"></svg>${labels}${devices}<svg id="packets" width="100%" height="100%"></svg>`
  wires()
}
function wires(){
  if(!$('wires'))return
  const size=parseFloat($('stage').style.getPropertyValue('--size'))
  $('wires').innerHTML=model.wires.map(([u,v])=>{
    let [x,y]=mapPoint(u),[xx,yy]=mapPoint(v)
    let dx=xx-x,dy=yy-y, dist=Math.hypot(dx,dy)||1
    const up=getNode(u).up&&getNode(v).up
    function offset(id){
      const ux=Math.abs(dx/dist),uy=Math.abs(dy/dist)
      if(id===selected)return size*Math.min(.57/ux,.52/uy)+5
      if(isRouter(getNode(id)))return size*(mobile ? .36 : .46)+3
      if(getNode(id).type==='SW')return size*Math.min(.47/ux,.25/uy)+3
      if(getNode(id).type==='SRV')return size*Math.min(.34/ux,.42/uy)+3
      return size*Math.min(.45/ux,.34/uy)+3
    }
    const p1=[x+dx/dist*offset(u),y+dy/dist*offset(u)],p2=[xx-dx/dist*offset(v),yy-dy/dist*offset(v)]
    const wire=up?'#8493aa':'#e46b71'
    return `<line x1="${x}" y1="${y}" x2="${xx}" y2="${yy}" stroke="${wire}" stroke-width="2" ${up?'':'stroke-dasharray="6 5"'}/>`+
    [p1,p2].map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="4.3" fill="${up?'#19b782':'#e44e5b'}" stroke="#fff" stroke-width="1.5"/>`).join('')
  }).join('')
}


const stage=$('stage')
function choose(id,scroll=false){
  selected=id
  stage.querySelectorAll('.node').forEach(b=>{
    const on=b.dataset.id===selected
    b.classList.toggle('chosen',on)
    b.setAttribute('aria-pressed',String(on))
  })
  wires()
  config()
  if(scroll&&matchMedia('(max-width:900px)').matches)$('config').scrollIntoView({block:'nearest',behavior:motion()?'smooth':'instant'})
}
stage.onpointerdown=e=>{
  const button=e.target.closest('[data-id]')
  if(!button||e.button!==0||drag)return
  button.setPointerCapture(e.pointerId)
  const n=getNode(button.dataset.id)
  drag={button,n,origin:coords(n),px:e.clientX,py:e.clientY,pointer:e.pointerId}
}
stage.onpointermove=e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  const {button,n,origin,px,py}=drag
  if(!drag.moved&&Math.hypot(e.clientX-px,e.clientY-py)<5)return
  if(!drag.moved)clearTrace()
  drag.moved=true
  const w=stage.clientWidth,h=stage.clientHeight,pad=Math.min(19,5500/w)
  const x=Math.min(100-pad,Math.max(pad,origin[0]+100*(e.clientX-px)/w))
  const nearTag=mobile?Math.abs(x-50)*w/100<115:Math.min(x,100-x)*w/100<205
  const top=nearTag?(mobile?8200/h:5+7500/h):4200/h
  const y=Math.min(100-(mobile&&nearTag?11600:8500)/h,Math.max(top,origin[1]+100*(e.clientY-py)/h))
  if(mobile){n.mx=x;n.my=y}else{n.x=x;n.y=y}
  button.style.left=x+'%'
  button.style.top=y+'%'
  wires()
}
stage.onpointerup=stage.onpointercancel=e=>{
  if(!drag||drag.pointer!==e.pointerId)return
  if(drag.moved){
    save('studio3',model)
    choose(drag.n.id)
    const b=drag.button
    b.onclick=ev=>{ev.stopPropagation();b.onclick=null}
    setTimeout(()=>b.onclick=null,250)
  }
  drag=null
}
function changeZoom(delta){
  const view=$('viewport'),x=(view.scrollLeft+view.clientWidth/2)/Math.max(zoom,1),y=(view.scrollTop+view.clientHeight/2)/Math.max(zoom,1)
  zoom=delta?Math.min(2,Math.max(.8,zoom+delta)):1
  draw()
  view.scrollLeft=x*zoom-view.clientWidth/2
  view.scrollTop=y*zoom-view.clientHeight/2
}
const row=(a,b)=>`<div class="row"><span>${a}</span><strong>${b}</strong></div>`
const vlanInput=n=>`<label class="field"><span>VLAN</span><input id="vlan" type="number" value="${n.v}" min="1" max="254" required></label>`
function config(){
  const n=getNode(selected)
  const subtitle=host(n)?`FastEthernet0 · VLAN ${n.v}`:isRouter(n)?`${n.id} · 802.1Q`:`${n.id} · VLAN ${n.v}`
  $('config').innerHTML=`
    <div class="bar"><h2>${I('settings',20)}${t('Configuration','Configuration','الإعدادات')}</h2>
      <button data-do="power" class="status ${n.up?'on':''}" aria-pressed="${n.up}"><i></i>${power(n.up)}${I('power',14)}</button>
    </div>
    <div class="configBody">
      <div class="identity">${image(n)}<div>
        <strong>${name(n)}</strong><button type="button" class="device-edit" data-do="edit" title="${editLabel}" dir="ltr">${subtitle} ${I('down',13)}</button></div>
        ${host(n)||isRouter(n)?btn('arp','ARP','list','arpbutton'):''}
      </div>
      ${host(n)?`<div class="segments">${btn('static',t('Static','Statique','ثابت'))}${btn('auto','DHCP')}</div>`:''}
      <form id="fields"></form>
    </div>`
  fields(n,!!n.auto)
}
function fields(n,auto){
  let contents='',action=applyLabel
  if(host(n)){
    $('config').querySelectorAll('.segments button').forEach(b=>{
      const active=(b.dataset.do==='auto')===auto
      b.classList.toggle('active',active)
      b.setAttribute('aria-pressed',String(active))
    })
    if(auto){
      contents=`<div>${row(ipLabel,n.auto?`${esc(n.ip)}/${n.p}`:'—')}${row(gwLabel,n.auto?esc(n.gw):'—')}${row('VLAN',n.v)}</div>`
      action=n.auto?t('Renew lease','Renouveler le bail','تجديد العنوان'):t('Request a lease','Demander un bail','طلب عنوان')
    }else{
      contents=textInput('ip',ipLabel,n.ip,'192.168.10.10')+select('mask',t('Subnet mask (CIDR)','Masque de sous-réseau (CIDR)','قناع الشبكة (CIDR)'),maskOpts(n.p))+textInput('gw',gwLabel,n.gw,'192.168.10.1')
    }
  }else if(isRouter(n)){
    contents=`<div><h3>${t('Network services','Services réseau','خدمات الشبكة')}</h3>`+
      Object.keys(chips).map(k=>`<label class="row">${chips[k]}<input type="checkbox" id="${k}" ${model[k]?'checked':''}></label>`).join('')+'</div>'
  }else{
    const linked=model.nodes.filter(m=>m!==n&&indexOfWire(n.id,m.id)!==-1)
    contents=vlanInput(n)+`<div><h3>${t('Ports','Ports','المنافذ')}</h3>`+
      linked.map((m,i)=>row(`Fa0/${i+1} · ${name(m)}`,power(n.up&&m.up))).join('')+'</div>'
  }
  $('fields').innerHTML=contents+`<div class="warning" id="warning" role="alert"></div><button class="apply" type="submit">${I('check')}${action}</button>`
  $('fields').onsubmit=e=>{
    e.preventDefault()
    if(host(n)&&auto){protocol='dhcp';src=n.id;controls();transmit();return}
    if(host(n)){
      const data={ip:$('ip').value.trim(),p:Number($('mask').value),gw:$('gw').value.trim(),auto:false}
      const error=validate(data)
      if(error||data.ip===data.gw||data.ip===gateway(n.v)){
        $('warning').textContent=t('Use a valid host address and a different gateway.','Vérifiez l’adresse IPv4, le masque et la passerelle. Utilisez une adresse distincte de la passerelle.',error||'يجب أن يختلف عنوان الجهاز عن عنوان البوابة.')
        return
      }
      if(model.nodes.some(x=>x!==n&&x.ip===data.ip)){
        $('warning').textContent=t('IP already in use.','Adresse IP déjà utilisée.','هذا العنوان مستخدم.')
        return
      }
      Object.assign(n,data)
    }else if(isRouter(n)){
      for(const k in chips)model[k]=$(k).checked
    }else n.v=Number($('vlan').value)
    render()
    toast(t('Configuration saved','Configuration appliquée','تم حفظ الإعدادات'))
  }
}
function dialog(title,html){
  $('modal').innerHTML=`<div class="bar"><h2 id="dialog-title">${title}</h2>${ico('close','close',closeLabel)}</div><div class="dialogbody">${html}</div>`
  if(!$('modal').open)$('modal').showModal()
}
function edit(){
  const n=getNode(selected),others=model.nodes.filter(x=>x!==n)
  dialog(editLabel,`
    <h3>${t('Add a device','Ajouter un équipement','إضافة جهاز')}</h3>
    <div class="add-grid">${nodeTypes.map(k=>`<button class="outline" data-do="add-${k}" ${model.nodes.length>=16?'disabled':''}>${image({type:k})}${names[k]}</button>`).join('')}</div>
    <form id="edit">
      ${select('device',t('Device','Équipement','الجهاز'),options(model.nodes,selected))}
      ${host(n)?vlanInput(n)+`<button type="submit" class="apply">${I('check')} ${applyLabel} VLAN</button>`:''}
    </form>
    ${others.length?`<h3>${t('Cables','Câbles','الكابلات')}</h3><div class="cables">
      ${select('peer',t('Connect to','Relier à','الطرف الثاني'),options(others,others[0].id))}
      <button type="button" id="wire" class="outline"></button></div>`:''}
    <div class="row">${btn('arrange',t('Arrange','Réorganiser','ترتيب'),'topology','quiet')}
    ${btn('remove',t('Remove','Retirer','حذف')+' '+name(n),'bin','quiet red',t('Remove','Retirer','حذف')+' '+name(n),host(n)&&hosts().length===1)}</div>`)
  $('device').onchange=e=>{choose(e.target.value);edit()}
  $('edit').onsubmit=e=>{
    e.preventDefault()
    if(!host(n))return
    const v=Number($('vlan').value)
    if(n.v!==v)Object.assign(n,{v,auto:false},address(n,v))
    $('modal').close();render()
  }
  if(others.length){
    const update=()=>{
      const linked=indexOfWire(n.id,$('peer').value)>=0
      $('wire').textContent=linked?t('Disconnect','Débrancher','فصل'):t('Connect','Relier','توصيل')
    }
    $('peer').onchange=update
    update()
    $('wire').onclick=()=>{
      const id=$('peer').value,i=indexOfWire(n.id,id)
      if(i<0)model.wires.push([n.id,id])
      else model.wires.splice(i,1)
      $('modal').close();render()
    }
  }
}
function freeSpot(list,vertical){
  let best=-1,point
  for(let x=vertical?20:12;x<=89;x+=vertical?30:15){
    for(let y=vertical?16:26;y<=79;y+=vertical?15.75:15){
      if(vertical&&x===50&&(y===16||y===79))continue
      const score=Math.min(...list.map(n=>vertical?Math.hypot(x-n.mx,1.5*(y-n.my)):Math.hypot(2*(x-n.x),y-n.y)))
      if(score>best){best=score;point=[x,y]}
    }
  }
  return point
}
function positionNew(n,list){
  const [x,y]=freeSpot(list,false),[mx,my]=freeSpot(list,true)
  Object.assign(n,{x,y,mx,my})
}
function add(type){
  if(model.nodes.length>=16)return
  let i=1
  while(getNode(type+i))i++
  const n={id:type+i,type,v:getNode(selected).v,up:true}
  positionNew(n,model.nodes)
  if(host(n))Object.assign(n,address(n,n.v),{auto:false})
  model.nodes.push(n)
  selected=n.id
  render();edit();$('peer').focus()
}


function clearTrace(){
  clearTimeout(noticeTimer)
  $('notices').replaceChildren()
  $('journal').hidden=true
  $('journal').replaceChildren()
  $('packets')?.replaceChildren()
  $('main').classList.remove('hasRun')
}
function report(ok,summary,lines=[]){
  $('main').classList.add('hasRun')
  $('journal').hidden=false
  $('journal').innerHTML=`<div class="bar"><h2>${I('packet',20)}${t('Packet trace','Trajet du paquet','مسار الحزمة')}</h2>
    ${ico('dismiss','close',closeLabel)}</div>
    <div class="trace"><strong class="${ok?'green':'red'}">${ok?'✓':'×'} ${esc(summary)}</strong>
    ${lines.map(s=>`<div dir="ltr">${esc(s)}</div>`).join('')}</div>`
  if(!$('modal').open&&$('journal').getBoundingClientRect().top+110>innerHeight)toast((ok?'✓ ':'× ')+summary)
  return [summary,...lines].join('\n')
}
function learn(owner,ip,peer){
  if(!arp.has(owner.id))arp.set(owner.id,new Map())
  const byte=n=>n.toString(16).padStart(2,'0').toUpperCase()
  arp.get(owner.id).set(ip,`02:00:00:00:${byte(owner.v)}:${byte(model.nodes.indexOf(peer)+1)}`)
}
function showArp(){
  const entries=[...(arp.get(selected)||[])]
  dialog('ARP · '+name(getNode(selected)),entries.length?entries.map(([ip,mac])=>row(esc(ip),mac)).join(''):
    t('Table empty. Run a ping first.','Table vide. Lancez un ping.','الجدول فارغ. جرّب إرسال Ping أولًا.'))
}
function transmit(){
  clearTrace()
  const a=getNode(src),b=protocol==='ping'?getNode(dst):null
  const fail=s=>report(false,s)
  if(protocol==='ping'&&(!b||a===b))return fail(t('Choose two different hosts.','Choisissez deux hôtes différents.','اختر جهازين مختلفين.'))
  const path=pathTo(a,b)
  if(!path.length)return fail(t('No path. Check power, cables, VLANs and routing.','Chemin bloqué. Vérifiez les équipements, les câbles, les VLAN et le routage.','افحص حالة الأجهزة والكابلات وVLAN والتوجيه.'))
  let summary,steps=[],goal
  if(protocol==='dhcp'){
    if(!model.dhcp)return fail('DHCP Discover → timeout')
    Object.assign(a,address(a,a.v),{auto:true})
    save('studio3',model)
    arp.clear()
    draw()
    if(selected===src)config()
    summary=`DHCP ACK · ${a.ip}/24`
    steps=['Discover → Offer → Request → ACK',`Gateway · ${a.gw}`]
    goal=0
  }else{
    const same=b&&a.v===b.v
    if(b&&(same?(!contains(a,b.ip)||!contains(b,a.ip)):(contains(a,b.ip)||contains(b,a.ip))))return fail(t('Check IP addresses and masks.','Vérifiez les adresses IP et les masques.','تحقق من عناوين IP والأقنعة.'))
    const validGW=n=>n.gw===gateway(n.v)&&contains(n,n.gw)
    if(!same&&(!validGW(a)||b&&!validGW(b)))return fail(t('Check the default gateway.','Vérifiez la passerelle par défaut.','تحقق من البوابة الافتراضية.'))
    if(!b&&!model.dns)return fail('DNS → timeout')
    if(!b&&!model.nat)return fail('NAT → '+t('No translation','Aucune traduction','لا توجد ترجمة'))
    const router=path.find(isRouter),next=router?a.gw:b.ip
    learn(a,next,router||b)
    learn(router||b,a.ip,a)
    steps.push(`ARP · ${next} → ${arp.get(a.id).get(next)}`)
    if(!b){
      steps.push('DNS · example.org → 192.0.2.25',`NAT · ${a.ip} → 198.51.100.8`)
      summary='HTTPS · 200 OK';goal=2
    }else{
      if(router){learn(b,b.gw,router);learn(router,b.ip,b)}
      summary=`${name(a)} → ${name(b)} · ICMP Echo Reply`
      goal=same?3:1
    }
  }
  if(!results.includes(goal))results.push(goal)
  if(fault&&model.nodes.every(n=>n.up)&&Object.keys(chips).every(k=>model[k])&&getNode('PC1')&&getNode('PC3')&&pathTo(getNode('PC1'),getNode('PC3')).length){
    if(!results.includes(4))results.push(4)
    fault=''
    delete model.fault
    save('studio3',model)
    summary+=' · '+t('Repaired','Panne résolue','تم الإصلاح')
  }
  save('labXP',results)
  progress()
  if(motion()){
    const d=path.map((n,i)=>(i?'L':'M')+mapPoint(n.id).join(' ')).join(' ')
    $('packets').innerHTML=`<circle r="7" fill="#ffb454" stroke="#0a0e0d" stroke-width="2"><animateMotion path="${d}" dur="${.48*(path.length-1)}s" fill="freeze"/></circle>`
    $('packets').setCurrentTime(0)
  }
  return report(true,summary,[path.map(name).join(' → '),...steps])
}
function restore(broken){
  if(!confirm(t('Replace your network with the demo?','Remplacer votre réseau par la démo ?','هل تريد استبدال شبكتك بالمثال؟')))return
  model=seed();src=selected='PC1';dst='PC3';protocol='ping';fault='';zoom=1
  if(broken){
    fault=model.fault=[...Object.keys(chips),'SW1'][Math.floor(Math.random()*5)]
    if(fault==='SW1')getNode('SW1').up=false
    else model[fault]=false
    if(fault==='dhcp')protocol='dhcp'
    if(fault==='nat'||fault==='dns')protocol='web'
  }
  render()
  if(broken)transmit()
}
function guide(){
  dialog(guideLabel,`<ol>
    <li>${t('Select a device, change its settings and press Apply. Drag it to move it.','Sélectionnez un appareil, modifiez ses paramètres puis cliquez sur Appliquer. Faites-le glisser pour le déplacer.','اختر جهازًا وعدّل إعداداته واضغط تطبيق. اسحبه لتغيير موقعه.')}</li>
    <li>${t('Use Add to create a device, set its VLAN or connect a cable. Select the router to change network services.','Ouvrez Ajouter pour créer un appareil, changer son VLAN ou brancher un câble. Sélectionnez le routeur pour régler les services réseau.','من «إضافة» أنشئ جهازًا أو غيّر VLAN أو صِل كابلًا. اختر الموجّه لضبط الخدمات.')}</li>
    <li>${t('Choose a protocol and a source, then simulate. The trace appears below the network.','Choisissez le protocole et la source, puis cliquez sur Simuler. Le trajet apparaît sous le réseau.','اختر البروتوكول والمصدر ثم اضغط محاكاة. يظهر المسار تحت الشبكة.')}</li>
    </ol><p class="smallnote">${t('Saved in this browser. Each switch uses one VLAN and each /24 has a gateway ending in .1. DHCP, DNS and NAT are simulated.','Sauvegarde dans ce navigateur. Un VLAN par switch et une passerelle en .1 sur chaque réseau /24. DHCP, DNS et NAT sont simulés.','الحفظ محلي. يستخدم النموذج شبكة VLAN واحدة لكل مبدّل وبوابة تنتهي بـ ‎.1 لكل شبكة ‎/24، ويحاكي DHCP وDNS وNAT.')}</p>`)
}
const helpText=`show ip interface brief
show vlan brief · show ip route
interface SW1 · switchport access vlan 10
shutdown · no shutdown · ip routing · no ip routing
interface PC1 · ping SRV1 · help`
let log=helpText
function terminal(){
  dialog(t('Terminal','Terminal','الطرفية'),`<div class="shell" dir="ltr"><pre id="output"></pre>
    <form id="cli"><span id="prompt">${selected}#</span><input id="command" aria-label="Command" placeholder="help" maxlength="100" autocomplete="off" spellcheck="false"><button>Enter</button></form>
    </div><div class="quick" dir="ltr">${['show ip interface brief','show ip route','show vlan brief','help'].map(c=>`<button data-cmd="${c}">${c}</button>`).join('')}</div>`)
  $('output').textContent=log
  $('output').scrollTop=$('output').scrollHeight
  $('command').focus()
  $('cli').onsubmit=e=>{
    e.preventDefault()
    const s=$('command').value.trim().toLowerCase(),id=selected
    log=(log+`\n${id}# ${s}\n${command(s)}`).slice(-12000)
    $('output').textContent=log
    $('output').scrollTop=$('output').scrollHeight
    $('prompt').textContent=selected+'#'
    $('command').value=''
    $('command').focus()
  }
}
function command(s){
  const n=getNode(selected),arg=s.split(' ').at(-1),v=+arg
  if(s==='help'||s==='?')return helpText
  if(s==='show vlan brief')return model.nodes.filter(x=>!isRouter(x)).map(x=>x.id+' VLAN '+x.v).join('\n')
  if(s==='show ip interface brief')return model.nodes.map(x=>`${x.id}  ${name(x)}  ${host(x)?x.ip:'—'}  ${x.up?'up':'down'}`).join('\n')
  if(s==='show ip route')return model.routing?[...new Set(hosts().filter(x=>pathTo(x).length).map(x=>`C ${subnet(gateway(x.v),24).network}/24`))].join('\n')||'—':'routing off'
  const target=model.nodes.find(x=>x.id===arg.toUpperCase()||name(x).toLowerCase()===arg||x.ip===arg)
  if(s.startsWith('interface ')&&target)selected=target.id
  else if(/^switchport access vlan \d+$/.test(s)&&v>=1&&v<=254&&n.type==='SW')n.v=v
  else if(['shutdown','no shutdown'].includes(s))n.up=s.startsWith('no')
  else if(['ip routing','no ip routing'].includes(s)&&isRouter(n))model.routing=s==='ip routing'
  else if(s.startsWith('ping ')){
    if(!target||!host(target)||!host(n)||target===n)return 'Choose two hosts.'
    src=selected;dst=target.id;protocol='ping';controls()
    return transmit()
  }else return '? · help'
  render()
  return 'OK'
}
function render(){
  save('studio3',model)
  arp.clear()
  clearTrace()
  controls();draw();config();progress()
}
function action(key){
  const n=getNode(selected)
  switch(key){
    case 'lab':$('main').scrollIntoView({block:'start'});break
    case 'exercises':case 'quiz':case 'memo':location.assign('/netlab/#'+key);break
    case 'guide':guide();break
    case 'reset':restore(false);break
    case 'fault':restore(true);break
    case 'terminal':terminal();break
    case 'close':$('modal').close();break
    case 'dismiss':clearTrace();break
    case 'edit':edit();break
    case 'arrange':{
      const list=model.nodes.filter(x=>keys[x.id])
      list.forEach(place)
      for(const x of model.nodes.filter(x=>!keys[x.id])){positionNew(x,list);list.push(x)}
      zoom=1;$('modal').close();render()
      break
    }
    case 'remove':
      if(host(n)&&hosts().length===1)return
      if(confirm(t('Remove this device and its cables?','Retirer cet appareil et ses câbles ?','حذف الجهاز وكابلاته؟'))){
        model.wires=model.wires.filter(w=>!w.includes(n.id))
        model.nodes=model.nodes.filter(x=>x!==n)
        selected=hosts()[0].id
        $('modal').close()
        render()
      }
      break
    case 'in':changeZoom(.2);break
    case 'out':changeZoom(-.2);break
    case 'fit':changeZoom(0);break
    case 'power':n.up=!n.up;render();break
    case 'arp':showArp();break
    case 'static':case 'auto':fields(n,key==='auto');break
    case 'send':transmit();break
    default:if(key.startsWith('add-'))add(key.slice(4))
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.dataset.cmd){
    $('command').value=b.dataset.cmd
    $('cli').requestSubmit()
  }else if(b.dataset.id)choose(b.dataset.id,e.detail>0)
  else if(b.dataset.do)action(b.dataset.do)
})
render()
new ResizeObserver(()=>{if(!drag)draw()}).observe($('viewport'))

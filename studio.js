'use strict'
const tr=t,classic='/netlab/',nodeTypes=['PC','SW','R','SRV'],seed=()=>({
 nodes:[['PC1','PC',110,85,10],['SW1','SW',300,145,10],['R1','R',450,260,10],['SW2','SW',600,145,20],['SRV1','SRV',790,85,20],['PC2','PC',110,305,10]].map(([id,type,x,y,v])=>({id,type,x,y,v,up:true})),
 wires:[['PC1','SW1'],['SW1','R1'],['R1','SW2'],['SW2','SRV1'],['PC2','SW1']],
 dns:true,nat:true,dhcp:true,routing:true})
let model=read('model2',seed()),selected=model.nodes[0].id,connect=null,drag=null,results=read('labXP',[]),fault='',src='PC1',dst='SRV1',timer
const getNode=id=>model.nodes.find(n=>n.id===id),host=n=>['PC','SRV'].includes(n.type),first=()=>model.nodes.find(host)?.id,
 ipOf=n=>`10.0.${n.v}.${model.nodes.indexOf(n)+10}`,gwOf=n=>`10.0.${n.v}.1`,isRouter=n=>n.type==='R',names={PC:'PC',SW:'Switch',R:'Router',SRV:'Server'},
 chips={dhcp:'DHCP',dns:'DNS',nat:'NAT',routing:'Inter-VLAN'},
 icons={PC:'M-15-12h30v20h-30zM0 8v6m-9 0H9',R:'M-14 0h28m-5-5 5 5-5 5m-18-10-5 5 5 5M0-14v28m-5-23 5-5 5 5m-10 18 5 5 5-5',SW:'M-17-9h34V9h-34zM-12-3v6m6-6v6m6-6v6m6-6v6m6-6v6',SRV:'M-13-16h26v32h-26zM-13-5h26M-13 5h26M-8-10h5M-8 0h5M-8 10h5'}
const pick=(id,label,list,val)=>`<label>${label}<select id="${id}">${list.map(x=>`<option ${x===val?'selected':''}>${x}</option>`).join('')}</select></label>`
const studioTitle=tr('Network studio','Studio réseau','مختبر الشبكات')
$('main').innerHTML=intro('NetLab / 2.0',studioTitle,tr('Drag devices, configure access VLANs and send a packet. Your topology is saved on this browser.','Déplacez les appareils, configurez les VLAN et envoyez un paquet. Sauvegarde locale.','اسحب الأجهزة واضبط شبكات VLAN وأرسل حزمة. تُحفظ الشبكة محليًا في هذا المتصفح.'))+`<div class="between"><div class="row"><button id="fault">${tr('Random fault','Panne aléatoire','عطل عشوائي')} ⚡</button><button id="reset">${tr('Restore demo','Restaurer la démo','استرجاع المثال')}</button>${link(classic,'12 '+tr('guided labs','exercices guidés','تمرينًا موجّهًا')+' · FR / AR')}</div><span class="pill" id="level"></span></div><details><summary>${tr('How this model works','Fonctionnement du modèle','كيف تعمل المحاكاة؟')}</summary><p>${tr('Teaching model, not an IOS emulator. Hosts use automatic /24 addressing by VLAN (1–254). Each switch represents one access VLAN. Routers are trunk gateways for all connected VLANs. A router provides DHCP and the simulated upstream. Web tests include DNS and NAT. Select two devices with Link to toggle a cable. Use the device list as a keyboard alternative to dragging.','Modèle simplifié. Adressage /24 automatique par VLAN (1–254). Un VLAN d’accès par switch. Les routeurs desservent les VLAN connectés, le DHCP et la sortie simulée. Web teste DNS et NAT. Relier puis choisir le deuxième appareil ajoute ou retire le câble.','نموذج مبسّط بعنونة تلقائية ‎/24 لكل VLAN من 1 إلى 254. لكل مبدّل شبكة وصول واحدة. يخدم الموجّه الشبكات المتصلة وDHCP والاتصال الخارجي المحاكى. يختبر Web أيضًا DNS وNAT. اختر ربط ثم جهازًا ثانيًا لإضافة كابل أو حذفه. يمكن اختيار الأجهزة من القائمة بدل السحب.')}</p></details>
 <div class="card"><div class="row">${nodeTypes.map(k=>`<button data-add="${k}">+ ${names[k]}</button>`).join('')}<span id="activity" class="bad" role="status"></span></div>
 <div class="scroll"><svg viewBox="0 0 900 400" id="board" style="min-width:600px;width:100%;display:block;background:radial-gradient(var(--line) 1px,transparent 1px) 0 0/18px 18px;margin:15px 0;user-select:none" dir="ltr" aria-label="Topology"></svg></div><div id="config"></div></div>
 <div class="pair"><div class="card"><h3>${tr('Packet trace','Trajet du paquet','مسار الحزمة')}</h3><div class="fields" id="testFields"></div><button class="primary" id="send">${tr('Send packet','Envoyer','أرسل حزمة')} →</button><pre id="steps" aria-live="polite"></pre></div>
 <div class="console"><div class="bar">IOS · ${tr('simulated subset','simulation limitée','أوامر محاكاة محدودة')}</div><pre id="cliLog" style="max-height:250px">show ip interface brief
show vlan brief · show ip route
interface SW1 · switchport access vlan 10
shutdown · no shutdown · ping SRV1
ip routing · no ip routing · help</pre><form id="cli"><span id="devicePrompt"></span><input id="ios" aria-label="IOS" placeholder="help" maxlength="100" autocomplete="off"><button>Enter</button></form></div></div><div id="goals" class="row result"></div>`
function progress(){
 $('level').textContent=`Level ${1+Math.floor(results.length/2)} · ${results.length*50} XP`
 $('goals').innerHTML=['DHCP','Inter-VLAN','DNS + NAT','LAN',tr('Repair','Réparation','إصلاح')].map((s,i)=>`<span class="tag">${results.includes(i)?'✓':'○'} ${s}</span>`).join('')
}
function draw(){
 const svg=$('board')
 svg.innerHTML=model.wires.map(([a,b])=>{let u=getNode(a),v=getNode(b);return `<line x1="${u.x}" y1="${u.y}" x2="${v.x}" y2="${v.y}" stroke="${u.up&&v.up?'var(--soft)':'var(--gold)'}" stroke-width="2" stroke-dasharray="${u.up&&v.up?'none':'5 5'}"/>`}).join('')+model.nodes.map(n=>`<g data-id="${n.id}" transform="translate(${n.x} ${n.y})" style="cursor:grab;touch-action:none" text-anchor="middle" fill="${n.up?'var(--mint)':'var(--gold)'}"><rect x="-34" y="-29" width="68" height="58" rx="${isRouter(n)?28:10}" fill="var(--up)" stroke="${selected===n.id?'var(--mint)':'var(--line)'}" stroke-width="${selected===n.id?3:1.5}"/><path d="${icons[n.type]}" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="23" cy="-19" r="4"/><text y="46" font-size="15" font-weight="700">${n.id}${!n.up?' ↓':''}</text><text y="63" fill="var(--soft)" font-size="14">${host(n)?ipOf(n):isRouter(n)?'802.1Q':'VLAN '+n.v}</text></g>`).join('')
}
function message(s){$('activity').textContent=s}
function render(){
 clearInterval(timer);draw();progress();$("steps").textContent="";save('model2',model)
 let n=getNode(selected);$('devicePrompt').textContent=n.id+'#'
 $('config').innerHTML=`<div class="row">${pick('device',tr('Device','Appareil','الجهاز'),model.nodes.map(x=>x.id),n.id)}${isRouter(n)?'':`<label>VLAN<input type="number" id="vlan" min="1" max="254" value="${n.v}"></label>`}<button id="up" aria-pressed="${n.up}">${n.up?'Up':'Down'}</button><button id="wire" aria-pressed="${!!connect}">${connect?tr('Cancel link','Annuler','إلغاء'):tr('Link / unlink','Relier / délier','ربط / فصل')}</button><button id="del">${tr('Remove','Retirer','إزالة')}</button></div><div class="row result">${Object.keys(chips).map(k=>`<button id="${k}" aria-pressed="${model[k]}">${chips[k]} ${model[k]?'✓':'×'}</button>`).join('')}</div>`
 $('device').onchange=e=>selectNode(e.target.value)
 if($('vlan'))$('vlan').onchange=e=>{let v=Number(e.target.value);if(Number.isInteger(v)&&v>=1&&v<=254)n.v=v;render()}
 $('up').onclick=()=>{n.up=!n.up;render()}
 $('wire').onclick=()=>{connect=connect?null:selected;message(connect?tr('Select a second device','Sélectionnez le deuxième appareil','اختر الجهاز الثاني'):'');render()}
 $('del').onclick=()=>{if(model.nodes.length===1||host(n)&&model.nodes.filter(host).length===1)return message(tr('Keep one host','Gardez un hôte','اترك جهازًا واحدًا'))
 model.wires=model.wires.filter(w=>!w.includes(selected));model.nodes=model.nodes.filter(e=>e!==n);selected=first();connect=null;render()}
 for(let k in chips)$(k).onclick=()=>{model[k]=!model[k];render()}
 let options=model.nodes.filter(host).map(x=>x.id)
 if(!options.includes(src))src=first()
 if(![...options,'Web','DHCP'].includes(dst)||src===dst)dst=options.find(x=>x!==src)||'Web'
 $('testFields').innerHTML=pick('from',tr('From','De','من'),options,src)+pick('to',tr('To','Vers','إلى'),options.concat(['Web','DHCP']),dst)
 $('from').onchange=e=>{src=e.target.value;render()};$('to').onchange=e=>{dst=e.target.value;$("steps").textContent=""}
}
function selectNode(id){
 if(connect&&id!==connect){const i=model.wires.findIndex(w=>w.includes(id)&&w.includes(connect))
 if(i<0)model.wires.push([connect,id]);else model.wires.splice(i,1)
 connect=null;message('')}
 selected=id;render()
}
const board=$('board')
board.onpointerdown=e=>{let id=e.target.closest('[data-id]')?.dataset.id;if(!id)return;e.preventDefault();board.setPointerCapture(e.pointerId);drag=getNode(id)}
board.onpointermove=e=>{if(!drag||connect||!e.buttons)return;let p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());drag.x=Math.round(Math.max(56,Math.min(844,p.x)));drag.y=Math.round(Math.max(36,Math.min(330,p.y)));draw()}
board.onpointerup=()=>{if(drag)selectNode(drag.id);drag=null};board.onpointercancel=()=>{drag=null;render()}
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{
 if(model.nodes.length>=16)return message('Max: 16')
 let k=b.dataset.add,i=1;while(getNode(k+i))i++
 selected=k+i;model.nodes.push({id:selected,type:k,x:430+model.nodes.length%4*95,y:56+Math.floor(model.nodes.length/4)*80,v:10,up:true});connect=null;render()})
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
function transmit(){
 clearInterval(timer);draw()
 let a=getNode(src),b=getNode(dst),path=pathTo(a,b),web=dst==='Web',lease=dst==='DHCP'
 const fail=s=>{$('steps').textContent='× '+s;return '× '+s}
 if(src===dst)return fail('Source = destination')
 if(!path.length)return fail(tr('No path. Check interfaces, cables, VLANs and routing.','Trajet bloqué. Vérifiez les interfaces, les câbles, les VLAN et le routage.','المسار مقطوع. افحص المنافذ والكابلات وVLAN والتوجيه.'))
 if(lease&&!model.dhcp)return fail('DHCP Discover → timeout')
 if(web&&!model.dns)return fail('DNS → timeout')
 if(web&&!model.nat)return fail('NAT → no translation')
 let steps=lease?['DHCP Discover → Offer → Request → ACK',ipOf(a)+' /24 · GW '+gwOf(a)]:[...web?['DNS · example.org → 192.0.2.25']:[],`ARP · ${b&&a.v===b.v?ipOf(b):gwOf(a)} → MAC`,...web?[`NAT · ${ipOf(a)} → 198.51.100.8`]:[],web?'TCP → HTTPS · 200 OK':'ICMP · Echo Request → Echo Reply']
 let log=path.map(n=>n.id).join(' → ')+'\n'+steps.join('\n')
 $('steps').textContent=log
 let add=lease?0:web?2:a.v!==b.v?1:3
 if(!results.includes(add))results.push(add)
 if(fault&&getNode("PC1")&&getNode("SRV1")&&model.nodes.every(n=>n.up)&&Object.keys(chips).every(k=>model[k])&&pathTo(getNode('PC1'),getNode('SRV1')).length){if(!results.includes(4))results.push(4);fault='';message('✓')}
 save('labXP',results);progress()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const ball=document.createElementNS('http://www.w3.org/2000/svg','circle');ball.setAttribute('fill','var(--gold)');ball.setAttribute('r','8');board.append(ball)
 let k=0;timer=setInterval(()=>{let f=k++/25,j=Math.floor(f);if(j>=path.length-1){clearInterval(timer);ball.remove();return}
 let u=path[j],v=path[j+1];for(let axis of ['x','y'])ball.setAttribute('c'+axis,u[axis]+(f-j)*(v[axis]-u[axis]))},22)}
 return log
}
$('send').onclick=transmit
function demo(broken){
 if(!confirm(tr('Replace this topology with the demo?','Remplacer la topologie par la démo ?','استبدال الشبكة الحالية بالمثال؟')))return
 model=seed();selected=src='PC1';dst='SRV1';fault='';connect=null;message('');$('steps').textContent=''
 if(broken){fault=['dns','nat','routing','dhcp','SW1'][Math.floor(Math.random()*5)]
 if(fault==='SW1')getNode('SW1').up=false;else model[fault]=false
 dst=fault==='dhcp'?'DHCP':['dns','nat'].includes(fault)?'Web':dst
 message(tr('Restore the selected test','Rétablissez le test choisi','أصلح الاختبار المحدد'))}
 render();if(broken)transmit()
}
$('fault').onclick=()=>demo(true);$('reset').onclick=()=>demo(false)
const helpText=$('cliLog').textContent
$('cli').onsubmit=e=>{
 e.preventDefault();let s=$('ios').value.trim().toLowerCase(),n=getNode(selected),out='OK',arg=s.split(' ').at(-1),v=+arg
 if(s==='help'||s==='?')out=helpText
 else if(s==='show vlan brief')out=model.nodes.filter(x=>!isRouter(x)).map(x=>x.id+' VLAN '+x.v).join('\n')
 else if(s==='show ip interface brief')out=model.nodes.map(x=>x.id+' '+(host(x)?ipOf(x):'—')+' '+(x.up?'up':'down')).join('\n')
 else if(s==='show ip route')out=model.routing?[...new Set(model.nodes.filter(x=>host(x)&&pathTo(x).length).map(x=>`C 10.0.${x.v}.0/24`))].join('\n')||'—':'routing off'
 else if(/^interface /.test(s)&&getNode(arg.toUpperCase()))selected=arg.toUpperCase()
 else if(/^switchport access vlan \d+$/.test(s)&&v>=1&&v<=254&&n.type==='SW')n.v=v
 else if(['shutdown','no shutdown'].includes(s))n.up=s.startsWith('no')
 else if(['ip routing','no ip routing'].includes(s)&&isRouter(n))model.routing=s==='ip routing'
 else if(s.startsWith('ping ')){let dest=model.nodes.find(x=>host(x)&&(ipOf(x)===arg||x.id===arg.toUpperCase()))
 if(dest&&host(n)&&dest!==n){src=selected;dst=dest.id;render();out=transmit()}else out='Select a PC or server and another host.'}
 else out='? · help'
 if(!s.startsWith('ping '))render()
 $('cliLog').textContent+=`\n${n.id}# ${s}\n${out}`;$('cliLog').scrollTop=$('cliLog').scrollHeight;$('ios').value=''
}
render()


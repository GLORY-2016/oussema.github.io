'use strict'
const tickets=[
[t('Websites fail by name','Sites inaccessibles par nom','المواقع لا تفتح بالاسم'),'L1','dns','nslookup example.org'],
[t('New PC cannot join the LAN','Nouveau poste hors réseau','حاسوب جديد لا يتصل بالشبكة'),'L1','dhcp','ipconfig /all'],
[t('Local printer works, internet fails','Imprimante locale OK, Internet KO','الطابعة تعمل والإنترنت مقطوع'),'L1','gw','route print'],
[t('No access after a desk move','Panne après un déménagement','انقطع الاتصال بعد تغيير المكتب'),'L2','vlan','show vlan brief'],
[t('Only the branch server is unreachable','Serveur distant inaccessible','خادم الفرع وحده غير متاح'),'L2','route','show ip route'],
[t('Branch portal times out','Le portail distant ne répond pas','انتهت مهلة بوابة الفرع'),'L3','acl','show access-lists'],
[t('Remote employee cannot reach the branch','Télétravail sans accès au site','موظف عن بعد لا يصل إلى الفرع'),'L3','vpn','vpn status'],
[t('Local DNS and branch application outage','Panne DNS et application distante','عطل في DNS وتطبيق الفرع'),'L4','dns acl','nslookup example.org','show access-lists']]
const fixes={
 gw:t('Set gateway to 192.168.10.1','Passerelle 192.168.10.1','اضبط البوابة على 192.168.10.1'),
 vlan:t('Move Fa0/2 to VLAN 10','Affecter Fa0/2 au VLAN 10','نقل Fa0/2 إلى VLAN 10'),
 dhcp:t('Restore DHCP scope and renew lease','Réactiver la plage DHCP et renouveler le bail','تفعيل نطاق DHCP وتجديد العنوان'),
 acl:t('Permit approved HTTPS to the branch server','Autoriser HTTPS vers le serveur de l’agence','السماح باتصال HTTPS المعتمد بخادم الفرع'),
 dns:t('Use the LAN resolver at 192.168.10.53','Utiliser le DNS local 192.168.10.53','استخدم DNS المحلي 192.168.10.53'),
 vpn:t('Reconnect the approved VPN','Reconnecter le VPN autorisé','إعادة اتصال VPN المعتمد'),
 route:t('Restore the route to 10.20.0.0/24','Rétablir la route vers 10.20.0.0/24','استرجاع مسار 10.20.0.0/24')}
let currentTicket=0,remaining,seen,penalty,hinted
let scores=read('tickets',{})
function runTicket(i){
 currentTicket=i
 let [title,level,faults,...evidence]=tickets[i]
 remaining=new Set(faults.split(' '));seen=new Set();penalty=0;hinted=false
 $('main').innerHTML=intro('Service desk / '+level,t('Support tickets','Tickets de support','تذاكر الدعم'),t('Simulated environment. Run diagnostics, apply a fix, then verify the service.','Simulation. Lancez des tests, corrigez et vérifiez le service.','بيئة محاكاة. شخّص العطل وطبّق الإصلاح ثم تحقق من الخدمة.'))+`<div class="between"><span id="score" class="pill"></span><button id="random">${t('Random ticket','Ticket aléatoire','تذكرة عشوائية')} ↻</button></div><div class="split"><div class="stack tabs">${tickets.map(([name,l],j)=>`<button data-case="${j}" aria-pressed="${j===i}">#0${j+1} · ${l} ${scores[j]?'✓':''}</button>`).join('')}</div><article class="card"><div class="over">INC-00${i+1} · ${level}</div><h3>${title}</h3><p dir="ltr">LAN: VLAN 10 · GW 192.168.10.1 · DNS 192.168.10.53<br>Branch: 10.20.0.5:443 · PC: Fa0/2</p><div class="console"><pre id="trace" style="max-height:260px;min-height:95px" aria-live="polite">C:\\Lab&gt; help</pre><form id="line"><b>&gt;</b><input id="command" maxlength="100" placeholder="help" aria-label="Command" autocomplete="off"><button>Enter ↵</button></form></div><div class="row result" id="shortcuts"></div><form id="repair"><label>${t('Proposed change','Changement proposé','التعديل المقترح')}<select id="fix">${Object.entries(fixes).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><div class="row"><button class="primary">${t('Apply','Appliquer','تطبيق')}</button><button type="button" id="verify">${t('Verify','Vérifier','تحقق')}</button><button type="button" id="hint">${t('Hint','Indice','تلميح')} −10</button></div></form><p id="response" role="status"></p></article></div>`
 const score=()=>{$('score').textContent=`${Object.keys(scores).length}/8 · ${Object.values(scores).reduce((a,b)=>a+b,0)} XP / 800`};score()
 document.querySelectorAll('[data-case]').forEach(b=>b.onclick=()=>runTicket(+b.dataset.case))
 $('random').onclick=()=>runTicket((i+1+Math.floor(Math.random()*7))%8)
 function diagnostics(){
 const has=k=>remaining.has(k),ip=has('dhcp')?'169.254.3.42/16':'192.168.10.24/24',gw=has('dhcp')?'—':has('gw')?'192.168.10.254':'192.168.10.1',dns=has('dns')?'192.168.10.99':'192.168.10.53',lan=!has('vlan')&&!has('dhcp'),wan=lan&&!has('gw'),branch=wan&&!has('route')&&!has('vpn'),ping=ok=>ok?'Reply · TTL=61':'Request timed out'
 return {'ipconfig /all':`IPv4 ${ip} · DHCP ${has('dhcp')?'timeout / APIPA':'lease OK'}\nGateway ${gw} · DNS ${has('dhcp')?'—':dns}`,'route print':`0.0.0.0/0 via ${gw}`,'ping 192.168.10.1':ping(lan),'ping 8.8.8.8':ping(wan),'nslookup example.org':`DNS ${has('dhcp')?'—':dns} · `+(lan&&!has('dns')?'example.org → 192.0.2.8':'timeout'),'tracert 10.20.0.5':(wan?'1  192.168.10.1':'1  *')+(branch?'\n2  10.20.0.5':'\n2  * * *'),'show vlan brief':`Fa0/2 · access VLAN ${has('vlan')?'30':'10'}`,'show ip route':has('route')?'10.20.0.0/24 missing · no default':'10.20.0.0/24 via 172.16.0.2','show access-lists':(has('acl')?'deny':'permit')+' tcp VLAN10 → 10.20.0.5 eq 443','vpn status':has('vpn')?'Disconnected':i===6?'Connected':'On site · N/A','test https':branch&&!has('acl')?'10.20.0.5:443 OK':'10.20.0.5:443 timeout'}
 }
 function issue(c){let d=diagnostics();let answer=c==='help'?Object.keys(d).join(' · '):Object.hasOwn(d,c)?d[c]:'? → help';seen.add(c);$('trace').textContent+=`\n> ${c}\n${answer}\n`;$('trace').scrollTop=$('trace').scrollHeight}
 $('shortcuts').innerHTML=Object.keys(diagnostics()).map(c=>`<button class="mono" style="font-size:12px;padding:5px">${c}</button>`).join('')
 for(let b of $('shortcuts').children)b.onclick=()=>issue(b.textContent)
 $('line').onsubmit=e=>{e.preventDefault();issue($('command').value.trim().toLowerCase());$('command').value=''}
 $('hint').onclick=()=>{if(!hinted)penalty+=10;hinted=true;$('hint').disabled=true;$('response').textContent=evidence.join(' + ')}
 $('repair').onsubmit=e=>{e.preventDefault();let k=$('fix').value
 if(!remaining.delete(k)){penalty+=15;$('response').textContent=t('Change reverted. −15 XP','Modification annulée. −15 XP','تراجع عن التعديل. −15 XP');return}
 $('response').textContent=t('Change applied. Verify the service.','Changement effectué. Vérifiez le service.','طُبّق التغيير. تحقق من الخدمة.')}
 $('verify').onclick=()=>{
 const evidenceUsed=evidence.every(c=>seen.has(c))
 for(let c of ['ping 8.8.8.8','nslookup example.org','test https'])issue(c)
 if(remaining.size){$('response').textContent=t('A test failed. Check the trace.','Échec. Consultez la trace.','فشل أحد الاختبارات. راجع النتائج.');return}
 const pts=Math.max(10,100-penalty-(evidenceUsed?0:20))
 scores[i]=Math.max(scores[i]||0,pts);save('tickets',scores);score()
 $('repair').hidden=true;document.querySelector(`[data-case="${i}"]`).textContent=`#0${i+1} · ${level} ✓`
 $('response').textContent=`✓ ${pts}/100 XP · ${evidence.join(' + ')} → ${faults.split(' ').map(k=>fixes[k]).join(' + ')}`
 }
}
runTicket(0)

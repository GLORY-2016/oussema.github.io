'use strict'
const ip=n=>[24,16,8,0].map(b=>n>>>b&255).join('.')
function check(x,msg){if(!x)throw Error(msg||t('Check the input format and range.','Vérifiez le format et les limites.','تحقق من صيغة القيم ومجالها.'))}
function cidr(s){
 check(/^(\d{1,3}\.){3}\d{1,3}\/\d{1,2}$/.test(s))
 let [a,p]=s.split('/'),parts=a.split('.');p=Number(p);check(p<=32&&parts.every(v=>+v<=255&&String(+v)===v))
 let n=parts.reduce((sum,v)=>sum*256+Number(v),0),size=2**(32-p),base=Math.floor(n/size)*size,end=base+size-1
 return {p,n,size,base,end}
}
function ipv6(s){
 check(/^[0-9a-f:]+$/i.test(s))
 let [a,b,...bad]=s.split('::'),l=a?a.split(':'):[],r=b?b.split(':'):[]
 check(!bad.length&&[...l,...r].every(x=>/^[0-9a-f]{1,4}$/i.test(x))&&(b===undefined?l.length===8:l.length+r.length<8))
 let h=[...l,...Array(8-l.length-r.length).fill('0'),...r].map(v=>parseInt(v,16).toString(16)),start=-1,max=1
 for(let i=0;i<8;i++){let j=i;while(h[j]==='0')j++;if(j-i>max){max=j-i;start=i}}
 return [h.map(x=>x.padStart(4,'0')).join(':'),start<0?h.join(':'):h.slice(0,start).join(':')+'::'+h.slice(start+max).join(':')]
}
function vlsm(s,list){
 let {base,end}=cidr(s);check(list.length<300)
 return list.split(',').map((x,i)=>{check(/^\d+$/.test(x.trim())&&+x>=1&&+x<=4294967294);return {i,count:+x}}).sort((a,b)=>b.count-a.count).map(({i,count})=>{
 let bits=Math.ceil(Math.log2(count+2)),size=2**bits,first=base; base+=size;check(base-1<=end,t('Not enough space in this block.','Bloc trop petit.','المجال غير كافٍ.'))
 return [i+1,count,ip(first)+'/'+(32-bits),ip(first+1)+' – '+ip(base-2),ip(base-1)]})
}
const table=(cols,rows)=>`<div class="scroll"><table dir="ltr"><thead><tr>${cols.map(s=>`<th>${escapeHTML(s)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(s=>`<td>${escapeHTML(s)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const rows=a=>table([t('Field','Champ','الحقل'),t('Value','Valeur','القيمة')],a)
const block='192.168.10.22/24',ex='IPv4 / CIDR',network=t('Network','Réseau','الشبكة'),hosts=t('Usable hosts','Hôtes utilisables','العناوين القابلة للاستخدام')
const ports=['20-21 TCP FTP','22 TCP SSH / SFTP','23 TCP Telnet','25 TCP SMTP','53 UDP/TCP DNS','67-68 UDP DHCPv4','69 UDP TFTP','80 TCP HTTP','88 TCP/UDP Kerberos','110 TCP POP3','123 UDP NTP','143 TCP IMAP','161-162 UDP SNMP','179 TCP BGP','389 TCP/UDP LDAP','443 TCP HTTPS','443 UDP HTTP/3','445 TCP SMB','465 TCP Submissions','514 UDP Syslog','546-547 UDP DHCPv6','587 TCP Submission','636 TCP LDAPS','853 TCP DNS-over-TLS','993 TCP IMAPS','995 TCP POP3S','1433 TCP MS-SQL','1812-1813 UDP RADIUS','3306 TCP MySQL','3389 TCP/UDP RDP','5432 TCP PostgreSQL','8080 TCP HTTP-alt']
const osi=[
['Application','HTTP · DNS · SMTP',t('Services used by applications','Services applicatifs','خدمات التطبيقات')],
['Presentation','UTF-8 · JPEG',t('Representation and encoding','Représentation et encodage','تمثيل البيانات وترميزها')],
['Session','RPC',t('Dialog and session control','Contrôle des sessions','إدارة الجلسات')],
['Transport','TCP · UDP',t('Ports and delivery between processes','Ports et remise aux processus','المنافذ ونقل البيانات بين العمليات')],
['Network','IPv4 · IPv6 · ICMP',t('Addressing and routing packets','Adressage et routage','العنونة وتوجيه الحزم')],
['Data link','Ethernet · 802.1Q',t('Frames and local MAC delivery','Trames et adresses MAC','الإطارات والتوصيل المحلي')],
['Physical','Fiber · copper · radio',t('Bits and signals','Bits et signaux','البتات والإشارات')]]
const toolsList=[
['IPv4 · Subnet',[[ex,block]],s=>{let {size,base,end,p}=cidr(s),gap=+(p<31);return rows([[network,ip(base)+'/'+p],['Mask',ip(2**32-size)],['Wildcard',ip(size-1)],['Broadcast',gap?ip(end):'—'],[hosts,size-2*gap],['Range',ip(base+gap)+' – '+ip(end-gap)],['RFC 3021',p===31?'point-to-point':'—']])}],
['VLSM',[[ex,block],[t('Host counts','Nombre d’hôtes','عدد الأجهزة'),'50,25,12,2']],(s,h)=>table(['LAN',hosts,'CIDR','Range','Broadcast'],vlsm(s,h))],
['IPv6',[['IPv6 (hex)','2001:0db8:0:0:0:0:0:1']],s=>rows(ipv6(s).map((v,i)=>[i?'::':'8 × 16',v]))],
[t('Binary converter','Conversion binaire','التحويل الثنائي'),[['Base',['10','2','16','8']],[t('Integer','Entier','عدد صحيح'),'192']],(b,s)=>{check(s.length<=128&&new RegExp(`^[${b==='16'?'0-9a-f':'0-'+(b-1)}]+$`,'i').test(s));let n=BigInt(({2:'0b',16:'0x',8:'0o',10:''})[b]+s);return rows([2,8,10,16].map(i=>['Base '+i,n.toString(i)]))}],
['MAC · OUI',[['MAC / OUI','00:50:56:12:34:56']],async s=>{let m=s.toUpperCase().replace(/[.:\s-]/g,'');check(/^[0-9A-F]{6}([0-9A-F]{6})?$/.test(m));let p=m.slice(0,6),local={'005056':'VMware','00000C':'Cisco','000C29':'VMware','001B63':'Apple','00155D':'Microsoft','080027':'PCS Systemtechnik / VirtualBox','000142':'Cisco'}
 if(parseInt(p.slice(0,2),16)&3)return rows([['OUI',p],['MAC',t('Local or group address. No reliable vendor.','Adresse locale ou de groupe.','عنوان محلي أو جماعي. لا يمكن استنتاج المصنّع.')]])
 const vendor=local[p]||(await requestJSON('https://api.maclookup.app/v2/macs/'+p)).company
 return rows([['OUI',p],['Vendor',vendor||'—']])},t('Only the first 6 hex digits may be sent to MACLookup.','Seuls les 6 premiers chiffres hexadécimaux peuvent être envoyés à MACLookup.','قد تُرسل أول ست خانات فقط إلى MACLookup.')],
['DNS',[[t('Public domain','Domaine public','نطاق عام'),'example.com'],['Type',['A','AAAA','MX','TXT','NS','CNAME','SOA','CAA']]],async (name,type)=>{
 check(name.length<=253&&name.includes('.')&&name.split('.').every(x=>/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(x))&&!/\.(local|internal|lan|home|corp|arpa|\d+)$/i.test(name))
 let r=await requestJSON('https://dns.google/resolve?'+new URLSearchParams({name,type}));return r.Answer?table(['Name','Type','TTL','Data'],r.Answer.map(x=>[x.name,x.type,x.TTL,x.data])):rows([['DNS',({0:'NODATA',2:'SERVFAIL',3:'NXDOMAIN'})[r.Status]||r.Status]])},t('The domain is sent to Google Public DNS. Use public names only.','Le domaine est envoyé à Google Public DNS. Noms publics uniquement.','يُرسل النطاق إلى Google Public DNS. استعمل أسماء عامة فقط.')],
[t('Ports','Ports','المنافذ'),[['Port / Service','']],s=>table(['Port','Protocol','Service'],ports.filter(x=>x.toLowerCase().includes(s.toLowerCase())||(/^\d+$/.test(s)&&x.match(/^(\d+)-(\d+)/)?.slice(1).every((v,i)=>i?+v>=+s:+v<=+s))).map(x=>{let [p,b,...rest]=x.split(' ');return [p,b,rest.join(' ')]}))],
[t('Transfer time','Durée de transfert','مدة النقل'),[['MB (10⁶ B)','1500'],['Mbps','20'],[t('Efficiency %','Efficacité %','الكفاءة %'),'90']],(a,b,e)=>{check([a,b,e].every(n=>+n>0&&isFinite(n))&&+e<=100);let sec=a*8/b*100/e;check(isFinite(sec));return rows([['MB/s',(b*e/800).toFixed(3)],['s',sec.toFixed(2)],['h : min : s',[Math.floor(sec/3600),Math.floor(sec/60)%60,Math.floor(sec)%60].join(' : ')]])}],
['CIDR · Bits',[[ex,block]],s=>{let {n,p,base,size}=cidr(s);let bits=n.toString(2).padStart(32,'0');return `<div class="mono" dir="ltr" style="display:grid;grid-template-columns:repeat(8,1fr);gap:3px">${[...bits].map((b,i)=>`<span style="background:var(--up);padding:5px;text-align:center" class="${i<p?'good':'bad'}">${b}</span>`).join('')}</div><p><em>${network} · ${p}</em> / <span class="bad">Host · ${32-p}</span></p>`+rows([['CIDR',ip(base)+'/'+p],['Addresses',size]])}],
['OSI',[['Layer',osi.map(([s],i)=>`${7-i} · ${s}`)]],s=>{let i=7-Number(s[0]);return osi.map(([a,b,c],j)=>`<div class="note ${i===j?'good':''}">${7-j} · ${a} ${i===j?`<p>${c}<br><code>${b}</code></p>`:''}</div>`).join('')}]]
async function requestJSON(url){try{let r=await fetch(url,{signal:AbortSignal.timeout(8000)});if(r.ok)return await r.json()}catch{}throw Error(t('Service unavailable. Try again later.','Service indisponible. Réessayez plus tard.','الخدمة غير متاحة. حاول لاحقًا.'))}
$('main').innerHTML=intro('~/tools · 10',t('Network tools','Outils réseau','أدوات الشبكات'))+`<div class="split"><div class="stack tabs">${toolsList.map(([n],i)=>`<button id="tool${i}">${String(i+1).padStart(2,'0')} · ${n}</button>`).join('')}</div><div id="work" class="card"></div></div>`
function choose(i){
 toolsList.forEach((_,j)=>$('tool'+j).setAttribute('aria-pressed',String(i===j)))
 let [n,inputs,calc,note]=toolsList[i]
 $('work').innerHTML=`<h2>${n}</h2><form id="calc"><div class="fields">${inputs.map(([label,v])=>`<label>${label}${Array.isArray(v)?`<select>${v.map(x=>`<option>${x}</option>`).join('')}</select>`:`<input dir="ltr" maxlength="300" value="${v}">`}</label>`).join('')}</div>${note?`<p>${note}</p>`:''}<button class="primary">${note?t('Lookup','Rechercher','بحث'):t('Show result','Afficher','اعرض النتيجة')} →</button></form><div id="out" class="result" aria-live="polite"></div>`
 let form=$('calc'),out=$('out'),button=form.querySelector('button')
 form.onsubmit=async e=>{e?.preventDefault();button.disabled=true;out.textContent='…'
 try{out.innerHTML=await calc(...[...form.querySelectorAll('input,select')].map(x=>x.value.trim()))}catch(err){out.textContent=err.message}finally{button.disabled=false}}
 if(!note){form.onsubmit();form.oninput=()=>form.onsubmit()}
}
toolsList.forEach((_,i)=>$('tool'+i).onclick=()=>{location.hash=String(i+1);choose(i)})
function fromHash(){let i=Number(location.hash.slice(1))-1;choose(Number.isInteger(i)&&toolsList[i]?i:0)}
window.onhashchange=fromHash;fromHash()

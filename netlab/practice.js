import {mac,subnet,names,interfaces,router,parseIP} from './network.js'

export function terminal(line,id,cfg,tables){
  const c=cfg[id], net=subnet(c.ip,c.p)
  const cmd=line.trim().toLowerCase().replace(/\s+/g,' ')
  const [op,target,extra]=cmd.split(' ')
  const text=output=>({output})
  if(cmd==='help'||cmd==='?')return text('ipconfig /all    · Configuration IPv4\nroute print      · Table de routage\narp -a           · Cache ARP\narp -d *         · Vider le cache local\nping <IP>        · Connectivité\ntracert <IP>     · Sauts IP\nipconfig /renew  · Demander un bail DHCP\ncls              · Effacer le terminal')
  if(cmd==='cls'||cmd==='clear')return {clear:true}
  if(cmd==='ipconfig'||cmd==='ipconfig /all')return text([
    'Carte Ethernet · '+names[id]+' · '+(c.up?'Active':'Inactive'),
    'Adresse physique  '+mac(id),
    'Adresse IPv4      '+(c.ip||'Non attribuée'),
    'Masque            '+(net?.mask||'—'),
    'Passerelle        '+(c.gw||'—'),
    'DHCP              '+(c.auto?'Oui':'Non')
  ].join('\n'))
  if(cmd==='route print')return text(!net?'Aucune adresse IPv4.':['Table IPv4 simplifiée · '+names[id],net.network+'/'+c.p+'    Sur le lien  '+c.ip,c.gw?'0.0.0.0/0          via '+c.gw:'Aucune route par défaut'].join('\n'))
  if(cmd==='arp -a'){
    const entries=Object.entries(tables[id]||{})
    return text(entries.length?entries.map(([ip,m])=>ip.padEnd(17)+m+'  dynamique').join('\n'):'Cache ARP vide.')
  }
  if(cmd==='arp -d *')return {flush:true,output:'Cache ARP de '+names[id]+' vidé.'}
  if(cmd==='ipconfig /renew')return {proto:'DHCP',src:id,dst:router(id)}
  if((op==='ping'||op==='tracert'||op==='traceroute')&&target&&!extra){
    const matches=interfaces.filter(x=>names[x].toLowerCase()===target || (parseIP(target)!==null&&cfg[x].ip===target))
    if(matches.length>1)return text('Conflit IPv4 · plusieurs interfaces portent cette adresse.')
    if(!matches.length)return text('Cible inconnue. Choisissez un équipement du laboratoire.')
    if(matches[0]===id)return text('Adresse locale · aucun paquet ne sort de cet hôte.')
    return {proto:op==='ping'?'Ping':'Tracert',src:id,dst:matches[0]}
  }
  return text('Commande inconnue. Tapez help pour afficher les commandes.')
}
export function report(result,cfg){
  const lines=[]
  if(result.proto==='Tracert')for(const row of result.rows.filter(r=>r.hop)){
    const key=interfaces.find(i=>cfg[i].ip===row.sip)
    lines.push(row.hop+'   '+row.sip+'   '+(names[key]||'')+'   '+row.label)
  }
  const end=result.rows.at(-1)
  if(!result.ok)lines.push('Échec · '+end.label)
  else if(result.proto==='Ping')lines.push('Réponse de '+end.sip+'   TTL='+end.ttl+'   1/1 reçu')
  else if(result.proto==='DHCP')lines.push('Discover · Offer · Request · ACK\nBail obtenu  '+end.lease.ip+'/'+end.lease.p+'   via '+end.lease.gw)
  return lines.join('\n')
}
export function toCSV(rows){
  const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"'
  const lines=[['N°','Protocole','Message','Source','Destination','IP source','IP cible','MAC source','MAC cible','TTL','UDP','Bail','Explication']]
  rows.forEach((r,i)=>lines.push([i+1,r.type,r.label,names[r.from],r.to==='*'?'Broadcast':names[r.to]||r.to,r.sip,r.dip,r.smac,r.dmac,r.ttl,r.ports,r.offer,r.desc]))
  return '\uFEFF'+lines.map(line=>line.map(quote).join(',')).join('\r\n')
}
function mix(a){
  const list=[...a]
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
const pool=[
 ['DHCP','ما ترتيب رسائل الإسناد الأوّل لعنوان IPv4؟','Discover · Offer · Request · ACK','Offer · Request · Discover · ACK','Discover · Request · Offer · ACK','يبحث العميل أولًا عن خادم، ثم يختار عرضًا ويطلب تأكيده.'],
 ['ARP','ما عنوان MAC لوجهة طلب ARP العادي؟','FF:FF:FF:FF:FF:FF','00:00:00:00:00:00','01:00:5E:00:00:05','يُرسَل الطلب كبثّ على الشبكة المحلية لأن عنوان MAC المطلوب ما زال مجهولًا.'],
 ['Routage','عندما ترسل حزمة إلى شبكة بعيدة، ما عنوان MAC للوجهة في الإطار الأول؟','MAC de la passerelle','MAC de la cible finale','MAC du switch','المحطة التالية هي واجهة الراوتر المحلية، وتبقى الوجهة النهائية في ترويسة IP.'],
 ['ICMP','ما الرسالة التي يرسلها الراوتر عند انتهاء TTL أثناء عبور حزمة عادية؟','Time Exceeded','Echo Reply','Destination Port Unreachable','يرفض الراوتر تمرير الحزمة عند انتهاء TTL ويُبلّغ المصدر. تعتمد Tracert على هذه الخاصية.'],
 ['DHCP','ما منفذ UDP الذي يستقبل عليه خادم DHCPv4 طلبات العملاء؟','67','68','53','يستعمل خادم DHCPv4 المنفذ 67 ويستعمل العميل المنفذ 68.'],
 ['Commutation','أي معلومة يستعملها المبدّل في الطبقة الثانية لتحديد منفذ الخروج داخل VLAN؟','MAC de destination','IP de destination','Port TCP source','يبحث المبدّل في جدول عناوين MAC عن عنوان الوجهة، ويتعلّم العناوين من المصدر.'],
 ['Diagnostic','ما التفسير الأرجح لعنوان تلقائي من ‎169.254.0.0/16 على حاسوب Windows ينتظر DHCP؟','Serveur DHCP injoignable','Résolution DNS réussie','Bail DHCP confirmé','يمكن أن يختار الجهاز عنوانًا محليًا ذاتيًا عند غياب عقد DHCP. افحص الوصلة والخدمة.'],
 ['IPv6','أي صيغة مختصرة صحيحة للعنوان ‎2001:0db8:0000:0000:0000:0000:0001:000a ؟','2001:db8::1:a','2001::db8::1:a','2001:db8:1:a','نحذف الأصفار في بداية كل مجموعة ونضغط سلسلة مجموعات صفرية متتالية مرة واحدة فقط.'],
 ['DNS','ينجح Ping إلى عنوان IP لكن لا يمكن تحويل اسم المضيف إلى عنوان. أي خدمة تفحص أولًا؟','DNS','ARP','NAT','نجاح الاتصال بالعنوان مع فشل حلّ الاسم يجعل إعداد DNS نقطة الفحص الأولى.'],
 ['VLAN','كيف يمكن لجهازين في شبكتين افتراضيتين مختلفتين، لكل منهما شبكة IP منفصلة، تبادل حزم IP؟','Routage inter-VLAN','Diffusion ARP uniquement','Même adresse MAC','يعزل المبدّل نطاقات البثّ. يتطلّب العبور بين الشبكتين جهازًا ينجز التوجيه في الطبقة الثالثة.'],
 ['Routage','ما المسار المفضّل للوجهة 10.8.4.9 إذا كانت المسارات الثلاثة صالحة ومثبّتة؟','10.8.4.0/24','10.8.0.0/16','0.0.0.0/0','يختار الراوتر أكثر المسارات المطابقة تحديدًا، أي صاحب أطول بادئة.'],
 ['Transport','أي بروتوكول يوفّر ترتيب البيانات وإعادة إرسال الأجزاء المفقودة؟','TCP','UDP','ICMP','يستخدم TCP أرقام تسلسل وإقرارات استلام وآليات لإعادة الإرسال.']
]
export function questions(){
  const p=24+Math.floor(Math.random()*7), ip='192.168.10.'+(1+Math.floor(Math.random()*253))
  const n=subnet(ip,p)
  const dynamic=[
    ['CIDR','كم عنوانًا صالحًا للأجهزة في شبكة محلية عادية ببادئة ‎/'+p+'؟',String(n.count),String(n.count+1),String(n.count+2),'نطرح عنوان الشبكة وعنوان البثّ من '+(n.count+2)+' عنوانًا.'],
    ['IPv4','ما عنوان البث لشبكة الجهاز ‎'+ip+'/'+p+'؟',n.broadcast,n.last,n.network,'تبدأ الشبكة عند '+n.network+' ونضع كل بتات المضيف على 1 للحصول على عنوان البثّ '+n.broadcast+'.']
  ]
  return mix([...dynamic,...mix(pool).slice(0,8)]).map(([topic,q,answer,b,c,why])=>({topic,q,answer,options:mix([answer,b,c]),why}))
}

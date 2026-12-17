// IPv4 addresses are stored as strings. All bit operations are unsigned.
export function parseIP(s) {
  if (typeof s !== 'string' || !/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(s)) return null
  const a = s.split('.').map(Number)
  return a.some(n => n>255) ? null : a.reduce((v,n) => v*256+n,0)
}
export const formatIP = n=>[24,16,8,0].map(s=>(n>>>s)&255).join('.')
export function subnet(ip,p) {
  const n=parseIP(ip)
  if(n===null || !Number.isInteger(p) || p<0 || p>32) return null
  const m=p===0?0:(0xffffffff << (32-p))>>>0
  const base=(n&m)>>>0, size=2**(32-p), end=base+size-1
  return {base,end, network:formatIP(base), mask:formatIP(m), broadcast:p>=31?'—':formatIP(end),
    first:formatIP(base+(p<31?1:0)),last:formatIP(end-(p<31?1:0)),count:p<31?size-2:size}
}
export function contains(entry,ip){
  const s=subnet(entry.ip,entry.p),n=parseIP(ip)
  return !!s && n!==null && n>=s.base && n<=s.end
}
const unicast=ip=>parseIP(ip)!==null && +ip.split('.')[0]>0 && +ip.split('.')[0]!==127 && +ip.split('.')[0]<224
export function validate(c,router=false){
  if(!unicast(c.ip))return "استعمل عنوان IPv4 صالحًا لجهاز، بأربعة أعداد من 0 إلى 255. تجنّب العناوين المحجوزة وعناوين البث المتعدّد."
  const n=subnet(c.ip,c.p)
  if(!n||c.p<1||c.p>30)return "اختر بادئة بين ‎/1 و‎/30 لشبكة محلية متعدّدة الأجهزة."
  if(c.ip===n.network)return "هذا عنوان الشبكة (Adresse réseau). اختر عنوانًا بين "+n.first+" و "+n.last+"."
  if(c.ip===n.broadcast)return "هذا عنوان البث (Broadcast). لا يمكن إسناده إلى جهاز. آخر عنوان متاح هو "+n.last+"."
  if(!router && c.gw && !unicast(c.gw))return "عنوان البوابة غير صالح. أدخل عنوان IPv4 أو اترك الحقل فارغًا لاختبار غياب البوابة."
  return ""
}
export const hosts=['a','b','c','d'], nodes=['a','b','s1','r','s2','c','d'], interfaces=['a','b','r1','r2','c','d']
export const names={a:'PC-A',b:'PC-B',c:'PC-C',d:'Serveur',r:'Routeur',s1:'Switch 1',s2:'Switch 2',r1:'R1 · G0/0',r2:'R1 · G0/1'}
export const mac=id=>'02:CC:00:00:0'+lan(id)+':'+({a:'0A',b:'0B',c:'0C',d:'0D',r1:'01',r2:'01'}[id])
export const lan=id=>['a','b','s1','r1'].includes(id)?1:2
export const physical=id=>id==='r1'||id==='r2'?'r':id
export const peers=id=>interfaces.filter(x=>lan(x)===lan(id) && x!==id)
export const router=id=>'r'+lan(id)
export const sw=id=>'s'+lan(id)
const all='FF:FF:FF:FF:FF:FF'
export function initial(){
  const state={s1:{up:true},s2:{up:true}}
  for(const [i,id] of interfaces.entries()){
    const net='192.168.'+lan(id)+'0.'
    state[id]={up:true,ip:net+[10,20,1,1,10,100][i],p:24,...(hosts.includes(id)?{auto:false,gw:net+'1'}:{dhcp:true})}
  }
  return state
}
export const duplicates=(cfg,id)=>peers(id).filter(x=>cfg[x].up&&cfg[x].ip&&cfg[x].ip===cfg[id].ip)
export function overlap(cfg){
  return contains(cfg.r1,cfg.r2.ip)||contains(cfg.r2,cfg.r1.ip)
}
export function advice(cfg,id){
  const c=cfg[id]
  if(!c.up)return 'الواجهة معطّلة. فعّلها لاستقبال الحزم وإرسالها.'
  if(!c.ip)return 'لم يحصل الجهاز على عنوان بعد. أرسل طلب DHCP وتحقق من الاتصال بالخادم.'
  if(duplicates(cfg,id).length)return 'هذا العنوان مستخدم أيضًا على '+names[duplicates(cfg,id)[0]]+'. أعطِ كل جهاز عنوانًا مختلفًا.'
  if(!hosts.includes(id))return overlap(cfg)?'تتداخل شبكتا الراوتر. يجب أن تكون لكل واجهة شبكة مختلفة.':''
  if(c.gw===c.ip)return 'عنوان البوابة يطابق عنوان الجهاز نفسه.'
  if(c.gw&&!contains(c,c.gw))return 'البوابة خارج الشبكة المحلية حسب القناع الحالي. راجع العنوان والبادئة.'
  if(!c.gw)return 'من دون بوابة، يبقى الاتصال ممكنًا داخل الشبكة المحلية فقط.'
  return ''
}
export function allocate(cfg,id){
  const r=cfg[router(id)],n=subnet(r.ip,r.p)
  const taken=new Set(interfaces.filter(x=>x!==id&&lan(x)===lan(id)).map(x=>cfg[x].ip))
  for(let i=Math.max(0x01000000,n.base+Math.min(100,n.count));i<n.end;i++)if(!taken.has(formatIP(i))&&unicast(formatIP(i)))return formatIP(i)
  for(let i=Math.max(0x01000000,n.base+1);i<n.end;i++)if(!taken.has(formatIP(i))&&unicast(formatIP(i)))return formatIP(i)
  return ''
}
// Each event owns a snapshot of its effect. The player only applies effects once reached.
export function simulate(cfg,cache,proto,src,dst) {
  const rows=[], tables=structuredClone(cache)
  function emit(type,label,from,to,desc,extra={}){
    const b=to==='*', targets=b?peers(from).filter(i=>cfg[i].up):[to]
    const paths=targets.map(i=>[physical(from),sw(from),physical(i)])
    rows.push({type,label,from,to,desc,paths,smac:mac(from),dmac:b?all:mac(to),sip:cfg[from].ip||'0.0.0.0',dip:b?'255.255.255.255':cfg[to].ip,...extra})
  }
  function fail(from,label,desc,to,paths=[]){
    rows.push({type:'Erreur',label,desc,from,to,paths})
    return false
  }
  function link(id){
    if(!cfg[id].up)return fail(id,'Interface désactivée','واجهة '+names[id]+' معطّلة. فعّلها من لوحة الإعدادات.',sw(id))
    if(!cfg[sw(id)].up)return fail(id,'Liaison interrompue','المبدّل '+names[sw(id)]+' متوقّف. لا يمكنه تمرير الإطار. أعد تشغيله ثم جرّب مجددًا.',sw(id),[[physical(id),sw(id)]])
    return true
  }
  function addressed(id){
    if(!link(id))return false
    if(!cfg[id].ip)return fail(id,'Adresse manquante','لا يوجد عنوان IPv4 على '+names[id]+'. اطلب عنوانًا عبر DHCP أو أدخله يدويًا.',null)
    const conflict=duplicates(cfg,id)[0]
    if(conflict)return fail(id,'Conflit IPv4','العنوان '+cfg[id].ip+' مشترك بين جهازين على الشبكة نفسها. غيّر عنوان أحدهما كي لا تتضارب إجابات ARP.',conflict)
    return true
  }
  function learn(id,x){
    tables[id]??={}
    tables[id][cfg[x].ip]=mac(x)
    rows.at(-1).learn??=[]
    rows.at(-1).learn.push([id,cfg[x].ip,mac(x)])
  }
  function arp(from,ip,force=false){
    const found=peers(from).filter(i=>cfg[i].ip===ip && cfg[i].up)
    const to=found[0]
    if(!force&&to&&tables[from]?.[ip]===mac(to)&&found.length===1) return to
    emit('ARP','Requête ARP',from,'*','يبثّ '+names[from]+' طلبًا داخل الشبكة المحلية لمعرفة عنوان MAC المرتبط بـ '+ip+'. يوزّع المبدّل الطلب على المنافذ الأخرى، ويتوقّف البث عند الراوتر.',{dip:ip})
    if(!found.length)return fail(from,'Aucune réponse ARP','لم يُجب أي جهاز محلّي عن العنوان '+ip+'. تحقّق من تشغيل الواجهة ومن العنوان والقناع'+(ip===cfg[from].gw?' وعنوان البوابة.':'.'),ip)
    if(found.length>1)return fail(from,'Conflit IPv4','يتشارك جهازان العنوان '+ip+'. أعط كل واجهة عنوانًا فريدًا.',ip)
    learn(to,from)
    emit('ARP','Réponse ARP',to,from,'يردّ صاحب العنوان مباشرةً بعنوانه الفيزيائي. يحفظ '+names[from]+' الربط بين '+ip+' و '+mac(to)+' في جدول ARP.')
    learn(from,to)
    return to
  }
  function dhcp(){
    if(!link(src))return false
    const rid=router(src),r=cfg[rid]
    const client={sip:'0.0.0.0',ports:'68 → 67'},server={sip:r.ip,ports:'67 → 68',client:src}
    emit('DHCP','Discover',src,'*','لا يملك العميل عنوانًا بعد. يرسل بثًّا محليًا للبحث عن خادم DHCP على المنفذ UDP 67.',client)
    if(!r.up || !r.dhcp)return fail(src,'Délai DHCP dépassé','لم يصل أي عرض. تحقّق من واجهة الراوتر '+names[rid]+' ومن تفعيل خدمة DHCP عليها.',rid)
    if(overlap(cfg)||duplicates(cfg,rid).length)return fail(rid,'Configuration ambiguë','تأكّد من اختلاف شبكتي الراوتر ومن عدم تكرار عنوان الواجهة.',src)
    const ip=allocate(cfg,src)
    if(!ip)return fail(rid,'Plage épuisée','كل عناوين الشبكة القابلة للإسناد مستعملة. وسّع الشبكة أو حرّر عنوانًا.',src)
    emit('DHCP','Offer',rid,'*','يقترح خادم الراوتر العنوان '+ip+' مع البادئة ‎/'+r.p+' والبوابة '+r.ip+'. في هذا المثال طلب العميل استقبال الردود بالبث.',{...server,offer:ip})
    emit('DHCP','Request',src,'*','يعلن العميل أنه اختار عرض الخادم '+r.ip+' ويطلب رسميًا استخدام '+ip+'.',{...client,offer:ip})
    emit('DHCP','ACK',rid,'*','يؤكد الخادم الحجز. يطبّق العميل العنوان '+ip+' والقناع '+subnet(ip,r.p).mask+' والبوابة '+r.ip+'.',{...server,offer:ip,lease:{id:src,ip,p:r.p,gw:r.ip}})
    return true
  }
  // Tracert emits one ICMP probe per TTL in this one-router topology.
  function icmp(a,b,reply,ttl=64){
    if(!addressed(a))return false
    const end=cfg[b].ip, start=cfg[a].ip, local=contains(cfg[a],end)
    if(!end)return fail(a,'Destination sans IP','لا تملك الوجهة عنوانًا. اضبط عنوانها أو اطلبه عبر DHCP قبل الاختبار.',b)
    const target=local?end:cfg[a].gw
    if(!target)return fail(a,'Passerelle absente','الوجهة '+end+' خارج شبكة '+names[a]+'. اضبط البوابة الافتراضية على عنوان واجهة الراوتر المحلية.',b)
    if(!local&&(!contains(cfg[a],target)||target===start))return fail(a,'Passerelle invalide','يجب أن تكون البوابة داخل شبكة المرسل ولها عنوان مختلف عن عنوانه. راجع البادئة والبوابة.',target)
    const next=arp(a,target)
    if(!next)return false
    const label=reply?'Echo Reply':'Echo Request'
    const info={sip:start,dip:end,ttl}
    const prefix=proto==='Tracert'&&!reply?'يرسل المصدر مسبارًا بقيمة TTL تساوي '+ttl+'. ':reply?'يرسل المستقبل ردّ ICMP. ':'يرسل المصدر طلب ICMP. '
    emit('ICMP',label,a,next,prefix+(local?'الوجهة محلية حسب القناع. يُرسل الإطار إلى عنوان MAC للوجهة مباشرةً.':'الوجهة بعيدة. عنوان IP النهائي هو '+end+'، لكنّ عنوان MAC للإطار هو عنوان البوابة.'),info)
    if(local&&next!==b)return fail(next,'Destination incorrecte','وصل الإطار إلى جهاز آخر يحمل عنوان الوجهة. راجع العناوين والقناع.',b)
    if(local||next===b)return true
    if(next!==router(a))return fail(next,'Routage impossible','البوابة المحدّدة جهاز لا يقوم بالتوجيه. استعمل عنوان واجهة الراوتر المتّصلة بشبكة المرسل.',b)
    if(proto==='Tracert' && ttl===1 && hosts.includes(b)){
      if(!contains(cfg[next],start))return fail(next,'Pas de route retour','لا يعرف الراوتر كيف يعيد رسالة انتهاء المهلة إلى المصدر.',a)
      emit('ICMP','Time Exceeded',next,a,'وصل المسبار إلى الراوتر بقيمة TTL تساوي 1. عند محاولة تمريره تنتهي صلاحيته. يرسل الراوتر رسالة ICMP تحمل عنوانه، فنكتشف القفزة الأولى.',{ttl:64,hop:1})
      return icmp(a,b,false,2)
    }
    if(overlap(cfg))return fail(next,'Réseaux superposés','شبكتا الراوتر متداخلتان. صحّح البادئتين حتى تكون لكل واجهة شبكة مستقلة.',b)
    if(!hosts.includes(b))return cfg[b].up||fail(b,'Interface désactivée','واجهة الوجهة معطّلة.',null)
    const out=['r1','r2'].find(id=>contains(cfg[id],end))
    if(!out)return fail(next,'Pas de route','لا تنتمي الوجهة '+end+' إلى أي شبكة متّصلة بالراوتر. راجع عناوين الأجهزة وبادئات الراوتر.',b)
    if(!addressed(out))return false
    const dest=arp(out,end)
    if(!dest)return false
    if(dest!==b)return fail(out,'Destination incorrecte','وجد الراوتر عنوان الوجهة في شبكة أخرى. راجع إعدادات الشبكتين.',b)
    emit('ICMP',label,out,b,'ينقص الراوتر قيمة TTL بواحد ويضع الحزمة في إطار جديد. يتغيّر عنوانا MAC وتبقى عناوين IP بين الطرفين كما هي.',{...info,ttl:ttl-1})
    return true
  }
  function run(){
    if(proto==='DHCP')return dhcp()
    if(proto==='ARP'){
      if(!addressed(src))return false
      if(!cfg[dst].ip)return fail(src,'Destination sans IP','اضبط عنوان الوجهة أولًا.',dst)
      return !!arp(src,cfg[dst].ip,true)
    }
    if(!icmp(src,dst,false,proto==='Tracert'?1:64))return false
    if(hosts.includes(dst))return icmp(dst,src,true)
    const out=router(src)
    if(!contains(cfg[out],cfg[src].ip))return fail(out,'Pas de route retour','لا يملك الراوتر مسارًا للردّ على المصدر. راجع قناع واجهته.',src)
    if(!arp(out,cfg[src].ip))return false
    emit('ICMP','Echo Reply',out,src,'الراوتر نفسه هو الوجهة. أرسل ردّ ICMP عبر الواجهة المتّصلة بالمصدر.',{sip:cfg[dst].ip,dip:cfg[src].ip,ttl:64})
    return true
  }
  const ok=run()
  if(proto==='Tracert'&&ok){
    const reply=rows.at(-1)
    reply.hop=rows.some(r=>r.label==='Time Exceeded')?2:1
    reply.desc+=' وصلت إجابة الوجهة في القفزة رقم '+reply.hop+'. لا يُحتسب المبدّل ضمن القفزات لأنه لا ينقص TTL.'
  }
  return {rows,ok}
}

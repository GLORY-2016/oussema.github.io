'use strict'
const $=id=>document.getElementById(id),root=document.documentElement,
save=(k,v)=>{try{localStorage.setItem('on:'+k,JSON.stringify(v))}catch{}},
read=(k,d)=>{try{return JSON.parse(localStorage.getItem('on:'+k))??d}catch{return d}},
lang=['en','fr','ar'].includes(read('lang'))?read('lang'):'en',
t=(en,fr,ar)=>({en,fr,ar})[lang]||en,
escapeHTML=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
gh='https://github.com/GLORY-2016',mail='oussemanouri@proton.me',cv='/assets/CV_Oussema_Nouri.pdf',
linkedin='https://www.linkedin.com/in/oussema-nouri-b28781406/',badge='https://www.credly.com/badges/5b9146c7-00bf-4fd7-9b51-dc9931ec92b4'
const route=document.body.dataset.page,paths={
'/':t('Home','Accueil','الرئيسية'),'/projects/':t('Projects','Projets','المشاريع'),'/netlab/studio/':'NetLab 2.0','/tools/':t('Tools','Outils','الأدوات'),'/challenges/':t('Challenges','Défis','التحديات'),'/writeups/':t('Notes','Notes','المقالات'),'/homelab/':t('Home lab','Mon labo','مختبري'),'/resume/':t('Recruiters','Recruteurs','للتوظيف'),'/certifications/':t('Certifications','Certifications','الشهادات'),'/netlab/':'NetLab Classic · FR / AR','/projects/smartupdate.html':'SmartUpdate','/projects/netsec-forge/':'NetSec Forge','/#contact':t('Contact','Contact','التواصل')},
link=(path,label=paths[path],cls='link')=>`<a class="${cls}" href="${path}">${label}</a>`,
intro=(sub,title,desc='')=>`<div class="intro"><div class="over">${sub}</div><h1>${title}</h1>${desc?`<p class="lead">${desc}</p>`:''}</div>`,
ask=t('Ask Oussema','Demander à Oussema','اسأل أسامة'),search=t('Search','Rechercher','بحث'),
contact=t('Get in touch','Me contacter','تواصل معي'),download=t('Download CV','Télécharger le CV','تحميل السيرة'),
statusText=t('Open to internships','Disponible pour un stage','متاح للتدريب'),
summaryText=t('I’m Oussema Nouri, a networking and security student at IMSET in Tunisia. I build Windows utilities and interactive labs for learning how networks work.','Je suis Oussema Nouri, étudiant en BTS Réseau et Sécurité Informatique à IMSET en Tunisie. Je crée des outils Windows et des labos pour comprendre les réseaux.','أنا أسامة النوري، طالب شبكات وأمن معلومات في IMSET بتونس. أُطوّر أدوات لويندوز ومختبرات تفاعلية لفهم الشبكات.'),
skillText='IPv4 · VLANs · DHCP · Cisco Packet Tracer · Wireshark · Hyper-V · Windows · Linux · Python · C#',
mark=`<svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><rect width="36" height="36" rx="10" fill="var(--mint)"/><path d="m8 11 7 7-7 7m10-1h10" stroke="var(--ink)" fill="none" stroke-width="3"/></svg>`
root.lang=lang;root.dir=lang==='ar'?'rtl':'ltr'
const themes=['dark','light','midnight']
function theme(s){if(!themes.includes(s))return false;root.dataset.theme=s;save('theme',s);$('theme').textContent=['☼','◐','☾'][themes.indexOf(s)];$('theme').title=`${s} → ${themes[(themes.indexOf(s)+1)%3]}`;return true}
$('header').innerHTML=`<div class="wrap between"><a class="logo" href="/">${mark}oussema<span class="hide-sm">@nouri</span></a><nav id="nav">${Object.keys(paths).slice(1,8).map(p=>`<a href="${p}" ${p===route?'aria-current="page"':''}>${paths[p]}</a>`).join('')}</nav><div class="row"><button id="search" title="${search} (Ctrl+K)" aria-label="${search}">⌕<span class="hide-sm">Ctrl K</span></button><select id="lang" aria-label="Language / Langue / اللغة"><option value="en">EN</option><option value="fr">FR</option><option value="ar">ع</option></select><button id="theme" aria-label="${t('Switch theme','Thème','تغيير المظهر')}"></button><button id="menu" aria-controls="nav" aria-expanded="false" aria-label="Menu">☰</button></div></div>`
theme(read('theme','dark'))||theme('dark')
$('theme').onclick=()=>theme(themes[(themes.indexOf(root.dataset.theme)+1)%3])
$('lang').value=lang;$('lang').onchange=e=>{save('lang',e.target.value);location.reload()}
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',String($('nav').classList.toggle('open')))
$('footer').innerHTML=`<div class="wrap between"><span>© 2026 Oussema Nouri · Tunis, TN</span><div class="row">${link(gh,'GitHub ↗','')}${link(linkedin,'LinkedIn ↗','')}${link('https://www.youtube.com/@oussema_nouri','YouTube ↗','')}${link('mailto:'+mail,contact)}<button id="askBtn">${ask}</button></div></div>`
const faq=[
['intern stage available work hiring job emploi متاح تدريب عمل',statusText+' · '+mail,'/#contact'],
['who about qui من أسامة oussema imset education دراسة',summaryText,'/resume/'],
['skills linux cisco python windows tools experience compétences مهارات لينكس',skillText,'/homelab/'],
['smartupdate drivers pilotes تعريفات',t('SmartUpdate scans devices and exports an offline report.','SmartUpdate analyse les périphériques et exporte un rapport hors ligne.','يفحص الأجهزة ويصدّر تقريرًا دون إنترنت.'),'/projects/smartupdate.html'],
['netsec forge installer installations تثبيت',t('NetSec Forge sets up a Windows workstation from a reusable profile.','NetSec Forge prépare un poste Windows à partir d’un profil réutilisable.','يجهز ويندوز من ملف تثبيت قابل لإعادة الاستخدام.'),'/projects/netsec-forge/'],
['netlab learning learn studying ccna réseaux يتعلم شبكات',t('I practice IPv4, routing and troubleshooting in simulated networks.','Je travaille IPv4, le routage et le dépannage en simulation.','أتدرّب على IPv4 والتوجيه وتشخيص الأعطال بالمحاكاة.'),'/netlab/studio/'],
['projects projets built مشاريع', 'NetLab · SmartUpdate · NetSec Forge','/projects/'],
['cert certificat شهادة badge','Cisco Networking Basics · 2026','/certifications/'],
['cv resume سيرة',download,cv],['contact mail تواصل',mail,'mailto:'+mail]]
function palette(isAsk=false){
 const d=$('dialog')
 d.innerHTML=`<div class="between"><h3 id="dialogTitle">${isAsk?ask:search}</h3><button id="close" aria-label="${t('Close','Fermer','إغلاق')}">×</button></div><p>${isAsk?t('Local answers from my portfolio. Try “What have you built?”','Réponses locales du portfolio. Essayez « Quels projets ? »','إجابات محلية من الموقع. جرّب «ما هي مشاريعك؟»'):'Ctrl K · Enter · Esc'}</p><input id="query" autofocus aria-label="${search}" autocomplete="off"><div id="hits" aria-live="polite"></div>`
 $('close').onclick=()=>d.close()
 const update=()=>{
 let q=$('query').value.toLowerCase().trim(), hits
 if(isAsk){
 const words=q.replace(/ouss[e]?ma/gi,'').split(/[^\p{L}\d]+/u).filter(w=>w.length>1&&!['what','does','you','your','is','the','about','how','he','can','are','me','his','with','do','to','in','my','know','any','من','في','هل','ما','هي','le','la','de','des','tu','il','est'].includes(w))
 hits=faq.map(([keys,a,p])=>[p,a,words.filter(w=>keys.split(' ').some(k=>k===w||(w.length>=3&&k.length>=3&&(w.includes(k)||k.includes(w))))).length]).filter(h=>!q||h[2]).sort((a,b)=>b[2]-a[2]).slice(0,q?2:6)
 }else hits=Object.entries(paths).filter(([p,title])=>(p+' '+title).toLowerCase().includes(q))
 $('hits').innerHTML=hits.map(([p,a])=>link(p,a+' ↗','note')).join('')||`<p>${t('No match. Try NetLab or contact me.','Aucun résultat. Essayez NetLab.','لا توجد نتيجة. جرّب NetLab.')}</p>${link('mailto:'+mail,mail)}`
 }
 $('query').oninput=update;$('query').onkeydown=e=>{if(e.key==='Enter')$('hits').querySelector('a')?.click()};$('hits').onclick=()=>d.close()
 update();d.showModal();$('query').focus()
}
$('search').onclick=()=>palette();$('askBtn').onclick=()=>palette(true)
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();palette()}if(e.key==='Escape'&&$('nav').classList.contains('open'))$('menu').click()})


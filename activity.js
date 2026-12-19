// Read only public repository data. Limit requests across visits and never store tokens.
;(async()=>{
 const base='https://github.com/GLORY-2016/',api='https://api.github.com/repos/GLORY-2016/'
 const local=(en,fr,ar)=>({ar,fr})[document.documentElement.lang]||en
 const request=async path=>{
 let cache,key='gh1:'+path
 try{cache=JSON.parse(localStorage.getItem(key))}catch{}
 if(cache?.until>Date.now())return cache.value
 try{
 let response=await fetch(api+path,{signal:AbortSignal.timeout(6500)})
 if(response.status===404)return null
 if(!response.ok)throw Error()
 let value=await response.json()
 try{localStorage.setItem(key,JSON.stringify({value,until:Date.now()+1800000}))}catch{}
 return value
 }catch{return cache?.value}
 }
 const repoCards=document.querySelectorAll('[data-repo]')
 const stats=async el=>{
 const name=el.dataset.repo
 const add=str=>{let p=document.createElement('p');p.textContent=str;el.append(p)}
 let r=await request(name)
 if(!r){add(local('Offline · open GitHub','Hors ligne · voir GitHub','البيانات غير متاحة · افتح GitHub'));return}
 add(`★ ${r.stargazers_count} · ${r.archived?'Archived':local('Last push','Dernier envoi','آخر رفع')+' '+r.pushed_at?.slice(0,10)}`)
 let langs=await request(name+'/languages');if(langs)add(Object.keys(langs).slice(0,5).join(' · '))
 let c=(await request(name+'/commits?per_page=1'))?.[0]
 if(c)add(`${c.sha.slice(0,7)} · ${c.commit.message.split('\n')[0].slice(0,90)}`)
 let rel=await request(name+'/releases?per_page=100')
 if(Array.isArray(rel)&&rel.length)add(`${rel[0].tag_name} · ${rel.flatMap(x=>x.assets).reduce((s,x)=>s+x.download_count,0)} ${local('asset downloads','téléchargements','تنزيل')} (${rel.length} ${local('releases','versions','إصدار')})`)
 let ci=(await request(name+'/actions/runs?per_page=1'))?.workflow_runs?.[0]
 add(ci?`${ci.name} · ${ci.conclusion||ci.status}`:local('No public workflow data','Aucun workflow visible','لا توجد بيانات تشغيل عامة'))
 }
 for(let el of document.querySelectorAll('[data-release]')){
 const name=el.dataset.release,r=await request(name+'/releases/latest')
 if(!r?.tag_name)continue
 el.textContent=r.tag_name+' ↗'
 el.href=base+name+'/releases/tag/'+encodeURIComponent(r.tag_name)
 if(el.matches('.live')){
 const a=r.assets?.find(x=>/^SmartUpdate[-.a-z0-9]*win-x64\.exe$/i.test(x.name)&&x.browser_download_url.startsWith(base+name+'/releases/download/'))
 document.title='SmartUpdate '+r.tag_name+' | Oussema Nouri'
 const download=document.querySelector('.download')
 download.href=a?a.browser_download_url:el.href
 if(!a)download.textContent=local('View releases ↗','Voir les versions ↗','عرض الإصدارات ↗')
 document.querySelector('.notes').href=el.href
 }}
 for(let el of repoCards)await stats(el)
})()

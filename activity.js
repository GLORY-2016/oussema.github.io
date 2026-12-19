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

})()

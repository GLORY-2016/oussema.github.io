import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial,simulate,parseIP,formatIP,subnet,validate,mac,hosts,interfaces,lan,sw,router,peers,allocate} from '../network.js'
import {lessons,faults} from '../lessons.js'
const ping=(s,a='a',b='c',cache={})=>simulate(s,cache,'Ping',a,b)
const learn=rows=>{
 const t={}
 for(const row of rows)for(const [id,ip,m] of row.learn||[]){t[id]??={};t[id][ip]=m}
 return t
}
const request=(s,id)=>{
 s[id].ip='';s[id].gw=''
 const {rows,ok}=simulate(s,{},'DHCP',id)
 if(ok){const {ip,p,gw}=rows.at(-1).lease; Object.assign(s[id],{ip,p,gw,auto:true})}
 return {rows,ok}
}
test('IPv4 syntax and unsigned round trip',()=>{
 for(const ip of ['0.0.0.0','255.255.255.255','192.168.10.15','1.2.3.4'])assert.equal(formatIP(parseIP(ip)),ip)
 for(const ip of ['',null,' 1.2.3.4','1.2.3.4.5','+1.2.3.4','192.168.010.1','256.0.0.1','10.12.-1.2','foo','192.168.0','12.2.a.1'])assert.equal(parseIP(ip),null)
})
test('33 CIDR lengths x 10 addresses compared to block arithmetic',()=>{
 for(let p=0;p<=32;p++)for(const n of [0,1,255,256,0x0a141fc4,0x80000000,0xc0a80a3f,0xc0a80a40,0xfffffffe,0xffffffff]){
  const a=subnet(formatIP(n),p),size=2**(32-p),b=Math.floor(n/size)*size
  assert.equal(a.base,b)
  assert.equal(parseIP(a.network),b)
  assert.equal(parseIP(a.mask),2**32-size)
  assert.equal(a.end,b+size-1)
  assert.equal(a.count,p>=31?size:size-2)
  assert.equal(parseIP(a.first),b+(p<31?1:0))
  assert.equal(parseIP(a.last),b+size-(p<31?2:1))
  assert.equal(a.broadcast,p<31?formatIP(b+size-1):'—')
 }
 for(const p of [-1,33,24.5,null,''])assert.equal(subnet('1.2.3.4',p),null)
})
test('Reject multicast, loopback, network, broadcast and invalid gateway',()=>{
 for(const ip of ['0.0.0.0','127.0.0.1','224.0.0.5','255.255.255.255','192.168.10.0','192.168.10.255'])assert.ok(validate({ip,p:24}))
 assert.ok(validate({ip:'192.168.1.5',p:24,gw:'192.168.1.555'}))
 assert.equal(validate({ip:'192.168.10.126',p:26}),'')
})
test('All 20 client and router ping paths',()=>{
 for(const a of hosts)for(const b of interfaces)if(a!==b){
   const result=ping(initial(),a,b)
   assert.ok(result.ok,a+' '+b)
   assert.equal(result.rows.at(-1).label,'Echo Reply')
   assert.equal(result.rows.at(-1).to,a)
 }
})
test('Cold inter-network ping resolves both hops, forwards with TTL 63 and caches MACs',()=>{
 const s=initial(),result=ping(s)
 assert.deepEqual(result.rows.map(x=>x.type),['ARP','ARP','ICMP','ARP','ARP','ICMP','ICMP','ICMP'])
 const [arp,,f,,,g]=result.rows
 assert.deepEqual(arp.paths,[['a','s1','b'],['a','s1','r']])
 assert.equal(arp.dmac,'FF:FF:FF:FF:FF:FF')
 assert.equal(arp.dip,s.r1.ip)
 assert.equal(f.dip,g.dip);assert.equal(f.sip,g.sip)
 assert.equal(f.dmac,mac('r1'));assert.equal(g.dmac,mac('c'))
 assert.equal(f.ttl,64);assert.equal(g.ttl,63)
 const t=learn(result.rows)
 assert.equal(t.a[s.r1.ip],mac('r1'));assert.ok(!t.a[s.c.ip])
 assert.deepEqual(ping(s,'a','c',t).rows.map(r=>r.type),Array(4).fill('ICMP'))
})
test('Local traffic ignores missing gateway and resolves destination directly',()=>{
 const s=initial();s.a.gw=''
 const {ok,rows}=ping(s,'a','b')
 assert.ok(ok);assert.equal(rows[0].dip,s.b.ip);assert.equal(rows.length,4)
 assert.equal(ping(s).rows.at(-1).label,'Passerelle absente')
})
test('Asymmetric paths and dropped responses',()=>{
 const s=initial();s.c.p=16
 assert.equal(ping(s).rows.at(-1).label,'Aucune réponse ARP')
 s.c.p=24;s.c.gw=''
 assert.equal(ping(s).rows.at(-1).from,'c')
 s.c.gw=s.r2.ip;s.a.gw=s.b.ip
 assert.equal(ping(s).rows.at(-1).label,'Routage impossible')
})
test('ARP requests stay on the local switch and explicit probes refresh cache',()=>{
 for(const id of hosts)for(const other of peers(id)){
  const s=initial()
  const {rows,ok}=simulate(s,{},'ARP',id,other)
  assert.ok(ok);assert.deepEqual(rows.map(r=>r.label),['Requête ARP','Réponse ARP'])
  assert.ok(rows.every(r=>r.paths.every(path=>path[1]===sw(id))))
  assert.equal(simulate(s,learn(rows),'ARP',id,other).rows.length,2)
 }
})
test('DORA on each LAN excludes reserved and in-use addresses',()=>{
 const s=initial()
 for(const id of hosts){
  const {rows,ok}=request(s,id);assert.ok(ok)
  assert.deepEqual(rows.map(r=>r.label),['Discover','Offer','Request','ACK'])
  assert.deepEqual(rows.map(r=>r.ports),['68 → 67','67 → 68','68 → 67','67 → 68'])
  assert.equal(rows[0].sip,'0.0.0.0')
  assert.equal(rows[3].lease.gw,s[router(id)].ip)
  assert.ok(!peers(id).some(x=>s[x].ip===s[id].ip))
 }
 assert.ok(ping(s).ok)
})
test('DHCP failure paths and exhausted /30',()=>{
 const s=initial();s.r1.dhcp=false
 assert.equal(request(s,'a').rows.at(-1).label,'Délai DHCP dépassé')
 s.r1.dhcp=true;s.r1.p=30;s.b.ip='192.168.10.2'
 assert.equal(request(s,'a').rows.at(-1).label,'Plage épuisée')
 s.b.ip='';assert.equal(allocate(s,'a'),'192.168.10.2')
 s.s1.up=false;assert.equal(request(s,'a').rows.at(-1).label,'Liaison interrompue')
})
test('No connection through a disabled hop, duplicate address, or overlapping routes',()=>{
 for(const id of ['a','s1','r1','r2','s2','c']){const s=initial();s[id].up=false;assert.equal(ping(s).ok,false,id)}
 const s=initial();s.a.ip=s.b.ip;assert.equal(ping(s).ok,false)
 s.a.ip='192.168.10.10';s.r2.p=16;assert.equal(ping(s).ok,false)
})
const fixes=[
 s=>s.a.ip='192.168.10.15',
 s=>Object.assign(s.a,{ip:'192.168.10.126',p:26}),
 (s,context)=>{const r=simulate(s,{},'ARP','a','b');context.t=learn(r.rows);context.last={...r,src:'a',dst:'b',proto:'ARP'}},
 s=>request(s,'b'),
 s=>s.a.gw=s.r1.ip,
 s=>{s.r2.dhcp=true;request(s,'c')},
 s=>s.d.gw=s.r2.ip,
 s=>{s.s2.up=true;s.b.ip='192.168.10.20';s.c.p=24},
 (s,ctx)=>ctx.last={...simulate(s,{},'Tracert','a','d'),proto:'Tracert',src:'a',dst:'d'},
 s=>{for(const [id,n] of [['r2',33],['c',34],['d',62]])Object.assign(s[id],{p:27,ip:'192.168.20.'+n,gw:'192.168.20.33'})},
 (s,ctx)=>{s.b.gw=s.r1.ip;ctx.last={...ping(s,'b','d'),proto:'Ping',src:'b',dst:'d'}},
 (s,ctx)=>{s.r1.dhcp=true;request(s,'a');s.r2.up=true;s.d.gw=s.r2.ip;ctx.last={...ping(s,'a','d'),proto:'Ping',src:'a',dst:'d'}}
]
for(const [n,e] of lessons.entries())test('Exercise '+(n+1)+' rejects initial state, accepts actual fix',()=>{
 const s=initial(),ctx={t:{},last:null}
 e.setup(s);assert.ok(e.check(s,ctx.t,ctx.last))
 fixes[n](s,ctx);assert.equal(e.check(s,ctx.t,ctx.last),'')
})
for(const [n,e] of faults.entries())test('Fault '+(n+1)+' reproduces failure and accepts repair',()=>{
 const s=initial();e.setup(s)
 assert.ok(e.check(s,{},null))
 assert.equal(simulate(s,{},e.proto||'Ping',e.src,e.dst).ok,false)
 ;[fixes[4],fixes[5],fixes[6],s=>s.b.ip='192.168.10.20',s=>s.r2.up=true,s=>s.a.p=24][n](s)
 assert.equal(e.check(s,{},null),'')
})
import {terminal,report,toCSV,questions} from '../practice.js'
test('Tracert: LAN, remote LAN, routers',()=>{
  const cfg=initial()
  for(const src of hosts)for(const dst of interfaces)if(src!==dst){
    const res=simulate(cfg,{},'Tracert',src,dst)
    assert.equal(res.ok,true)
    const hops=res.rows.filter(r=>r.hop)
    assert.equal(hops.length,lan(src)===lan(dst)||!hosts.includes(dst)?1:2)
    assert.equal(hops.at(-1).sip,cfg[dst].ip)
    if(hops.length>1){
      assert.equal(hops[0].sip,cfg[router(src)].ip)
      assert.equal(hops[0].label,'Time Exceeded')
      assert.deepEqual(res.rows.filter(r=>r.label==='Echo Request').map(r=>r.ttl),[1,2,1])
    }
    assert.ok(report({...res,proto:'Tracert'},cfg).includes(cfg[dst].ip))
  }
})
test('Tracert keeps the last known hop on failure',()=>{
  const s=initial();s.s2.up=false
  const result=simulate(s,{},'Tracert','a','d')
  assert.ok(!result.ok);assert.equal(result.rows.filter(r=>r.hop).length,1)
})
test('Simulated terminal accepts only known commands and lab addresses',()=>{
  const s=initial(),cli=cmd=>terminal(cmd,'a',s,{})
  assert.equal(cli('tracert 192.168.20.10').dst,'c')
  assert.equal(cli('PING PC-C').proto,'Ping')
  assert.ok(cli('ping 8.8.8.8').output.includes('inconnue'))
  assert.ok(cli('echo <svg>').output.includes('inconnue'))
  assert.ok(cli('ipconfig').output.includes(s.a.ip))
  assert.ok(cli('route print').output.includes(s.a.gw))
  assert.equal(cli('ipconfig /renew').proto,'DHCP')
  assert.ok(cli('arp -d *').flush)
  assert.ok(terminal('arp -a','a',s,learn(ping(s).rows)).output.includes(mac('r1')))
})
test('Quiz generates unique questions and valid choices',()=>{
  for(let i=0;i<150;i++){
    const list=questions()
    assert.equal(new Set(list.map(q=>q.q)).size,10)
    for(const q of list){assert.equal(new Set(q.options).size,3);assert.ok(q.options.includes(q.answer)&&q.why)}
  }
})
test('Packet export is complete, including Arabic text and TTL',()=>{
 const rows=ping(initial()).rows,csv=toCSV(rows)
 assert.equal(csv.split('\r\n').length,rows.length+1)
 assert.ok(csv.includes(rows[2].desc))
 assert.ok(csv.includes('"63"')&&csv.includes('Echo Reply'))
})


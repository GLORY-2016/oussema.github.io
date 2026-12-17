const icons={
  terminal:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  moon:'<path d="M20.8 13.7a9 9 0 1 1-10.5-10.5A7.5 7.5 0 0 0 20.8 13.7Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  home:'<path d="m2 11 10-8 10 8m-17-1v11h5v-7h4v7h5V10"/>',
  quiz:'<path d="m2 9 10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v7"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',

  topology:'<rect x="8" y="3" width="8" height="6" rx="1.4"/><rect x="2" y="15" width="7" height="6" rx="1.4"/><rect x="15" y="15" width="7" height="6" rx="1.4"/><path d="M12 9v3m-6.5 3v-3h13v3"/>',
  exercise:'<path d="M8 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="8" y="2" width="8" height="5" rx="2"/><path d="m8.5 14 2.5 2.5 5-5"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9a2.75 2.75 0 1 1 4.4 2.25C12.4 12.1 12 12.3 12 14m0 3h.01"/>',
  reset:'<path d="M3 4v6h6M3.5 9a9 9 0 1 1 .8 8"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 10-13h-8Z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  fit:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  settings:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  play:'<path d="M6 4.5Q6 2.8 7.6 3.7l12 7.4q1.4.9 0 1.8l-12 7.4Q6 21.2 6 19.5Z" fill="currentColor" stroke="none"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  next:'<path d="m5 5 10 7-10 7V5ZM19 5v14"/>',
  prev:'<path d="M19 5 9 12l10 7V5ZM5 5v14"/>',
  log:'<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  bin:'<path d="M3 6h18M9 6V3h6v3m-10 0 1 14q0 1 2 1h8q2 0 2-1l1-14m-9 4v7m4-7v7"/>',
  packet:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.15"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  list:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18m-18 5h18M10 10v10"/>',
  power:'<path d="M12 2v10m-5.5-7a9 9 0 1 0 11 0"/>',
  layers:'<path d="m2 7 10-5 10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  spark:'<path d="M9 3c1.1 6.7 2 8 8 9-6 1-6.9 2.3-8 9-1-6.7-2-8-8-9 6-1 7-2.3 8-9Zm10-1v6m-3-3h6"/>',
  light:'<path d="M9 17c0-3-4-4-4-8a7 7 0 0 1 14 0c0 4-4 5-4 8ZM10 21h4"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1 0 2-1 3-2m6-8c1-1 2-2 3-2h3m-3-3 3 3-3 3"/>'
}
export const icon=(key,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg>`
const gradient=(id,colors,h=false)=>`<linearGradient id="${id}" x2="${h?1:0}" y2="${h?0:1}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`
export const defs=`<svg class="symbols" width="0" height="0" aria-hidden="true"><defs>
${gradient('screen',['75d6ff','438bfc','2e56d9'])}
${gradient('frame',['435876','192946'])}
${gradient('metal',['8196b4','d0ddec','91a5c0'])}
${gradient('cylinder',['143e99','2373f2','2658dd','143aa0'],true)}
${gradient('routerTop',['74c5ff','3685fd','2463ee'])}
${gradient('swTop',['87e7fb','43c5ed','259cd5'])}
${gradient('swFront',['147bac','105288'])}
${gradient('serverFace',['6e88ac','42597d'])}
<symbol id="pc" viewBox="0 0 88 76">
<path d="M34 51h20l2 11 9 4v2q-18 4-42 0v-2l9-4Z" fill="url(#metal)" stroke="#526986" stroke-width="1.3"/>
<path d="M23 66q20 2 42 0" fill="none" stroke="#f0f7ff" stroke-width="1.7"/>
<rect x="5" y="6" width="78" height="51" rx="5" fill="url(#frame)" stroke="#172a47" stroke-width="1.5"/>
<path d="M8 8h72" stroke="#6a81a3" stroke-width="1.5"/>
<rect x="9" y="10" width="70" height="41" rx="1.8" fill="url(#screen)"/>
<path d="M9 49c16-7 32-4 41-14S69 17 79 17v34H9Z" fill="#1557db" opacity=".32"/>
<path d="M9 10h43L23 51H9Z" fill="#c6f2ff" opacity=".13"/>
<path d="M10 11h68" stroke="#bef4ff" opacity=".9"/>
<circle cx="74" cy="54" r="1.2" fill="#5fffd9"/></symbol>
<symbol id="switch" viewBox="0 0 88 76">
<path d="M3 35 16 15h56l13 20v20H3Z" fill="url(#swTop)" stroke="#126293" stroke-width="1.4" stroke-linejoin="round"/>
<rect x="3" y="35" width="82" height="21" rx="2.5" fill="url(#swFront)" stroke="#0b477b" stroke-width="1.5"/>
<path d="M5 36h78" stroke="#6bf6ff"/>
<path d="M25 23h35m-6-3 6 3-6 3M62 29H25l6-3m-6 3 6 3" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
${Array.from({length:8},(_,i)=>`<rect x="${8+i*8}" y="42" width="6.3" height="7.5" fill="#07294e" stroke="#6ab5d2" stroke-width=".7"/><path d="M${10+i*8} 47h2.4" stroke="#ffdb87" stroke-width="1.4"/>`).join('')}
<circle cx="77" cy="43" r="1.8" fill="#7dff95"/><circle cx="77" cy="49" r="1.8" fill="#70e1ff"/></symbol>
<symbol id="router" viewBox="0 0 88 76">
<path d="M5 25a39 16 0 0 1 78 0v24a39 16 0 0 1-78 0Z" fill="url(#cylinder)" stroke="#183e99" stroke-width="1.4"/>
<ellipse cx="44" cy="25" rx="39" ry="16.5" fill="url(#routerTop)" stroke="#194fb4" stroke-width="1.5"/>
<path d="M6 26a38 16 0 0 0 76 0" stroke="#9ddcff" stroke-width="2" fill="none"/>
<g stroke="white" stroke-width="3.3" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M20 25h16l-5-3m5 3-5 3M68 25H52l5-3m-5 3 5 3M44 22v-7l-6 3m6-3 6 3M44 28v7l-6-3m6 3 6-3"/></g>
<path d="M18 48l3 1m3 1 3 .8m3 .8 3 .5" stroke="#7effe1" stroke-width="2.6"/></symbol>
<symbol id="server" viewBox="0 0 88 76">
<path d="M15 13 30 3h43v57L59 72H15Z" fill="#334968" stroke="#233652" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M15 13 30 3h43L59 13Z" fill="#91a7c5"/><path d="M59 13 73 3v57L59 72Z" fill="#415878"/>
${[14,33,52].map(y=>`<rect x="15" y="${y}" width="44" height="18" rx="2" fill="url(#serverFace)" stroke="#172d4c" stroke-width="1.4"/><rect x="20" y="${y+5}" width="25" height="7" rx="1.5" fill="#1c314d"/><path d="M23 ${y+7}h18" stroke="#839fbb"/><circle cx="51" cy="${y+9}" r="2.4" fill="#5affb6"/>`).join('')}
</symbol></defs></svg>`
export const art=id=>`<svg class="equipment" viewBox="0 0 88 76" aria-hidden="true"><use href="#${id==='r'||id==='r1'||id==='r2'?'router':id.startsWith('s')?'switch':id==='d'?'server':'pc'}"/></svg>`


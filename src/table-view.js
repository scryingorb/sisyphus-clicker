import { mountain, format, idleIncome, quote, WORKERS, UPGRADES, DIVINE, workerUnlocked, manualPower, production, workerPower, workforceMultiplier, TIER_UPGRADES } from './progression.js'
import { clickSpinEnergy, SYMBOLS, classifyRoll } from './casino.js'
import { PRIZES, TARGETS } from './tyche.js'
import { RELICS, relicAvailable } from './relics.js'

export const faces = [5,6,4,11,7,8,10,9]
export const artIndex = name => faces[SYMBOLS.indexOf(name)] ?? 5
export const opening = ['lightning','laurel','coin','hourglass','trident']
export const compact = n => n < 10000 ? Math.floor(n).toLocaleString('en-US') : format(n)
export const value = n => Math.abs(n)>=1000 || (n!==0&&Math.abs(n)<.01) ? format(n) : n.toLocaleString('en-US',{maximumFractionDigits:Math.abs(n)<1?2:1})
const coins = n => n<100 ? value(n) : compact(n)
export const size = mobile => mobile ? [402,940] : [1440,884]

// Scalable cabinet built in independent layers. Static brasswork and reel art
// stay mounted while only changing counters and controls are repainted.
export function tableView(s,ui,m=false){
const [W,H]=size(m), {tab=0,qty=0,deck=false,training=false}=ui
const level=mountain(s), busy=!!(s.spinBatch||ui.spinning), frozen=s.isResetting
const result=ui.result, output={},slot=(id,x,y,draw)=>{
 section=id;count=0
 output[id]=g(x,y,draw())
}

const gold='#ffcf77',light='#fff4dc',white='#f9f6ff',lav='#c3a4ff',muteInk='#b9b6d1',dim='#9995b6',green='#76e3c0',edge='#3b3754',base='#100f1e',dark='#161328'
let count=0, section=''
const escapeText=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const rect=(x,y,w,h,r=0,fill='none',stroke='none',lw=1,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${lw}" ${attrs}/>`
const path=(d,stroke,sw=1,fill='none',attr='')=>`<path d="${d}" stroke="${stroke}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${sw}" fill="${fill}" ${attr}/>`
const g=(x,y,stuff,extra='')=>`<g transform="translate(${x} ${y})" ${extra}>${stuff}</g>`
const opa=(stuff,o)=>`<g opacity="${o}">${stuff}</g>`
const clip=(x,y,w,h,r,what)=>{let id='c'+section+count++;return `<clipPath id="${id}">${rect(x,y,w,h,r,'white')}</clipPath><g clip-path="url(#${id})">${what}</g>`}
const line=(x,y,a,b,color=edge,lw=1)=>path(`M${x} ${y}L${a} ${b}`,color,lw)
const circ=(x,y,r,c,st='none',lw=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${st}" stroke-width="${lw}"/>`
const tx=(x,y,str,size=16,weight=500,c=white,anchor='start',tracking=0,serif=false)=>`<text x="${x}" y="${y}" fill="${c}" font-family="${serif?'Georgia, Times New Roman, serif':'Segoe UI, Arial, sans-serif'}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" letter-spacing="${tracking}">${escapeText(str)}</text>`
const cap=(x,y,t,sz=12,c=muteInk,a='start',tracking=1.7)=>tx(x,y,t,sz,700,c,a,tracking)
const title=(x,y,t,sz=25,c=light,a='start')=>tx(x,y,t,sz,700,c,a,-.4,true)
const action=(key,label,body,cls='')=>`<g id="${key}" data-action="${key}" aria-label="${escapeText(label)}" role="button" aria-disabled="${cls==='off'}" tabindex="${cls==='off'?-1:0}" class="${cls}">${body}</g>`
const grad=(name,colors,hor=false)=>`<linearGradient id="${name}" x2="${hor?'100%':'0%'}" y2="${hor?'0%':'100%'}">${colors.map(([at,c,alpha])=>`<stop offset="${at}%" stop-color="${c}" stop-opacity="${alpha??1}"/>`).join('')}</linearGradient>`
const radial=(id,c,o)=>`<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${o}"/><stop offset="100%" stop-color="${c}" stop-opacity="0"/></radialGradient>`
const def=`
${grad('brass',[[0,'#fff7ab'],[15,'#eca044'],[36,'#753325'],[68,'#a24a25'],[92,'#ffbb55'],[100,'#9f4b24']])}
${grad('wine',[[0,'#642542'],[45,'#351634'],[100,'#22142f']])}
${grad('sunset',[[0,'#181329'],[30,'#1a1329'],[55,'#251530',.1],[100,'#21122a',0]],true)}
${grad('sides',[[0,'#0c0b19'],[55,'#19142b'],[100,'#0f0c1a']])}
${grad('slotGlass',[[0,'#070513',.88],[29,'#19112d',0],[72,'#19112d',0],[100,'#060613',.9]])}
${grad('velvet',[[0,'#281c42'],[50,'#3c2559'],[100,'#231831']])}
${radial('ruby','#e73874',.55)}
${grad('top',[[0,'#100c29',.5],[40,'#19112d',.28],[100,'#19122b',0]])}
${grad('sky',[[0,'#20193c'],[35,'#20193c'],[60,'#20193c',.5],[100,'#20193c',0]])}
${radial('shade','#110b22',.66)}
${grad('bot',[[0,'#100d21',0],[31,'#120d24',.62],[68,'#110e21',.96],[100,'#110e21']])}
${grad('bottomM',[[0,'#120e24',0],[52,'#120e24',.75],[99,'#120e24']])}
${grad('bar',[[0,'#e88b36'],[55,'#ffc462'],[100,'#fff4c1']],true)}
${grad('gold',[[0,'#fff2a7'],[9,'#ffdd78'],[69,'#ffb43f'],[100,'#ff9d2e']])}
${grad('violet',[[0,'#c29aff'],[10,'#ae7bff'],[65,'#864cee'],[100,'#7840d4']])}
${grad('violetBar',[[0,'#7a49db'],[72,'#ac79ff'],[100,'#ecbaff']],true)}
${grad('sidebar',[[0,'#231f39'],[14,'#1e1b31'],[100,'#1a182c']])}
${grad('card',[[0,'#26213d'],[100,'#1c1a30']])}
${grad('active',[[0,'#ffbc52',0],[100,'#ffbc52',.13]])}
${grad('slotcase',[[0,'#2c2149'],[100,'#1c182f']])}
${grad('tyche',[[0,'#322056'],[59,'#251c41'],[100,'#211935']],true)}
${grad('currency',[[0,'#49342d'],[100,'#3a2827']])}
${grad('charge',[[0,'#f06444'],[100,'#ffb06c']],true)}
${grad('lock',[[0,'#211e34'],[100,'#1c192e']])}
${grad('shine',[[0,'#ffcf78',0],[50,'#ffcf78'],[100,'#ffcf78',0]],true)}
${radial('aura','#ffae4b',.32)}${radial('purple','#a45aff',.5)}${radial('flare','#ffdf7e',.6)}
`
const paint=id=>`url(#${id})`
const star=(x,y,r,c=gold)=>path(`M${x} ${y-r}q${r*.12} ${r*.88} ${r*.87} ${r}q-${r*.75} ${r*.12} -${r*.87} ${r}q-${r*.12} -${r*.88} -${r*.87} -${r}q${r*.75} -${r*.12} ${r*.87} -${r}Z`,'none',0,c)
const diamond=(x,y,size,color=gold,b='none')=>path(`M${x} ${y-size}l${size} ${size} -${size} ${size} -${size} -${size}Z`,b,1.4,color)
const glow=(x,y,rx,ry,id)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${paint(id)}"/>`
const icon=(id,x,y,size=20,c=white,sw=1.85)=>{
const icons={
 mountains:'M1.5 19 9 5l4.5 8.4L17 7l6 12H1.5ZM6.5 10l2.3 1.8 2.4-2.4M13.5 13.4 16.7 19',
 speed:'M3 16 10 9l4 4 8-9m-7.5 0H22v7.5M3 21h18',
 up:'M5 12 12 5l7 7M5 20l7-7 7 7',
 push:'M4.5 4.5h9.4V14M13.9 4.5 3 15.4m8.5-4.8H20V19m0-8.4L9.6 21',
 hand:'M7.2 12V6a1.6 1.6 0 0 1 3.2 0v5-8a1.65 1.65 0 0 1 3.3 0v8-6a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v7C20 23 10 24.5 6.5 19L2 12.7c-.7-1.8 1.4-3 2.8-1.7L7.2 14Z',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',
 speaker:'M3 9h4l5-4v14l-5-4H3ZM16 8a5.8 5.8 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
 muted:'M3 9h4l5-4v14l-5-4H3ZM16.5 9.5l5 5m0-5-5 5',
 pause:'M8 5v14M16 5v14',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 cross:'M6 6l12 12M18 6 6 18',
 cog:'M10 3l.5-1h3l1 2.4 2.2.9 2.5-.9 2 2.5-1.1 2.2.7 2.2 2 1-.5 3.2-2.4.6-1.4 1.9.3 2.4-3 1.5-1.8-1.7-2.4.1-1.7 1.9-3-1.3.1-2.6-1.4-1.6-2.6-.4-.7-3.1 2-1.5.4-2.3L3.1 7l2.1-2.5 2.4.8 2-1Z M15.9 12a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0Z',
 users:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 21v-1.5a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5V21M17.2 4.7a3.7 3.7 0 0 1 .2 6.7M19.5 15a5 5 0 0 1 2.8 4.5V21',
 upgrade:'M5 20h14M5 15l7-6 7 6M5 9l7-6 7 6',
 album:'M12 6c-3-2-5-3-10-2v15c5-1 7 0 10 2 3-2 5-3 10-2V4c-5-1-7 0-10 2Zm0 0v15',
 temple:'M2 9h20L12 3ZM5 12v6m4.6-6v6m4.8-6v6M19 12v6M2 21h20',
 slot:'M2 6h18v13H2ZM8 7v11m6-11v11m6-4h2V7M5 11.5v2m6-2v2m6-2v2M8 3h6',
 spin:'M3 10a9.1 9.1 0 0 1 15.4-4.3L21 8M21 3v5h-5M21 14a9 9 0 0 1-15.4 4.2L3 16M3 21v-5h5',
 crown:'M4.3 16 2 6.5l6 4L12 4l4 6.5 6-4-2.3 9.5ZM5 20h14',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5.5M12 7.4v.2',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14.5v2',
 roll:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3ZM7.7 7.7V8M16.3 7.7V8M12 12v.3M7.7 16v.3M16.3 16v.3',
 check:'M4 12l5 5L20 6',
 chevron:'M9 5l7 7-7 7',
 fast:'M3 5l8 7-8 7m10-14 8 7-8 7',
 flame:'M12 22c-8-.1-12-8-5-15 0 3 .4 4 2 5-1-4 1-5 4-10 1 4 7 7 7 12 0 4-3 8-8 8Z',
 saved:'M6 18H5a4 4 0 1 1 .5-8A6.8 6.8 0 0 1 19 9a4.6 4.6 0 0 1 0 9h-1M8 16l3 3 5-6',
}
return `<g transform="translate(${x-size/2} ${y-size/2}) scale(${size/24})">${path(icons[id],c,sw)}</g>`}
const sprite=(n,x,y,z,mode='')=>{
const raw=`<svg x="${x-z/2}" y="${y-z/2}" width="${z}" height="${z}" overflow="hidden" viewBox="${n%4*313.5} ${Math.floor(n/4)*313.5} 313.5 313.5"><use xlink:href="#sprites"/></svg>`
let mask=''
if(mode==='coin')mask=circ(x,y+z*.007,z*.396,'white')
if(mode==='gem'||mode==='die'||mode==='flame'||mode==='bolt'){
const pts={gem:[[.095,.37],[.22,.18],[.48,.165],[.755,.17],[.9,.37],[.51,.837]],die:[[.14,.31],[.515,.08],[.835,.311],[.837,.66],[.515,.87],[.15,.67]],flame:[[.099,.661],[.15,.41],[.23,.31],[.22,.439],[.31,.34],[.31,.29],[.48,.21],[.6,.11],[.56,.044],[.7,.09],[.72,.18],[.7,.28],[.65,.365],[.78,.31],[.903,.583],[.842,.735],[.723,.875],[.6,.89],[.322,.875],[.187,.776]],bolt:[[.177,.558],[.462,.564],[.203,.945],[.817,.354],[.506,.385],[.804,.086],[.437,.15]]}
mask=`<polygon points="${pts[mode].map(([a,b])=>`${x+(a-.5)*z},${y+(b-.5)*z}`).join(' ')}"/>`
}
if(!mask)return raw
let id='s'+section+count++;return `<clipPath id="${id}">${mask}</clipPath><g clip-path="url(#${id})">${raw}</g>`
}
const crest=(x,y,d)=>{
let leaf=path('M-34 -27Q-57 25 4 42','#ffbd5b',2.8)
for(let i=0;i<7;i++)leaf+=`<g transform="translate(${[-35,-37,-36,-31,-24,-15,-5][i]} ${[-18,-5,7,18,27,34,39][i]}) rotate(${[17,-5,-19,-35,-48,-62,-73][i]})">${path('M0 0Q-10 -7 -8 -18Q0 -13 0 0M1 0Q0 -11 10 -15Q10 -6 1 0','none',0,gold)}</g>`
return `<g transform="translate(${x} ${y}) scale(${d/100})">${leaf}<g transform="scale(-1 1)">${leaf}</g>${path('M-28 16 -5-20 8 1 16-11 30 16Z','none',0,gold)}${path('M-17 10 -5-11 -9 2 -3 0 -9 11Z M7 13 16-4 14 5 17 4 12 13Z','none',0,base)}${star(2,-32,10,light)}</g>`
}
const spinsIcon=(x,y,z)=>circ(x,y,z/2,'#48327a','#9468db',1.7)+circ(x,y,z/2-3,'#56338d','#b887ff',.8)+icon('spin',x,y,z*.66,'#eed1ff',2.8)

const box=(w,h,color='sidebar',rim=edge,r=19)=>rect(0,4,w,h,r,'#0c0a17')+rect(0,0,w,h,r,paint(color),rim,1.3)
const meter=(x,y,w,v,style='bar',h=7,bg='#0e0b20')=>rect(x,y,w,h,h/2,bg,'#514360',.8)+rect(x,y,w*v,h,h/2,paint(style))
const button=(x,y,w,h,type,body,r=12)=>{
const scheme={gold:['#9a481d','#ffeb95'],violet:['#4c288c','#c9a2ff'],dark:['#141125','#554b70'],soft:['#211331','#9a6adde']}[type]
const fill=type==='dark'?'#302947':type==='soft'?'#422767':paint(type)
return g(x,y,rect(0,4,w,h,r,scheme[0])+rect(0,0,w,h,r,fill,scheme[1],1.5)+((type==='gold'||type==='violet')?rect(5,4,w-10,h-8,r-3,'none',type==='gold'?'#ffecac':'#e4c5ff',1,'opacity=".4"'):'')+body)
}


const tabs=['Workers','Upgrades','Relics','Gods'],tabIcons=['users','upgrade','album','temple']
const track=(x,y,w,pct,h=7,id='bar')=>meter(x,y,w,Math.min(1,Math.max(0,pct)),id,h)
const tool=(k,a,id,x,y,sz=43)=>action(k,a,rect(x-sz/2,y-sz/2,sz,sz,12,'#261e37','#433652')+icon(id,x,y,sz*.52,'#e7dff4',id==='pause'?3.5:1.9))
const profile=()=> {
let html=rect(0,0,W,m?58:72,0,'#181426')+line(0,m?57:71,W,m?57:71,'#48354b')
if(m){
html+=action('stats','Statistics',crest(27,29,38)+rect(0,0,56,56,4,'transparent'))
html+=sprite(4,75,29,31,'coin')+tx(95,35,coins(ui.wallet),16,700,light)
html+=spinsIcon(183,29,24)+tx(201,35,compact(ui.stock),16,700,white)
html+=tool('pause','Pause','pause',320,29,39)+tool('settings','Settings','cog',371,29,39)
}else{
html+=action('stats','Records and wardrobe',crest(54,35,55)+tx(91,36,'SISYPHUS',25,700,light,'start',2.7,true)+cap(94,56,'CASINO CLICKER',11,gold,'start',2.8))
html+=sprite(4,452,35,47,'coin')+star(439,22,5,white)+cap(485,28,'OBOLS',11)+tx(484,53,coins(ui.wallet),23,700,light)+tx(607,51,'+'+value(idleIncome(s))+'/s',14,600,green)
html+=line(707,19,707,52,edge)+spinsIcon(749,35,34)+cap(781,28,'SPINS',11)+tx(781,53,compact(ui.stock),23,700,white)
html+=line(891,19,891,52,edge)+sprite(12,933,35,48,'gem')+star(921,22,5,white)+cap(967,28,'FAVOR',11)+tx(967,53,compact(s.favor),23,700,white)
for(const [i,[k,label,id]] of [['records','Statistics','album'],['mute','Toggle sound',ui.muted?'muted':'speaker'],['pause','Pause','pause'],['settings','Settings','cog'],['fullscreen','Full screen','full']].entries())html+=tool(k,label,id,1178+54*i,36)
}
return html
}
const left=m?10:23,top=m?68:90,wide=m?382:951,high=m?235:368
const vista=()=>{
let w=wide,h=high
let layer=rect(0,0,w,h,0,'#181329')+`<use xlink:href="#scene" transform="translate(${m?-14:220} ${m?-8:-46}) scale(${m?.23:.425})"/>`
if(m)layer+=rect(0,0,w,63,0,paint('top'))
else layer+=rect(0,0,w,h,0,paint('sunset'))
return clip(0,0,w,h,16,layer)+rect(0,0,w,h,16,'none','#67415f',1.3)
}
const climb=()=>{
const percent=Math.max(0,Math.min(100,ui.height))
let name=level.name, c=m?rect(0,0,wide,59,14,paint('top'))+rect(0,high-42,wide,42,14,paint('bot')):rect(0,0,wide,high,16,paint('sunset'))
if(m){
c+=cap(15,22,'MT. '+(s.runSummits+1),10.5,gold)+tx(15,44,name,17,700,light,'start',0,true)
c+=track(15,high-25,302,percent/100,6)+star(15+302*percent/100,high-22,7,light)+tx(368,high-17,Math.floor(percent)+'%',14,700,gold,'end')
c+=action('trail','Change live mountain framing',rect(324,8,48,35,9,'#20162e','#705871')+icon('mountains',348,25,21,gold))
c+=cap(15,high-36,'TAP SLOPE TO PUSH',9.5,light,'start',1.2)
}else{
c+=icon('mountains',40,36,22,gold)+cap(61,41,'MOUNTAIN '+(s.runSummits+1),13,gold)
c+=title(27,82,name,name.length>19?28:32,light)
c+=track(29,106,313,percent/100,7)+star(29+313*percent/100,109.5,8,light)
for(let i=1;i<4;i++)c+=diamond(29+313*i/4,109.5,4.5,percent>=i*25?light:'#67576f','#3a2439')
c+=tx(29,139,value(level.length*percent/100)+' / '+value(level.length)+' m',15,600,white)+tx(342,139,Math.floor(percent)+'%',16,700,gold,'end')
c+=action('trail','Change live mountain framing',rect(28,164,146,41,11,'#31263f','#625173')+icon('mountains',50,184,19,gold)+tx(69,190,ui.closeFraming?'Wide view':'Closer view',15,650,white)+icon('chevron',155,185,14,muteInk))
c+=cap(29,245,'THE ETERNAL ASCENT',12,gold)+tx(29,271,'Click the slope or hold SPACE.',16,600,light)+tx(29,294,'Every push and spin moves the boulder.',14,500,muteInk)
c+=line(29,321,336,321,edge)+cap(29,345,'LIVE MOUNTAIN / WORKFORCE',11,green,'start',1.6)
}
let buff=frozen?'Summit reached!':s.goldenBoost>0?'Golden · '+Math.ceil(s.goldenBoost)+'s':s.boost>0?'Defiance · '+Math.ceil(s.boost)+'s':s.reelRemaining>0?({earn:'Earnings',worker:'Crew',click:'Push'}[s.reelEffect]||'Bonus')+' ×'+value(s.reelStrength)+' · '+Math.ceil(s.reelRemaining)+'s':''
if(buff)c+=g(m?215:731,m?107:23,rect(0,0,m?153:196,34,10,'#331932','#cb8656')+tx(m?76:98,22,buff,m?13:15,700,gold,'middle'))
return c+action('slope','Push on the mountain',rect(m?0:350,m?51:0,m?382:600,m?high-87:high,0,'transparent'))
}
const rw=m?65:165,rh=m?105:126,gap=m?5:10,rx=m?18.5:43,ry=m?54:70,center=wide/2
const cabinet=()=>{
const w=wide,h=m?330:392,rad=m?17:27
let a=rect(0,6,w,h,rad,'#060512')+rect(0,0,w,h,rad,paint('wine'),paint('brass'),m?2:3)
a+=rect(5,5,w-10,h-10,rad-4,'none','#9e5564',1.2)+rect(9,9,w-18,h-18,rad-6,'none','#452035',1.3)
a+=glow(center,m?29:47,center-5,m?30:53,'ruby')
const heading=m?31:42,centerText='OLYMPUS'
a+=tx(center,heading+(m?6:10),centerText,m?21:34,700,'#59202a','middle',m?3:5,true)
a+=tx(center,heading+(m?4:7),centerText,m?21:34,700,'#ffdf97','middle',m?3:5,true)
for(const sign of [-1,1]){
 const x=center+sign*(m?87:145)
 a+=star(x,heading-2,m?7:12,'#ffe695')
 for(let i=0;i<3;i++)a+=line(x+sign*(m?10:18),heading-8+i*5,x+sign*((m?31:65)-i*(m?5:11)),heading-8+i*5,'#e89560',m?1.6:2.5)
}
if(!m)a+=action('paytable','Pay table and odds',rect(26,19,142,38,10,'#3f1d33','#a76159')+icon('info',48,38,18,'#f7cdab')+tx(68,43,'Pay table',15,650,'#fff0df'))
else a+=action('paytable','Pay table and odds',rect(2,4,48,47,0,'transparent')+icon('info',27,29,19,light))
const r=rx-10,ww=w-2*r
a+=rect(r,ry-8,ww,rh+16,m?13:19,'#281125',paint('brass'),m?2.5:5)
a+=rect(r+3,ry-5,ww-6,rh+10,m?11:16,'#130b20','#ffbd6a',1.3)
for(let i=0;i<5;i++)a+=rect(rx+(rw+gap)*i,ry,rw,rh,m?7:11,'#17112a','#886389',1)
if(!m)for(let j=0;j<8;j++){
 for(let x of [17,w-17]){
 const y=ry+4+j*(rh-8)/7
 a+=glow(x,y,14,14,'flare')+circ(x,y,5.2,'#eb853f','#722734')+circ(x,y-.7,3.5,'#fff9ba')
 }}
for(let i=0;i<2;i++){
 const x=i?w-r+1:r-1,y=ry+rh/2,f=i?-1:1
 a+=path(`M${x} ${y-8}l${f*10} 8 -${f*10} 8Z`,'#9b462d',1,'#ffdc78')
}
if(!m)a+=line(31,271,w-31,271,'#623050')
return a}
const reels=()=>{
const syms=ui.symbols?.length===5?ui.symbols:opening
const match=(ui.symbols?.length===5&&!busy)?classifyRoll(syms).matched:[]
let z=''
for(let i=0;i<5;i++){
 const x=rx+(rw+gap)*i,y=ry,cx=x+rw/2,cy=y+rh/2
 const size=m?63:112,step=m?69:118
 const win=match.includes(syms[i])
 let reel=sprite(artIndex(syms[i]),cx,cy,size)
 for(const k of [-1,1])reel+=sprite(faces[(i*3+4+k+Math.floor(s.activeSpins%8))%8],cx,cy+step*k,size)
 if(busy)reel=`<g id="strip${i}">${reel}</g><use xlink:href="#strip${i}" y="${step*3}"/><use xlink:href="#strip${i}" y="${-step*3}"/>`
 z+=clip(x,y,rw,rh,m?6:11,`<g id="wheel${i}">${reel}</g>`)+rect(x,y,rw,rh,m?6:11,paint('slotGlass'),win?'#ffcc59':'#543858',win?3:1.1)
 if(win)z+=star(x+6,y+6,m?6:11,light)+star(x+rw-5,y+rh-4,m?5:8,gold)
}
return z}


const payout=()=>{
let p=''
let caption=busy?'Spinning…':result?.caption,detail=busy?s.spinBatch?'Finishing after the summit':'Tap Stop to reveal':result?.detail
if(!caption){
 caption=ui.stock?'Match symbols anywhere for a bonus':'Push the boulder to earn spins'
 detail=ui.stock?'Every spin pays Obols and moves the boulder.':'Hold Push or press Space.'
}
if(m){
 p+=tx(center,191,caption,caption.length>32?13:15,700,light,'middle')+tx(center,210,detail,detail.length>40?11:12.5,550,muteInk,'middle')
 p+=action('jackpot','Jackpot and odds',icon('crown',329,29,16,gold)+tx(366,34,ui.jackpot+'%',12,700,gold,'end'))
}else{
 p+=icon('crown',741,37,24,gold)+cap(761,42,'JACKPOT',12,gold,'start',1.3)+tx(916,42,ui.jackpot+' / 100',14,650,light,'end')+track(731,52,185,ui.jackpot/100,5)
 p+=tx(center,232,caption,caption.length>38?19:22,700,gold,'middle')+tx(center,257,detail,16,500,'#ecd6e4','middle')
 for(const x of [130,wide-130])p+=rect(x-92,241,184,1,0,paint('shine'))+diamond(x,241,5,gold)
}
return p}
const controls=()=>{
const y=m?222:281,w=wide,bank=s.streakBank||0
const sw=m?153:339,sh=m?56:66,smallW=m?93:237,smallH=m?49:56,pad=m?12:35
const sx=center-sw/2,py=y+(sh-smallH)/2
const stock=ui.stock,canSpin=stock>0&&!frozen,charge=!busy&&!canSpin&&!frozen
const label=busy?'STOP':frozen?'SUMMIT':charge?'PUSH':'SPIN'
const stat=busy?'Reveal now':frozen?'Returning…':charge?bank?'Collect bonus':'Hold to charge':compact(stock)+' spin'+(stock===1?'':'s')+' left'
let z=glow(center,y+sh/2,sw*.8,sh*.84,'aura')
z+=action('spin-ready',label+' · '+stat,button(sx,y,sw,sh,'gold',
 icon(charge?'up':busy?'pause':frozen?'mountains':'spin',sw/2-(m?39:70),sh*.39,m?20:31,'#54210e',2.8)+
 cap(sw/2+(m?13:21),sh*.39+(m?8:12),label,frozen?(m?15:23):(m?22:34),'#47200e','middle',m?1:2)+
 tx(sw/2,sh*.81,stat,m?11:15,650,'#68310b','middle'),m?14:20)+star(sx+18,y+1,9,light)+star(sx+sw-8,y+sh-6,7,light),frozen&&!busy?'off':'primary')
if(charge) {
 const need=bank?'Bonus ready':Math.ceil((100-s.spinEnergy)/clickSpinEnergy(s))+(100-s.spinEnergy<=clickSpinEnergy(s)?' push':' pushes')
 z+=tx(pad+smallW/2,py+smallH/2-1,need,m?12:18,700,light,'middle')+tx(pad+smallW/2,py+smallH/2+(m?14:21),bank?'Push to claim':'to next spin',m?11:14,500,muteInk,'middle')
}else z+=action('push','Push · hold for spin energy',button(pad,py,smallW,smallH,'violet',icon('up',smallW/2-(m?25:49),smallH/2,m?15:22,white,2.7)+cap(smallW/2+(m?9:15),smallH/2+(m?5:7),'PUSH',m?14:21,white,'middle',1)),frozen?'off':'')
const n=Math.min(10,stock)
if(n<2&&!busy)z+=action('help','How to play',button(w-pad-smallW,py,smallW,smallH,'dark',tx(smallW/2,smallH/2+(m?5:6),m?'Guide':'How to play',m?14:17,600,lav,'middle')))
else z+=action('rapid','Rapid · use '+n+' spins',button(w-pad-smallW,py,smallW,smallH,'dark',icon('fast',smallW/2-(m?29:49),smallH/2,m?15:21,lav,2.6)+tx(smallW/2+(m?9:15),smallH/2+(m?5:7),(m?'×':'Rapid ×')+n,m?15:18,650,'#efdcff','middle')),!canSpin||busy||n<2?'off':'')
const lineY=m?304:367
z+=sprite(5,m?22:45,lineY,m?19:26,'bolt')
if(m)z+=track(38,lineY-3,80,s.spinEnergy/100,6,'violetBar')+tx(125,lineY+5,Math.floor(s.spinEnergy)+'%',12,600,lav)
else z+=tx(65,lineY+5,'Spin energy',15,600,'#d8c9ed')+track(161,lineY-4,168,s.spinEnergy/100,8,'violetBar')+tx(339,lineY+5,Math.floor(s.spinEnergy)+' / 100',14,650,lav)+tx(452,lineY+5,'Hold Push or Space',14,500,'#c4b5ce')
const start=m?184:661
const message=bank?'Push for +'+compact(bank)+(m?'':' spin'+(bank===1?'':'s')):ui.streak===2?'1 match left':'Match streak'
z+=action('rules','How to play',tx(start,lineY+5,message,m?12.5:15,650,bank?gold:'#edd9c9')+
 [0,1,2].map(i=>diamond(w-(m?76:125)+i*(m?19:26),lineY,m?5.5:7,i<ui.streak||bank?gold:'#442340',i<ui.streak||bank?light:'#ac777e')).join('')+
 icon('info',w-(m?17:39),lineY,m?15:18,muteInk)+rect(start-4,lineY-16,w-start,34,3,'transparent'))
return z}
const tyche=()=>{
const w=m?382:423,h=m?204:208
let a=rect(0,0,w,h,17,paint('tyche'),'#644985',1.25)
const stage=s.dieStage,prize=PRIZES[stage],amount=s.dice
const titleX=m?108:124
a+=glow(65,63,68,62,'purple')+sprite(13,m?53:60,62,m?91:108,'die')+star(34,30,7,light)+star(m?87:100,84,7,gold)+star(67,18,5,white)
a+=title(titleX,39,'Tyche’s Die',m?22:24,white)
a+=action('odds','Dice odds',icon('info',w-27,30,18,lav)+rect(w-49,8,44,44,0,'transparent'))
if(amount){
a+=tx(titleX,67,`Roll ${TARGETS[stage]}+ to win ${PRIZES[stage+1]} spins`,m?15:17,650,light)
a+=tx(titleX,91,ui.dieNote||`${amount} ${amount===1?'die':'dice'} left  ·  Banked spins are safe`,14,500,muteInk)
a+=tx(22,118,`Chance  ${7-TARGETS[stage]} in 6`,13.5,600,lav)+tx(w-22,118,`${prize} spin${prize===1?'':'s'} at risk`,13.5,600,gold,'end')
const b=(w-56)/2
for(const [i,name] of ['Bank '+prize+' spin'+(prize===1?'':'s'),'Roll for '+PRIZES[stage+1]].entries())a+=action(i?'die-roll':'die-bank',name,button(20+i*(b+16),132,b,49,i?'violet':'dark',tx(b/2,31,name,16,650,white,'middle')),frozen?'off':'')
}else{
const cooldown=Math.ceil(s.defianceCooldown)
a+=tx(titleX,68,ui.dieNote||'Bank a spin or risk it for 12.',m?14.5:16,600,light)
a+=tx(titleX,93,cooldown?'Your next die charges after rest.':'Every Defiance grants a die.',14,500,muteInk)
a+=line(21,113,w-21,113,'#56406a')+sprite(8,30,141,25,'flame')+tx(51,147,'Defiance',16,650,white)
a+=tx(w-21,147,cooldown?`${cooldown}s cooldown`:`${12-s.defiance} pushes left`,15,650,'#ffbc8e','end')
for(let i=0;i<12;i++)a+=rect(22+(w-40)*i/12,164,(w-40)/12-4,11,3,(cooldown?i<(60-cooldown)/5:i<s.defiance)?'#ff9862':'#584269')
a+=action('defiance','Defiance details',rect(8,115,w-16,77,0,'transparent'))
}
return a}
const tabBar=(mob=false)=>{
const names=mob?['Casino',...tabs]:tabs,icons=mob?['slot',...tabIcons]:tabIcons
const w=mob?402:423,tw=w/names.length,h=mob?66:77
let z=mob?rect(0,0,402,66,0,'#18162a')+line(0,0,402,0,edge):line(0,h,423,h,'#413856')
names.forEach((label,i)=>{
const cx=tw*(i+.5),on=mob?i===(deck?tab+1:0):tab===i,cl=on?gold:muteInk
let item=rect(cx-tw/2+1,3,tw-2,h-4,3,on?paint('active'):'transparent')
item+=icon(icons[i],cx,mob?21:26,mob?21:23,cl,on?2.1:1.85)+tx(cx,mob?49:57,label,mob?12:14,on?700:550,cl,'middle')
if(on)item+=rect(cx-tw*.39,mob?0:h-2,tw*.78,3,1.5,gold)
z+=action(mob&&!i?'home':'tab'+(mob?i-1:i),label,item)
})
return z}


const shop=()=>{
const w=m?382:423,h=545
const kind=tab===0?'worker':tab===1?training?'tier':'upgrade':tab===2?'relic':'divine'
const items=kind==='tier'?TIER_UPGRADES:kind==='upgrade'?[...UPGRADES,{name:'Worker training'}]:[WORKERS,null,RELICS,DIVINE][tab]
const art=kind==='tier'?[0,1,2,3]:[[0,1,2,3],[15,14,0,2],[15,4,5,7],[15,6,4,8]][tab]
const titleY=m?44:122,qtyX=w-183
let panel=rect(0,0,w,h,17,paint('sidebar'),edge,1.35)+(m?'':tabBar())
panel+=title(19,titleY,training?'Training':['Workforce','Upgrades','Relics','Gods'][tab],22,white)
if(tab<2){
 panel+=rect(qtyX-3,titleY-27,168,40,11,'#141121','#3c334b')
 ;['×1','×10','Max'].forEach((k,i)=>{
 const on=qty===i
 panel+=action('qty'+i,'Buy '+k,rect(qtyX+i*54,titleY-24,54,34,9,on?'#443757':'transparent',on?'#716083':'none')+tx(qtyX+27+i*54,titleY-1,k,14,650,on?white:muteInk,'middle'))
 })
}else panel+=action(tab===2?'wardrobe':'prestige',tab===2?'Wardrobe':'Prestige',rect(w-166,titleY-28,148,39,10,'#332943','#554165')+tx(w-101,titleY-3,tab===2?'Wardrobe':'Prestige',15,600,lav,'middle')+icon('chevron',w-39,titleY-9,16,lav))
items.forEach((item,i)=>{
const y=(m?111:184)+i*89,x=18,z=65,xc=x+z+13
const isTraining=kind==='upgrade'&&i===3
let count=0,disabled=false,note='',price='',buttonText='',gem=false
if(isTraining){note='Improve each tier';buttonText='View'}
else if(tab<2){
 const q=quote(s,kind,i,[1,10,'max'][qty]),single=quote(s,kind,i)
 count=(kind==='worker'?s.workers:kind==='upgrade'?s.upgrades:s.tierUpgrades)[i]
 disabled=!!q.reason
 if(kind==='worker'&&!workerUnlocked(s,i)){
 note=`${s.runSummits} / ${item.unlock} summits`;buttonText='Locked'
 }else if(kind==='tier'&&!s.workers[i]){
 note='Hire this worker first';buttonText='Locked'
 }else{
 note=kind==='worker'?count?value(workerPower(s,i)*workforceMultiplier(s))+' power':'Base '+item.power+' power':kind==='tier'?'+50% tier power':['+25% push','Less rollback','+25% workforce'][i]
 if(!single.count)buttonText='Max'
 else price=compact(q.cost||single.cost)
 if(qty===2&&q.count)note=`Buy ${q.count} · `+note
 }
}else if(tab===2){
 const has=s.relics.includes(item.id),equipped=s.activeRelics.includes(item.id)
 note=['Defiance power','Boost Shades','Golden Boulder','Passive climbing'][i]
 if(has){buttonText=equipped?'Unequip':'Equip';disabled=!equipped&&s.activeRelics.length>=2}
 else if(!relicAvailable(s,item.id)){note=`${item.at} lifetime summits`;buttonText='Locked';disabled=true}
 else{price=compact(item.cost);disabled=s.obols<item.cost}
}else{
 count=s.divine[i];gem=true;note=['+20% push','+20% workforce','+20% earnings','+0.25× Defiance'][i]
 price=compact(2**(count+1));disabled=count>=100||s.favor<2**(count+1)
 if(count>=100)buttonText='Max'
}
const label=item.name||item
let tile=rect(x-1,y-z/2-1,z+2,z+2,13,'#171127',['#825ab4','#ae6150','#478f86','#805864'][i],1.35)+clip(x,y-z/2,z,z,12,sprite(art[i],x+z/2,y,z+2))
if(count)tile+=rect(x+z-27,y+z/2-17,33,21,6,'#2e2542','#725f89')+tx(x+z-10,y+z/2-2,count,12,700,white,'middle')
const lock=buttonText==='Locked'
if(lock)tile=opa(tile,.48)+icon('lock',x+z/2,y,22,white)
const bw=m?97:100,bh=m?42:41,bx=w-18-bw,by=y-(m?17:21)
const labelSz=m?17:label.length>19?15.5:16.5
tile+=tx(xc,y-(m?10:6),label,labelSz,650,lock?'#c1b9d1':white)+tx(xc,y+18,note,m?12.8:13,550,disabled?muteInk:green)
const detailKey='detail'+i
// Clipped atlas art still contributes its original bounds to SVG hit testing.
panel+=tile+action(detailKey,label+' details',rect(11,y-z*.6,bx-16,z*1.2,10,'transparent'),'hit')
let btn=rect(0,0,bw,bh,10,disabled?'#29243a':gem?'#382855':buttonText?'#33294a':paint('currency'),disabled?'#473d57':gem||buttonText?'#715894':'#a06f37')
if(buttonText)btn+=tx(bw/2,bh/2+5,buttonText,14,600,disabled?muteInk:lav,'middle')
else btn+=opa(sprite(gem?12:4,19,bh/2,gem?29:26,gem?'gem':'coin'),disabled?.62:1)+tx(61,bh/2+5.5,price,price.length>6?12.5:15,700,disabled?'#c7bfda':gem?lav:gold,'middle')
panel+=g(bx,by,btn)+action('buy'+i,`${label} ${buttonText||price}`,rect(bx-3,by-2,bw+6,bh+4,11,'transparent'),disabled?'hit muted':'hit buy')
panel+=line(18,y+44,w-18,y+44,edge)
})
const fy=h-(m?74:26)
if(training)panel+=action('back','All upgrades',rect(14,fy-20,170,40,9,'#302644')+tx(26,fy+5,'‹  All upgrades',15,650,lav))
else if(tab===3)panel+=action('fate','Divine blessings',tx(21,fy+5,s.fatePending?'Choose blessing':'Blessings',14,600,lav)+tx(w-20,fy+5,compact(s.favor)+' Favor',15,650,gold,'end'))
else panel+=action('strength','Statistics',icon('hand',30,fy,19,gold)+tx(48,fy+5,'Push  '+value(manualPower(s)),14,600,light)+icon('users',w*.52,fy,19,lav)+tx(w*.52+18,fy+5,'Power  '+value(production(s)),14,600,white)+icon('chevron',w-23,fy,15,muteInk))
if(m)panel+=action('statsMobile','Records',rect(16,h-48,w-32,37,9,'#2d2641')+tx(w/2,h-23,'Records and wardrobe',14,600,lav,'middle'))
return panel}
const boardY=m?316:469
output.defs=`<defs>${def}</defs>`
slot('background',0,0,()=>rect(0,0,W,H,0,paint('sides')))
slot('header',0,0,profile)
slot('vista',left,top,vista)
slot('mountain',left,top,climb)
if(!m||!deck){
slot('casino-cabinet',left,boardY,cabinet)
slot('divine-reels',left,boardY,reels)
slot('payout',left,boardY,payout)
slot('controls',left,boardY,controls)
slot('tyche',m?10:994,m?657:90,tyche)
}
if(!m||deck)slot('store',m?10:994,316,shop)
if(m)slot('tabbar',0,874,()=>tabBar(true))
return output

}

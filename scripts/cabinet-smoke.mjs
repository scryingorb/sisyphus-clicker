import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {mkdir,readFile} from 'node:fs/promises'
import path from 'node:path'
import {newState} from '../src/state.js'

const read=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('sysyphus-clicker-v1')))
const control=async (page,key)=>page.locator('#'+key).click()
async function waitForBoard(page){
 await page.locator('#spin-ready').waitFor()
 if(await page.locator('#panel[open]').count())await control(page,'resume')
 await page.waitForFunction(()=>document.getElementById('sprites').getAttribute('href')?.length>0)
 await page.evaluate(()=>document.fonts.ready)
}
async function fixture(page,patch){
 const state={...newState(),totalPushes:'0',completedClimbs:'0',lastSeen:Date.now(),dieSeed:1000,settings:{volume:.35,muted:true,reducedMotion:false},...patch}
 await page.evaluate(s=>{window.name='casino-fixture:'+JSON.stringify(s)},state)
 await page.addInitScript(()=>{
   if(window.name.startsWith('casino-fixture:')){
     localStorage.setItem('sysyphus-clicker-v1',window.name.slice(15))
     window.name=''
   }
 })
 await page.reload()
 await waitForBoard(page)
}
async function settle(page,count){
 await page.waitForFunction(n=>{
   const s=JSON.parse(localStorage.getItem('sysyphus-clicker-v1'))
   return s.activeSpins===n&&!s.spinBatch&&!s.pendingReels.length
 },count)
}
async function checkBoard(page){
 const bounds=await page.evaluate(()=>({
   width:document.documentElement.scrollWidth,
   viewport:innerWidth,
   reels:document.querySelectorAll('[id^=wheel]').length,
   buttons:Array.from(document.querySelectorAll('[data-action]')).every(n=>n.getBoundingClientRect().width>0)
 }))
 assert.ok(bounds.width<=bounds.viewport+1)
 assert.equal(bounds.reels,5)
 assert.ok(bounds.buttons)
 const spin=await page.locator('#spin-ready').boundingBox(),main=await page.locator('#game').boundingBox()
 assert.ok(spin.width>=105 && spin.y+spin.height<main.y+main.height)
 const scene=await page.evaluate(async()=>{
  let ok=true
  for(const id of ['scene','sprites']){
    const img=new Image()
    img.src=document.getElementById(id).getAttribute('href')
    await img.decode()
    ok=ok&&img.naturalWidth>=1000
  }
  return ok
 })
 assert.ok(scene)
}
async function play(page,full){
 await waitForBoard(page)
 await checkBoard(page)
 const w=page.viewportSize().width
 await page.screenshot({path:`test-results/${full?'shop':'first'}-${w}.png`,fullPage:true})
 const phone=w<600
 if(full){
   await fixture(page,{spins:19,runSummits:11,completedClimbs:'11',climbPushes:32,highWater:32,workers:[24,8,2,0],obols:45000,jackpotMeter:99})
   await control(page,'spin-ready')
   await control(page,'pause')
   const before=await read(page)
   await page.waitForTimeout(350)
   assert.deepEqual(await read(page),before)
   await control(page,'resume')
   await settle(page,1)
   assert.ok((await read(page)).jackpotWins>=1)
   await control(page,'rapid')
   await settle(page,11)
   await page.screenshot({path:`test-results/rapid-${w}.png`,fullPage:true})
   await control(page,'tab0')
   await control(page,'buy0')
   assert.equal((await read(page)).workers[0],25)
   for(const tab of [1,2,3,0]){
     await control(page,'tab'+tab)
     await control(page,'detail0')
     await control(page,'dismiss')
   }
   if(phone)await control(page,'home')
   await control(page,'trail')
   await page.locator('#trail-view').waitFor()
   await page.waitForFunction(()=>document.getElementById('trail-view').width>100)
   await control(page,'trail')
   await fixture(page,{spins:10,climbPushes:99.9,highWater:99.9,settings:{muted:true,volume:0,reducedMotion:true}})
   await control(page,'rapid')
   await settle(page,10)
   assert.ok((await read(page)).runSummits>=1)
 }else{
   assert.equal((await read(page)).spins,3)
   await control(page,'spin-ready')
   await control(page,'spin-ready')
   await settle(page,1)
   assert.equal((await read(page)).spins,2)
   await fixture(page,{spins:0})
   await page.keyboard.down('Space')
   await page.locator('#die-bank').waitFor()
   await page.keyboard.up('Space')
   assert.ok(BigInt((await read(page)).totalPushes)>=12n)
   await control(page,'die-roll')
   assert.equal((await read(page)).dieStage,1)
   await page.reload()
   await waitForBoard(page)
   await control(page,'die-bank')
   assert.equal((await read(page)).spins,2)
   await control(page,'spin-ready')
   await settle(page,1)
   assert.equal((await read(page)).dice,0)
   await page.screenshot({path:`test-results/paid-${w}.png`,fullPage:true})
 }
}
async function suite(full=false){
 await mkdir('test-results',{recursive:true})
 const data=full?null:await readFile('release/Sisyphus-Clicker.html')
 const server=createServer(async(req,res)=>{
   try{
     let key=new URL(req.url,'http://localhost').pathname
     if(key==='/favicon.ico'){res.writeHead(204);res.end();return}
     if(key==='/')key='/index.html'
     const file=path.resolve('dist','.'+key)
     if(!file.startsWith(path.resolve('dist')+path.sep))throw Error()
     const type={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.png':'image/png'}[path.extname(key)]
     res.setHeader('Content-Type',type||'application/octet-stream')
     res.end(data||await readFile(file))
   }catch{res.statusCode=404;res.end()}
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 let browser
 const errors=[]
 try{
   const channel=process.env.PLAYWRIGHT_CHANNEL
   browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:channel&&channel!=='chromium'?{channel}:{})})
   for(const [width,height] of [[1366,768],[1920,1080],[1100,680],[390,844],[320,700]]){
     const page=await browser.newPage({viewport:{width,height}})
     page.setDefaultTimeout(12000)
     page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
     page.on('requestfailed',req=>errors.push(req.url().slice(0,140)))
     await page.goto('http://127.0.0.1:'+server.address().port)
     await play(page,full)
     await page.close()
     console.log('PASS',width,height)
   }
   assert.deepEqual(errors,[])
 }finally{await browser?.close();server.close()}
}

export {suite, waitForBoard, checkBoard, settle, read, control, fixture}

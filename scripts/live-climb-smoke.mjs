import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { read, waitForBoard, control, settle } from './cabinet-smoke.mjs'

// Test the delivered offline single-file entry point, not a mock renderer.
const entry=pathToFileURL(path.resolve('release/Sisyphus-Clicker.html')).href
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE}:{})})
const skin=page=>page.evaluate(()=>{
 const c=document.getElementById('trail-view'),ctx=c.getContext('2d'),p=ctx.getImageData(0,0,c.width,c.height).data
 let n=0,x=0,y=0
 // The native animated Sisyphus skin fills, not background/weather changes.
 for(let i=0;i<p.length;i+=4)if((p[i]===206&&p[i+1]===153&&p[i+2]===110)||(p[i]===240&&p[i+1]===200&&p[i+2]===149)){
  n++;x+=(i/4)%c.width;y+=Math.floor(i/4/c.width)
 }
 return {n,x:x/n,y:y/n,width:c.width,height:c.height,visible:!c.hidden&&c.getBoundingClientRect().height>100}
})
try {
 for(const [width,height] of [[1366,768],[390,844],[320,700]]){
  const context=await browser.newContext({viewport:{width,height},offline:true})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  // A legacy saved Panorama preference must never hide our protagonist again.
  await page.addInitScript(()=>localStorage.setItem('sisyphus-live','0'))
  await page.goto(entry);await waitForBoard(page)
  await page.waitForFunction(()=>document.getElementById('trail-view').width>100)
  await page.waitForTimeout(140)
  const spinControl=await page.locator('#spin-ready').elementHandle()
  const before=await skin(page)
  assert.ok(before.visible&&before.n>15,JSON.stringify(before))
  await page.screenshot({path:`test-results/climb-start-${width}.png`,fullPage:true})
  await control(page,'slope')
  assert.ok(BigInt((await read(page)).totalPushes)>=1n)
  await page.keyboard.down('Space')
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('sysyphus-clicker-v1')).climbPushes>9)
  await page.keyboard.up('Space')
  const after=await skin(page)
  assert.ok(await spinControl.evaluate(node=>node.isConnected),'live repaint preserves focused casino action identity')
  assert.ok(after.n>15&&after.x>before.x+2&&after.y<before.y,JSON.stringify({before,after}))
  await page.screenshot({path:`test-results/climb-pushing-${width}.png`,fullPage:true})
  await control(page,'trail');assert.ok((await skin(page)).visible)
  if(width<600){
    await control(page,'tab0');assert.ok((await skin(page)).visible)
    await page.screenshot({path:`test-results/climb-shop-${width}.png`,fullPage:true})
    await control(page,'home')
  }
  assert.equal(await page.locator('[id^=wheel]').count(),5)
  await control(page,'spin-ready');await settle(page,1)
  assert.ok((await read(page)).activeSpins===1)
  assert.deepEqual(errors,[])
  console.log('LIVE CLIMB PASS',width, height,{from:[before.x,before.y],to:[after.x,after.y]})
  await context.close()
 }
}finally{await browser.close()}

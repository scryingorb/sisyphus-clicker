import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile} from 'node:fs/promises';
import {newState} from '../src/state.js';

const source = await readFile('release/Sisyphus-Clicker.html');
const server=createServer((req,res)=>{
  if(req.url!=='/'){res.writeHead(204);res.end();return;}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(source);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
let browser;
try {
  await mkdir('test-results',{recursive:true});
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL && process.env.PLAYWRIGHT_CHANNEL!=='chromium'?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
  for (const [width,height] of [[1366,768],[1920,1080],[1100,680],[390,844],[320,700]]) {
    const page=await browser.newPage({viewport:{width,height}});
    page.setDefaultTimeout(8000);
    page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    page.on('requestfailed',req=>errors.push(req.url().slice(0,120)));
    // Set up an isolated first visit with a reproducible winning die.
    const seed={...newState(),lastSeen:Date.now(),dieSeed:1000,totalPushes:'0',completedClimbs:'0',
      settings:{muted:true,volume:0,reducedMotion:width===390}};
    await page.addInitScript(s=>{
      if(!localStorage.getItem('sysyphus-clicker-v1'))localStorage.setItem('sysyphus-clicker-v1',JSON.stringify(s));
    },seed);
    const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('sysyphus-clicker-v1')));
    const snap=label=>page.screenshot({path:'test-results/fortune-'+width+'-'+label+'.png',fullPage:true});
    await page.goto(url);
    await page.locator('#resume').click();
    await page.evaluate(()=>document.fonts.ready);
    await snap('start');
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(overflow<=1,'horizontal overflow at '+width+' by '+overflow);
    if (width>=1100) {
      const tray=await page.locator('#tyche').boundingBox(),cabinet=await page.locator('#casino-cabinet').boundingBox();
      const push=await page.locator('#push').boundingBox();
      assert.ok(tray.y+tray.height<=push.y && tray.x+tray.width<cabinet.x,'overlap at '+width);
      assert.ok(cabinet.y+cabinet.height<=height,'reels clipped');
    }
    if (width===1366 || width===390) {
      const button=page.locator('#push');
      if(width===1366) {
        await button.hover();await page.mouse.down();
      } else {
        await button.focus();await page.keyboard.down('Space');
      }
      await page.locator('#die-bank:enabled').waitFor();
      if(width===1366)await page.mouse.up();else await page.keyboard.up('Space');
      assert.ok(BigInt((await save()).totalPushes)>=12n);
      await snap('ready');
      await page.locator('#die-roll').click();
      assert.equal((await save()).dieStage,1);
      await page.reload();await page.locator('#resume').click();
      await page.getByRole('button',{name:'Bank 2 spins',exact:true}).click();
      assert.equal((await save()).spins,2);
      await page.locator('#spin-ready').click();
      await page.locator('#divine-reels[data-complete="true"]').waitFor();
      assert.equal((await save()).activeSpins,1);
      await snap('win');
      await page.locator('#reel-skip').click();
      assert.equal((await save()).dice,0);
    }
    await page.close();
    console.log('PASS',width,height);
  }
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  server.close();
}

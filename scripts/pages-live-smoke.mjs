import { chromium, request } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import {waitForBoard, checkBoard, fixture, settle, read, control} from './cabinet-smoke.mjs';

const url=process.env.LIVE_SITE_URL || 'https://scryingorb.github.io/sisyphus-clicker/';
const expected=process.env.EXPECTED_REVISION;
assert.equal(new URL(url).pathname,'/sisyphus-clicker/');
assert.equal(new URL(url).protocol,'https:');
const http=await request.newContext();
let browser;
try {
  // Check both the ordinary URL and a fresh request: do not hide stale CDN HTML.
  for(let attempt=0;;attempt++){
    try {
      for(const target of [url,`${url}?deployment=${expected || Date.now()}`]){
        const response=await http.get(target,{headers:{'Cache-Control':'no-cache'}});
        assert.equal(response.status(),200);
        const html=await response.text();
        assert.doesNotMatch(html,/(?:src|href)=["'][^"']*\/src\//,'Raw source HTML is deployed');
        if(expected)assert.ok(html.includes(`content="${expected}"`),'Published revision is stale');
        const scripts=[...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(m=>m[1]);
        const styles=[...html.matchAll(/<link\b[^>]*href="([^"]+\.css)"/g)].map(m=>m[1]);
        assert.ok(scripts.length&&styles.length,'Compiled JS and CSS must be present');
        for(const asset of [...scripts,...styles]){
          assert.ok(asset.startsWith('/sisyphus-clicker/assets/'),`Wrong base: ${asset}`);
          const result=await http.get(new URL(asset,url).href);
          assert.equal(result.status(),200,asset);
          assert.match(result.headers()['content-type'],asset.endsWith('.css')?/text\/css/:/javascript/);
        }
      }
      break;
    }catch(error){if(attempt===5)throw error;console.log(`Waiting for published build: ${error.message}`);await new Promise(r=>setTimeout(r,10000));}
  }
  browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[],missing=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error('Runtime:',e.message);});
  page.on('response',r=>{if(r.status()>=400)missing.push(`${r.status()} ${r.url()}`);});
  page.on('requestfailed',r=>missing.push(`${r.url()} ${r.failure()?.errorText}`));
  await page.goto(url,{waitUntil:'networkidle'});
  assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length),0);
  await waitForBoard(page)
  await checkBoard(page)
  await control(page,'push')
  assert.equal((await read(page)).totalPushes,'1')
  await control(page,'trail')
  await page.waitForFunction(()=>{
    const c=document.querySelector('#trail-view')
    const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    return new Set(pixels).size>20
  })
  await control(page,'trail')
  for(let i=0;i<4;i++)await control(page,'tab'+i)
  await fixture(page,{spins:50})
  await control(page,'spin-ready')
  await settle(page,1)
  await control(page,'rapid')
  await settle(page,11)
  assert.match(await page.locator('#layer-payout').textContent(),/10 spins|Jackpot/)
  await mkdir('test-results',{recursive:true});
  await page.screenshot({path:'test-results/pages-live.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  console.log(`PASS public site: ${url}; revision ${expected || 'unchecked'}; JS/CSS HTTP 200, artwork, styles, canvas, input, no service worker or failed requests.`);
}finally{await browser?.close();await http.dispose();}

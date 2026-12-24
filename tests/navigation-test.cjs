const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')

;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:480,height:300}})
  await page.addInitScript(()=>{
   window.requestAnimationFrame=f=>window.tick=f
   const translate=CanvasRenderingContext2D.prototype.translate
   CanvasRenderingContext2D.prototype.translate=function(x,z){window.positionSample=[x,z];translate.call(this,x,z)}
  })
  await page.goto('file://'+process.cwd()+'/index.html')
  const advance=()=>page.evaluate(()=>{window.testTime??=performance.now();for(let i=0;i<12;i++)tick(window.testTime+=76);return positionSample})
  await advance()
  await page.keyboard.down('q');await advance();await page.keyboard.up('q')
  await page.keyboard.down('w');const turned=await advance();await page.keyboard.up('w')
  assert.ok(turned[0]<0,'Q turns left before walking')
  await page.locator('select').focus()
  await page.keyboard.press('m')
  assert.equal(await page.locator('#mode').innerText(),'鳥瞰','select focus does not toggle view')
  assert.equal(await page.locator('#help summary').innerText(),'操作說明')
  assert.equal(await page.locator('#pad [aria-label="向右轉"]').count(),1)
  const ids=await page.locator('select option:not([disabled])').evaluateAll(options=>options.map(o=>Number(o.value)))
  assert.equal(new Set(ids).size,ids.length,'view IDs are unique')
  assert.deepEqual(ids.toSorted((a,b)=>a-b),Array.from({length:40},(_,i)=>i),'all saved views remain available')
  const click=selector=>page.locator(selector).evaluate(b=>b.click())
  await click('#game-open')
  assert.ok(await page.locator('#game-dialog').evaluate(d=>d.open))
  await page.keyboard.press('ArrowRight')
  assert.match(await page.locator('#game-status').innerText(),/回合 1/)
  await click('#game-close')
  await click('#game-open')
  assert.match(await page.locator('#game-status').innerText(),/回合 1/,'closing preserves progress')
  await click('#game-new')
  assert.match(await page.locator('#game-status').innerText(),/回合 0/)
  await click('#game-close')
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})

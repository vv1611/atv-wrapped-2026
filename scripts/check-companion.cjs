// Clicks through the companion: awards, bingo win detection, predictions add/remove/save.
const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
  const b=await chromium.launch({channel:'msedge',headless:true});
  try{
    const ctx=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
    const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.join(__dirname,'..','call-companion.html')).href);
    // Awards
    await p.click('#award-0 button');assert.equal(await p.isVisible('#reveal-0'),true);
    assert.equal(await p.isVisible('#reveal-1'),false);
    await p.click('#resetAwards');assert.equal(await p.isVisible('#reveal-0'),false);
    // Bingo: free square pre-marked, then mark the top row to win
    const cells=p.locator('#board button');assert.equal(await cells.count(),9);
    assert.equal(await cells.nth(4).getAttribute('aria-pressed'),'true');
    await cells.nth(3).click();await cells.nth(5).click();
    assert.match(await p.textContent('#bingoStatus'),/Bingo/);
    assert.equal(await p.locator('#board button.win').count(),3);
    await p.click('#clearMarks');assert.equal(await p.textContent('#bingoStatus'),'');
    const before=await cells.allTextContents();await p.click('#newCard');const after=await p.locator('#board button').allTextContents();
    assert.equal(after[4],before[4]);
    // Predictions
    await p.fill('#draft','1. Someone demos an agent that books the room\n- The dragon gets a pull request');
    await p.click('#add');assert.equal(await p.locator('#lines li').count(),2);
    assert.match(await p.textContent('#count'),/2 predictions/);
    await p.reload();assert.equal(await p.locator('#lines li').count(),2,'persists after reload');
    const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);
    assert.equal(dl.suggestedFilename(),'atv-2027-predictions.txt');
    await p.locator('#lines li button').first().click();assert.equal(await p.locator('#lines li').count(),1);
    await p.click('#add');assert.match(await p.textContent('#notice'),/first/);
    assert.deepEqual(errors,[]);
    console.log('companion checks passed');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

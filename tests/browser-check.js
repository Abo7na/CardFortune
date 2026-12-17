const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (pathname === '/') pathname = '/index.html';
  const file = path.resolve(root, '.' + pathname);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) {
    res.writeHead(403).end(); return;
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

(async () => {
  await new Promise(resolve => server.listen(4173, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const suits = ['♠', '♥', '♦', '♣'];
    const deck = suits.flatMap(suit => Array.from({ length: 13 }, (_, index) => ({ id: suit + (index + 1), rank: index + 1 })));
    const target = deck.filter(card => card.rank !== 1).concat(deck.filter(card => card.rank === 1));
    const working = deck.slice();
    const randomValues = [];
    for (let i = 51; i > 0; i--) {
      const j = working.findIndex(card => card.id === target[i].id);
      randomValues.push((j + 0.25) / (i + 1));
      [working[i], working[j]] = [working[j], working[i]];
    }
    await page.addInitScript(`(() => { const values = ${JSON.stringify(randomValues)}; let index = 0; Math.random = () => values[index++ % values.length] ?? 0; })();`);
    await page.goto('http://127.0.0.1:4173/');
    await page.locator('[data-join="beginner"]').click();
    await page.locator('#game.active').waitFor();
    assert.equal(await page.locator('#tableau .playing-card').count(), 52, 'a new deal must contain 52 cards');

    const ace = page.locator('#tableau .playing-card[aria-label^="A"]').first();
    const aceIsTopCard = await ace.evaluate(el => el === el.parentElement.lastElementChild);
    assert.ok(aceIsTopCard, 'the deterministic deal should place an ace on top of a column');
    await ace.click({ position: { x: 5, y: 5 } });
    assert.equal(await page.locator('#tableau .playing-card.selected').count(), 1, 'tapping the top ace should select it');
    await page.locator('#foundations .pile').first().click();
    assert.equal(await page.locator('#foundations .playing-card').count(), 1, 'an ace should move to an empty foundation');

    const foundationCard = page.locator('#foundations .playing-card').first();
    const sourceBox = await foundationCard.boundingBox();
    const targetBox = await page.locator('#freecells .pile').first().boundingBox();
    await page.mouse.move(sourceBox.x + 5, sourceBox.y + 5);
    await page.mouse.down();
    await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 6 });
    await page.mouse.up();
    assert.equal(await page.locator('#freecells .playing-card').count(), 1, 'a foundation card should be selectable and movable back to a free cell');
    assert.equal(await page.locator('#foundations .playing-card').count(), 0, 'moving a foundation card must remove it from its foundation');

    await page.locator('#undoBtn').click();
    assert.equal(await page.locator('#freecells .playing-card').count(), 0, 'undo should restore the previous free-cell state');
    assert.equal(await page.locator('#foundations .playing-card').count(), 1, 'undo should restore the foundation card');

    const overflow = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    assert.ok(overflow.document <= overflow.viewport + 1, 'mobile layout must not create horizontal page overflow');

    await page.setViewportSize({ width: 320, height: 780 });
    const narrow = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    assert.ok(narrow, 'small phones must not create horizontal overflow');
    await page.setViewportSize({ width: 1280, height: 900 });
    const desktop = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
    assert.ok(desktop, 'desktop layout must not create horizontal overflow');

    const columnsFit = await page.locator('#tableau .column').evaluateAll(cols =>
      cols.every(col => [...col.children].every(card => card.getBoundingClientRect().bottom <= col.getBoundingClientRect().bottom + 1))
    );
    assert.ok(columnsFit, 'tableau columns must grow to contain their cards');

    assert.deepEqual(errors, [], 'the page must not throw JavaScript errors');
    console.log('Browser checks passed: deal, foundation round-trip, undo, mobile overflow, column sizing.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
  server.close();
});

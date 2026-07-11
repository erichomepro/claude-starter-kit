const { chromium } = require('playwright');
const SHOTS = 'C:/Users/lisac/AppData/Local/Temp/claude/d--Agency/8a0febdf-7889-47f8-a54a-b74cc0c62891/scratchpad';

(async () => {
  const browser = await chromium.launch({ headless: false });

  // --- BuildWorks detail (authenticated) ---
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1400 }, storageState: `${SHOTS}/bw-state.json` });
  const page = await ctx.newPage();
  await page.goto('https://secure.buildworkscanada.com/project/info/4729add5-818c-402c-9bb9-a87ceefa076d', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(4000);
  console.log('=== BUILDWORKS DETAIL ===');
  console.log('url:', page.url(), '| title:', await page.title());
  const bwText = await page.$eval('body', b => b.innerText.replace(/\n{2,}/g, '\n'));
  console.log(bwText.slice(0, 3500));
  await page.screenshot({ path: `${SHOTS}/bw-detail.png`, fullPage: true });
  await ctx.close();

  // --- Bids&Tenders detail (public) ---
  const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1400 } });
  const page2 = await ctx2.newPage();
  await page2.goto('https://sturgeoncounty.bidsandtenders.ca/Module/Tenders/en/Tender/Detail/31b337c8-8460-4e02-ae93-eeee7efc3180', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page2.waitForTimeout(4000);
  console.log('\n=== BIDS&TENDERS DETAIL ===');
  console.log('url:', page2.url(), '| title:', await page2.title());
  const btText = await page2.$eval('body', b => b.innerText.replace(/\n{2,}/g, '\n'));
  console.log(btText.slice(0, 3500));
  await page2.screenshot({ path: `${SHOTS}/bt-detail.png`, fullPage: true });
  await ctx2.close();

  await browser.close();
})();

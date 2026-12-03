const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

(async () => {
  const target = process.argv[2] || pathToFileURL(path.join(__dirname, 'linux.svg')).href;
  const shot = process.argv[3] || path.join(os.tmpdir(), 'linux-svg.png');
  const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: 'new',
    args: [
      '--no-sandbox', '--disable-setuid-sandbox',
      '--use-gl=swiftshader', '--enable-webassembly'
    ]
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 750 });
  page.on('console', m => console.log('PAGE:', m.text()));
  page.on('pageerror', e => console.log('PAGEERR:', e.message));

  console.log('goto', target);
  const t0 = Date.now();
  await page.goto(target, { waitUntil: 'load', timeout: 60000 });

  await page.waitForFunction(
    () => {
      const f = document.getElementById('vm');
      return f && f.contentDocument && f.contentDocument.getElementById('screen_container');
    },
    { timeout: 30000 }
  );
  const frame = page.frames().find(f => f !== page.mainFrame());
  if (!frame) throw new Error('guest frame missing');

  try {
    await frame.waitForFunction(
      () => document.getElementById('screen_container').textContent.includes('L I N U X'),
      { timeout: 60000 }
    );
    console.log('BANNER SEEN in', ((Date.now() - t0) / 1000).toFixed(1), 's');
  } catch (e) {
    console.log('BANNER TIMEOUT');
  }

  await page.screenshot({ path: shot.replace(/\.png$/, '-boot.png') });
  if (!process.env.NO_CLICK) await frame.click('#screen_container').catch(() => {});
  await new Promise(r => setTimeout(r, 600));

  for (const cmd of ['uname -a', 'free', 'ls /']) {
    await page.keyboard.type(cmd);
    await page.keyboard.press('Enter');
    await new Promise(r => setTimeout(r, 900));
  }
  // Type a literal | with Shift held, the way a person does.
  await page.keyboard.type('echo hello ');
  await page.keyboard.down('Shift');
  await page.keyboard.press('Backslash');
  await page.keyboard.up('Shift');
  await page.keyboard.type(' tr a-z A-Z');
  await page.keyboard.press('Enter');
  await new Promise(r => setTimeout(r, 900));

  const txt = await frame.evaluate(() => document.getElementById('screen_container').textContent);
  console.log('---SCREEN---\n' + txt.slice(-2000));
  console.log('---END---');
  await page.screenshot({ path: shot });
  console.log('screenshot', shot);
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });

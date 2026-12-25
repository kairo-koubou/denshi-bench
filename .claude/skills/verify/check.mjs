// アプリを実際にブラウザで開いて確かめる。
//   node check.mjs                 4ページの起動と、全お題のお手本
//   node check.mjs --only led,btn  指定したお題だけ
//   node check.mjs --pages         4ページの起動だけ
// 画像は shots/ に入る。失敗があれば終了コード1。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..');
const shots = path.join(here, 'shots');
fs.mkdirSync(shots, { recursive: true });
const args = process.argv.slice(2), oi = args.indexOf('--only');
const only = oi >= 0 ? (args[oi + 1] || '').split(',').filter(Boolean) : null;
// お手本のあとに人の操作（ボタン・明るさ・つまみ・スマホ画面など）が要るお題は、
// 「部品が全部置けたか」までを見て、要確認として出す。それ以外のお題は、クリアまで行かなければNG。
const HANDS = new Set('btn pot npn fade night mbtn mnight mknob ebtn eser etemp ethermo eweb eled'.split(' '));
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// 入っているChromeかEdgeを使い、無ければPlaywrightのChromiumを使う
let browser, why;
for (const channel of ['chrome', 'msedge', undefined]) {
  try { browser = await chromium.launch({ channel, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }); break; } catch (e) { why = e; }
}
if (!browser) { console.error('ブラウザを起動できません。npx playwright install chromium を実行してください。\n' + why.message); process.exit(2); }
const lib = f => path.join(here, 'node_modules', f);
async function open(name, fast) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400 && !r.url().endsWith('favicon.ico')) errors.push(`${r.status()} ${r.url()}`); });
  // CDNの部品は同じ版をnpmから返す（通信できない場所でも動く）。字体は使わない
  await page.route('**/three.js/r128/three.min.js', r => r.fulfill({ path: lib('three/build/three.min.js'), contentType: 'text/javascript' }));
  await page.route('**/clipper-lib@6.4.2/clipper.js', r => r.fulfill({ path: lib('clipper-lib/clipper.js'), contentType: 'text/javascript' }));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  // お手本の待ち時間だけを短くする（回路の計算は変えない）
  if (fast) await page.addInitScript(() => { const s = window.setTimeout; window.setTimeout = (f, ms = 0, ...a) => s(f, ms / 10, ...a); });
  await page.goto(base + name, { waitUntil: 'load' });
  return { page, errors };
}

let failed = 0;
const line = (mark, name, note = '') => console.log(`${mark}\t${name}\t${note}`);
if (!only) for (const name of ['index.html', 'cad.html', 'slicer.html', 'print.html']) {
  const { page, errors } = await open(name);
  await page.waitForTimeout(3000);
  await page.screenshot({ path: path.join(shots, name.replace('.html', '.png')) });
  if (errors.length) failed++;
  line(errors.length ? 'NG' : 'OK', name, errors.join(' / '));
  await page.close();
}

if (!args.includes('--pages')) {
  const { page, errors } = await open('index.html', true);
  await page.waitForFunction(() => window.bench && !document.querySelector('#load'), null, { timeout: 30000 });
  // 3Dの描画だけ止める（GPUの無い場所では描画が重く、時間切れになるため）。回路とプログラムの計算はそのまま動く
  await page.evaluate(() => { bench.SET.blk = false; const R = bench.R, d = R.render; R.render = () => {}; window.__draw = on => { R.render = on ? d : () => {}; }; });
  const all = await page.evaluate(() => Missions.ORDER), ids = only || all;
  for (const id of ids) {
    if (!all.includes(id)) { failed++; line('NG', id, 'そのidのお題はありません'); continue; }
    errors.length = 0;
    let note = '', cleared = false;
    try {
      await page.evaluate(id => { bench.go(id); bench.demo(); }, id);
      await page.waitForFunction(() => bench.S.auto === 0, null, { timeout: 90000 });
      const missing = await page.evaluate(() => bench.mis().steps.filter(s => !Missions.done(s, bench.S.comps)).map(s => Missions.text(s).replace(/<[^>]*>/g, '')));
      if (missing.length) note = '終わっていない手順: ' + missing.join('、');
      else { cleared = await page.waitForFunction(id => bench.S.done.includes(id), id, { timeout: 12000 }).then(() => true, () => false);
        if (!cleared && !HANDS.has(id)) note = '全部置いたのに、クリアにならない'; }
    } catch (e) { note = e.message.split('\n')[0]; }
    if (errors.length) note += ' ' + errors.join(' / ');
    if (note) {
      failed++;
      await page.evaluate(() => __draw(true)); await page.waitForTimeout(1500);
      await page.screenshot({ path: path.join(shots, `mission-${id}.png`) });
      await page.evaluate(() => __draw(false));
    }
    line(note ? 'NG' : cleared ? 'OK' : '要確認', id, note || (cleared ? '' : '組み立ては完了。クリアには人の操作が必要'));
  }
  await page.close();
}
await browser.close(); server.close();
console.log(failed ? `\n失敗 ${failed}件` : '\n失敗なし');
process.exit(failed ? 1 : 0);

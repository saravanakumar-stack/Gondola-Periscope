import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const ROOT = process.cwd();

test('1. No file:// URLs or root-absolute asset paths exist (Netlify/subpath compatible)', () => {
  const filesToCheck = [
    'index.html',
    'css/style.css',
    'js/main.js',
    'js/game.js',
    'js/renderer.js',
    'js/player.js',
    'js/levels.js',
    'js/audio.js'
  ];

  for (const rel of filesToCheck) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(/(?:src|href|from|url\()\s*=?["']?\s*file:\/\//i.test(content), false, `${rel} must not load file:// URLs`);
    assert.equal(/(?:src|href)=["']\/(?!\/)/i.test(content), false, `${rel} must use relative asset paths`);
  }
});

test('2. Every referenced asset and ES module import exists on disk', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((m) => m[1]);
  assert.ok(refs.includes('css/style.css'));
  assert.ok(refs.includes('js/main.js'));
  assert.ok(refs.includes('assets/images/periscope-emblem.svg'));

  for (const ref of refs) {
    if (ref.startsWith('http://') || ref.startsWith('https://')) continue;
    assert.equal(fs.existsSync(path.join(ROOT, ref)), true, `Missing referenced file: ${ref}`);
  }

  const jsDir = path.join(ROOT, 'js');
  for (const file of fs.readdirSync(jsDir)) {
    if (!file.endsWith('.js')) continue;
    const code = fs.readFileSync(path.join(jsDir, file), 'utf8');
    const imports = [...code.matchAll(/import\s+[^;]*?\s+from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    for (const imp of imports) {
      const target = path.resolve(jsDir, imp);
      assert.equal(fs.existsSync(target), true, `Missing ES module import ${imp} in js/${file}`);
    }
  }
});

test('3. Boot watchdog detects file:// CORS and main.js handles already-loaded DOM readyState', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes("window.location.protocol === 'file:'"));
  assert.ok(html.includes('id="loading-error"'));
  assert.ok(html.includes('__GP_REPORT_BOOT_ERROR__'));

  const mainJs = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  assert.ok(mainJs.includes("document.readyState === 'loading'"));
  assert.ok(mainJs.includes('setLoadingProgress(100'));
  assert.ok(mainJs.includes('loadRequiredImage('));
});

test('4. run_game.bat and netlify.toml are configured properly', () => {
  const bat = fs.readFileSync(path.join(ROOT, 'run_game.bat'), 'utf8');
  assert.ok(bat.includes('cd /d "%~dp0"'));
  assert.ok(bat.includes('8000'));
  assert.ok(bat.includes('http://localhost:%PORT%') || bat.includes('http://localhost:8000'));
  assert.ok(bat.includes('Get-NetTCPConnection'), 'Launcher must check port 8000 listeners');
  assert.ok(bat.includes('Stop-Process'), 'Launcher must stop stale/incorrect servers on port 8000');
  assert.ok(bat.includes('application/javascript'), 'Launcher must enforce JavaScript MIME type');

  const netlify = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8');
  assert.ok(netlify.includes('publish = "."'));
});

test('5. All core assets serve with HTTP 200 and valid MIME types over HTTP', async () => {
  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.svg': 'image/svg+xml'
  };

  const server = http.createServer((req, res) => {
    const cleanPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const filePath = path.join(ROOT, cleanPath === '/' ? 'index.html' : cleanPath);
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': mimeMap[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const paths = [
      '/',
      '/css/style.css',
      '/js/main.js',
      '/js/game.js',
      '/js/renderer.js',
      '/js/player.js',
      '/js/levels.js',
      '/js/audio.js',
      '/assets/images/periscope-emblem.svg'
    ];

    for (const p of paths) {
      const res = await fetch(`http://127.0.0.1:${port}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
      const ctype = res.headers.get('content-type') || '';
      if (p.endsWith('.js')) assert.ok(ctype.includes('javascript'));
      if (p.endsWith('.css')) assert.ok(ctype.includes('css'));
      if (p.endsWith('.svg')) assert.ok(ctype.includes('svg'));
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

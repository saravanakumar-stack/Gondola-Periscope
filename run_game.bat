@echo off
setlocal
cd /d "%~dp0"

set "PORT=8000"
set "URL=http://localhost:%PORT%"

echo ==================================================
echo   Gondola Periscope - Local HTTP Launcher
echo ==================================================
echo Project Directory: "%CD%"

REM Check if port 8000 is already occupied (IPv4 or IPv6) and verify whether it serves THIS project
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$port = 8000; $url = 'http://127.0.0.1:8000'; " ^
  "$conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue; " ^
  "if (-not $conns) { exit 2 } " ^
  "try { " ^
  "  $r1 = Invoke-WebRequest -Uri ($url + '/') -UseBasicParsing -TimeoutSec 2; " ^
  "  $r2 = Invoke-WebRequest -Uri ($url + '/js/main.js') -UseBasicParsing -TimeoutSec 2; " ^
  "  $ct = [string]$r2.Headers['Content-Type']; " ^
  "  if ($r1.StatusCode -eq 200 -and $r2.StatusCode -eq 200 -and $ct -match 'javascript' -and $r1.Content -match 'Gondola Periscope' -and $r2.Content -match 'startLoadingSequence') { " ^
  "    Write-Host 'Valid Gondola Periscope server already running on port 8000.'; " ^
  "    exit 0; " ^
  "  } " ^
  "} catch {} " ^
  "Write-Host 'Stale or incorrect server detected on port 8000. Stopping it...'; " ^
  "$pids = $conns | Select-Object -ExpandProperty OwningProcess -Unique; " ^
  "foreach ($p in $pids) { if ($p -gt 0) { Stop-Process -Id $p -Force -ErrorAction SilentlyContinue } } " ^
  "for ($i = 0; $i -lt 15; $i++) { " ^
  "  Start-Sleep -Milliseconds 200; " ^
  "  if (-not (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)) { break } " ^
  "} " ^
  "exit 1"

if %errorlevel%==0 (
  echo Opening %URL% without starting a duplicate server...
  start "" "%URL%"
  exit /b 0
)

where python >nul 2>&1
if %errorlevel%==0 (
  echo Starting Python HTTP server from "%CD%" on %URL% ...
  echo Press Ctrl+C in this window to stop the server.
  start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "for($i=0;$i -lt 25;$i++){try{$r=Invoke-WebRequest -Uri 'http://127.0.0.1:8000/js/main.js' -UseBasicParsing -TimeoutSec 1;if($r.StatusCode -eq 200){break}}catch{};Start-Sleep -Milliseconds 200}; Start-Process '%URL%'"
  python -c "import functools,http.server,os;B=http.server.SimpleHTTPRequestHandler;B.extensions_map.update({'.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'});C=type('H',(B,),{'end_headers':lambda s:(s.send_header('Cache-Control','no-cache'),B.end_headers(s))[1]});http.server.ThreadingHTTPServer(('127.0.0.1',8000),functools.partial(C,directory=os.getcwd())).serve_forever()"
  exit /b %errorlevel%
)

where py >nul 2>&1
if %errorlevel%==0 (
  echo Starting Python Launcher HTTP server from "%CD%" on %URL% ...
  echo Press Ctrl+C in this window to stop the server.
  start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "for($i=0;$i -lt 25;$i++){try{$r=Invoke-WebRequest -Uri 'http://127.0.0.1:8000/js/main.js' -UseBasicParsing -TimeoutSec 1;if($r.StatusCode -eq 200){break}}catch{};Start-Sleep -Milliseconds 200}; Start-Process '%URL%'"
  py -3 -c "import functools,http.server,os;B=http.server.SimpleHTTPRequestHandler;B.extensions_map.update({'.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'});C=type('H',(B,),{'end_headers':lambda s:(s.send_header('Cache-Control','no-cache'),B.end_headers(s))[1]});http.server.ThreadingHTTPServer(('127.0.0.1',8000),functools.partial(C,directory=os.getcwd())).serve_forever()"
  exit /b %errorlevel%
)

where node >nul 2>&1
if %errorlevel%==0 (
  echo Starting Node.js HTTP server from "%CD%" on %URL% ...
  echo Press Ctrl+C in this window to stop the server.
  start "" /b powershell -NoProfile -ExecutionPolicy Bypass -Command "for($i=0;$i -lt 25;$i++){try{$r=Invoke-WebRequest -Uri 'http://127.0.0.1:8000/js/main.js' -UseBasicParsing -TimeoutSec 1;if($r.StatusCode -eq 200){break}}catch{};Start-Sleep -Milliseconds 200}; Start-Process '%URL%'"
  node -e "const http=require('http'),fs=require('fs'),path=require('path');const m={'.html':'text/html;charset=utf-8','.css':'text/css;charset=utf-8','.js':'application/javascript;charset=utf-8','.mjs':'application/javascript;charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};http.createServer((q,s)=>{const u=decodeURIComponent((q.url||'/').split('?')[0]);const p=path.join(process.cwd(),u==='/'?'index.html':u);if(!p.startsWith(process.cwd())){s.writeHead(403);return s.end('Forbidden');}fs.readFile(p,(e,d)=>{if(e){s.writeHead(404);return s.end('Not found');}s.writeHead(200,{'Content-Type':m[path.extname(p).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache'});s.end(d);});}).listen(8000,'127.0.0.1',()=>console.log('Listening on http://localhost:8000'));"
  exit /b %errorlevel%
)

echo ERROR: Neither Python nor Node.js was found in PATH.
echo Please install Python 3 or Node.js, or deploy to a static HTTPS host such as Netlify.
pause
exit /b 1

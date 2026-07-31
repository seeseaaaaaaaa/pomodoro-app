const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const SRC_DIR = path.join(__dirname, 'src');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

http.createServer((req, res) => {
  const urlPath = req.url.split('?')[0].split('#')[0];
  let filePath = path.join(SRC_DIR, urlPath === '/' ? 'index.html' : urlPath);

  if (!filePath.startsWith(SRC_DIR)) {
    res.writeHead(403);
    return res.end('403 Forbidden');
  }

  if (!fs.existsSync(filePath)) {
    filePath = path.join(SRC_DIR, 'index.html');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('404 Not Found');
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain' });
    res.end(data);
  });
}).listen(PORT, () => {
  console.log('');
  console.log('  🍅  番茄钟已启动！');
  console.log(`  📍 http://localhost:${PORT}`);
  console.log('');
  console.log('  按 Ctrl+C 停止服务器');
  console.log('');

  const { exec } = require('child_process');
  const url = `http://localhost:${PORT}`;

  // Windows: 尝试 Edge/Chrome App Mode（独立桌面窗口体验）
  if (process.platform === 'win32') {
    const edgePath = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
    const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

    // 优先 Edge App Mode
    if (fs.existsSync(edgePath)) {
      exec(`"${edgePath}" --app="${url}" --window-size=420,640`);
      return;
    }
    // 其次 Chrome App Mode
    if (fs.existsSync(chromePath)) {
      exec(`"${chromePath}" --app="${url}" --window-size=420,640`);
      return;
    }
    // 最后默认浏览器
    exec(`start "" "${url}"`);
  } else if (process.platform === 'darwin') {
    exec(`open "${url}"`);
  } else {
    exec(`xdg-open "${url}"`);
  }
});

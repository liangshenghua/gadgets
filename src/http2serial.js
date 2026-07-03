const http2 = require('http2');
const fs = require('fs');

// ========== 生成自签名证书 ==========
const certFile = 'cert.pem';
const keyFile = 'key.pem';

if (!fs.existsSync(certFile) || !fs.existsSync(keyFile)) {
  require('./create-cert.js');
}

// ========== HTTP/2 服务端（端口 8082，需要 TLS）==========
const http2Server = http2.createSecureServer(
  {
    key: fs.readFileSync(keyFile),
    cert: fs.readFileSync(certFile),
  },
  (req, res) => {
    const url = req.url;
    const ts = new Date().toLocaleTimeString();
    console.log(`[HTTP/2] ${ts} 收到请求: ${url}`);

    // 解析延时参数，如 /img.png?d=3000 → 延时 3 秒
    const delay = parseInt(url.split('d=')[1]) || 0;

    if (url.startsWith('/img')) {
      setTimeout(() => {
        const gif = Buffer.from(
          'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
          'base64'
        );
        res.writeHead(200, {
          'Content-Type': 'image/gif',
          'Content-Length': gif.length,
        });
        res.end(gif);
        console.log(`[HTTP/2] ${ts} 完成: ${url} (${delay}ms)`);
      }, delay);
    } else if (url === '/slow.js') {
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/javascript' });
        res.end(`// slow.js 完成于 ${new Date().toLocaleTimeString()}`);
        console.log(`[HTTP/2] ${url} 响应完成`);
      }, 5000);
    } else {
      // 返回测试页面
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>HTTP/2 多路复用测试</title>
        <style>
          body { font-family: sans-serif; padding: 20px; }
          .info-success { background: #e8f5e9; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #4caf50; }
          .comparison { background: #e3f2fd; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #2196f3; }
          h2 { margin-top: 30px; }
          .note { color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <h1>⚡ HTTP/2 多路复用（Multiplexing）测试</h1>

        <div class="info-success">
          <strong>✅ 你正在使用 HTTP/2 协议！</strong> 所有 23 个请求通过 <strong>一个 TCP 连接</strong> 同时传输。
        </div>

        <div class="comparison">
          <strong>与 HTTP/1.1 的关键区别：</strong><br>
          <ul>
            <li><strong>HTTP/1.1</strong>：6 个连接，每连接串行 → 23 个请求分 <strong>4 波</strong> 完成，总耗时 ≈ <strong>8s</strong></li>
            <li><strong>HTTP/2</strong>：1 个连接，多路复用 → 23 个请求 <strong>同时</strong> 传输，总耗时 ≈ <strong>3s</strong>（只由最慢的那个决定）</li>
          </ul>
          <p style="color:red; font-weight:bold;">👀 打开 DevTools → Network 看 Waterfall：所有请求同时开始，没有排队！</p>
        </div>

        <!-- 跟 http1.1 完全相同的 23 个图片，效果天差地别 -->
        <img src="/img1?d=3000" alt="">
        <img src="/img2?d=3000" alt="">
        <img src="/img3?d=3000" alt="">
        <img src="/img4?d=3000" alt="">
        <img src="/img5?d=3000" alt="">
        <img src="/img6?d=3000" alt="">

        <img src="/img7?d=1000" alt="">
        <img src="/img8?d=1000" alt="">
        <img src="/img9?d=1000" alt="">
        <img src="/img10?d=1000" alt="">
        <img src="/img11?d=1000" alt="">
        <img src="/img12?d=1000" alt="">

        <img src="/img13?d=2000" alt="">
        <img src="/img14?d=2000" alt="">
        <img src="/img15?d=2000" alt="">
        <img src="/img16?d=2000" alt="">
        <img src="/img17?d=2000" alt="">
        <img src="/img18?d=2000" alt="">

        <img src="/img19?d=2000" alt="">
        <img src="/img20?d=2000" alt="">
        <img src="/img21?d=2000" alt="">
        <img src="/img22?d=2000" alt="">
        <img src="/img23?d=2000" alt="">

        <hr>
        <h2>⏱ 加载完成时间</h2>
        <p class="note">页面所有图片加载完成后显示</p>
        <p id="loadTime">等待加载完成...</p>

        <script>
          window.onload = function() {
            const timing = performance.timing;
            const loadTime = timing.loadEventEnd - timing.fetchStart;
            document.getElementById('loadTime').innerHTML =
              '<strong>总耗时：</strong>' + loadTime + 'ms' +
              '（HTTP/2 多路复用，只由最慢的 3s 图片决定！）';
          };
        </script>
      </body>
      </html>
    `);
    }
  }
);

http2Server.listen(8082, () => {
  console.log('HTTP/2 服务器: https://localhost:8082');
  console.log('（浏览器提示不安全 → 点击"高级" → 继续访问即可）');
});

const http = require('http');

// ========== HTTP/1.1 服务端（端口 8081）==========
const http1Server = http.createServer((req, res) => {
  const url = req.url;
  const ts = new Date().toLocaleTimeString();
  console.log(`[HTTP/1.1] ${ts} 收到请求: ${url}`);

  // 解析延时参数，如 /img.png?d=3000 → 延时 3 秒
  const delay = parseInt(url.split('d=')[1]) || 0;

  if (url.startsWith('/img')) {
    setTimeout(() => {
      // 返回 1x1 像素透明 GIF
      const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
      res.writeHead(200, {
        'Content-Type': 'image/gif',
        'Content-Length': gif.length,
      });
      res.end(gif);
      console.log(`[HTTP/1.1] ${ts} 完成: ${url} (${delay}ms)`);
    }, delay);
  } else if (url === '/slow.js') {
    setTimeout(() => {
      res.writeHead(200, { 'Content-Type': 'application/javascript' });
      res.end(`// slow.js 完成于 ${new Date().toLocaleTimeString()}`);
      console.log(`[HTTP/1.1] ${url} 响应完成`);
    }, 5000);
  } else {
    // 返回测试页面
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>HTTP/1.1 队头阻塞测试</title>
        <style>
          body { font-family: sans-serif; padding: 20px; }
          .info { background: #fff3cd; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #ffc107; }
          .tip { background: #e8f5e9; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #4caf50; }
          h2 { margin-top: 30px; }
          .note { color: #666; font-size: 14px; }
        </style>
      </head>
      <body>
        <h1>🔥 HTTP/1.1 队头阻塞（HOL Blocking）测试</h1>

        <div class="tip">
          <strong>👀 关键操作：</strong>打开 <strong>DevTools → Network</strong> 面板，
          观察下面 23 个图片的加载 Waterfall（时间线）！
        </div>

        <div class="info">
          <strong>预期现象（瀑布流分 4 波）：</strong><br>
          <ol>
            <li><strong>第 1 波（img1~6，3000ms）</strong> → 占满 6 个连接，全部在跑</li>
            <li><strong>第 2 波（img7~12，1000ms）</strong> → 等第 1 波完成才能发出，耗时 ≈ 3000+1000ms</li>
            <li><strong>第 3 波（img13~18，2000ms）</strong> → 等第 2 波完成，耗时 ≈ 4000+2000ms</li>
            <li><strong>第 4 波（img19~23，2000ms）</strong> → 等第 3 波完成，耗时 ≈ 6000+2000ms</li>
          </ol>
          <p style="color:red; font-weight:bold;">总耗时 ≈ 8s，而不是最快的 1s！这就是 HTTP/1.1 队头阻塞</p>
        </div>

        <!-- 第 1 波：6 个慢图片，各 3 秒，占满 6 个连接 -->
        <img src="/img1?d=3000" alt="">
        <img src="/img2?d=3000" alt="">
        <img src="/img3?d=3000" alt="">
        <img src="/img4?d=3000" alt="">
        <img src="/img5?d=3000" alt="">
        <img src="/img6?d=3000" alt="">

        <!-- 第 2 波：6 个中速图片，各 1 秒，排队等待 -->
        <img src="/img7?d=1000" alt="">
        <img src="/img8?d=1000" alt="">
        <img src="/img9?d=1000" alt="">
        <img src="/img10?d=1000" alt="">
        <img src="/img11?d=1000" alt="">
        <img src="/img12?d=1000" alt="">

        <!-- 第 3 波：6 个中慢图片，各 2 秒，继续排队 -->
        <img src="/img13?d=2000" alt="">
        <img src="/img14?d=2000" alt="">
        <img src="/img15?d=2000" alt="">
        <img src="/img16?d=2000" alt="">
        <img src="/img17?d=2000" alt="">
        <img src="/img18?d=2000" alt="">

        <!-- 第 4 波：5 个中慢图片，各 2 秒，最后排队 -->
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
              '（被队头阻塞拖长到约 8 秒）';
          };
        </script>
      </body>
      </html>
    `);
  }
});

http1Server.listen(8081, () => {
  console.log('HTTP/1.1 服务器: http://localhost:8081');
});

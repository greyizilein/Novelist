// A small stand-in for KoboldCpp, used by tests and for trying the app without a GPU.
// It answers the same addresses and streams the same message shapes, as checked against the real
// KoboldCpp 1.125.1 on 2 December 2026.
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const REPLY =
  'A single line of footprints led away from the rim, bare feet, small, pressed deep at the toes as if whoever made them had been running. Amara counted eleven steps before the sand swallowed the trail.';

export function startMock({
  port = 5099,
  model = 'koboldcpp/Llama-3-Lumimaid-8B-v0.1.q4_k_m',
  delayMs = 25,
  reply = REPLY,
} = {}) {
  const started = Date.now();
  const seen = { prompts: [] };

  const server = http.createServer((req, res) => {
    const origin = req.headers.origin ?? '*';
    res.setHeader('access-control-allow-origin', origin);
    res.setHeader('access-control-allow-credentials', 'true');
    res.setHeader('access-control-allow-methods', '*');
    res.setHeader('access-control-allow-headers', '*');
    res.setHeader('vary', 'Origin');
    const json = (obj, status = 200) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(obj));
    };

    if (req.method === 'OPTIONS') return json({});
    const path = new URL(req.url, 'http://x').pathname;

    if (path === '/api/v1/model') return json({ result: model });
    if (path === '/api/extra/version') {
      return json({ result: 'KoboldCpp', version: '1.125.1', protected: false, llm: true });
    }
    if (path === '/api/extra/true_max_context_length') return json({ value: 8192 });
    if (path === '/api/extra/perf') {
      return json({
        last_eval_speed: 38.2,
        idle: 1,
        uptime: (Date.now() - started) / 1000,
      });
    }
    if (path === '/__mock/prompts') return json(seen.prompts);

    if (path === '/api/extra/generate/stream' && req.method === 'POST') {
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        let payload;
        try {
          payload = JSON.parse(body);
        } catch {
          return json({ error: 'bad json' }, 400);
        }
        seen.prompts.push(payload);
        res.writeHead(200, {
          'content-type': 'text/event-stream',
          'cache-control': 'no-store',
          connection: 'keep-alive',
        });
        const words = reply
          .split(' ')
          .slice(0, Math.max(1, Math.floor((payload.max_length ?? 60) / 2)));
        let i = 0;
        const timer = setInterval(() => {
          if (i >= words.length) {
            res.write(
              `event: message\ndata: ${JSON.stringify({ token: '', finish_reason: 'length' })}\n\n`,
            );
            clearInterval(timer);
            return res.end();
          }
          const token = (i === 0 ? '' : ' ') + words[i++];
          res.write(`event: message\ndata: ${JSON.stringify({ token, finish_reason: null })}\n\n`);
        }, delayMs);
        res.on('close', () => clearInterval(timer));
      });
      return;
    }
    json({ error: 'not found' }, 404);
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      resolve({
        url: `http://127.0.0.1:${server.address().port}`,
        seen,
        close: () =>
          new Promise((r) => {
            server.closeAllConnections?.();
            server.close(r);
          }),
      });
    });
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 5099);
  const { url } = await startMock({ port, model: process.env.MODEL ?? undefined });
  console.log(`Mock KoboldCpp running at ${url}`);
}

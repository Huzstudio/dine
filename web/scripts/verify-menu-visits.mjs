// Isolated HTTP contract check: real production Next app and a synthetic ingestion peer.
import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
const key = randomBytes(48).toString('base64'),
  received = [];
let fail = false;
const backend = http.createServer(async (request, response) => {
  if (request.url !== '/dine/v1/public/menu-visits') {
    response.writeHead(404).end();
    return;
  }
  let body = '';
  for await (const chunk of request) body += chunk;
  const time = request.headers['x-visit-time'];
  assert.equal(
    request.headers['x-visit-signature'],
    createHmac('sha256', Buffer.from(key, 'base64'))
      .update(`menu-visit.write\n${time}\n${body}`)
      .digest('hex'),
  );
  received.push(JSON.parse(body));
  response.writeHead(fail ? 503 : 204).end();
});
await new Promise((resolve) => backend.listen(0, '127.0.0.1', resolve));
const listener = http.createServer();
await new Promise((resolve) => listener.listen(0, '127.0.0.1', resolve));
const port = listener.address().port;
await new Promise((resolve) => listener.close(resolve));
const host = `fixture-dine.localhost:${port}`,
  origin = `http://${host}`;
const app = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)],
  {
    env: {
      ...process.env,
      DINE_LOCAL_DEVELOPMENT: 'true',
      DINE_APP_ORIGIN: `http://127.0.0.1:${port}`,
      DINE_PUBLIC_MENU_ORIGIN: `http://localhost:${port}`,
      DINE_BACKEND_ORIGIN: `http://127.0.0.1:${backend.address().port}`,
      DINE_VISIT_SIGNING_KEY: key,
      DINE_SESSION_PASSWORD: 'synthetic-independent-secret-for-isolated-visits-test',
      DINE_ISSUER: 'http://127.0.0.1:5301/',
    },
    stdio: 'ignore',
  },
);
async function send(path, headers = {}, body = undefined) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        host: '127.0.0.1',
        port,
        path,
        method: body === undefined ? 'GET' : 'POST',
        headers: { Host: host, ...headers },
      },
      (response) => {
        response.resume();
        response.on('end', () =>
          resolve({ status: response.statusCode, headers: response.headers }),
        );
      },
    );
    request.on('error', reject);
    request.end(body);
  });
}
try {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (app.exitCode !== null) throw new Error('Isolated Next process exited');
    try {
      await send('/_visit');
      break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    if (attempt === 119) throw new Error('Next readiness timeout');
  }
  const input = JSON.stringify({ id: randomUUID(), menuId: randomUUID() });
  const headers = {
    Origin: origin,
    'Content-Type': 'application/json',
    'User-Agent': 'Synthetic Safari iPhone',
    'X-Real-IP': '192.0.2.12',
  };
  const first = await send('/_visit', headers, input);
  assert.equal(first.status, 204);
  assert.equal(received.length, 1);
  assert.equal(received[0].hostname, 'fixture-dine.localhost');
  assert.equal(Object.hasOwn(received[0], 'ip'), false);
  const cookie = first.headers['set-cookie'][0];
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=strict/i);
  assert.match(cookie, /Max-Age=2592000/i);
  assert.doesNotMatch(cookie, /Domain=/i);
  const second = await send('/_visit', { ...headers, Cookie: cookie.split(';')[0] }, input);
  assert.equal(second.status, 204);
  assert.equal(received[1].visitor, received[0].visitor);
  assert.equal(Object.hasOwn(received[1], 'ip'), false);
  assert.equal(second.headers['set-cookie'], undefined);
  assert.equal(
    (await send('/_visit', { ...headers, Origin: 'https://untrusted.example' }, input)).status,
    403,
  );
  assert.equal(received.length, 2);
  assert.equal((await send('/sites/fixture-dine.localhost/visit', headers, input)).status, 404);
  fail = true;
  assert.equal((await send('/_visit', headers, input)).status, 503);
  console.log(
    'Production Next visit routing, signing, anonymous cookie reuse, origin and internal-route protection passed with an isolated synthetic peer.',
  );
} finally {
  app.kill('SIGTERM');
  await new Promise((resolve) => app.once('exit', resolve));
  await new Promise((resolve) => backend.close(resolve));
}

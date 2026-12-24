// Isolated Next production router test. Uses synthetic data/cookies, never Supabase.
import { mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import assert from 'node:assert/strict';
import { chromium, webkit } from '@playwright/test';

const root = process.cwd();
const next = path.join(root, 'node_modules/next/dist/bin/next');
const source = readFileSync(path.join(root, 'app/dine/dashboard/menu/page.tsx'), 'utf8');
const ttl = Number(source.match(/unstable_dynamicStaleTime\s*=\s*(\d+)/)?.[1]);
assert.equal(ttl, 1800);
const logoutSource = readFileSync(path.join(root, 'app/dine/auth/actions.ts'), 'utf8');
assert.match(
  logoutSource.slice(logoutSource.indexOf('export async function logout')),
  /revalidatePath\('\/', 'layout'\)/,
);
const dir = await mkdtemp(path.join(tmpdir(), 'dine-router-cache-'));
let server;
try {
  await symlink(path.join(root, 'node_modules'), path.join(dir, 'node_modules'));
  const files = {
    'package.json': JSON.stringify({ private: true }),
    'next.config.mjs': `export default { turbopack: { root: ${JSON.stringify(dir)} } };`,
    'app/layout.jsx': `import Link from 'next/link';
export default function Layout({children}) { return <html><body>
<Link href="/a" prefetch={false}>Page A</Link><Link href="/b" prefetch={false}>Page B</Link>{children}
</body></html>; }`,
    'app/actions.js': `'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
export async function mutate() { revalidatePath('/a'); }
export async function logout() { (await cookies()).delete('fixture-session'); revalidatePath('/', 'layout'); redirect('/login'); }
export async function login() { (await cookies()).set('fixture-session','account-b'); redirect('/a'); }`,
    'app/a/page.jsx': `import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { mutate, logout } from '../actions';
export const unstable_dynamicStaleTime = ${ttl};
export default async function A() { const user=(await cookies()).get('fixture-session')?.value || 'account-a';
return <main><p id="user">{user}</p><p id="render">{randomUUID()}</p>
<form action={mutate}><button>Save</button></form><form action={logout}><button>Logout</button></form></main>; }`,
    'app/b/page.jsx': `import { cookies } from 'next/headers';
export const unstable_dynamicStaleTime = ${ttl};
export default async function B() { await cookies(); return <main>Other page</main>; }`,
    'app/login/page.jsx': `import {login} from '../actions';
export default function Login() { return <form action={login}><button>Login B</button></form>; }`,
  };
  for (const [file, contents] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(dir, file)), { recursive: true });
    await writeFile(path.join(dir, file), contents);
  }
  const build = spawnSync(process.execPath, [next, 'build', '--webpack'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' },
  });
  assert.equal(build.status, 0, build.stdout + build.stderr);
  const probe = createServer();
  await new Promise((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise((resolve) => probe.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  server = spawn(
    process.execPath,
    [next, 'start', '--hostname', '127.0.0.1', '--port', String(port)],
    { cwd: dir, stdio: 'ignore' },
  );
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if ((await fetch(origin + '/login')).ok) break;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  for (const [name, engine] of [
    ['Chromium', chromium],
    ['WebKit', webkit],
  ]) {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage();
      await page.goto(origin + '/a');
      const first = await page.locator('#render').textContent();
      await page.getByRole('link', { name: 'Page B' }).click();
      await page.waitForURL('**/b');
      await page.clock.install();
      await page.clock.fastForward(29 * 60 * 1000);
      await page.getByRole('link', { name: 'Page A' }).click();
      await page.waitForURL('**/a');
      assert.equal(
        await page.locator('#render').textContent(),
        first,
        'Repeat visit at 29 minutes must reuse the server payload',
      );
      await page.getByRole('link', { name: 'Page B' }).click();
      await page.waitForURL('**/b');
      await page.clock.fastForward(2 * 60 * 1000);
      await page.getByRole('link', { name: 'Page A' }).click();
      await page.waitForURL('**/a');
      const expired = await page.locator('#render').textContent();
      assert.notEqual(expired, first, 'Expired payload must be fetched again');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.waitForFunction(
        (previous) => document.querySelector('#render')?.textContent !== previous,
        expired,
      );
      await page.getByRole('button', { name: 'Logout', exact: true }).click();
      await page.waitForURL('**/login');
      await page.getByRole('button', { name: 'Login B', exact: true }).click();
      await page.waitForURL('**/a');
      assert.equal(
        await page.locator('#user').textContent(),
        'account-b',
        'Logout must discard the previous account payload',
      );
      console.log(
        `${name}: repeat visit, save invalidation, 30-minute expiry and account switch passed`,
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  if (server) {
    server.kill('SIGTERM');
    await new Promise((resolve) => server.once('exit', resolve));
  }
  await rm(dir, { recursive: true, force: true });
}

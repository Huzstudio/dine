import { isPublicSitePath } from '../../lib/site/routes.ts';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { filesAt, parseCss } from './analyze.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)),
  fixture = path.join(root, 'tests/design-system'),
  output = path.join(root, 'test-results/design-system-bundle');
const require = createRequire(import.meta.url),
  w = require('next/dist/compiled/webpack/webpack'),
  webpack = w.webpack ?? w.default;
await new Promise((resolve, reject) =>
  webpack(
    {
      mode: 'development',
      devtool: false,
      // Fixture never loads an external CAPTCHA or production credentials.
      plugins: [
        new webpack.DefinePlugin({
          'process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY': JSON.stringify(''),
        }),
      ],
      entry: path.join(fixture, 'fixture.tsx'),
      output: { path: output, filename: 'fixture.js' },
      resolve: {
        alias: {
          '@/app/dine/(marketing)/contact/actions$': path.join(fixture, 'contact-mocks.ts'),
          '@/app/dine/dashboard/menu/actions$': path.join(fixture, 'menu-list-mocks.ts'),
          '@/app/dine/dashboard/launch-actions$': path.join(fixture, 'menu-list-mocks.ts'),
          '@/app/dine/dashboard/menu/publication-actions$': path.join(
            fixture,
            'menu-list-mocks.ts',
          ),
          '@/app/dine/dashboard/settings/billing/actions$': path.join(
            fixture,
            'billing-center-mocks.ts',
          ),
          '@/app/dine/dashboard/membership/actions$': path.join(fixture, 'checkout-mocks.ts'),
          '@/app/dine/dashboard/settings/membership/actions$': path.join(
            fixture,
            'membership-mocks.ts',
          ),
          '@/app/dine/dashboard/menu/experience-actions$': path.join(
            fixture,
            'experience-mocks.ts',
          ),
          '@/components/billing/plan-action$': path.join(fixture, 'billing-mocks.tsx'),
          '@/app/dine/auth/actions$': path.join(fixture, 'account-mocks.ts'),
          '@/app/dine/dashboard/settings/operations/batch-actions$': path.join(
            fixture,
            'search-mocks.ts',
          ),
          'next/navigation$': path.join(fixture, 'experience-mocks.ts'),
          '@/components/i18n/language-picker$': path.join(fixture, 'i18n.ts'),
          '@': root,
          'next/link$': path.join(fixture, 'link.tsx'),
          'next/image$': path.join(fixture, 'image.tsx'),
          '@/components/i18n/provider$': path.join(fixture, 'i18n.ts'),
        },
        extensions: ['.tsx', '.ts', '.js'],
      },
      module: {
        rules: [
          { test: /\.tsx?$/, use: [path.join(fixture, 'tsx-loader.mjs')] },
          { test: /\.css$/, use: [path.join(fixture, 'css-loader.mjs')] },
        ],
      },
    },
    (error, stats) =>
      error || stats.hasErrors()
        ? reject(error ?? new Error(stats.toString({ all: false, errors: true })))
        : resolve(),
  ),
);
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/styles/tokens.css"><link rel="stylesheet" href="/app/globals.css"><link rel="stylesheet" href="/app/design-system.css"><link rel="stylesheet" href="/app/dashboard-design.css"><link rel="stylesheet" href="/app/dashboard-polish.css"><link rel="stylesheet" href="/app/menu-templates.css"><link rel="stylesheet" href="/app/dine/dashboard/settings/operations/operations.css"><style>@font-face{font-family:DSManrope;src:url('/app/fonts/manrope/Manrope-Variable.ttf');font-weight:200 800;font-style:normal;font-display:swap}body{--font-manrope:DSManrope}main{padding:16px;max-width:960px;margin:auto}h1{font-size:24px;line-height:32px}.fixture-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:24px}.fixture-grid section{display:grid;align-content:start;gap:12px;min-width:0}.fixture-dark{padding:8px;background:var(--color-sidebar)}.fixture-composite{display:flex;border:1px solid var(--ui-border-default);border-radius:16px}.fixture-composite:focus-within{outline:2px solid var(--ui-focus-ring)}[data-check=card]{min-width:0}</style></head><body><div id="root"></div><script src="/fixture.js"></script></body></html>`;
const declarations = [];
for (const [file, source] of filesAt(root))
  if (file.endsWith('.css'))
    parseCss(source, file).walkDecls((d) => {
      if (d.prop.startsWith('--') || d.parent.type === 'atrule') return;
      declarations.push({ file, line: d.source.start.line, property: d.prop, value: d.value });
    });
const { qrOptionsSchema } = await import('../../lib/qr/options.ts');
const { qrSvg, qrPng } = await import('../../lib/qr/render.ts');
const { qrPosterSvg, qrPosterPng, qrPosterPdf } = await import('../../lib/qr/poster.ts');
const { qrPdf } = await import('../../lib/qr/pdf.ts');
const server = http.createServer(async (request, response) => {
  const requestedPath = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  const pathname = /^\/(dashboard|onboarding|auth|api)(?:\/|$)/.test(requestedPath)
    ? '/dine' + requestedPath
    : requestedPath;
  if (pathname === '/bahce-reference.html' || pathname === '/bahce-media/logo') {
    const reference = path.join(fixture, 'bahce-reference');
    response.setHeader('Content-Type', pathname.endsWith('.html') ? 'text/html' : 'image/svg+xml');
    response.end(
      fs.readFileSync(
        path.join(reference, pathname.endsWith('.html') ? 'reference.html' : 'logo.svg'),
      ),
    );
    return;
  }
  if (pathname === '/dine/dashboard/apps/qr/export') {
    // Fixed synthetic link only: never connects to a real account or writes data.
    try {
      const query = new URL(request.url, 'http://localhost').searchParams;
      const format = query.get('format');
      query.delete('format');
      query.delete('download');
      const options = qrOptionsSchema.parse(Object.fromEntries(query));
      const link = 'https://example.test/dine/q/70a4606d-59b9-443b-a76c-39a0533fc654';
      const poster = options.design !== 'default';
      const bytes =
        format === 'pdf'
          ? await (poster ? qrPosterPdf : qrPdf)(link, options, 'TEST')
          : format === 'png'
            ? await (poster ? qrPosterPng : qrPng)(link, options)
            : await (poster ? qrPosterSvg : qrSvg)(link, options);
      response.setHeader(
        'Content-Type',
        format === 'pdf' ? 'application/pdf' : format === 'png' ? 'image/png' : 'image/svg+xml',
      );
      response.end(bytes);
    } catch {
      response.writeHead(400);
      response.end('Invalid fixture request');
    }
    return;
  }
  if (pathname.startsWith('/fixture-media/')) {
    response.setHeader('Content-Type', 'image/svg+xml');
    response.end(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="currentColor"/></svg>',
    );
    return;
  }
  if (pathname === '/declarations.json') {
    response.setHeader('Content-Type', 'application/json');
    response.end(JSON.stringify(declarations));
    return;
  }
  if (
    new URL(request.url, 'http://localhost').searchParams.has('live-search') ||
    pathname === '/' ||
    (pathname !== '/dine' && pathname !== '/dine/' && isPublicSitePath(pathname)) ||
    pathname.startsWith('/dine/dashboard/apps/qr/edit/')
  ) {
    response.setHeader('Content-Type', 'text/html');
    response.end(html);
    return;
  }
  const file =
    pathname === '/fixture.js'
      ? path.join(output, 'fixture.js')
      : path.resolve(
          root,
          pathname.startsWith('/icons/') ||
            pathname === '/brand/dine-text-symbol-logo.svg' ||
            pathname === '/design-system/dine-logo.svg' ||
            pathname.startsWith('/images/menu/') ||
            pathname === '/images/site/demo-qr.png' ||
            pathname.startsWith('/images/qr/') ||
            pathname.startsWith('/images/billing/')
            ? 'public' + pathname
            : '.' + pathname,
        );
  if (
    !file.startsWith(root) ||
    !(
      /\.(?:css|ttf|woff2)$/.test(file) ||
      file.startsWith(path.join(root, 'public/icons/')) ||
      (file.startsWith(path.join(root, 'public/images/menu/')) && /\.(?:webp|png)$/.test(file)) ||
      file === path.join(root, 'public/images/site/demo-qr.png') ||
      file === path.join(root, 'public/brand/dine-text-symbol-logo.svg') ||
      file === path.join(root, 'public/design-system/dine-logo.svg') ||
      (file.startsWith(path.join(root, 'public/images/qr/')) && /\.(?:png|webp)$/.test(file)) ||
      (file.startsWith(path.join(root, 'public/images/billing/')) && /\.webp$/.test(file)) ||
      file === path.join(output, 'fixture.js')
    ) ||
    !fs.existsSync(file)
  ) {
    response.writeHead(404);
    response.end();
    return;
  }
  response.setHeader(
    'Content-Type',
    file.endsWith('.js')
      ? 'text/javascript'
      : file.endsWith('.css')
        ? 'text/css'
        : file.endsWith('.png')
          ? 'image/png'
          : file.endsWith('.webp')
            ? 'image/webp'
            : file.endsWith('.svg')
              ? 'image/svg+xml'
              : file.endsWith('.woff2')
                ? 'font/woff2'
                : 'font/ttf',
  );
  response.end(fs.readFileSync(file));
});
server.listen(Number(process.env.DS_PREVIEW_PORT ?? 3014), '127.0.0.1', () =>
  console.log(
    'Read-only isolated UI fixture: http://127.0.0.1:' + (process.env.DS_PREVIEW_PORT ?? 3014),
  ),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => server.close(() => process.exit(0)));

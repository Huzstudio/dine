import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
function* sources(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* sources(file);
    else if (/\.tsx?$/.test(file) && !file.endsWith('.test.ts')) yield file;
  }
}
test('Dine frontend contains no identity, payment, storage provider or Vercel SDK imports', () => {
  const root = new URL('../../', import.meta.url).pathname;
  const failures = [];
  for (const directory of ['app', 'components', 'lib'])
    for (const file of sources(path.join(root, directory))) {
      const source = ts.createSourceFile(
        file,
        fs.readFileSync(file, 'utf8'),
        ts.ScriptTarget.Latest,
        true,
      );
      function visit(node) {
        if (
          ts.isImportDeclaration(node) &&
          ts.isStringLiteral(node.moduleSpecifier) &&
          /^@(supabase|aws-sdk|polar-sh|vercel)\//.test(node.moduleSpecifier.text)
        )
          failures.push(path.relative(root, file) + ':' + node.moduleSpecifier.text);
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  assert.deepEqual(failures, []);
  const dependencies = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
  ).dependencies;
  assert.equal(
    Object.keys(dependencies).some((name) => /^@(supabase|aws-sdk|polar-sh|vercel)\//.test(name)),
    false,
  );
});

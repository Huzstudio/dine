import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const load = createRequire(import.meta.url);

// Compile the real TSX components for Node contract tests; no browser or backend fixture.
load.extensions['.tsx'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  });
  module._compile(result.outputText, filename);
};
load.extensions['.css'] = (module, filename) => {
  const names = [...fs.readFileSync(filename, 'utf8').matchAll(/\.([a-zA-Z][\w]*)/g)];
  module.exports = {
    __esModule: true,
    default: Object.fromEntries(names.map(([, name]) => [name, name])),
  };
};
const { Input } = load('../../components/ui/input.tsx');
const { Textarea } = load('../../components/ui/textarea.tsx');
const html = (component, props) => renderToStaticMarkup(React.createElement(component, props));

test('Input preserves native constraints, ref and event callbacks', () => {
  const ref = React.createRef();
  const onChange = () => {};
  const onBlur = () => {};
  const input = Input({
    name: 'email',
    type: 'email',
    required: true,
    maxLength: 254,
    pattern: '.+@.+',
    'aria-describedby': 'help',
    ref,
    onChange,
    onBlur,
  });
  for (const [key, value] of Object.entries({
    name: 'email',
    type: 'email',
    required: true,
    maxLength: 254,
    pattern: '.+@.+',
    'aria-describedby': 'help',
    ref,
    onChange,
    onBlur,
  }))
    assert.equal(input.props[key], value);
});

test('Input error takes precedence over success for boolean and string aria-invalid', () => {
  for (const invalid of [true, 'true']) {
    const input = Input({ status: 'success', 'aria-invalid': invalid });
    assert.equal(input.props['data-status'], 'error');
    assert.equal(input.props['aria-invalid'], true);
  }
  assert.equal(Input({ status: 'error' }).props['aria-invalid'], true);
});

test('Input preserves other valid ARIA invalid values', () => {
  for (const invalid of ['grammar', 'spelling', false, 'false'])
    assert.equal(Input({ 'aria-invalid': invalid }).props['aria-invalid'], invalid);
});

test('Input icon and floating label retain native input identity and decorative icons', () => {
  const markup = html(Input, { id: 'field', floatingLabel: 'Name', icon: 'add', endIcon: 'check' });
  assert.match(markup, /^<label /);
  assert.match(markup, /<input[^>]*id="field"/);
  assert.match(markup, />Name<\/span>/);
  assert.equal((markup.match(/aria-hidden="true"/g) || []).length, 2);
});

test('Textarea supports status with the same error precedence as Input', () => {
  for (const invalid of [true, 'true']) {
    const textarea = Textarea({ status: 'success', 'aria-invalid': invalid });
    assert.equal(textarea.props['data-status'], 'error');
    assert.equal(textarea.props['aria-invalid'], true);
  }
  assert.equal(Textarea({ status: 'error' }).props['aria-invalid'], true);
  assert.equal(Textarea({ status: 'success' }).props['data-status'], 'success');
});

test('Textarea preserves native rows, length limits, labels, ref and controlled handler', () => {
  const ref = React.createRef();
  const onChange = () => {};
  const props = {
    id: 'description',
    name: 'description',
    rows: 4,
    maxLength: 20,
    required: true,
    value: 'Text',
    'aria-describedby': 'count',
    ref,
    onChange,
  };
  const element = Textarea(props);
  for (const [key, value] of Object.entries(props)) assert.equal(element.props[key], value);
});

test('Uncontrolled Input and Textarea values and disabled state survive server rendering', () => {
  assert.match(html(Input, { defaultValue: 'Name', disabled: true }), /value="Name"/);
  assert.match(
    html(Textarea, { defaultValue: 'Description', disabled: true }),
    />Description<\/textarea>/,
  );
  assert.match(html(Textarea, { disabled: true }), /disabled=""/);
});

test('Input/Textarea appearance source contains no hardcoded color or important declaration', () => {
  const css = fs.readFileSync(
    new URL('../../components/ui/input.module.css', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(css, /#[\da-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla)\s*\(|!important/i);
});

test('Input size and customer surface are opt-in and preserve native size', () => {
  const input = Input({ controlSize: 'large', surface: 'customer', size: 32 });
  assert.match(input.props.className, /large/);
  assert.match(input.props.className, /customer/);
  assert.equal(input.props.size, 32);
  assert.equal(input.props.controlSize, undefined);
  assert.equal(input.props.surface, undefined);
  const native = Input({ type: 'checkbox', controlSize: 'large', surface: 'customer' });
  assert.doesNotMatch(native.props.className, /large|customer|control/);
});

test('Adornment preserves input semantics, ref, handlers and descriptive relationship', () => {
  const ref = React.createRef();
  const onChange = () => {};
  const suffix = React.createElement('span', { id: 'currency', 'aria-label': 'TRY' }, '₺');
  const wrapper = Input({
    id: 'price',
    ref,
    onChange,
    required: true,
    'aria-describedby': 'currency',
    endAdornment: suffix,
  });
  const input = wrapper.props.children[0];
  assert.equal(input.type, 'input');
  assert.equal(input.props.ref, ref);
  assert.equal(input.props.onChange, onChange);
  assert.equal(input.props.required, true);
  assert.equal(input.props['aria-describedby'], 'currency');
  assert.equal(wrapper.props.children[1].props.children, suffix);
  assert.equal(input.props.endAdornment, undefined);
});

test('Embedded appearance preserves native required, disabled and error semantics', () => {
  const input = Input({
    appearance: 'embedded',
    required: true,
    disabled: true,
    status: 'success',
    'aria-invalid': true,
  });
  assert.match(input.props.className, /embedded/);
  assert.equal(input.props.appearance, undefined);
  assert.equal(input.props.required, true);
  assert.equal(input.props.disabled, true);
  assert.equal(input.props['data-status'], 'error');
});

test('Bounded Textarea remains a native controlled textarea with an opt-in height contract', () => {
  const onChange = () => {};
  const textarea = Textarea({
    heightMode: 'bounded',
    rows: 4,
    value: 'Text',
    onChange,
    maxLength: 2048,
    status: 'success',
    'aria-invalid': true,
  });
  assert.match(textarea.props.className, /bounded/);
  assert.equal(textarea.props.heightMode, undefined);
  assert.equal(textarea.props.rows, 4);
  assert.equal(textarea.props.onChange, onChange);
  assert.equal(textarea.props.value, 'Text');
  assert.equal(textarea.props['data-status'], 'error');
  assert.doesNotMatch(Textarea({}).props.className, /bounded/);
});

test('Floating label retains its 56px contract when large size is requested', () => {
  const markup = html(Input, { floatingLabel: 'Name', controlSize: 'large' });
  assert.doesNotMatch(markup, /(?:class="[^"]*\blarge\b)/);
  assert.match(markup, /floatingControl/);
});

test('Customer surface belongs to the icon shell as well as its native input', () => {
  const shell = Input({ surface: 'customer', icon: 'add', status: 'error', disabled: true });
  assert.match(shell.props.className, /customer/);
  const input = shell.props.children[1].props.children[1];
  assert.equal(input.props.disabled, true);
  assert.equal(input.props['data-status'], 'error');
  assert.match(input.props.className, /customer/);
});

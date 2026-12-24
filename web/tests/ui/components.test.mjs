import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const load = createRequire(import.meta.url);
load.extensions['.tsx'] = load.extensions['.ts'] = (module, filename) => {
  const result = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  });
  module._compile(
    result.outputText.replace(
      /require\("@\//g,
      `require("${new URL('../../', import.meta.url).pathname}`,
    ),
    filename,
  );
};
load.extensions['.css'] = (module, filename) => {
  const names = [...fs.readFileSync(filename, 'utf8').matchAll(/\.([a-zA-Z_][\w-]*)/g)];
  module.exports = {
    __esModule: true,
    default: Object.fromEntries(names.map(([, name]) => [name, `local_${name}`])),
  };
};
const { Button, ButtonLink, ButtonSurface, Spinner } = load('../../components/ui/button.tsx');
const { Badge } = load('../../components/ui/badge.tsx');
const { Checkbox } = load('../../components/ui/checkbox.tsx');
const { Panel, Card } = load('../../components/ui/panel.tsx');
const { componentClasses } = load('../../components/ui/component-classes.ts');
const html = (component, props) => renderToStaticMarkup(React.createElement(component, props));

test('Button preserves native form/ref callbacks while loading controls busy and disabled', () => {
  const ref = React.createRef();
  const onClick = () => {};
  const button = Button({
    ref,
    onClick,
    name: 'action',
    value: 'publish',
    form: 'form',
    type: 'submit',
    loading: true,
    children: 'Save',
  });
  for (const [name, value] of Object.entries({
    ref,
    onClick,
    name: 'action',
    value: 'publish',
    form: 'form',
    type: 'submit',
  }))
    assert.equal(button.props[name], value);
  assert.equal(button.props.disabled, true);
  assert.equal(button.props['aria-busy'], true);
  assert.match(button.props.className, /local_ui-button/);
});
test('Button variants, full width and icon only remain explicit APIs', () => {
  for (const variant of ['primary', 'light', 'blue', 'green', 'danger', 'purple']) {
    const markup = html(Button, {
      variant,
      fullWidth: true,
      icon: 'add',
      iconOnly: true,
      'aria-label': 'Add',
    });
    assert.match(
      markup,
      new RegExp(`${variant === 'primary' ? '' : 'local_'}ui-button--${variant}`),
    );
    assert.match(markup, /local_ui-button--full/);
    assert.match(markup, /aria-label="Add"/);
  }
});
test('ButtonLink remains an anchor, preserves href/target/download/ref and never inserts a button', () => {
  const markup = html(ButtonLink, {
    href: '/menu',
    target: '_blank',
    rel: 'noreferrer',
    download: true,
    children: 'Menu',
    variant: 'light',
  });
  assert.match(markup, /^<a /);
  assert.match(markup, /href="\/menu"/);
  assert.match(markup, /download=""/);
  assert.doesNotMatch(markup, /<button/);
  const ref = React.createRef();
  const link = ButtonLink({ href: '/menu', ref, target: '_blank', download: true });
  assert.equal(link.props.href, '/menu');
  assert.equal(link.props.ref, ref);
  assert.equal(link.props.target, '_blank');
  assert.equal(link.props.download, true);
  const clientMarkup = html(ButtonLink, { href: '/menu', navigation: 'client', children: 'Menu' });
  assert.match(clientMarkup, /^<a /);
  assert.match(clientMarkup, /href="\/menu"/);
  assert.doesNotMatch(clientMarkup, /<button/);
});
test('Illustrated button surface and spinner remain noninteractive', () => {
  assert.equal(ButtonSurface({}).type, 'span');
  assert.equal(Spinner({}).props['aria-hidden'], 'true');
});
test('Badge has a single variant owner and preserves native accessibility attributes', () => {
  const badge = Badge({ variant: 'green', role: 'status', 'aria-live': 'polite' });
  assert.match(badge.props.className, /local_ui-badge--green/);
  assert.equal(badge.props.role, 'status');
});
test('Checkbox retains native controlled/uncontrolled handlers, ref and validation props', () => {
  const ref = React.createRef(),
    onChange = () => {};
  const element = Checkbox({
    checked: true,
    onChange,
    required: true,
    name: 'confirmed',
    ref,
    disabled: true,
  });
  for (const [name, value] of Object.entries({
    checked: true,
    onChange,
    required: true,
    name: 'confirmed',
    ref,
    disabled: true,
  }))
    assert.equal(element.props[name], value);
  assert.equal(element.props.type, 'checkbox');
  assert.equal(element.props.role, 'switch');
  assert.match(html(Checkbox, { defaultChecked: true, name: 'choice' }), /checked=""/);
});
test('Existing panel/card compositions retain section semantics and native attributes', () => {
  for (const component of [Panel, Card]) {
    const element = component({ 'aria-label': 'Products', id: 'products' });
    assert.equal(element.type, 'section');
    assert.equal(element.props.id, 'products');
  }
});
test('CSS module bridge retains stable integration hooks without duplicate classes', () => {
  assert.equal(
    componentClasses({ root: 'local_root' }, 'root root external'),
    'root external local_root',
  );
  assert.equal(componentClasses({}, undefined), '');
});

test('Select preserves hidden form value, disabled/loading, ARIA and compact configuration', () => {
  const { Select } = load('../../components/ui/select.tsx');
  const markup = html(Select, {
    name: 'currency',
    defaultValue: 'TRY',
    options: [{ value: 'TRY', label: 'Lira' }],
    loading: true,
    controlSize: 'compact',
    'aria-label': 'Currency',
  });
  assert.match(markup, /type="hidden"[^>]*name="currency"[^>]*value="TRY"/);
  assert.match(markup, /role="combobox"/);
  assert.match(markup, /aria-busy="true"/);
  assert.match(markup, /data-size="compact"/);
  assert.match(markup, /disabled=""/);
  assert.doesNotMatch(markup, /controlSize=/);
});
test('Dialog appearances preserve ARIA relationships without changing the native element', () => {
  const { Dialog } = load('../../components/ui/dialog.tsx');
  for (const appearance of ['standard', 'notification', 'customer']) {
    const markup = html(Dialog, {
      appearance,
      labelledBy: 'title',
      describedBy: 'description',
      children: 'Content',
    });
    assert.match(markup, /^<dialog/);
    assert.match(markup, /aria-labelledby="title"/);
    assert.match(markup, /aria-describedby="description"/);
    if (appearance === 'notification') assert.match(markup, /local_notification/);
    if (appearance === 'customer') assert.doesNotMatch(markup, /local_standardSurface/);
  }
});
test('Dropdown and Toast retain accessible native trigger and live announcement semantics', () => {
  const { Dropdown } = load('../../components/ui/dropdown.tsx');
  const { Toast } = load('../../components/ui/toast.tsx');
  assert.match(
    html(Dropdown, { label: 'Actions', disabled: true, items: [] }),
    /aria-haspopup="menu"/,
  );
  assert.match(
    html(Toast, { title: 'Error', variant: 'error', onDismiss: () => {} }),
    /role="alert"/,
  );
  assert.match(
    html(Toast, { title: 'Success', variant: 'success', onDismiss: () => {} }),
    /role="status"/,
  );
});

test('Documented status filter owns its appearance and cannot accidentally take compact geometry', () => {
  const { Select } = load('../../components/ui/select.tsx');
  const markup = html(Select, {
    appearance: 'filter',
    controlSize: 'compact',
    options: [],
    'aria-label': 'Status',
  });
  assert.match(markup, /data-appearance="filter"/);
  assert.match(markup, /data-size="default"/);
  assert.doesNotMatch(markup, /appearance="default"/);
});

const { EmptyState } = load('../../components/ui/empty-state.tsx');
const { SettingsLink } = load('../../components/settings/settings-link.tsx');
test('EmptyState preserves section semantics, ref and accessible content in both densities', () => {
  const ref = React.createRef();
  for (const compact of [false, true]) {
    const section = EmptyState({
      ref,
      compact,
      role: 'status',
      'aria-label': 'No records',
      children: 'Nothing here',
    });
    assert.equal(section.type, 'section');
    assert.equal(section.props.ref, ref);
    assert.equal(section.props.role, 'status');
    assert.equal(section.props['aria-label'], 'No records');
    assert.equal(section.props.children, 'Nothing here');
    assert.equal(section.props.className.includes('menu-empty--compact'), compact);
    assert.equal(section.props.compact, undefined);
  }
});
test('Settings navigation uses a real link with visible heading and description', () => {
  const markup = html(SettingsLink, {
    href: '/dine/dashboard/settings/account',
    title: 'Account',
    description: 'Profile settings',
    icon: 'User_Person_Filled',
    tone: 'purple',
  });
  assert.match(markup, /href="\/dine\/dashboard\/settings\/account"/);
  assert.match(markup, /<h2[^>]*>Account<\/h2>/);
  assert.match(markup, /<p[^>]*>Profile settings<\/p>/);
  assert.match(markup, /local_settings-link--purple/);
  assert.doesNotMatch(markup, /<button/);
});

test('ButtonLink owns navigation appearance without changing link semantics', () => {
  const markup = html(ButtonLink, {
    href: '/dine/dashboard/menu',
    navigation: 'client',
    variant: 'light',
    children: 'Menus',
  });
  assert.match(markup, /local_ui-button-link/);
  assert.match(markup, /href="\/dine\/dashboard\/menu"/);
  assert.doesNotMatch(markup, /<button/);
});

test('ButtonLink keeps the existing client prefetch opt-out off native anchors', () => {
  const client = ButtonLink({ href: '/preview', navigation: 'client', prefetch: false });
  const native = ButtonLink({ href: '/preview', navigation: 'document', prefetch: false });
  assert.equal(client.props.prefetch, false);
  assert.equal(Object.hasOwn(native.props, 'prefetch'), false);
});

test('Button, link and decorative surface default to the same medium size', () => {
  for (const component of [Button, ButtonLink, ButtonSurface]) {
    assert.match(
      html(component, { href: '/menu', children: 'Save' }),
      /data-ui-button-size="medium"/,
    );
    for (const size of ['small', 'medium', 'large', 'xlarge'])
      assert.match(
        html(component, { href: '/menu', size, children: 'Save' }),
        new RegExp(`data-ui-button-size="${size}"`),
      );
  }
});

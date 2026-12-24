import test from 'node:test';
import assert from 'node:assert/strict';
import { homeSetupState } from './home-setup.ts';
const business = {
  company_name: 'Restoran',
  company_title: '',
  working_hours: '',
  company_description: 'Lezzetlerimiz',
  company_address: '',
  logo_key: 'logo.webp',
  cover_key: 'cover.webp',
  contact_phone: '+905551112233',
};
test('homepage setup reflects stored information and publication availability', () => {
  assert.deepEqual(
    homeSetupState({
      business,
      menus: 1,
      categories: 1,
      products: 1,
      domainReady: true,
      ready: true,
    }),
    { completed: [true, true, true, true], progress: 100, testMode: false },
  );
  assert.equal(
    homeSetupState({
      business,
      menus: 1,
      categories: 0,
      products: 0,
      domainReady: false,
      ready: false,
    }).progress,
    50,
  );
  assert.equal(
    homeSetupState({
      business,
      menus: 1,
      categories: 1,
      products: 1,
      domainReady: false,
      ready: false,
    }).testMode,
    true,
  );
});
test('missing or malformed business data cannot mark restaurant and appearance complete', () => {
  assert.deepEqual(
    homeSetupState({
      business: null,
      menus: 0,
      categories: 0,
      products: 0,
      domainReady: false,
      ready: false,
    }),
    { completed: [false, false, false, false], progress: 0, testMode: true },
  );
  assert.equal(
    homeSetupState({
      business: { ...business, company_name: '' },
      menus: 0,
      categories: 0,
      products: 0,
      domainReady: false,
      ready: false,
    }).progress,
    0,
  );
});

test('contact information, logo and cover are optional for setup and launch readiness', () => {
  assert.deepEqual(
    homeSetupState({
      business: { ...business, logo_key: '', cover_key: '', contact_phone: '', contact_email: '' },
      menus: 1,
      categories: 1,
      products: 1,
      domainReady: true,
      ready: false,
    }),
    { completed: [true, true, true, true], progress: 100, testMode: true },
  );
});

test('setup reaches 100 before publication and stays in test mode', () => {
  assert.deepEqual(
    homeSetupState({
      business,
      menus: 1,
      categories: 1,
      products: 1,
      domainReady: true,
      ready: false,
    }),
    { completed: [true, true, true, true], progress: 100, testMode: true },
  );
});

test('an empty store description does not block setup or publication readiness', () => {
  assert.deepEqual(
    homeSetupState({
      business: { ...business, company_description: '' },
      menus: 1,
      categories: 1,
      products: 1,
      domainReady: true,
      ready: false,
    }),
    { completed: [true, true, true, true], progress: 100, testMode: true },
  );
});

test('inactive or hidden menu contents cannot complete menu preparation', () => {
  const setup = homeSetupState({
    business,
    menus: 2,
    categories: 2,
    products: 2,
    menuReady: false,
    domainReady: true,
    ready: false,
  });
  assert.equal(setup.completed[1], false);
  assert.equal(setup.progress, 75);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, exportJson, importJson } from '../js/store.js';
import { emptyState, addDays, round } from '../js/core.js';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
  };
  return data;
}

const sample = () => ({
  ...emptyState(),
  onboarded: true,
  days: { '2027-01-01': { bp: [{ at: '06:00', sys: 130, dia: 80, pulse: null }], walk: 20, salt: false, med: true } },
  weights: [{ d: '2027-01-01', kg: 70 }],
  lastBackup: '2027-01-01',
});

test('save, load, export and import round trip', () => {
  fakeStorage();
  assert.deepEqual(load(), emptyState());
  assert.equal(save(sample()), true);
  assert.deepEqual(load(), sample());
  assert.deepEqual(importJson(exportJson(sample())), { ok: true, state: sample() });
});

test('corrupted storage is kept aside', () => {
  for (const bad of ['{oops', 'null', '[]', '{"v":2,"days":{}}']) {
    const data = fakeStorage({ 'kora.v1': bad });
    assert.deepEqual(load(), emptyState());
    assert.equal(data.get('kora.v1.bad'), bad);
  }
});

test('foreign files are refused and current data is untouched', () => {
  const data = fakeStorage();
  save(sample());
  const before = data.get('kora.v1');
  for (const text of ['', 'hello', '42', 'null', '[]', '{}', '{"name":"other app"}', '{"v":1}', undefined]) {
    const result = importJson(text);
    assert.equal(result.ok, false, String(text));
    assert.ok(result.message);
  }
  assert.equal(data.get('kora.v1'), before);
});

test('hostile import is sanitised', () => {
  const json = `{"v":1,"evil":1,"__proto__":{"polluted":1},"onboarded":"yes",
    "profile":{"name":"  <img src=x onerror=alert(1)>  ","medicineName":"${'x'.repeat(500)}","startWeightKg":"70",
      "medicineOn":1,"reminder":"25:00","__proto__":{"polluted":1},"extra":true},
    "days":{"__proto__":{"walk":5},"constructor":{"walk":5},"2027-02-30":{"walk":5},"2027-01-02":null,
      "2027-01-03":{"walk":"20","salt":"no","med":false,"bp":"x"},
      "2027-01-04":{"walk":1e999,"__proto__":{"walk":9},"bp":[null,{"at":"06:00","sys":"130","dia":80},
        {"at":"06:00","sys":500,"dia":80},{"at":"<b>","sys":130,"dia":80},
        {"at":"06:01","sys":130,"dia":80,"pulse":"70","note":"x"}]}},
    "weights":[null,{"d":"2027-01-01","kg":"70"},{"d":"nope","kg":70},{"d":"2027-01-01","kg":70,"x":1}],
    "lastBackup":"yesterday"}`;
  const { ok, state } = importJson(json);
  assert.equal(ok, true);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.getPrototypeOf(state.days), Object.prototype);
  assert.deepEqual(state, {
    ...emptyState(),
    profile: { ...emptyState().profile, name: '<img src=x onerror=alert(1)>', medicineName: 'x'.repeat(60) },
    days: { '2027-01-04': { bp: [{ at: '06:01', sys: 130, dia: 80, pulse: null }] } },
    weights: [{ d: '2027-01-01', kg: 70 }],
  });
});

test('NaN values are dropped', () => {
  fakeStorage();
  const state = sample();
  state.days['2027-01-01'].walk = NaN;
  state.weights[0].kg = NaN;
  save(state);
  assert.equal('walk' in load().days['2027-01-01'], false);
  assert.deepEqual(load().weights, []);
});

test('10,000 days survive', () => {
  fakeStorage();
  const state = emptyState();
  for (let i = 0; i < 10000; i++) state.days[addDays('2027-01-01', i)] = { walk: 20 };
  save(state);
  assert.equal(round(load()).total, 10000);
  assert.equal(round(importJson(exportJson(state)).state).total, 10000);
});

test('storage that throws never breaks the app', () => {
  const fail = () => { throw new Error('blocked'); };
  globalThis.localStorage = { getItem: fail, setItem: fail };
  assert.equal(save(sample()), false);
  assert.deepEqual(load(), emptyState());
  globalThis.localStorage = { getItem: () => '{bad', setItem: fail };
  assert.deepEqual(load(), emptyState());
  delete globalThis.localStorage;
  assert.equal(save(sample()), false);
  assert.deepEqual(load(), emptyState());
});

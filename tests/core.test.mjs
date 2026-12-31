import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/core.js';
import { MILESTONES } from '../js/content.js';

const reading = (sys, dia, pulse = null, at = '06:00') => ({ at, sys, dia, pulse });
const withDays = (days) => ({ ...core.emptyState(), days });
const litDays = (n) => withDays(Object.fromEntries(
  Array.from({ length: n }, (_, i) => [core.addDays('2027-01-01', i), { salt: false }])));

test('classify boundaries', () => {
  for (const [sys, dia, want] of [
    [119, 79, 'normal'], [120, 79, 'elevated'], [129, 79, 'elevated'], [130, 79, 'stage1'],
    [129, 80, 'stage1'], [139, 89, 'stage1'], [140, 89, 'stage2'], [139, 90, 'stage2'],
    [180, 120, 'stage2'], [181, 80, 'severe'], [150, 121, 'severe'], [89, 70, 'low'],
    [100, 59, 'low'], [145, 55, 'stage2'],
  ]) assert.equal(core.classify(sys, dia), want, `${sys}/${dia}`);
});

test('checkReading', () => {
  for (const args of [[50, 20], [300, 200], [270, 150], [120, 80, null], [120, 80, 30], [120, 80, 220]]) {
    assert.deepEqual(core.checkReading(...args), { ok: true }, String(args));
  }
  for (const [args, field] of [
    [[49, 30], 'sys'], [[301, 80], 'sys'], [[120.5, 80], 'sys'], [['120', 80], 'sys'], [[NaN, 80], 'sys'],
    [[120, 19], 'dia'], [[250, 201], 'dia'], [[80, 80], 'dia'], [[120, 80, 29], 'pulse'], [[120, 80, 221], 'pulse'],
  ]) assert.equal(core.checkReading(...args).field, field, String(args));
});

test('beads and rounds', () => {
  for (const [total, number, beads, complete] of [
    [0, 1, 0, false], [1, 1, 1, false], [107, 1, 107, false], [108, 1, 108, true],
    [109, 2, 1, false], [216, 2, 108, true], [217, 3, 1, false],
  ]) assert.deepEqual(core.round(litDays(total)), { total, number, beads, complete });
});

test('isLit', () => {
  for (const day of [{ bp: [reading(120, 80)] }, { walk: 1 }, { salt: true }, { salt: false }, { med: true }]) {
    assert.equal(core.isLit(day), true);
  }
  for (const day of [undefined, {}, { bp: [] }, { walk: 0 }]) assert.equal(core.isLit(day), false);
});

test('nextMilestone', () => {
  assert.deepEqual(core.nextMilestone(0, MILESTONES), { at: 1, name: 'A butter lamp', left: 1 });
  assert.deepEqual(core.nextMilestone(3, MILESTONES), { at: 7, name: 'The first prayer flags', left: 4 });
  assert.equal(core.nextMilestone(108, MILESTONES), null);
});

test('month, year and leap day arithmetic', () => {
  assert.equal(core.addDays('2027-01-31', 1), '2027-02-01');
  assert.equal(core.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(core.addDays('2027-01-01', -1), '2026-12-31');
  assert.equal(core.addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(core.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(core.addDays('2028-02-29', 1), '2028-03-01');
  assert.equal(core.addDays('2027-03-13', 1), '2027-03-14'); // US clock change
  assert.equal(core.daysBetween('2028-02-28', '2028-03-01'), 2);
  assert.equal(core.daysBetween('2027-01-01', '2026-12-31'), -1);
  assert.equal(core.daysBetween('2027-01-01', '2028-01-01'), 365);
});

test('dateKey is the local day just after midnight', () => {
  assert.equal(core.dateKey(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
  assert.equal(core.dateKey(new Date(2027, 0, 1, 23, 55)), '2027-01-01');
  if (process.env.TZ === 'Asia/Kathmandu') {
    // 00:05 in Nepal is still the previous day in UTC.
    assert.equal(core.dateKey(new Date('2026-12-31T18:20:00Z')), '2027-01-01');
  }
});

test('average weighs each day once', () => {
  const state = withDays({
    '2027-01-01': { bp: [reading(150, 90), reading(150, 90)] },
    '2027-01-02': { bp: [reading(120, 70)] },
    '2027-01-03': { walk: 20 },
  });
  assert.deepEqual(core.average(state, '2027-01-03', 7), { sys: 135, dia: 80, readings: 3, days: 2 });
  assert.deepEqual(core.average(state, '2027-01-03', 2), { sys: 120, dia: 70, readings: 1, days: 1 });
  assert.equal(core.average(state, '2027-01-03', 1), null);
  assert.deepEqual(core.dailySeries(state, '2027-01-03', 3), [
    { d: '2027-01-01', sys: 150, dia: 90 },
    { d: '2027-01-02', sys: 120, dia: 70 },
    { d: '2027-01-03', sys: null, dia: null },
  ]);
});

test('averageNote', () => {
  const note = (sys, dia, days) => core.averageNote({ sys, dia, days, readings: days });
  assert.equal(core.averageNote(null), 'none');
  assert.equal(note(120, 70, 2), 'few');
  assert.equal(note(135, 85, 2), 'few');
  assert.equal(note(140, 70, 1), 'high');
  assert.equal(note(120, 90, 1), 'high');
  assert.equal(note(130, 70, 3), 'above');
  assert.equal(note(120, 80, 3), 'above');
  assert.equal(note(129, 79, 3), 'goal');
});

test('walkMinutes, weightGoal, tipIndex, greeting', () => {
  const state = withDays({ '2027-01-01': { walk: 30 }, '2027-01-07': { walk: 25 }, '2026-12-31': { walk: 99 } });
  assert.equal(core.walkMinutes(state, '2027-01-07', 7), 55);
  assert.equal(core.weightGoal(90, 0.05), 85.5);
  assert.equal(core.weightGoal(77, 0.05), 73.2);
  assert.equal(core.tipIndex('2027-01-01', 28), 0);
  assert.equal(core.tipIndex('2027-01-02', 28), 1);
  assert.equal(core.tipIndex('2027-01-29', 28), 0);
  assert.equal(core.tipIndex('2026-12-31', 28), 27);
  assert.deepEqual([3, 4, 11, 12, 16, 17, 0].map(core.greeting), [
    'Good evening', 'Good morning', 'Good morning', 'Good afternoon', 'Good afternoon', 'Good evening', 'Good evening']);
});

test('doctorSummary', () => {
  const state = withDays({ '2027-01-07': { bp: [reading(132, 84, 70, '06:10')], walk: 140, med: true } });
  state.profile.medicineOn = true;
  state.profile.medicineName = 'Test tablet';
  state.weights = [{ d: '2027-01-05', kg: 70 }, { d: '2027-01-01', kg: 71 }];
  const summary = core.doctorSummary(state, '2027-01-07');
  for (const part of [
    'Period: 2026-12-09 to 2027-01-07', 'Average: 132/84', '1 reading on 1 day', '2027-01-07: 06:10 132/84 pulse 70',
    '140 minutes a week', 'Test tablet, marked taken on 1 day', '70 kg on 2027-01-05',
  ]) assert.ok(summary.includes(part), part);
  assert.ok(summary.endsWith('Recorded by the patient at home with the Kora app.'));
  assert.ok(core.doctorSummary(core.emptyState(), '2027-01-07').includes('No blood pressure readings'));
});

test('familyText has no blood pressure and 2 to 3 sentences', () => {
  const state = withDays({ '2027-01-07': { bp: [reading(132, 84)], walk: 20 } });
  const text = core.familyText(state, '2027-01-07');
  assert.match(text, /1 of the last 7 days.*20 minutes.*1 bead /);
  assert.doesNotMatch(text, /132|84/);
  for (const s of [state, core.emptyState(), litDays(3)]) {
    const n = core.familyText(s, '2027-01-07').split('.').filter(Boolean).length;
    assert.ok(n === 2 || n === 3);
  }
});

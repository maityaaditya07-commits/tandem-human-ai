import test from 'node:test';
import assert from 'node:assert/strict';
import { joint, pose, BIKE } from '../../js/bike.js';
const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('the knee keeps both bones at their real length', () => {
  const k = joint({ x: 0, y: 0 }, { x: 20, y: 130 }, 90, 92);
  assert.ok(Math.abs(d({ x: 0, y: 0 }, k) - 90) < 0.01);
  assert.ok(Math.abs(d({ x: 20, y: 130 }, k) - 92) < 0.01);
});
test('the knee bends forward, the way the bike is going', () => {
  assert.ok(joint({ x: 0, y: 0 }, { x: 0, y: 130 }, 90, 92).x > 0);
});
test('a foot out of reach gives a straight leg, not a broken one', () => {
  const k = joint({ x: 0, y: 0 }, { x: 0, y: 500 }, 90, 92);
  assert.ok(Number.isFinite(k.x) && Number.isFinite(k.y));
});
test('legs reach the pedals through a whole turn', () => {
  for (let a = 0; a < 360; a += 5) {
    const p = pose(a * Math.PI / 180, 'ride');
    for (const r of [p.you, p.ai]) for (const leg of r.legs) {
      assert.ok(d(r.hip, leg.foot) < BIKE.thigh + BIKE.shin, `angle ${a}`);
      assert.ok(Math.abs(d(leg.foot, r.crank) - BIKE.crank) < 0.01, 'the foot stays on the pedal');
    }
  }
});
test('whoever is resting has both feet off the pedals', () => {
  const carry = pose(1, 'carry'), coach = pose(1, 'coach');
  const onPedal = r => r.legs.every(l => Math.abs(d(l.foot, r.crank) - BIKE.crank) < 0.01);
  assert.equal(onPedal(carry.you), false); assert.equal(onPedal(carry.ai), true);
  assert.equal(onPedal(coach.you), true); assert.equal(onPedal(coach.ai), false);
});
test('you sit in front', () => { const p = pose(0, 'ride'); assert.ok(p.you.hip.x > p.ai.hip.x); });
test('the AI can get off and leave the seat empty', () => { assert.equal(pose(0, 'alone').ai, null); });

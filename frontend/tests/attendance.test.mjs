import test from 'node:test';
import assert from 'node:assert/strict';
import { attendanceDays, slotOption } from '../src/features/teaching/attendance.ts';

const first = { id: 'a', weekday: 2, periodNumber: 1, shift: 'morning', startsOn: '2026-12-08', endsOn: '2026-12-31' };
test('Tuesday includes today and both lessons, excludes Monday and future dates', () => {
  const second = { ...first, id: 'b', periodNumber: 2 };
  const days = attendanceDays([first, second], '2026-12-15');
  assert.deepEqual(days.map(([date]) => date), ['2026-12-15','2026-12-08']);
  assert.deepEqual(days[0][1], [first, second]);
  assert.equal(slotOption(first).name, 'Thứ 3 · Tiết 1 · Sáng');
});
test('Sunday and semester end are inclusive', () => {
  const sunday = { ...first, weekday: 7, endsOn: '2026-12-13' };
  assert.deepEqual(attendanceDays([sunday], '2026-12-30'), [['2026-12-13', [sunday]]]);
  assert.deepEqual(attendanceDays([sunday], '2026-12-12'), []);
  assert.deepEqual(attendanceDays([], '2026-12-15'), []);
});

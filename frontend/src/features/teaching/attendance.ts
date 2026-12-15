export type Slot = { id: string; weekday: number; periodNumber: number; shift: string; startsOn: string; endsOn: string };

export function attendanceDays(slots: Slot[], today: string) {
  const days = new Map<string, Slot[]>();
  for (const slot of slots) {
    const day = new Date(slot.startsOn + 'T00:00:00Z');
    day.setUTCDate(day.getUTCDate() + (slot.weekday - day.getUTCDay() + 7) % 7);
    const end = slot.endsOn < today ? slot.endsOn : today;
    while (day.toISOString().slice(0, 10) <= end) {
      const key = day.toISOString().slice(0, 10);
      const rows = days.get(key) ?? [];
      rows.push(slot);
      days.set(key, rows);
      day.setUTCDate(day.getUTCDate() + 7);
    }
  }
  return [...days.entries()].sort(([a], [b]) => b.localeCompare(a));
}

export function slotOption(row: Slot) {
  const shift = ({ morning: 'Sáng', afternoon: 'Chiều', evening: 'Tối' } as Record<string, string>)[row.shift] ?? row.shift;
  return { id: row.id, name: (row.weekday === 7 ? 'Chủ nhật' : 'Thứ ' + (row.weekday + 1))
    + ' · Tiết ' + row.periodNumber + ' · ' + shift };
}

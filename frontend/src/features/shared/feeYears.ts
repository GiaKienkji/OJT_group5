export function feeYears(enrollmentYear?: string, today = new Date()) {
  const [year, month] = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit',
  }).format(today).split('-').map(Number);
  const current = year - (month < 9 ? 1 : 0);
  const match = enrollmentYear?.match(/(\d{4})\D+(\d{4})/);
  const start = match && Number(match[2]) === Number(match[1]) + 1 ? Number(match[1]) : current;
  const years = new Set([start, current]);
  for (let previous = Math.max(start, current) - 1; previous >= 2023; previous--) {
    years.add(previous);
  }
  return Array.from(years, y => `${y} – ${y + 1}`);
}

const MONTHS_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const WEEKDAYS_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const WEEKDAYS_FULL_PT = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfWeekSunday(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

export function formatBrDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function formatFullDayLabel(date: Date): string {
  const dayName = WEEKDAYS_FULL_PT[date.getDay()];
  const monthName = MONTHS_PT[date.getMonth()];
  return `${dayName}, ${date.getDate()} de ${monthName}`;
}

export function formatMonthYear(date: Date): string {
  return `${MONTHS_PT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatWeekRange(start: Date, end: Date): string {
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()} – ${end.getDate()} de ${MONTHS_PT[start.getMonth()]}`;
  }
  return `${start.getDate()} de ${MONTHS_PT[start.getMonth()].slice(0, 3)} – ${end.getDate()} de ${MONTHS_PT[end.getMonth()].slice(0, 3)}`;
}

export function weekdayShort(dayIndex: number): string {
  return WEEKDAYS_SHORT_PT[dayIndex] ?? '';
}

export function formatReminderLabel(minutes: number): string {
  if (minutes === 1440) return '1 dia antes';
  if (minutes === 60) return '1 hora antes';
  return `${minutes} min antes`;
}

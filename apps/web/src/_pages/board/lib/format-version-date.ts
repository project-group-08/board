const time = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});
const dayMonth = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
});
const dayMonthYear = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const DAY_MS = 86_400_000;

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatVersionDate(date: Date, now = new Date()) {
  return `${versionDay(date, now)}, ${time.format(date)}`;
}

export function formatVersionDay(date: Date, now = new Date()) {
  return versionDay(date, now).toLowerCase();
}

function versionDay(date: Date, now: Date) {
  const days = Math.round(
    (startOfDay(now).getTime() - startOfDay(date).getTime()) / DAY_MS,
  );
  if (days === 0) return "Сегодня";
  if (days === 1) return "Вчера";
  return date.getFullYear() === now.getFullYear()
    ? dayMonth.format(date)
    : dayMonthYear.format(date).replace(/\s*г\.$/, "");
}

export function formatCommentTime(date: Date, now = new Date()) {
  const today = startOfDay(now).getTime() === startOfDay(date).getTime();
  return today ? time.format(date) : formatVersionDate(date, now);
}

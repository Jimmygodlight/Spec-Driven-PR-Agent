// The refresh runs by the Sydney clock. Compare civil times so the Monday
// following a daylight-saving change is still at 8 am local time.
const sydney = new Intl.DateTimeFormat("en-AU", {
  timeZone: "Australia/Sydney",
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  hourCycle: "h23",
});
const shortDay = new Intl.DateTimeFormat("en-AU", {
  timeZone: "UTC",
  weekday: "short",
  month: "short",
  day: "numeric",
});
function localClock(ms: number) {
  const parts = Object.fromEntries(sydney.formatToParts(ms).map((p) => [p.type, Number(p.value)]));
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour);
}

export function nextCheck(checkedAt: string, now: number) {
  const local = localClock(Date.parse(checkedAt));
  const checked = new Date(local);
  const days = (8 - checked.getUTCDay()) % 7;
  checked.setUTCHours(8);
  checked.setUTCDate(checked.getUTCDate() + days);
  if (checked.getTime() <= local) checked.setUTCDate(checked.getUTCDate() + 7);
  if (localClock(now) >= checked.getTime())
    return "Awaiting the latest check · Mondays at 8 am Sydney time";
  return `Next check ${shortDay.format(checked)} · 8 am Sydney time`;
}

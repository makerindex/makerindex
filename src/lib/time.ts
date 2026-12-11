// 시간은 UTC로 저장하고 화면에서 현지 시간으로 바꾼다(PLAN.md 17장)
export function nowIso(date: Date = new Date()): string {
  return date.toISOString();
}

export function utcDay(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function addHours(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3_600_000).toISOString();
}

export type SchedulePeriod = "오전" | "오후";

export function isSchedulePeriod(value: string): value is SchedulePeriod {
  return value === "오전" || value === "오후";
}

/** Display the period of a legacy time without rewriting its stored value. */
export function selectedSchedulePeriod(value: string): SchedulePeriod | "" {
  const text = value.trim();
  const korean = /^(오전|오후)(?:\s*\d|\s*$)/u.exec(text);
  if (korean) return korean[1] as SchedulePeriod;
  const clock = /^(\d{1,2}):([0-5]\d)$/u.exec(text);
  if (clock && Number(clock[1]) < 24) return Number(clock[1]) < 12 ? "오전" : "오후";
  return "";
}

export type DurationChoice = { minutes: number; custom: boolean };

const maxMinutes = 24 * 60;

export const durationPresets = [
  { value: 15, label: "15 min" },
  { value: 30, label: "30 min" },
  { value: 60, label: "1 hr" },
  { value: 120, label: "2 hr" },
  { value: 0, label: "Until stopped" },
] as const;

export function isDurationChoice(value: unknown): value is DurationChoice {
  if (!value || typeof value !== "object" || !("minutes" in value) || !("custom" in value)) return false;

  const { minutes, custom } = value;
  if (typeof minutes !== "number" || typeof custom !== "boolean") return false;

  return custom
    ? Number.isInteger(minutes) && minutes > 0 && minutes <= maxMinutes
    : durationPresets.some((preset) => preset.value === minutes);
}

export function formatTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const parts = hours > 0 ? [hours, minutes, seconds % 60] : [minutes, seconds % 60];

  return parts.map((value) => String(value).padStart(2, "0")).join(":");
}

export function toMinutes(hours: number | string, minutes: number | string) {
  if (
    typeof hours !== "number" ||
    typeof minutes !== "number" ||
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes)
  )
    return null;

  const total = hours * 60 + minutes;
  if (hours < 0 || minutes < 0 || minutes > 59 || total < 1 || total > maxMinutes) return null;

  return total;
}

export function sessionSeconds(start: number, end: number | null, now: number) {
  return end === null ? Math.max(0, Math.floor((now - start) / 1000)) : Math.max(0, Math.ceil((end - now) / 1000));
}

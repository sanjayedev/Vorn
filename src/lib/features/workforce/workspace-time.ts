// A single workspace calendar keeps browser, server and exported records aligned.
// The prototype uses India Standard Time; timestamps themselves are stored in UTC.
export const WORKSPACE_TIME_ZONE = "Asia/Kolkata";
export const WORKSPACE_TIME_LABEL = "IST";
const dateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: WORKSPACE_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
});
const timeFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: WORKSPACE_TIME_ZONE, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function localDate(date = new Date()): string {
    const parts = dateFormatter.formatToParts(date);
    return ["year", "month", "day"].map(type => parts.find(part => part.type === type)!.value).join("-");
}

export function attendanceTime(instant?: string): string {
    return instant ? timeFormatter.format(new Date(instant)) : "—";
}

export function attendanceInput(instant?: string): string {
    return instant ? localDate(new Date(instant)) + "T" + attendanceTime(instant) : "";
}

// Asia/Kolkata has a fixed modern UTC+05:30 offset. Accept only valid minute inputs.
export function parseAttendanceInput(value: string): string | null {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
    const date = new Date(value + ":00+05:30");
    if (Number.isNaN(date.getTime())) return null;
    const iso = date.toISOString();
    return attendanceInput(iso) === value ? iso : null;
}

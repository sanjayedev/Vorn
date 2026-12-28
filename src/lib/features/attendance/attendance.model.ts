import type { AttendanceRecord, WorkforceData } from "../workforce/workforce.types";
import { localDate } from "../workforce/workspace-time.ts";

export function openAttendance(records: AttendanceRecord[]) {
    return records.find(record => record.checkInAt && !record.checkOutAt);
}

export function workedMinutes(record: AttendanceRecord, now?: number): number | null {
    if (!record.checkInAt || (!record.checkOutAt && now === undefined)) return null;
    const start = Date.parse(record.checkInAt);
    const end = record.checkOutAt ? Date.parse(record.checkOutAt) : now!;
    return Math.max(0, Math.floor((end - start) / 60_000));
}

export function formatDuration(minutes: number | null): string {
    if (minutes === null) return "—";
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function validInstant(value: unknown): value is string {
    if (typeof value !== "string") return false;
    const date = new Date(value);
    return !Number.isNaN(date.getTime()) && date.toISOString() === value;
}

export function validAttendanceTimes(record: AttendanceRecord): boolean {
    const { checkInAt, checkOutAt } = record;
    if (checkInAt === undefined) return checkOutAt === undefined;
    return validInstant(checkInAt)
        && (record.status === "present" || record.status === "remote")
        && localDate(new Date(checkInAt)) === record.date
        && (checkOutAt === undefined || (validInstant(checkOutAt) && checkOutAt >= checkInAt));
}

/** Advisory UI and server guard share the same calendar and state rules. */
export function checkInBlocked(data: Pick<WorkforceData, "employees" | "attendance" | "leave">, employeeId: number, date: string): string | null {
    const employee = data.employees.find(item => item.id === employeeId);
    if (!employee || employee.status !== "active") return "Only active employees can check in.";
    const records = data.attendance.filter(item => item.employeeId === employeeId);
    if (openAttendance(records)) return "Check out of your open attendance record first.";
    const today = records.find(item => item.date === date);
    if (today?.checkInAt) return "Attendance is already completed for this date.";
    if (today?.status === "absent" || today?.status === "on-leave"
        || data.leave.some(item => item.employeeId === employeeId && item.status === "approved" && item.startDate <= date && item.endDate >= date)) {
        return "Attendance is marked absent or on leave. Request a correction if needed.";
    }
    return null;
}

import type { WorkforceData, LeaveDraft, WorkspaceSettings, AttendanceStatus, AttendanceRecord } from "../features/workforce/workforce.types";
import type { EmployeeDraft } from "../features/employees/employee.types";
import { demoData, nextId, isDate, validateEmployee, validateLeave, localDate } from "../features/workforce/workforce.model.ts";

import { checkInBlocked, openAttendance, validAttendanceTimes } from "../features/attendance/attendance.model.ts";
import { attendanceInput, parseAttendanceInput } from "../features/workforce/workspace-time.ts";

export type Actor = { id: number; email: string; role: "admin" | "employee"; employeeId: number | null };
export type Command =
    | { kind: "addEmployee"; draft: EmployeeDraft }
    | { kind: "editEmployee"; id: number; draft: EmployeeDraft }
    | { kind: "removeEmployee"; id: number }
    | { kind: "saveDepartment"; id: number | null; name: string; description: string }
    | { kind: "removeDepartment"; id: number }
    | { kind: "setAttendance"; employeeId: number; date: string; status: AttendanceStatus | "unmarked" }
    | { kind: "checkIn" }
    | { kind: "checkOut" }
    | { kind: "requestAttendanceCorrection"; date: string; reason: string }
    | { kind: "correctAttendance"; employeeId: number; date: string; status: AttendanceStatus | "unmarked"; checkIn: string; checkOut: string; expected: string; correctionId?: number }
    | { kind: "dismissAttendanceCorrection"; id: number }
    | { kind: "addLeave"; draft: LeaveDraft }
    | { kind: "decideLeave"; id: number; decision: "approved" | "rejected" }
    | { kind: "cancelLeave"; id: number }
    | { kind: "saveSettings"; settings: WorkspaceSettings };

export class CommandError extends Error {
    status: number;
    constructor(message: string, status = 400) { super(message); this.status = status; }
}
const fail = (message: string): never => { throw new CommandError(message); };
function record(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== "object" || Array.isArray(value)) fail("Invalid request.");
    return value as Record<string, unknown>;
}
function string(value: unknown, max: number): string {
    if (typeof value !== "string" || value.length > max) return fail("Invalid text value.");
    return value.trim();
}
function id(value: unknown): number {
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) return fail("Invalid record ID.");
    return value;
}
function choice<T extends string>(value: unknown, choices: readonly T[]): T {
    if (typeof value !== "string" || !(choices as readonly string[]).includes(value)) return fail("Invalid option.");
    return value as T;
}
function employeeDraft(value: unknown): EmployeeDraft {
    const d = record(value);
    return { name: string(d.name, 100), role: string(d.role, 100), department: string(d.department, 60), status: choice(d.status, ["active", "on-leave", "inactive"] as const) };
}
function leaveDraft(value: unknown, employeeId?: number): LeaveDraft {
    const d = record(value);
    const submittedId = id(d.employeeId);
    if (employeeId !== undefined && submittedId !== employeeId) throw new CommandError("You may only request leave for yourself.", 403);
    return { employeeId: submittedId, type: choice(d.type, ["annual", "sick", "personal"] as const), startDate: string(d.startDate, 10), endDate: string(d.endDate, 10), reason: string(d.reason, 250) };
}

/** Pure server-side command handler. No client snapshot or role claim is trusted. */
export function applyCommand(data: WorkforceData, actor: Actor, input: unknown, allocate: (items: { id: number }[]) => number = nextId, now = new Date()): string {
    const cmd = record(input);
    if (actor.role !== "admin" && !["addLeave", "cancelLeave", "checkIn", "checkOut", "requestAttendanceCorrection"].includes(String(cmd.kind))) throw new CommandError("Administrator access required.", 403);
    if (actor.role === "employee" && (!actor.employeeId || !data.employees.some(e => e.id === actor.employeeId && e.status !== "inactive"))) throw new CommandError("Employee access is unavailable.", 403);
    switch (cmd.kind) {
        case "addEmployee": {
            const draft = employeeDraft(cmd.draft);
            const error = validateEmployee(draft, data); if (error) fail(error);
            data.employees.push({ ...draft, id: allocate(data.employees) });
            return "Employee added.";
        }
        case "editEmployee": {
            const existing = data.employees.find(e => e.id === id(cmd.id));
            if (!existing) return fail("Employee no longer exists.");
            const draft = employeeDraft(cmd.draft);
            const error = validateEmployee(draft, data); if (error) fail(error);
            Object.assign(existing, draft);
            return "Employee updated.";
        }
        case "removeEmployee": {
            const employeeId = id(cmd.id);
            if (!data.employees.some(e => e.id === employeeId)) fail("Employee no longer exists.");
            data.employees = data.employees.filter(e => e.id !== employeeId);
            data.attendance = data.attendance.filter(e => e.employeeId !== employeeId);
            data.leave = data.leave.filter(e => e.employeeId !== employeeId);
            data.attendanceCorrections = data.attendanceCorrections.filter(e => e.employeeId !== employeeId);
            return "Employee and related records removed.";
        }
        case "saveDepartment": {
            const departmentId = cmd.id === null ? null : id(cmd.id);
            const name = string(cmd.name, 60);
            const description = string(cmd.description, 200);
            if (!name || name.toLowerCase() === "all") fail("Enter a valid department name.");
            if (data.departments.some(d => d.id !== departmentId && d.name.toLowerCase() === name.toLowerCase())) fail("That department already exists.");
            if (departmentId === null) data.departments.push({ id: allocate(data.departments), name, description });
            else {
                const existing = data.departments.find(d => d.id === departmentId);
                if (!existing) return fail("Department no longer exists.");
                for (const employee of data.employees) if (employee.department === existing.name) employee.department = name;
                existing.name = name; existing.description = description;
            }
            return departmentId === null ? "Department added." : "Department updated.";
        }
        case "removeDepartment": {
            const departmentId = id(cmd.id);
            const existing = data.departments.find(d => d.id === departmentId);
            if (!existing) return fail("Department no longer exists.");
            if (data.employees.some(e => e.department === existing.name)) fail("Reassign employees before removing this department.");
            data.departments = data.departments.filter(d => d.id !== departmentId);
            return "Department removed.";
        }
        case "setAttendance": {
            const employeeId = id(cmd.employeeId);
            const date = string(cmd.date, 10);
            const status = choice(cmd.status, ["present", "remote", "absent", "on-leave", "unmarked"] as const);
            if (!isDate(date) || !data.employees.some(e => e.id === employeeId)) fail("Invalid employee or date.");
            const existing = data.attendance.find(a => a.employeeId === employeeId && a.date === date);
            if (existing?.checkInAt && status !== "present" && status !== "remote") {
                throw new CommandError("Use Correct attendance to change a record with check-in times.", 409);
            }
            if (existing && status !== "unmarked") existing.status = status;
            else if (status === "unmarked") data.attendance = data.attendance.filter(a => a !== existing);
            else data.attendance.push({ employeeId, date, status });
            return "Attendance updated.";
        }
        case "checkIn":
        case "checkOut": {
            if (actor.role !== "employee" || !actor.employeeId) throw new CommandError("Employee access required.", 403);
            // No employee ID, date or timestamp from the browser is accepted.
            if (Object.keys(cmd).some(key => key !== "kind")) fail("Attendance uses the signed-in employee and server time.");
            const employeeId = actor.employeeId;
            const date = localDate(now);
            const instant = now.toISOString();
            const records = data.attendance.filter(a => a.employeeId === employeeId);
            if (cmd.kind === "checkOut") {
                const open = openAttendance(records);
                if (!open?.checkInAt) throw new CommandError("No open check-in to close.", 409);
                if (instant < open.checkInAt) throw new CommandError("Server time precedes check-in. Contact your administrator.", 409);
                open.checkOutAt = instant;
                return "Checked out successfully.";
            }
            const blocked = checkInBlocked(data, employeeId, date);
            if (blocked) throw new CommandError(blocked, 409);
            const current = records.find(a => a.date === date);
            if (current) current.checkInAt = instant;
            else data.attendance.push({ employeeId, date, status: "present", checkInAt: instant });
            return "Checked in successfully.";
        }
        case "requestAttendanceCorrection": {
            if (actor.role !== "employee" || !actor.employeeId) throw new CommandError("Employee access required.", 403);
            if (Object.keys(cmd).some(key => !["kind", "date", "reason"].includes(key))) fail("Invalid correction request.");
            const date = string(cmd.date, 10);
            const reason = string(cmd.reason, 250);
            if (!isDate(date) || date > localDate(now) || !reason) fail("Choose today or a past date and explain the correction.");
            if (data.attendanceCorrections.some(item => item.employeeId === actor.employeeId && item.date === date && item.status === "pending")) {
                throw new CommandError("A correction is already pending for this date.", 409);
            }
            data.attendanceCorrections.push({ id: allocate(data.attendanceCorrections), employeeId: actor.employeeId, date, reason, requestedAt: now.toISOString(), status: "pending" });
            return "Attendance correction requested.";
        }
        case "correctAttendance": {
            const employeeId = id(cmd.employeeId);
            const date = string(cmd.date, 10);
            const status = choice(cmd.status, ["present", "remote", "absent", "on-leave", "unmarked"] as const);
            if (!isDate(date) || date > localDate(now) || !data.employees.some(e => e.id === employeeId)) fail("Invalid employee or date.");
            const inputIn = string(cmd.checkIn, 16);
            const inputOut = string(cmd.checkOut, 16);
            const existing = data.attendance.find(a => a.employeeId === employeeId && a.date === date);
            if (string(cmd.expected, 500) !== JSON.stringify(existing ?? null)) throw new CommandError("Attendance changed since you opened it. Reopen the correction.", 409);
            // Preserve exact seconds when an administrator leaves a timestamp unchanged.
            const checkInAt = inputIn ? (inputIn === attendanceInput(existing?.checkInAt) ? existing?.checkInAt : parseAttendanceInput(inputIn)) : undefined;
            const checkOutAt = inputOut ? (inputOut === attendanceInput(existing?.checkOutAt) ? existing?.checkOutAt : parseAttendanceInput(inputOut)) : undefined;
            if ((inputIn && !checkInAt) || (inputOut && !checkOutAt)) fail("Enter valid IST date and time values.");
            if (status === "unmarked" && (checkInAt || checkOutAt)) fail("Clear both times before removing attendance.");
            const correction = cmd.correctionId === undefined ? undefined : data.attendanceCorrections.find(c => c.id === cmd.correctionId && c.employeeId === employeeId && c.date === date && c.status === "pending");
            if (cmd.correctionId !== undefined && !correction) throw new CommandError("Correction request is no longer pending.", 409);
            const next = { employeeId, date, status, ...(checkInAt ? { checkInAt } : {}), ...(checkOutAt ? { checkOutAt } : {}) };
            if (status !== "unmarked" && !validAttendanceTimes(next as AttendanceRecord)) fail("Times must match the attendance date, and check-out must follow check-in.");
            if ([checkInAt, checkOutAt].some(value => value && value > now.toISOString())) fail("Attendance times cannot be in the future.");
            if (checkInAt && !checkOutAt && data.attendance.some(a => a.employeeId === employeeId && a.date !== date && a.checkInAt && !a.checkOutAt)) {
                throw new CommandError("Close the other open attendance record first.", 409);
            }
            if (checkInAt && data.attendance.some(a => a.employeeId === employeeId && a.date !== date && a.checkInAt
                && a.checkInAt < (checkOutAt ?? now.toISOString()) && checkInAt < (a.checkOutAt ?? now.toISOString()))) {
                throw new CommandError("Corrected times overlap another attendance record.", 409);
            }
            data.attendance = data.attendance.filter(a => !(a.employeeId === employeeId && a.date === date));
            if (status !== "unmarked") data.attendance.push(next as AttendanceRecord);
            if (correction) { correction.status = "resolved"; correction.resolvedAt = now.toISOString(); }
            return correction ? "Attendance corrected and request resolved." : "Attendance corrected.";
        }
        case "dismissAttendanceCorrection": {
            const correction = data.attendanceCorrections.find(c => c.id === cmd.id && c.status === "pending");
            if (!correction) throw new CommandError("Correction request is no longer pending.", 409);
            correction.status = "dismissed";
            correction.resolvedAt = now.toISOString();
            return "Correction request dismissed.";
        }
        case "addLeave": {
            const draft = leaveDraft(cmd.draft, actor.role === "employee" ? actor.employeeId! : undefined);
            const error = validateLeave(draft, data); if (error) fail(error);
            data.leave.push({ ...draft, id: allocate(data.leave), status: "pending" });
            return "Leave request created.";
        }
        case "decideLeave": {
            const leaveId = id(cmd.id);
            const decision = choice(cmd.decision, ["approved", "rejected"] as const);
            const request = data.leave.find(l => l.id === leaveId && l.status === "pending");
            if (!request) return fail("Request is no longer pending.");
            request.status = decision;
            return decision === "approved" ? "Leave approved." : "Leave rejected.";
        }
        case "cancelLeave": {
            const leaveId = id(cmd.id);
            const request = data.leave.find(l => l.id === leaveId && l.status === "pending" && (actor.role === "admin" || l.employeeId === actor.employeeId));
            if (!request) throw new CommandError("Pending request not found.", 404);
            data.leave = data.leave.filter(l => l.id !== leaveId);
            return "Leave request withdrawn.";
        }
        case "saveSettings": {
            const settings = record(cmd.settings);
            const name = string(settings.name, 60);
            const pageSize = settings.pageSize;
            if (!name || typeof pageSize !== "number" || ![5, 10, 20].includes(pageSize)) return fail("Invalid workspace preferences.");
            data.settings = { name, pageSize };
            return "Workspace settings saved.";
        }
        default: return fail("Unknown operation.");
    }
}

/** Only the caller's own data may cross the employee authorization boundary. */
export function viewFor(data: WorkforceData, actor: Actor): WorkforceData {
    if (actor.role === "admin") return data;
    const employees = data.employees.filter(e => e.id === actor.employeeId && e.status !== "inactive");
    const departments = new Set(employees.map(e => e.department));
    return { employees, departments: data.departments.filter(d => departments.has(d.name)), attendance: data.attendance.filter(a => employees.some(e => e.id === a.employeeId)), attendanceCorrections: data.attendanceCorrections.filter(c => employees.some(e => e.id === c.employeeId)), leave: data.leave.filter(l => employees.some(e => e.id === l.employeeId)), settings: data.settings };
}

export function initialWorkspace(demo: boolean): WorkforceData {
    return demo ? demoData() : { employees: [], departments: [], attendance: [], attendanceCorrections: [], leave: [], settings: { name: "VORN workspace", pageSize: 10 } };
}

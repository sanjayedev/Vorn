import type { Employee, EmployeeDraft } from "../employees/employee.types";
import type { AttendanceStatus, LeaveDraft, WorkforceData } from "./workforce.types";

import { validAttendanceTimes, validInstant } from "../attendance/attendance.model.ts";
import { localDate } from "./workspace-time.ts";
export { localDate } from "./workspace-time.ts";

export const STORAGE_KEY = "vorn:demo-workspace:v1";

export function offsetDate(days: number): string {
    const date = new Date(localDate() + "T00:00:00Z");
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

export function isDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + "T00:00:00Z");
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function daysBetween(start: string, end: string): number {
    if (!isDate(start) || !isDate(end) || start > end) return 0;
    return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}

export function nextId(items: { id: number }[]): number {
    return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

export function validateEmployee(draft: EmployeeDraft, data: WorkforceData): string | null {
    if (!draft.name.trim() || draft.name.trim().length > 100) return "Enter a name (up to 100 characters).";
    if (!draft.role.trim() || draft.role.trim().length > 100) return "Enter a job title (up to 100 characters).";
    if (!data.departments.some(item => item.name === draft.department)) return "Choose an existing department.";
    if (!["active", "on-leave", "inactive"].includes(draft.status)) return "Choose a valid employee status.";
    return null;
}

export function validateLeave(draft: LeaveDraft, data: WorkforceData): string | null {
    if (!data.employees.some(e => e.id === draft.employeeId && e.status !== "inactive")) return "Choose an active or on-leave employee.";
    if (!["annual", "sick", "personal"].includes(draft.type)) return "Choose a leave type.";
    if (!daysBetween(draft.startDate, draft.endDate)) return "Enter a valid start and end date.";
    if (!draft.reason.trim() || draft.reason.trim().length > 250) return "Enter a reason (up to 250 characters).";
    if (data.leave.some(item => item.employeeId === draft.employeeId && item.status !== "rejected"
        && item.startDate <= draft.endDate && item.endDate >= draft.startDate)) return "A pending or approved request already overlaps these dates.";
    return null;
}

export function filterEmployees(employees: Employee[], query: string, department: string, status: string, order: "asc" | "desc"): Employee[] {
    const search = query.trim().toLowerCase();
    return employees.filter(employee => {
        const matches = [employee.name, employee.role, employee.department].some(text => text.toLowerCase().includes(search));
        return matches && (department === "all" || employee.department === department) && (status === "all" || employee.status === status);
    }).sort((a, b) => (order === "asc" ? 1 : -1) * (a.name.localeCompare(b.name) || a.id - b.id));
}

export function attendanceSummary(data: WorkforceData, date: string) {
    const employees = data.employees.filter(employee => employee.status !== "inactive");
    const counts: Record<AttendanceStatus | "unmarked", number> = { present: 0, remote: 0, absent: 0, "on-leave": 0, unmarked: 0 };
    for (const employee of employees) {
        const record = data.attendance.find(item => item.employeeId === employee.id && item.date === date);
        counts[record?.status ?? "unmarked"]++;
    }
    return { ...counts, total: employees.length };
}

export function demoData(): WorkforceData {
    return {
        employees: [
            { id: 1, name: "Arun", role: "Software engineer", department: "Engineering", status: "active" },
            { id: 2, name: "Priya", role: "People operations", department: "HR", status: "on-leave" },
            { id: 3, name: "Rahul", role: "Product designer", department: "Design", status: "active" },
            { id: 4, name: "Rash", role: "QA engineer", department: "Engineering", status: "inactive" },
            { id: 5, name: "Meera", role: "Operations lead", department: "Operations", status: "active" },
            { id: 6, name: "Kavin", role: "Frontend engineer", department: "Engineering", status: "active" },
            { id: 7, name: "Anjali", role: "UX researcher", department: "Design", status: "active" },
            { id: 8, name: "Vikram", role: "Recruiter", department: "HR", status: "active" },
        ],
        departments: [
            { id: 1, name: "Engineering", description: "Build and maintain product systems." },
            { id: 2, name: "HR", description: "Support people and hiring." },
            { id: 3, name: "Design", description: "Shape the product experience." },
            { id: 4, name: "Operations", description: "Coordinate day-to-day workflows." },
        ],
        attendance: [
            { employeeId: 1, date: localDate(), status: "present" },
            { employeeId: 2, date: localDate(), status: "on-leave" },
            { employeeId: 3, date: localDate(), status: "remote" },
            { employeeId: 5, date: localDate(), status: "present" },
            { employeeId: 6, date: localDate(), status: "present" },
            { employeeId: 7, date: localDate(), status: "present" },
        ],
        attendanceCorrections: [],
        leave: [
            { id: 1, employeeId: 2, type: "annual", startDate: localDate(), endDate: offsetDate(1), reason: "Planned leave", status: "approved" },
            { id: 2, employeeId: 6, type: "personal", startDate: offsetDate(3), endDate: offsetDate(3), reason: "Personal appointment", status: "pending" },
        ],
        settings: { name: "VORN workspace", pageSize: 10 },
    };
}

// Validate stored data before it enters reactive application state.
export function restoreData(serialized: string): WorkforceData {
    const data = JSON.parse(serialized) as WorkforceData;
    if (!data || !Array.isArray(data.employees) || !Array.isArray(data.departments)
        || !Array.isArray(data.attendance) || !Array.isArray(data.leave) || !data.settings
        || typeof data.settings.name !== "string" || ![5, 10, 20].includes(data.settings.pageSize)) {
        throw new Error("Invalid workspace data.");
    }
    // Older SQLite workspaces have no correction queue or punch timestamps.
    if (data.attendanceCorrections === undefined) data.attendanceCorrections = [];
    if (!Array.isArray(data.attendanceCorrections)) throw new Error("Invalid attendance corrections.");
    const uniqueIds = (items: { id: number }[]) => items.every(item => Number.isSafeInteger(item.id) && item.id > 0)
        && new Set(items.map(item => item.id)).size === items.length;
    if (!uniqueIds(data.employees) || !uniqueIds(data.departments) || !uniqueIds(data.leave) || !uniqueIds(data.attendanceCorrections)
        || data.departments.some(d => typeof d.name !== "string" || !d.name.trim() || typeof d.description !== "string")
        || new Set(data.departments.map(d => d.name.toLowerCase())).size !== data.departments.length
        || data.employees.some(e => typeof e.name !== "string" || typeof e.role !== "string" || validateEmployee(e, data))
        || data.attendance.some(a => !data.employees.some(e => e.id === a.employeeId) || !isDate(a.date)
            || !["present", "remote", "absent", "on-leave"].includes(a.status) || !validAttendanceTimes(a))
        || new Set(data.attendance.filter(a => a.checkInAt && !a.checkOutAt).map(a => a.employeeId)).size !== data.attendance.filter(a => a.checkInAt && !a.checkOutAt).length
        || data.attendanceCorrections.some(c => !data.employees.some(e => e.id === c.employeeId) || !isDate(c.date)
            || typeof c.reason !== "string" || !c.reason.trim() || c.reason.length > 250 || !validInstant(c.requestedAt)
            || !["pending", "resolved", "dismissed"].includes(c.status)
            || (c.status === "pending" ? c.resolvedAt !== undefined : !validInstant(c.resolvedAt) || c.resolvedAt < c.requestedAt))
        || new Set(data.attendanceCorrections.filter(c => c.status === "pending").map(c => `${c.employeeId}:${c.date}`)).size !== data.attendanceCorrections.filter(c => c.status === "pending").length
        || new Set(data.attendance.map(a => `${a.employeeId}:${a.date}`)).size !== data.attendance.length
        || data.leave.some(l => !data.employees.some(e => e.id === l.employeeId) || !daysBetween(l.startDate, l.endDate)
            || typeof l.reason !== "string" || !["annual", "sick", "personal"].includes(l.type)
            || !["pending", "approved", "rejected"].includes(l.status))) {
        throw new Error("Invalid workspace records.");
    }
    return data;
}

// Protect spreadsheets from formula injection in user-defined values.
export function csv(rows: (string | number)[][]): string {
    return rows.map(row => row.map(cell => {
        let value = String(cell);
        if (typeof cell === "string" && /^[\s]*[=+@-]/.test(value)) value = "'" + value;
        return '"' + value.replaceAll('"', '""') + '"';
    }).join(",")).join("\r\n");
}

import type { Employee } from "../employees/employee.types";

export interface Department {
    id: number;
    name: string;
    description: string;
}

export type AttendanceStatus = "present" | "remote" | "absent" | "on-leave";

export interface AttendanceRecord {
    employeeId: number;
    date: string;
    status: AttendanceStatus;
    checkInAt?: string;
    checkOutAt?: string;
}

export interface AttendanceCorrection {
    id: number;
    employeeId: number;
    date: string;
    reason: string;
    requestedAt: string;
    status: "pending" | "resolved" | "dismissed";
    resolvedAt?: string;
}

export type LeaveStatus = "pending" | "approved" | "rejected";
export type LeaveType = "annual" | "sick" | "personal";

export interface LeaveRequest {
    id: number;
    employeeId: number;
    type: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    status: LeaveStatus;
}

export type LeaveDraft = Omit<LeaveRequest, "id" | "status">;

export interface WorkspaceSettings {
    name: string;
    pageSize: number;
}

export interface WorkforceData {
    employees: Employee[];
    departments: Department[];
    attendance: AttendanceRecord[];
    attendanceCorrections: AttendanceCorrection[];
    leave: LeaveRequest[];
    settings: WorkspaceSettings;
}

export const attendanceOptions: { value: AttendanceStatus; label: string }[] = [
    { value: "present", label: "Present" },
    { value: "remote", label: "Remote" },
    { value: "absent", label: "Absent" },
    { value: "on-leave", label: "On leave" },
];

export const leaveTypeLabels: Record<LeaveType, string> = {
    annual: "Annual leave",
    sick: "Sick leave",
    personal: "Personal leave",
};

export type LeaveActivity = {
    id: number;
    requestId: number;
    employeeId: number;
    event: "submitted" | "approved" | "rejected" | "withdrawn";
    actorRole: "admin" | "employee";
    occurredAt: string;
};

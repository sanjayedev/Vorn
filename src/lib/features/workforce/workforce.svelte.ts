import type { EmployeeDraft } from "../employees/employee.types";
import type { AttendanceStatus, LeaveDraft, WorkforceData, WorkspaceSettings, LeaveActivity } from "./workforce.types";
import type { Command } from "../../server/commands";

export class WorkforceState {
    #data = $state<WorkforceData>({ employees: [], departments: [], attendance: [], attendanceCorrections: [], leave: [], settings: {name:"VORN", pageSize:10} });
    #activity = $state<LeaveActivity[]>([]);
    #requestVersion = 0;
    busy = $state(false);
    storageError = $state("");
    notice = $state("");
    constructor(initial: WorkforceData, activity: LeaveActivity[] = []) { this.#data = initial; this.#activity = activity; }
    get activity() { return this.#activity; }
    get data() { return this.#data; }
    get employees() { return this.#data.employees; }
    get departments() { return this.#data.departments; }
    get attendance() { return this.#data.attendance; }
    get attendanceCorrections() { return this.#data.attendanceCorrections; }
    get leave() { return this.#data.leave; }
    get settings() { return this.#data.settings; }

    async refresh(): Promise<void> {
        if (this.busy) return;
        const version = ++this.#requestVersion;
        try {
            const response = await fetch("/api/workforce", { cache: "no-store" });
            if (response.status === 401) { window.location.assign("/login"); return; }
            if (!response.ok) return;
            const result = await response.json();
            if (version === this.#requestVersion && !this.busy) { this.#data = result.data; this.#activity = result.activity ?? []; }
        } catch { /* Keep the last confirmed state when a background refresh fails. */ }
    }

    async execute(command: Command): Promise<string | null> {
        if (this.busy) return "Wait for the previous change to finish.";
        this.#requestVersion++;
        this.busy = true;
        this.storageError = "";
        try {
            const response = await fetch("/api/workforce", { method: "POST", headers: {"content-type":"application/json"}, body: JSON.stringify(command) });
            if (response.status === 401) { window.location.assign("/login"); return "Sign in again."; }
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Could not save the change.");
            this.#data = result.data;
            this.#activity = result.activity ?? [];
            this.notice = result.notice;
            return null;
        } catch (error) {
            this.storageError = error instanceof Error ? error.message : "Unable to save the change.";
            return this.storageError;
        } finally { this.busy = false; }
    }
    addEmployee(draft: EmployeeDraft) { return this.execute({ kind:"addEmployee", draft }); }
    editEmployee(id: number, draft: EmployeeDraft) { return this.execute({ kind:"editEmployee", id, draft }); }
    removeEmployee(id: number) { return this.execute({ kind:"removeEmployee", id }); }
    saveDepartment(id: number | null, name: string, description: string) { return this.execute({ kind:"saveDepartment", id, name, description }); }
    removeDepartment(id: number) { return this.execute({ kind:"removeDepartment", id }); }
    setAttendance(employeeId: number, date: string, status: AttendanceStatus | "unmarked") { return this.execute({ kind:"setAttendance", employeeId, date, status }); }
    correctAttendance(command: Extract<Command, { kind: "correctAttendance" }>) { return this.execute(command); }
    dismissAttendanceCorrection(id: number) { return this.execute({ kind: "dismissAttendanceCorrection", id }); }
    addLeave(draft: LeaveDraft) { return this.execute({ kind:"addLeave", draft }); }
    decideLeave(id: number, decision: "approved" | "rejected") { return this.execute({ kind:"decideLeave", id, decision }); }
    saveSettings(settings: WorkspaceSettings) { return this.execute({ kind:"saveSettings", settings }); }
}

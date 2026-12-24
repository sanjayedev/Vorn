import type { EmployeeDraft } from "../employees/employee.types";
import type { AttendanceStatus, LeaveDraft, WorkforceData, WorkspaceSettings } from "./workforce.types";
import { demoData, isDate, nextId, restoreData, STORAGE_KEY, validateEmployee, validateLeave } from "./workforce.model";

export class WorkforceState {
    #data = $state<WorkforceData>(demoData());
    ready = $state(false);
    storageError = $state("");
    notice = $state("");

    get data(): WorkforceData { return this.#data; }
    get employees() { return this.#data.employees; }
    get departments() { return this.#data.departments; }
    get attendance() { return this.#data.attendance; }
    get leave() { return this.#data.leave; }
    get settings() { return this.#data.settings; }

    hydrate(): void {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) this.#data = restoreData(stored);
            else this.#data = demoData();
        } catch {
            this.storageError = "Saved demo data could not be read. The sample workspace is shown instead.";
        } finally {
            this.ready = true;
        }
    }

    persist(): void {
        if (!this.ready) return;
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#data));
        } catch {
            this.storageError = "Browser storage is unavailable. Changes will be lost when this page reloads.";
        }
    }

    addEmployee(draft: EmployeeDraft): string | null {
        const error = validateEmployee(draft, this.#data);
        if (error) return error;
        this.#data.employees.push({ ...draft, id: nextId(this.employees), name: draft.name.trim(), role: draft.role.trim() });
        this.notice = "Employee added.";
        return null;
    }

    editEmployee(id: number, draft: EmployeeDraft): string | null {
        const employee = this.employees.find(item => item.id === id);
        if (!employee) return "Employee no longer exists.";
        const error = validateEmployee(draft, this.#data);
        if (error) return error;
        Object.assign(employee, { ...draft, name: draft.name.trim(), role: draft.role.trim() });
        this.notice = "Employee updated.";
        return null;
    }

    removeEmployee(id: number): void {
        this.#data.employees = this.employees.filter(item => item.id !== id);
        this.#data.attendance = this.attendance.filter(item => item.employeeId !== id);
        this.#data.leave = this.leave.filter(item => item.employeeId !== id);
        this.notice = "Employee and related demo records removed.";
    }

    saveDepartment(id: number | null, name: string, description: string): string | null {
        name = name.trim();
        description = description.trim();
        if (!name || name.length > 60 || name.toLowerCase() === "all") return "Enter a valid department name (up to 60 characters).";
        if (description.length > 200) return "Keep the description under 200 characters.";
        if (this.departments.some(item => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) return "That department already exists.";
        if (id === null) {
            this.#data.departments.push({ id: nextId(this.departments), name, description });
        } else {
            const existing = this.departments.find(item => item.id === id);
            if (!existing) return "Department no longer exists.";
            for (const employee of this.employees) {
                if (employee.department === existing.name) employee.department = name;
            }
            existing.name = name;
            existing.description = description;
        }
        this.notice = id === null ? "Department added." : "Department updated.";
        return null;
    }

    removeDepartment(id: number): string | null {
        const department = this.departments.find(item => item.id === id);
        if (!department) return "Department not found.";
        if (this.employees.some(item => item.department === department.name)) return "Reassign its employees before removing this department.";
        this.#data.departments = this.departments.filter(item => item.id !== id);
        this.notice = "Department removed.";
        return null;
    }

    setAttendance(employeeId: number, date: string, status: AttendanceStatus | "unmarked"): string | null {
        if (!isDate(date) || !this.employees.some(item => item.id === employeeId)) return "Invalid employee or date.";
        if (!["present", "remote", "absent", "on-leave", "unmarked"].includes(status)) return "Invalid attendance status.";
        this.#data.attendance = this.attendance.filter(item => !(item.employeeId === employeeId && item.date === date));
        if (status !== "unmarked") this.#data.attendance.push({ employeeId, date, status });
        this.notice = "Attendance updated.";
        return null;
    }

    addLeave(draft: LeaveDraft): string | null {
        const error = validateLeave(draft, this.#data);
        if (error) return error;
        this.#data.leave.push({ ...draft, reason: draft.reason.trim(), id: nextId(this.leave), status: "pending" });
        this.notice = "Leave request created.";
        return null;
    }

    decideLeave(id: number, decision: "approved" | "rejected"): void {
        const request = this.leave.find(item => item.id === id && item.status === "pending");
        if (!request) return;
        request.status = decision;
        this.notice = decision === "approved" ? "Leave approved." : "Leave rejected.";
    }

    saveSettings(settings: WorkspaceSettings): string | null {
        const name = settings.name.trim();
        if (!name || name.length > 60 || ![5, 10, 20].includes(settings.pageSize)) return "Enter a valid workspace name and page size.";
        this.#data.settings = { name, pageSize: settings.pageSize };
        this.notice = "Workspace settings saved.";
        return null;
    }

    resetDemo(): void {
        this.#data = demoData();
        this.notice = "Sample workspace restored.";
    }
}

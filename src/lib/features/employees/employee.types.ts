export type EmployeeStatus = "active" | "on-leave" | "inactive";

export interface Employee {
    id: number;
    name: string;
    role: string;
    department: string;
    status: EmployeeStatus;
}

export type EmployeeDraft = Omit<Employee, "id">;

export type EmployeeStatus = 'active' | 'on-leave' | 'inactive';
export interface Employee {
  id: number;
  name: string;
  department: string;
  status: EmployeeStatus;
}
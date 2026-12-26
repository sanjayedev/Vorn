import type { WorkforceData } from "../workforce/workforce.types";

export type CoverageDay = {
    date: string;
    roster: number;
    approvedAway: number;
    additionalPendingAway: number;
    baselineAvailable: number;
    scenarioAvailable: number;
    required: number;
    baselineGap: number;
    scenarioGap: number;
};

export type CoverageTeam = {
    id: number;
    name: string;
    days: CoverageDay[];
};

export function calendarDates(start: string, length: number): string[] {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isInteger(length) || length < 1 || length > 31) return [];
    const date = new Date(start + "T00:00:00Z");
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== start) return [];
    return Array.from({ length }, (_, index) => {
        const day = new Date(date);
        day.setUTCDate(day.getUTCDate() + index);
        return day.toISOString().slice(0, 10);
    });
}

/**
 * Calendar-day headcount planning, not a prediction of attendance or productivity.
 * The current non-inactive roster is assumed constant across the chosen dates.
 * A person with overlapping requests is counted once per day, even across statuses.
 */
export function planCoverage(
    data: Pick<WorkforceData, "employees" | "departments" | "leave">,
    dates: string[],
    target: number,
    includePending: boolean,
): CoverageTeam[] {
    const threshold = Number.isFinite(target) ? Math.min(100, Math.max(0, target)) : 75;
    const roster = new Map<string, Set<number>>();
    for (const employee of data.employees) {
        if (employee.status === "inactive") continue;
        const group = roster.get(employee.department) ?? new Set<number>();
        group.add(employee.id);
        roster.set(employee.department, group);
    }
    return data.departments.map(department => {
        const members = roster.get(department.name) ?? new Set<number>();
        const requests = data.leave.filter(request => members.has(request.employeeId) && request.status !== "rejected");
        const required = Math.ceil(members.size * threshold / 100);
        return {
            id: department.id,
            name: department.name,
            days: dates.map(date => {
                const approved = new Set<number>();
                const pending = new Set<number>();
                for (const request of requests) {
                    if (request.startDate > date || request.endDate < date) continue;
                    (request.status === "approved" ? approved : pending).add(request.employeeId);
                }
                for (const id of approved) pending.delete(id);
                const baselineAvailable = members.size - approved.size;
                const scenarioAvailable = baselineAvailable - (includePending ? pending.size : 0);
                return {
                    date, roster: members.size, approvedAway: approved.size,
                    additionalPendingAway: pending.size, baselineAvailable, scenarioAvailable, required,
                    baselineGap: Math.max(0, required - baselineAvailable),
                    scenarioGap: Math.max(0, required - scenarioAvailable),
                };
            }),
        };
    });
}

export function summarizeCoverage(teams: CoverageTeam[]) {
    const days = teams.flatMap(team => team.days);
    return {
        baselineGaps: days.filter(day => day.baselineGap > 0).length,
        scenarioGaps: days.filter(day => day.scenarioGap > 0).length,
        additionalGapDays: days.filter(day => day.scenarioGap > 0 && day.baselineGap === 0).length,
        shortfallPersonDays: days.reduce((sum, day) => sum + day.scenarioGap, 0),
        affectedTeams: teams.filter(team => team.days.some(day => day.scenarioGap > 0)).length,
    };
}

/** Isolate one pending request from all other pending requests, preserving approved leave. */
export function previewLeaveImpact(
    data: Pick<WorkforceData, "employees" | "departments" | "leave">,
    requestId: number,
    target = 75,
) {
    const request = data.leave.find(item => item.id === requestId && item.status === "pending");
    if (!request) return null;
    const employee = data.employees.find(item => item.id === request.employeeId && item.status !== "inactive");
    const department = data.departments.find(item => item.name === employee?.department);
    if (!employee || !department) return null;
    const totalDays = Math.round((Date.parse(request.endDate) - Date.parse(request.startDate)) / 86_400_000) + 1;
    if (!Number.isInteger(totalDays) || totalDays < 1) return null;
    // Bound expensive previews; the review clearly states when it covers only part of a long request.
    const dates = calendarDates(request.startDate, Math.min(totalDays, 31));
    if (!dates.length) return null;
    const [team] = planCoverage({
        employees: data.employees,
        departments: [department],
        leave: data.leave.filter(item => item.status === "approved" || item.id === requestId),
    }, dates, target, true);
    return {
        team,
        totalDays,
        previewDays: dates.length,
        ...summarizeCoverage([team]),
        extraShortfallPersonDays: team.days.reduce((sum, day) => sum + day.scenarioGap - day.baselineGap, 0),
    };
}

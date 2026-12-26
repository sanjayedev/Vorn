import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarDates, planCoverage, summarizeCoverage, previewLeaveImpact } from "../src/lib/features/coverage/coverage.model.ts";

const date = "2026-12-24";
const employee = (id, department, status = "active") => ({ id, department, status, name: "Sample", role: "Sample role" });
const leave = (id, employeeId, status, startDate = date, endDate = date) => ({
    id, employeeId, status, startDate, endDate, type: "annual", reason: "Sample",
});
function fixture() {
    return {
        employees: [employee(1, "Engineering"), employee(2, "Engineering"), employee(3, "Engineering", "on-leave"), employee(4, "Engineering", "inactive"), employee(5, "Design")],
        departments: [{ id: 1, name: "Engineering", description: "" }, { id: 2, name: "Design", description: "" }, { id: 3, name: "Empty", description: "" }],
        leave: [leave(1, 1, "approved"), leave(2, 1, "pending"), leave(3, 2, "pending"), leave(4, 2, "pending"), leave(5, 4, "approved"), leave(6, 5, "rejected")],
    };
}

test("calendar planning uses UTC date arithmetic and rejects invalid dates and durations", () => {
    assert.deepEqual(calendarDates("2024-02-28", 3), ["2024-02-28", "2024-02-29", "2024-03-01"]);
    assert.deepEqual(calendarDates("2025-02-29", 7), []);
    assert.deepEqual(calendarDates(date, 0), []);
    assert.deepEqual(calendarDates(date, 32), []);
});
test("coverage excludes inactive roster members, rejected requests, and duplicate absences", () => {
    const teams = planCoverage(fixture(), [date], 60, true);
    const day = teams[0].days[0];
    assert.equal(day.roster, 3);
    assert.equal(day.approvedAway, 1);
    assert.equal(day.additionalPendingAway, 1);
    assert.equal(day.baselineAvailable, 2);
    assert.equal(day.scenarioAvailable, 1);
    assert.equal(day.required, 2);
    assert.equal(day.baselineGap, 0);
    assert.equal(day.scenarioGap, 1);
    assert.equal(teams[1].days[0].scenarioAvailable, 1);
    assert.equal(teams[2].days[0].scenarioGap, 0);
});
test("the baseline does not change when toggling hypothetical pending requests", () => {
    const data = fixture();
    const before = structuredClone(data);
    const off = planCoverage(data, [date], 60, false);
    const on = planCoverage(data, [date], 60, true);
    assert.equal(off[0].days[0].baselineAvailable, on[0].days[0].baselineAvailable);
    assert.equal(off[0].days[0].scenarioAvailable, 2);
    assert.equal(on[0].days[0].scenarioAvailable, 1);
    assert.deepEqual(data, before);
});
test("leave dates are inclusive and outside the selected date unavailable counts are zero", () => {
    const data = fixture();
    data.leave = [leave(1, 1, "approved", "2026-12-24", "2026-12-25")];
    const days = planCoverage(data, calendarDates("2026-12-23", 4), 75, false)[0].days;
    assert.deepEqual(days.map(day => day.approvedAway), [0, 1, 1, 0]);
    assert.deepEqual(days.map(day => day.required), [3, 3, 3, 3]);
});
test("summary counts distinct team-days and person-days below target", () => {
    const teams = planCoverage(fixture(), [date], 60, true);
    assert.deepEqual(summarizeCoverage(teams), {
        baselineGaps: 0, scenarioGaps: 1, additionalGapDays: 1, shortfallPersonDays: 1, affectedTeams: 1,
    });
    assert.deepEqual(summarizeCoverage([]), {
        baselineGaps: 0, scenarioGaps: 0, additionalGapDays: 0, shortfallPersonDays: 0, affectedTeams: 0,
    });
});
test("scenario can deepen an existing gap without creating a new gap-day", () => {
    const teams = planCoverage(fixture(), [date], 100, true);
    assert.deepEqual(summarizeCoverage(teams), {
        baselineGaps: 1, scenarioGaps: 1, additionalGapDays: 0, shortfallPersonDays: 2, affectedTeams: 1,
    });
});

test("single-request review isolates other pending leave and preserves the source", () => {
    const data = fixture();
    data.leave.push(leave(7, 3, "pending"));
    const before = structuredClone(data);
    const result = previewLeaveImpact(data, 3, 60);
    assert.equal(result.totalDays, 1);
    assert.equal(result.team.days[0].baselineAvailable, 2);
    assert.equal(result.team.days[0].scenarioAvailable, 1);
    assert.equal(result.extraShortfallPersonDays, 1);
    assert.equal(previewLeaveImpact(data, 2, 60).extraShortfallPersonDays, 0);
    assert.equal(previewLeaveImpact(data, 1), null);
    assert.equal(previewLeaveImpact(data, 999), null);
    assert.deepEqual(data, before);
});
test("long leave requests explicitly report a bounded preview", () => {
    const data = fixture();
    data.leave.push(leave(7, 2, "pending", "2026-12-24", "2027-02-01"));
    const result = previewLeaveImpact(data, 7);
    assert.equal(result.totalDays, 40);
    assert.equal(result.previewDays, 31);
});

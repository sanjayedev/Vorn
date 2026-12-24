import { test } from "node:test";
import assert from "node:assert/strict";
import { attendanceSummary, csv, daysBetween, demoData, filterEmployees, isDate, localDate, nextId, restoreData, validateEmployee, validateLeave } from "../src/lib/features/workforce/workforce.model.ts";

test("date validation and inclusive calendar days", () => {
    assert.equal(isDate("2024-02-29"), true);
    assert.equal(isDate("2025-02-29"), false);
    assert.equal(isDate("2026-04-31"), false);
    assert.equal(daysBetween("2026-01-31", "2026-02-02"), 3);
    assert.equal(daysBetween("2026-02-02", "2026-01-31"), 0);
});

test("employee filters combine conditions without mutating source", () => {
    const data = demoData();
    const before = data.employees.map(e => e.id);
    assert.deepEqual(filterEmployees(data.employees, "  engineer ", "Engineering", "active", "desc").map(e => e.name), ["Kavin", "Arun"]);
    assert.deepEqual(data.employees.map(e => e.id), before);
    assert.equal(filterEmployees(data.employees, "no match", "all", "all", "asc").length, 0);
});

test("employee draft checks names and department references", () => {
    const data = demoData();
    const draft = { name: "New employee", role: "Analyst", department: "HR", status: "active" };
    assert.equal(validateEmployee(draft, data), null);
    assert.ok(validateEmployee({ ...draft, name: " " }, data));
    assert.ok(validateEmployee({ ...draft, department: "Unknown" }, data));
    assert.equal(nextId(data.employees), 9);
});

test("leave checks overlapping dates and inactive employees", () => {
    const data = demoData();
    const existing = data.leave[0];
    const draft = { employeeId: existing.employeeId, type: "annual", startDate: existing.startDate, endDate: existing.endDate, reason: "Test leave" };
    assert.match(validateLeave(draft, data), /overlaps/);
    assert.ok(validateLeave({ ...draft, employeeId: 4 }, data));
    assert.equal(validateLeave({ ...draft, employeeId: 1 }, data), null);
    assert.ok(validateLeave({ ...draft, employeeId: 1, endDate: "invalid" }, data));
});

test("attendance summary excludes inactive employees", () => {
    const summary = attendanceSummary(demoData(), localDate());
    assert.equal(summary.total, 7);
    assert.equal(summary.present, 4);
    assert.equal(summary.remote, 1);
    assert.equal(summary["on-leave"], 1);
    assert.equal(summary.unmarked, 1);
});

test("stored data round trips and invalid records are rejected", () => {
    const data = demoData();
    assert.deepEqual(restoreData(JSON.stringify(data)), data);
    assert.throws(() => restoreData("{}"));
    assert.throws(() => restoreData("invalid json"));
    data.employees.push({ ...data.employees[0] });
    assert.throws(() => restoreData(JSON.stringify(data)));
});

test("CSV escapes quotes, newlines and spreadsheet formulas", () => {
    assert.equal(csv([["Name", "Role"], ["A, B", 'He said "hi"']]), '"Name","Role"\r\n"A, B","He said ""hi"""');
    assert.equal(csv([["=1+1", "-2", 2]]), '"\'=1+1","\'-2","2"');
    assert.equal(csv([["hello\nworld"]]), '"hello\nworld"');
});

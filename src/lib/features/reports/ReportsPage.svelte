<script lang="ts">
    import { Download } from "lucide-svelte";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import { workedMinutes } from "../attendance/attendance.model";
    import { csv, localDate } from "../workforce/workforce.model";
    import { attendanceOptions, leaveTypeLabels } from "../workforce/workforce.types";

    const workforce = getWorkforce();
    let month = $state(localDate().slice(0, 7));
    let validMonth = $derived(/^\d{4}-(0[1-9]|1[0-2])$/.test(month));
    let records = $derived(validMonth ? workforce.attendance.filter(item => item.date.startsWith(month)) : []);
    let leaves = $derived(validMonth ? workforce.leave.filter(item => item.startDate.slice(0, 7) <= month && item.endDate.slice(0, 7) >= month) : []);
    let attended = $derived(records.filter(item => item.status === "present" || item.status === "remote").length);
    let rate = $derived(records.length ? Math.round(attended / records.length * 100) : null);
    let departments = $derived(workforce.departments.map(department => ({
        name: department.name,
        total: workforce.employees.filter(employee => employee.department === department.name).length,
        active: workforce.employees.filter(employee => employee.department === department.name && employee.status === "active").length,
        onLeave: workforce.employees.filter(employee => employee.department === department.name && employee.status === "on-leave").length,
    })));

    function download(kind: "employees" | "attendance" | "leave"): void {
        let rows: (string | number)[][];
        if (kind === "employees") {
            rows = [["ID", "Name", "Role", "Department", "Status"], ...workforce.employees.map(item => [item.id, item.name, item.role, item.department, item.status])];
        } else if (kind === "attendance") {
            rows = [["Employee ID", "Employee", "Date (IST)", "Status", "Check-in (UTC)", "Check-out (UTC)", "Elapsed minutes"], ...records.map(item => [item.employeeId, workforce.employees.find(e => e.id === item.employeeId)?.name ?? "", item.date, item.status, item.checkInAt ?? "", item.checkOutAt ?? "", workedMinutes(item) ?? ""])];
        } else {
            rows = [["Employee ID", "Employee", "Type", "Start date", "End date", "Status"], ...leaves.map(item => [item.employeeId, workforce.employees.find(e => e.id === item.employeeId)?.name ?? "", leaveTypeLabels[item.type], item.startDate, item.endDate, item.status])];
        }
        const url = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `vorn-${kind}${kind === "employees" ? "" : "-" + month}.csv`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
</script>

<svelte:head><title>Reports · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Reports" description="Workforce snapshots, recorded attendance and leave trends.">
        <Input type="month" aria-label="Report month" bind:value={month} class="w-auto" required />
    </PageHeading>
    <div class="grid gap-3 sm:grid-cols-3">
        <article class="rounded-xl border border-border bg-surface p-5"><p class="text-sm text-muted-foreground">Headcount</p><p class="mt-2 text-3xl font-semibold">{workforce.employees.length}</p><p class="mt-2 text-xs text-muted-foreground">Current employee roster</p></article>
        <article class="rounded-xl border border-border bg-surface p-5"><p class="text-sm text-muted-foreground">Recorded presence</p><p class="mt-2 text-3xl font-semibold">{rate === null ? "—" : rate + "%"}</p><p class="mt-2 text-xs text-muted-foreground">{attended} of {records.length} marked records</p></article>
        <article class="rounded-xl border border-border bg-surface p-5"><p class="text-sm text-muted-foreground">Leave requests</p><p class="mt-2 text-3xl font-semibold">{leaves.length}</p><p class="mt-2 text-xs text-muted-foreground">{leaves.filter(item => item.status === "approved").length} approved, overlapping this month</p></article>
    </div>
    <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="font-semibold">Attendance breakdown</h2>
        <p class="mt-1 text-sm text-muted-foreground">Marked records for {validMonth ? month : "the selected month"}; unmarked days are excluded.</p>
        <div class="mt-5 space-y-4">
            {#each attendanceOptions as option (option.value)}
                {@const count = records.filter(item => item.status === option.value).length}
                <div><div class="mb-2 flex justify-between text-sm"><span>{option.label}</span><span class="text-muted-foreground">{count}</span></div><div class="h-2 overflow-hidden rounded-full bg-elevated"><div class="h-full rounded-full bg-primary/80" style:width={records.length ? (count / records.length * 100) + "%" : "0%"}></div></div></div>
            {/each}
        </div>
    </section>
    <section class="overflow-hidden rounded-xl border border-border bg-surface">
        <h2 class="px-5 py-4 font-semibold">Current department breakdown</h2>
        <div class="overflow-x-auto"><table class="w-full min-w-[360px] text-left text-sm"><thead class="border-y border-border text-muted-foreground"><tr><th scope="col" class="px-5 py-3">Department</th><th scope="col" class="px-5 py-3">Total</th><th scope="col" class="px-5 py-3">Active</th><th scope="col" class="px-5 py-3">On leave</th></tr></thead><tbody class="divide-y divide-border">{#each departments as item (item.name)}<tr><td class="px-5 py-3 font-medium">{item.name}</td><td class="px-5 py-3">{item.total}</td><td class="px-5 py-3">{item.active}</td><td class="px-5 py-3">{item.onLeave}</td></tr>{:else}<tr><td colspan="4" class="p-5 text-center text-muted-foreground">No departments.</td></tr>{/each}</tbody></table></div>
    </section>
    <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="font-semibold">Export CSV</h2>
        <p class="mt-1 text-sm text-muted-foreground">Download the current roster or selected month's records. Leave reasons are excluded.</p>
        <div class="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onclick={() => download("employees")}><Download size={15} /> Employees</Button>
            <Button variant="outline" onclick={() => download("attendance")} disabled={!validMonth}><Download size={15} /> Attendance</Button>
            <Button variant="outline" onclick={() => download("leave")} disabled={!validMonth}><Download size={15} /> Leave</Button>
        </div>
    </section>
</div>

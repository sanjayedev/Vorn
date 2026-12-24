<script lang="ts">
    import { Users, UserCheck, CalendarDays, Building2, ArrowUpRight, FlaskConical } from "lucide-svelte";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import MetricCard from "./components/MetricCard.svelte";
    import EmployeeStatus from "../../employees/components/EmployeeStatus.svelte";
    import { getWorkforce } from "../../workforce/workforce.context";
    import { attendanceSummary, localDate } from "../../workforce/workforce.model";
    import { calendarDates, planCoverage, summarizeCoverage } from "../../coverage/coverage.model";
    import { leaveTypeLabels } from "../../workforce/workforce.types";

    const workforce = getWorkforce();
    let summary = $derived(attendanceSummary(workforce.data, localDate()));
    let coverage = $derived(summarizeCoverage(planCoverage(workforce.data, calendarDates(localDate(), 7), 75, true)));
    let pending = $derived(workforce.leave.filter(item => item.status === "pending"));
    let metrics = $derived([
        { title: "Employees", value: workforce.employees.length, icon: Users, description: "All workforce records" },
        { title: "Present today", value: summary.present + summary.remote, icon: UserCheck, description: `${summary.unmarked} still unmarked` },
        { title: "On leave today", value: summary["on-leave"], icon: CalendarDays, description: `${pending.length} pending requests` },
        { title: "Departments", value: workforce.departments.length, icon: Building2, description: "Organizational teams" },
    ]);
    let departments = $derived(workforce.departments.map(item => ({ ...item, count: workforce.employees.filter(employee => employee.department === item.name).length })));
    let recentEmployees = $derived([...workforce.employees].sort((a,b) => b.id-a.id).slice(0,4));
</script>

<svelte:head><title>Overview · VORN</title></svelte:head>
<div class="space-y-7">
    <PageHeading title="Overview" description="A live summary of your sample workforce." />
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {#each metrics as metric (metric.title)}
            <MetricCard {...metric} />
        {/each}
    </div>

    <section class="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-surface p-5">
        <div class="flex min-w-0 items-center gap-4">
            <div class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><FlaskConical size={22} /></div>
            <div>
                <h2 class="font-semibold">Coverage Lab</h2>
                <p class="mt-1 text-sm text-muted-foreground">Next 7 calendar days · 75% coverage target · if all pending leave is approved</p>
                <p class="mt-2 text-sm"><span class="font-semibold text-primary">{coverage.additionalGapDays}</span> additional team-days below target · <span class="font-semibold">{coverage.scenarioGaps}</span> total</p>
            </div>
        </div>
        <a href="/coverage" class="flex shrink-0 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Explore scenario <ArrowUpRight size={15} /></a>
    </section>

    <div class="grid gap-4 xl:grid-cols-5">
        <section class="rounded-xl border border-border bg-surface p-5 xl:col-span-3">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">Workforce by department</h2>
                <a href="/departments" class="flex items-center gap-1 text-xs text-primary">Departments <ArrowUpRight size={14} /></a>
            </div>
            <div class="mt-6 space-y-5">
                {#each departments as item (item.id)}
                    <div>
                        <div class="mb-2 flex justify-between gap-3 text-sm"><span>{item.name}</span><span class="text-muted-foreground">{item.count}</span></div>
                        <div class="h-2 overflow-hidden rounded-full bg-elevated"><div class="h-full rounded-full bg-primary" style:width={`${workforce.employees.length ? item.count / workforce.employees.length * 100 : 0}%`}></div></div>
                    </div>
                {:else}<p class="text-sm text-muted-foreground">No departments yet.</p>{/each}
            </div>
        </section>
        <section class="rounded-xl border border-border bg-surface p-5 xl:col-span-2">
            <div class="flex items-center justify-between gap-3">
                <h2 class="font-semibold">Attendance today</h2>
                <a href="/attendance" class="flex items-center gap-1 text-xs text-primary">Attendance <ArrowUpRight size={14} /></a>
            </div>
            <div class="mt-4 divide-y divide-border text-sm">
                {#each [
                    { label: "Present", count: summary.present, color: "bg-primary" },
                    { label: "Remote", count: summary.remote, color: "bg-sky-400" },
                    { label: "On leave", count: summary["on-leave"], color: "bg-amber-400" },
                    { label: "Absent", count: summary.absent, color: "bg-red-400" },
                    { label: "Unmarked", count: summary.unmarked, color: "bg-muted-foreground" }
                ] as item (item.label)}
                    <div class="flex items-center gap-2 py-3"><span class="size-2 rounded-full {item.color}"></span><span class="flex-1 text-muted-foreground">{item.label}</span><span class="font-medium tabular-nums">{item.count}</span></div>
                {/each}
            </div>
        </section>
    </div>
    <div class="grid gap-4 lg:grid-cols-2">
        <section class="rounded-xl border border-border bg-surface p-5">
            <div class="flex justify-between gap-2"><h2 class="font-semibold">Recent employees</h2><a href="/employees" class="flex items-center gap-1 text-xs text-primary">View all <ArrowUpRight size={14} /></a></div>
            <div class="mt-4 divide-y divide-border">
                {#each recentEmployees as employee (employee.id)}
                    <div class="flex items-center gap-3 py-3">
                        <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-elevated text-xs text-primary">{employee.name.slice(0,1).toUpperCase()}</span>
                        <div class="min-w-0 flex-1"><p class="truncate text-sm font-medium">{employee.name}</p><p class="truncate text-xs text-muted-foreground">{employee.role}</p></div>
                        <EmployeeStatus status={employee.status} />
                    </div>
                {:else}<p class="py-4 text-sm text-muted-foreground">No employees yet.</p>{/each}
            </div>
        </section>
        <section class="rounded-xl border border-border bg-surface p-5">
            <div class="flex justify-between gap-2"><h2 class="font-semibold">Pending leave requests</h2><a href="/leave" class="flex items-center gap-1 text-xs text-primary">Review <ArrowUpRight size={14} /></a></div>
            <div class="mt-4 divide-y divide-border">
                {#each pending as request (request.id)}
                    <div class="flex items-center justify-between gap-2 py-3">
                        <div><p class="text-sm font-medium">{workforce.employees.find(e => e.id === request.employeeId)?.name}</p><p class="text-xs text-muted-foreground">{leaveTypeLabels[request.type]} · {request.startDate}</p></div>
                        <span class="rounded-full bg-amber-500/10 px-2 py-1 text-xs text-amber-400">Pending</span>
                    </div>
                {:else}<p class="py-4 text-sm text-muted-foreground">No requests awaiting review.</p>{/each}
            </div>
        </section>
    </div>
</div>

<script lang="ts">
    import { Pencil, History } from "lucide-svelte";
    import AttendanceCorrectionDialog from "./AttendanceCorrectionDialog.svelte";
    import { attendanceTime, WORKSPACE_TIME_LABEL } from "../workforce/workspace-time";
    import { formatDuration, workedMinutes } from "./attendance.model";
    import { Input } from "#lib/components/ui/input/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import { attendanceSummary, isDate, localDate } from "../workforce/workforce.model";
    import { attendanceOptions, type AttendanceStatus } from "../workforce/workforce.types";

    const workforce = getWorkforce();
    let date = $state(localDate());
    let error = $state("");
    let correctionOpen = $state(false);
    let target = $state<{ employeeId: number; date: string; correctionId?: number } | null>(null);
    let requests = $derived(workforce.attendanceCorrections.toSorted((a,b) => b.id - a.id));
    let pending = $derived(requests.filter(request => request.status === "pending").length);
    function review(employeeId: number, date: string, correctionId?: number) {
        target = { employeeId, date, correctionId };
        correctionOpen = true;
    }
    let summary = $derived(attendanceSummary(workforce.data, date));
    let employees = $derived(workforce.employees.filter(item => item.status !== "inactive" || workforce.attendance.some(record => record.employeeId === item.id && record.date === date)));
    const options = [{ value: "unmarked", label: "Unmarked" }, ...attendanceOptions];

    async function mark(id: number, select: HTMLSelectElement) {
        const value = select.value;
        if (value === "unmarked" || attendanceOptions.some(item => item.value === value)) {
            error = await workforce.setAttendance(id, date, value as AttendanceStatus | "unmarked") ?? "";
            if (error) select.value = workforce.attendance.find(record => record.employeeId === id && record.date === date)?.status ?? "unmarked";
        }
    }
</script>

<svelte:head><title>Attendance · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Attendance" description="Review employee check-ins, manage daily status and resolve corrections." />
    <div class="flex flex-wrap items-end gap-3">
        <div class="space-y-1.5"><label for="attendance-date" class="text-sm text-muted-foreground">Attendance date</label><Input id="attendance-date" type="date" bind:value={date} /></div>
        <Button variant="outline" onclick={() => date = localDate()}>Today</Button>
    </div>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {#each [
            { label: "Present", value: summary.present, color: "text-primary" },
            { label: "Remote", value: summary.remote, color: "text-sky-400" },
            { label: "On leave", value: summary["on-leave"], color: "text-amber-400" },
            { label: "Absent", value: summary.absent, color: "text-danger" },
            { label: "Unmarked", value: summary.unmarked, color: "text-muted-foreground" }
        ] as item (item.label)}
            <div class="rounded-xl border border-border bg-surface p-4"><p class="text-sm text-muted-foreground">{item.label}</p><p class="mt-2 text-2xl font-semibold tabular-nums {item.color}">{item.value}</p></div>
        {/each}
    </div>
    {#if error}<p role="alert" class="text-sm text-danger">{error}</p>{/if}
    <section class="overflow-x-auto rounded-xl border border-border bg-surface">
        <table class="min-w-[820px] w-full text-left text-sm">
            <thead class="border-b border-border text-muted-foreground"><tr><th scope="col" class="p-4 font-medium">Employee</th><th scope="col" class="p-4 font-medium">Department</th><th scope="col" class="p-4 font-medium">Attendance status</th><th scope="col" class="p-4 font-medium">Check in</th><th scope="col" class="p-4 font-medium">Check out</th><th scope="col" class="p-4 font-medium">Duration</th><th scope="col" class="p-4 font-medium">Actions</th></tr></thead>
            <tbody class="divide-y divide-border">
                {#each employees as employee (employee.id)}
                    {@const record = workforce.attendance.find(item => item.employeeId === employee.id && item.date === date)}
                    <tr>
                        <td class="p-4"><p class="font-medium">{employee.name}</p><p class="text-xs text-muted-foreground">{employee.role}</p></td>
                        <td class="p-4 text-muted-foreground">{employee.department}</td>
                        <td class="p-4">
                            <select aria-label={`Attendance for ${employee.name}`} value={record?.status ?? "unmarked"} disabled={!isDate(date) || workforce.busy} onchange={(event) => mark(employee.id, event.currentTarget)} class="w-full max-w-40 rounded-md border border-border bg-background px-2 py-2 text-sm">
                                {#each options as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
                            </select>
                        </td>
                        <td class="p-4 whitespace-nowrap tabular-nums">{attendanceTime(record?.checkInAt)}</td>
                        <td class="p-4 whitespace-nowrap tabular-nums">{attendanceTime(record?.checkOutAt)}{#if record?.checkOutAt && localDate(new Date(record.checkOutAt)) !== date}<p class="text-xs text-muted-foreground">{localDate(new Date(record.checkOutAt))}</p>{/if}</td>
                        <td class="p-4 whitespace-nowrap tabular-nums">{record?.checkInAt && !record.checkOutAt ? "Open" : record ? formatDuration(workedMinutes(record)) : "—"}</td>
                        <td class="p-4"><Button variant="outline" size="sm" disabled={!isDate(date) || date > localDate() || workforce.busy} onclick={() => review(employee.id, date)} aria-label={`Correct attendance for ${employee.name}`}><Pencil size={14}/> Correct</Button></td>
                    </tr>
                {:else}<tr><td colspan="7" class="p-10 text-center text-muted-foreground">No employees to mark.</td></tr>{/each}
            </tbody>
        </table>
    </section>
    <p class="text-xs text-muted-foreground">Times are displayed in {WORKSPACE_TIME_LABEL}. Duration is elapsed time, without break deductions; attendance status is recorded separately from leave approval.</p>
    <section class="rounded-xl border border-border bg-surface p-5">
        <div class="flex items-center justify-between gap-2"><h2 class="flex items-center gap-2 font-semibold"><History size={17} class="text-primary"/> Correction requests</h2><span class="text-sm text-muted-foreground">{pending} pending</span></div>
        <div class="mt-3 divide-y divide-border">
            {#each requests.filter(request => request.status === "pending") as request (request.id)}
                <div class="flex flex-wrap items-start justify-between gap-3 py-4">
                    <div class="min-w-0 flex-1"><p class="font-medium">{workforce.employees.find(employee => employee.id === request.employeeId)?.name ?? "Employee"} · {request.date}</p><p class="mt-1 break-words text-sm text-muted-foreground">{request.reason}</p></div>
                    <Button variant="outline" size="sm" disabled={workforce.busy} onclick={() => review(request.employeeId, request.date, request.id)}>Review request</Button>
                </div>
            {:else}<p class="py-3 text-sm text-muted-foreground">No pending requests.</p>{/each}
            {#each requests.filter(request => request.status !== "pending").slice(0, 5) as request (request.id)}
                <div class="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><p>{workforce.employees.find(employee => employee.id === request.employeeId)?.name ?? "Employee"} · {request.date}</p><span class="capitalize text-muted-foreground">{request.status}</span></div>
            {/each}
        </div>
    </section>
</div>

{#if correctionOpen && target}<AttendanceCorrectionDialog bind:open={correctionOpen} {...target} />{/if}

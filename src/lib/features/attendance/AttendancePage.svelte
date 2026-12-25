<script lang="ts">
    import { Input } from "#lib/components/ui/input/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import { attendanceSummary, isDate, localDate } from "../workforce/workforce.model";
    import { attendanceOptions, type AttendanceStatus } from "../workforce/workforce.types";

    const workforce = getWorkforce();
    let date = $state(localDate());
    let error = $state("");
    let summary = $derived(attendanceSummary(workforce.data, date));
    let employees = $derived(workforce.employees.filter(item => item.status !== "inactive" || workforce.attendance.some(record => record.employeeId === item.id && record.date === date)));
    const options = [{ value: "unmarked", label: "Unmarked" }, ...attendanceOptions];

    async function mark(id: number, value: string) {
        if (value === "unmarked" || attendanceOptions.some(item => item.value === value)) {
            error = await workforce.setAttendance(id, date, value as AttendanceStatus | "unmarked") ?? "";
        }
    }
</script>

<svelte:head><title>Attendance · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Attendance" description="Record daily attendance and review your workforce coverage." />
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
        <table class="min-w-[480px] w-full text-left text-sm">
            <thead class="border-b border-border text-muted-foreground"><tr><th scope="col" class="p-4 font-medium">Employee</th><th scope="col" class="p-4 font-medium">Department</th><th scope="col" class="p-4 font-medium">Attendance status</th></tr></thead>
            <tbody class="divide-y divide-border">
                {#each employees as employee (employee.id)}
                    <tr>
                        <td class="p-4"><p class="font-medium">{employee.name}</p><p class="text-xs text-muted-foreground">{employee.role}</p></td>
                        <td class="p-4 text-muted-foreground">{employee.department}</td>
                        <td class="p-4">
                            <select aria-label={`Attendance for ${employee.name}`} value={workforce.attendance.find(item => item.employeeId === employee.id && item.date === date)?.status ?? "unmarked"} disabled={!isDate(date)} onchange={(event) => mark(employee.id, event.currentTarget.value)} class="w-full max-w-40 rounded-md border border-border bg-background px-2 py-2 text-sm">
                                {#each options as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
                            </select>
                        </td>
                    </tr>
                {:else}<tr><td colspan="3" class="p-10 text-center text-muted-foreground">No employees to mark.</td></tr>{/each}
            </tbody>
        </table>
    </section>
    <p class="text-xs text-muted-foreground">Attendance is recorded separately from employment status and leave approval.</p>
</div>

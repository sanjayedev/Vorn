<script lang="ts">
    import { enhance } from "$app/forms";
    import { invalidateAll } from "$app/navigation";
    import { onMount } from "svelte";
    import { CalendarDays, CircleUserRound, Clock3, LogOut, UserRound, CalendarCheck } from "lucide-svelte";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import EmployeeAttendance from "#lib/features/attendance/EmployeeAttendance.svelte";
    import { attendanceTime, WORKSPACE_TIME_LABEL } from "../../lib/features/workforce/workspace-time";
    import { formatDuration, workedMinutes } from "../../lib/features/attendance/attendance.model";
    import EmployeeStatus from "#lib/features/employees/components/EmployeeStatus.svelte";
    import { localDate, daysBetween } from "../../lib/features/workforce/workforce.model";
    import { leaveTypeLabels } from "../../lib/features/workforce/workforce.types";
    import type { PageProps } from "./$types";
    let { data, form }: PageProps = $props();
    let month = $state(localDate().slice(0, 7));
    let start = $state(localDate());
    let end = $state(localDate());
    let busy = $state(false);
    onMount(() => {
        const refresh = () => { if (!busy) void invalidateAll(); };
        const timer = window.setInterval(refresh, 30_000);
        window.addEventListener("focus", refresh);
        return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); };
    });
    let myAttendance = $derived(data.attendance.filter(a => a.date.startsWith(month)).toSorted((a,b)=>b.date.localeCompare(a.date)));
    let today = $derived(data.attendance.find(a => a.date === localDate(new Date(data.serverNow)))?.status ?? "unmarked");
    let pending = $derived(data.leave.filter(l => l.status === "pending").length);
    let approved = $derived(data.leave.filter(l => l.status === "approved").length);
</script>
<svelte:head><title>My workspace · VORN</title></svelte:head>
<header class="border-b border-border bg-surface">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <div class="flex items-center gap-4"><a href="/employee" class="text-xl font-semibold text-primary">VORN.</a><span class="hidden border-l border-border pl-4 text-sm text-muted-foreground sm:inline">{data.workspace}</span></div>
        <div class="flex items-center gap-3"><a href="/account" class="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"><CircleUserRound size={18}/> <span class="hidden sm:inline">Account</span></a><form method="POST" action="/logout"><Button type="submit" variant="outline" size="sm"><LogOut size={15}/> Sign out</Button></form></div>
    </div>
</header>
<main class="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:p-8">
    <div class="flex flex-wrap items-end justify-between gap-4"><div><p class="text-sm text-muted-foreground">{data.demo ? "Demo employee workspace" : "Employee workspace"}</p><h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome, {data.employee?.name ?? "employee"}</h1></div><span class="text-sm text-muted-foreground">{localDate()}</span></div>
    {#if form?.error}<p role="alert" class="rounded-lg border border-danger/30 bg-surface p-3 text-sm text-danger">{form.error}</p>{/if}
    {#if form?.success}<p role="status" class="rounded-lg border border-primary/30 bg-surface p-3 text-sm text-primary">{form.success}</p>{/if}
    {#if data.employee}
        <section class="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-surface p-5">
            <div class="grid size-14 place-items-center rounded-xl bg-primary/10 text-primary"><UserRound size={27}/></div>
            <div class="min-w-0 flex-1"><h2 class="font-semibold">{data.employee.name}</h2><p class="mt-1 text-sm text-muted-foreground">{data.employee.role} · {data.employee.department}</p><p class="mt-1 break-all text-xs text-muted-foreground">{data.user.email}</p></div><EmployeeStatus status={data.employee.status}/>
        </section>
    {/if}
    {#if data.employee}
        <EmployeeAttendance employee={data.employee} attendance={data.attendance} corrections={data.corrections} leave={data.leave} serverNow={data.serverNow} bind:busy />
    {/if}
    <div class="grid gap-3 sm:grid-cols-3">
        <div class="rounded-xl border border-border bg-surface p-5"><p class="flex items-center gap-2 text-sm text-muted-foreground"><CalendarCheck size={16}/> Attendance today</p><p class="mt-3 text-2xl font-semibold capitalize">{today.replace("-", " ")}</p></div>
        <div class="rounded-xl border border-border bg-surface p-5"><p class="flex items-center gap-2 text-sm text-muted-foreground"><Clock3 size={16}/> Pending leave</p><p class="mt-3 text-2xl font-semibold">{pending}</p></div>
        <div class="rounded-xl border border-border bg-surface p-5"><p class="flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays size={16}/> Approved requests</p><p class="mt-3 text-2xl font-semibold">{approved}</p></div>
    </div>
    <div class="grid items-start gap-4 lg:grid-cols-5">
        <section class="rounded-xl border border-border bg-surface p-5 lg:col-span-2">
            <h2 class="font-semibold">Request leave</h2><p class="mt-1 text-sm text-muted-foreground">Send a request to your administrator.</p>
            <form method="POST" action="?/request" use:enhance={() => {busy=true; return async ({update})=>{try{await update();}finally{busy=false;}};}} class="mt-5 space-y-4">
                <div class="space-y-2"><label for="type" class="text-sm">Leave type</label><select id="type" name="type" class="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm">{#each Object.entries(leaveTypeLabels) as [value,label] (value)}<option {value}>{label}</option>{/each}</select></div>
                <div class="grid grid-cols-2 gap-3"><div class="space-y-2"><label for="start" class="text-sm">Start</label><Input id="start" name="start" type="date" bind:value={start} required/></div><div class="space-y-2"><label for="end" class="text-sm">End</label><Input id="end" name="end" type="date" min={start} bind:value={end} required/></div></div>
                <div class="space-y-2"><label for="reason" class="text-sm">Reason</label><textarea id="reason" name="reason" required maxlength={250} rows={3} class="w-full rounded-lg border border-border bg-background p-3 text-sm" placeholder="Brief reason"></textarea></div>
                <Button type="submit" disabled={busy || !data.employee}>Submit request</Button>
            </form>
        </section>
        <section class="overflow-hidden rounded-xl border border-border bg-surface lg:col-span-3">
            <h2 class="px-5 py-4 font-semibold">My leave requests</h2>
            <div class="divide-y divide-border border-t border-border">
                {#each data.leave.toSorted((a,b)=>b.id-a.id) as request (request.id)}
                    <div class="flex flex-wrap items-center justify-between gap-3 p-5">
                        <div class="min-w-0 flex-1"><p class="font-medium">{leaveTypeLabels[request.type]}</p><p class="mt-1 text-xs text-muted-foreground">{request.startDate} – {request.endDate} · {daysBetween(request.startDate, request.endDate)} day(s)</p><p class="mt-2 break-words text-sm text-muted-foreground">{request.reason}</p></div>
                        <div class="flex flex-wrap items-center gap-2"><span class="rounded-full px-3 py-1 text-xs capitalize {request.status === 'approved' ? 'bg-primary/10 text-primary' : request.status === 'pending' ? 'bg-amber-400/10 text-amber-400' : 'bg-danger/10 text-danger'}">{request.status}</span>
                        {#if request.status === "pending"}<form method="POST" action="?/withdraw" use:enhance><input type="hidden" name="id" value={request.id}/><Button type="submit" variant="outline" size="sm">Withdraw</Button></form>{/if}</div>
                    </div>
                {:else}<p class="p-6 text-center text-sm text-muted-foreground">No leave requests yet.</p>{/each}
            </div>
        </section>
    </div>
    <section class="overflow-hidden rounded-xl border border-border bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 p-5"><h2 class="font-semibold">My attendance <span class="ml-1 text-xs font-normal text-muted-foreground">{WORKSPACE_TIME_LABEL}</span></h2><Input type="month" aria-label="Attendance month" bind:value={month} class="w-auto"/></div>
        <div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="border-y border-border text-muted-foreground"><tr><th scope="col" class="px-5 py-3">Date</th><th scope="col" class="px-5 py-3">Recorded status</th><th scope="col" class="px-5 py-3">Check in</th><th scope="col" class="px-5 py-3">Check out</th><th scope="col" class="px-5 py-3">Recorded time</th></tr></thead><tbody class="divide-y divide-border">{#each myAttendance as record (record.date)}<tr><td class="px-5 py-3">{record.date}</td><td class="px-5 py-3 capitalize">{record.status.replace("-", " ")}</td>
        <td class="px-5 py-3 tabular-nums whitespace-nowrap">{attendanceTime(record.checkInAt)}</td>
        <td class="px-5 py-3 tabular-nums whitespace-nowrap">{attendanceTime(record.checkOutAt)}{#if record.checkOutAt && localDate(new Date(record.checkOutAt)) !== record.date}<span class="ml-1 text-xs text-muted-foreground">({localDate(new Date(record.checkOutAt))})</span>{/if}</td>
        <td class="px-5 py-3 tabular-nums whitespace-nowrap">{record.checkInAt && !record.checkOutAt ? "Open" : formatDuration(workedMinutes(record))}</td></tr>{:else}<tr><td colspan="5" class="p-6 text-center text-muted-foreground">No attendance records for this month.</td></tr>{/each}</tbody></table></div>
    </section>
</main>

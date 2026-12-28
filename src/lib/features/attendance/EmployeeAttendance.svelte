<script lang="ts">
    import { enhance } from "$app/forms";
    import { Clock3, LogIn, LogOut, History } from "lucide-svelte";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import type { Employee } from "../employees/employee.types";
    import type { AttendanceRecord, AttendanceCorrection, LeaveRequest } from "../workforce/workforce.types";
    import { attendanceTime, localDate, WORKSPACE_TIME_LABEL } from "../workforce/workspace-time";
    import { checkInBlocked, formatDuration, openAttendance, workedMinutes } from "./attendance.model";

    interface Props {
        employee: Employee;
        attendance: AttendanceRecord[];
        corrections: AttendanceCorrection[];
        leave: LeaveRequest[];
        serverNow: string;
        busy: boolean;
    }
    let { employee, attendance, corrections, leave, serverNow, busy = $bindable(false) }: Props = $props();

    let clock = $state(0);
    $effect(() => {
        const base = Date.parse(serverNow);
        const origin = performance.now();
        clock = base;
        const timer = window.setInterval(() => clock = base + performance.now() - origin, 1000);
        return () => window.clearInterval(timer);
    });

    let date = $derived(localDate(new Date(clock || Date.parse(serverNow))));
    let today = $derived(attendance.find(record => record.date === date));
    let open = $derived(openAttendance(attendance));
    let selected = $derived(open ?? today);
    let completed = $derived(Boolean(today?.checkOutAt && !open));
    let blocked = $derived(checkInBlocked({ employees: [employee], attendance, leave }, employee.id, date));
    let duration = $derived(selected ? formatDuration(workedMinutes(selected, clock || Date.parse(serverNow))) : "—");
    let correctionDate = $state("");
    let correctionReason = $state("");
    let pending = $derived(corrections.filter(request => request.status === "pending").length);
    let showCorrection = $state(false);
    function beginCorrection() {
        correctionDate = selected?.date ?? date;
        showCorrection = !showCorrection;
    }
</script>

<section class="overflow-hidden rounded-xl border border-border bg-surface" aria-labelledby="attendance-heading">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-4">
        <div>
            <div class="flex items-center gap-2"><Clock3 size={18} class="text-primary"/><h2 id="attendance-heading" class="font-semibold">Time clock</h2></div>
            <p class="mt-1 text-xs text-muted-foreground">{selected?.date ?? date} · {WORKSPACE_TIME_LABEL}</p>
        </div>
        <span class="rounded-full px-3 py-1 text-xs font-medium {open ? 'bg-primary/10 text-primary' : completed ? 'bg-emerald-500/10 text-emerald-400' : 'bg-elevated text-muted-foreground'}">
            {open ? "Checked in" : completed ? "Completed" : "Not checked in"}
        </span>
    </div>
    <div class="grid gap-5 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div class="col-span-2 sm:col-span-1"><p class="text-xs text-muted-foreground">Elapsed time</p><p class="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-primary">{duration}</p></div>
            <div><p class="text-xs text-muted-foreground">Check in</p><p class="mt-2 text-lg font-medium tabular-nums">{attendanceTime(selected?.checkInAt)}</p></div>
            <div><p class="text-xs text-muted-foreground">Check out</p><p class="mt-2 text-lg font-medium tabular-nums">{attendanceTime(selected?.checkOutAt)}</p></div>
        </div>
        <form method="POST" action="?/attendance" use:enhance={() => {
            busy = true;
            return async ({ update }) => { try { await update(); } finally { busy = false; } };
        }}>
            {#if open}
                <Button type="submit" name="intent" value="checkOut" disabled={busy} class="w-full sm:w-36"><LogOut size={16}/> Check out</Button>
            {:else}
                <Button type="submit" name="intent" value="checkIn" disabled={busy || Boolean(blocked)} class="w-full sm:w-36"><LogIn size={16}/> Check in</Button>
            {/if}
        </form>
    </div>
    {#if open && open.date !== date}
        <p class="px-5 pb-4 text-xs text-amber-400">You have an open record from {open.date}. Close it before starting another day.</p>
    {:else if !open && blocked && !completed}
        <p class="px-5 pb-4 text-xs text-muted-foreground">{blocked}</p>
    {/if}
    <div class="border-t border-border px-5 py-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs text-muted-foreground">Time recorded by VORN. Breaks are not deducted.</p>
            <Button variant="outline" size="sm" onclick={beginCorrection} aria-expanded={showCorrection}><History size={14}/> Request correction{pending ? ` (${pending} pending)` : ""}</Button>
        </div>
        {#if showCorrection}
            <form method="POST" action="?/correction" use:enhance={() => {
                busy = true;
                return async ({ update, result }) => { try { await update(); if (result.type === "success") { correctionReason = ""; showCorrection = false; } } finally { busy = false; } };
            }} class="mt-4 space-y-3">
                <div class="space-y-1.5"><label for="correction-date" class="text-sm">Attendance date</label><Input id="correction-date" name="date" type="date" bind:value={correctionDate} max={date} required /></div>
                <div class="space-y-1.5"><label for="correction-reason" class="text-sm">What needs correcting?</label><textarea id="correction-reason" name="reason" bind:value={correctionReason} required maxlength={250} rows={3} class="w-full rounded-lg border border-border bg-background p-3 text-sm" placeholder="Describe the missing or incorrect record."></textarea></div>
                <Button type="submit" disabled={busy}>Send to administrator</Button>
            </form>
        {/if}
        {#if corrections.length}
            <div class="mt-3 divide-y divide-border border-t border-border">
                {#each corrections.toSorted((a,b) => b.id - a.id).slice(0, 5) as request (request.id)}
                    <div class="flex items-start justify-between gap-3 py-3 text-xs"><div class="min-w-0"><p class="font-medium">{request.date}</p><p class="mt-1 break-words text-muted-foreground">{request.reason}</p></div><span class="rounded-full bg-elevated px-2 py-1 capitalize {request.status === 'pending' ? 'text-amber-400' : request.status === 'resolved' ? 'text-primary' : 'text-muted-foreground'}">{request.status}</span></div>
                {/each}
            </div>
        {/if}
    </div>
</section>

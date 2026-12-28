<script lang="ts">
    import { untrack } from "svelte";
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import { getWorkforce } from "../workforce/workforce.context";
    import { attendanceOptions, type AttendanceStatus } from "../workforce/workforce.types";
    import { attendanceInput, WORKSPACE_TIME_LABEL } from "../workforce/workspace-time";

    let { open = $bindable(false), employeeId, date, correctionId }: { open: boolean; employeeId: number; date: string; correctionId?: number } = $props();
    const workforce = getWorkforce();
    // Capture the record at dialog-open time; a later punch must not be silently overwritten.
    const initial = untrack(() => workforce.attendance.find(item => item.employeeId === employeeId && item.date === date));
    const expected = JSON.stringify(initial ?? null);
    let status = $state<AttendanceStatus | "unmarked">(initial?.status ?? "unmarked");
    let checkIn = $state(attendanceInput(initial?.checkInAt));
    let checkOut = $state(attendanceInput(initial?.checkOutAt));
    let request = $derived(workforce.attendanceCorrections.find(item => item.id === correctionId));
    let employee = $derived(workforce.employees.find(item => item.id === employeeId));
    let error = $state("");

    async function save(event: SubmitEvent) {
        event.preventDefault();
        error = await workforce.correctAttendance({ kind: "correctAttendance", employeeId, date, status, checkIn, checkOut, expected, ...(correctionId === undefined ? {} : { correctionId }) }) ?? "";
        if (!error) open = false;
    }
    async function dismiss() {
        if (correctionId === undefined) return;
        error = await workforce.dismissAttendanceCorrection(correctionId) ?? "";
        if (!error) open = false;
    }
</script>

<Dialog.Root bind:open>
    <Dialog.Content class="max-h-[90dvh] overflow-y-auto">
        <Dialog.Header>
            <Dialog.Title>Correct attendance</Dialog.Title>
            <Dialog.Description>{employee?.name ?? "Employee"} · {date} · {WORKSPACE_TIME_LABEL}</Dialog.Description>
        </Dialog.Header>
        {#if request}
            <div class="rounded-lg border border-border bg-background p-3"><p class="text-xs text-muted-foreground">Employee request</p><p class="mt-1 break-words text-sm">{request.reason}</p></div>
        {/if}
        <form onsubmit={save} class="space-y-4">
            <div class="space-y-1.5"><label for="correct-status" class="text-sm">Attendance status</label><select id="correct-status" bind:value={status} class="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"><option value="unmarked">Unmarked</option>{#each attendanceOptions as option (option.value)}<option value={option.value}>{option.label}</option>{/each}</select></div>
            <div class="space-y-1.5"><label for="correct-in" class="text-sm">Check-in time ({WORKSPACE_TIME_LABEL})</label><Input id="correct-in" type="datetime-local" bind:value={checkIn}/></div>
            <div class="space-y-1.5"><label for="correct-out" class="text-sm">Check-out time ({WORKSPACE_TIME_LABEL})</label><Input id="correct-out" type="datetime-local" bind:value={checkOut}/></div>
            <p class="text-xs text-muted-foreground">Check-in must be on {date}; check-out can be on a later day. Only present or remote records can contain times. Clear both times to record a status without punches.</p>
            {#if error}<p class="text-sm text-danger" role="alert">{error}</p>{/if}
            <Dialog.Footer>
                {#if correctionId !== undefined}<Button variant="outline" disabled={workforce.busy} onclick={dismiss}>Dismiss request</Button>{/if}
                <Button variant="outline" onclick={() => open = false}>Cancel</Button>
                <Button type="submit" disabled={workforce.busy}>{correctionId === undefined ? "Save correction" : "Save and resolve"}</Button>
            </Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>

<script lang="ts">
    import { ArrowRight, CalendarDays, CircleAlert } from "lucide-svelte";
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import { getWorkforce } from "../workforce/workforce.context";
    import { previewLeaveImpact } from "../coverage/coverage.model";
    import { leaveTypeLabels } from "../workforce/workforce.types";

    let { open = $bindable(false), requestId }: { open: boolean; requestId: number | null } = $props();
    const workforce = getWorkforce();
    let target = $state(75);
    let error = $state("");
    let request = $derived(workforce.leave.find(item => item.id === requestId));
    let employee = $derived(workforce.employees.find(item => item.id === request?.employeeId));
    let impact = $derived(requestId === null ? null : previewLeaveImpact(workforce.data, requestId, target));

    async function decide(decision: "approved" | "rejected") {
        if (!request || request.status !== "pending" || workforce.busy) return;
        error = await workforce.decideLeave(request.id, decision) ?? "";
        if (!error) open = false;
    }
</script>

<Dialog.Root bind:open>
    <Dialog.Content class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <Dialog.Header>
            <Dialog.Title>Review leave request</Dialog.Title>
            <Dialog.Description>Compare planned coverage before and after this request. Your decision remains manual.</Dialog.Description>
        </Dialog.Header>
        {#if request && request.status === "pending"}
            <div class="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-background p-4">
                <div><p class="font-semibold">{employee?.name ?? "Employee"}</p><p class="mt-1 text-xs text-muted-foreground">{employee?.department} · {leaveTypeLabels[request.type]}</p><p class="mt-2 flex items-center gap-2 text-sm"><CalendarDays size={15}/> {request.startDate} – {request.endDate}</p><p class="mt-2 break-words text-sm text-muted-foreground">{request.reason}</p></div>
                <span class="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-400">Pending</span>
            </div>
            {#if impact}
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <h3 class="font-semibold">Coverage impact · {impact.team.name}</h3>
                    <label class="flex items-center gap-2 text-xs text-muted-foreground">Target
                        <select bind:value={target} class="rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground">
                            {#each [50,60,75,80,100] as value}<option value={value}>{value}%</option>{/each}
                        </select>
                    </label>
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div class="rounded-lg border border-border bg-background p-3"><p class="text-xs text-muted-foreground">With approved leave only</p><p class="mt-1 text-2xl font-semibold tabular-nums">{impact.baselineGaps}</p><p class="text-xs text-muted-foreground">Days below target</p></div>
                    <div class="rounded-lg border {impact.extraShortfallPersonDays ? 'border-amber-500/30' : 'border-primary/20'} bg-background p-3"><p class="text-xs text-muted-foreground">If this request is approved</p><p class="mt-1 text-2xl font-semibold tabular-nums {impact.extraShortfallPersonDays ? 'text-amber-400' : 'text-primary'}">{impact.scenarioGaps}</p><p class="text-xs text-muted-foreground">Days below target · +{impact.extraShortfallPersonDays} person-days shortfall</p></div>
                </div>
                {#if impact.extraShortfallPersonDays}
                    <p class="flex items-start gap-2 rounded-lg bg-amber-500/10 p-3 text-xs text-amber-300"><CircleAlert size={15} class="mt-0.5 shrink-0"/> This request increases the planned shortfall under the selected target. Review coverage or arrange a handover; this is not an automatic rejection.</p>
                {/if}
                <div class="max-h-44 overflow-auto rounded-lg border border-border">
                    <table class="w-full text-left text-xs">
                        <thead class="sticky top-0 bg-surface text-muted-foreground"><tr><th scope="col" class="p-3">Day</th><th scope="col" class="p-3 text-right">Available before</th><th scope="col" class="p-3 text-right">If approved</th><th scope="col" class="p-3 text-right">Required</th></tr></thead>
                        <tbody class="divide-y divide-border">
                            {#each impact.team.days as day (day.date)}
                                <tr><td class="p-3">{day.date}</td><td class="p-3 text-right tabular-nums">{day.baselineAvailable}/{day.roster}</td><td class="p-3 text-right tabular-nums {day.scenarioGap ? 'text-amber-400' : 'text-primary'}">{day.scenarioAvailable}/{day.roster}</td><td class="p-3 text-right tabular-nums">{day.required}</td></tr>
                            {/each}
                        </tbody>
                    </table>
                </div>
                {#if impact.previewDays < impact.totalDays}<p class="text-xs text-muted-foreground">Showing the first {impact.previewDays} of {impact.totalDays} calendar days. Remaining dates are not included in these totals.</p>{/if}
                <p class="text-xs leading-relaxed text-muted-foreground">Current non-inactive roster minus approved leave. Other pending requests, shifts, skills and actual attendance are excluded. <a href="/coverage" class="inline-flex items-center gap-1 text-primary">Open Coverage Lab <ArrowRight size={12}/></a></p>
            {:else}
                <p class="rounded-lg border border-border p-3 text-sm text-muted-foreground">No eligible team coverage is available for this request.</p>
            {/if}
            {#if error}<p class="text-sm text-danger" role="alert">{error}</p>{/if}
            <Dialog.Footer>
                <Button variant="outline" onclick={() => open = false}>Close</Button>
                <Button variant="outline" disabled={workforce.busy} onclick={() => decide("rejected")}>Reject request</Button>
                <Button disabled={workforce.busy} onclick={() => decide("approved")}>Approve request</Button>
            </Dialog.Footer>
        {:else}
            <p class="rounded-lg border border-border p-4 text-sm text-muted-foreground">This request is no longer pending.</p>
            <Dialog.Footer><Button variant="outline" onclick={() => open = false}>Close</Button></Dialog.Footer>
        {/if}
    </Dialog.Content>
</Dialog.Root>

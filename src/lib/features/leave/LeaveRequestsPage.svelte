<script lang="ts">
    import { Plus, ArrowRight, History } from "lucide-svelte";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import { daysBetween, localDate } from "../workforce/workforce.model";
    import { leaveTypeLabels, type LeaveType, type LeaveStatus } from "../workforce/workforce.types";

    import LeaveReview from "./LeaveReview.svelte";
    const workforce = getWorkforce();
    let reviewOpen = $state(false);
    let reviewId = $state<number | null>(null);
    const statuses = ["pending", "approved", "rejected"] as const;
    const badgeClasses: Record<LeaveStatus, string> = {
        pending: "bg-amber-500/10 text-amber-400",
        approved: "bg-emerald-500/10 text-emerald-400",
        rejected: "bg-red-500/10 text-red-400",
    };
    let filter = $state<"all" | LeaveStatus>("all");
    let requests = $derived(workforce.leave.filter(item => filter === "all" || item.status === filter).toSorted((a, b) => b.id - a.id));
    let open = $state(false);
    let employeeId = $state(0);
    let type = $state<LeaveType>("annual");
    let start = $state(localDate());
    let end = $state(localDate());
    let reason = $state("");
    let error = $state("");
    let eligible = $derived(workforce.employees.filter(item => item.status !== "inactive"));
    function begin(): void {
        employeeId = eligible[0]?.id ?? 0;
        type = "annual";
        start = end = localDate();
        reason = error = "";
        open = true;
    }
    async function submit(event: SubmitEvent) {
        event.preventDefault();
        error = await workforce.addLeave({ employeeId, type, startDate: start, endDate: end, reason }) ?? "";
        if (!error) { open = false; filter = "all"; }
    }
</script>

<svelte:head><title>Leave requests · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Leave requests" description="Review requests and manage planned time away.">
        <Button onclick={begin} disabled={!eligible.length}><Plus size={16} /> New request</Button>
    </PageHeading>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {#each statuses as status (status)}
            <button class="rounded-xl border bg-surface p-4 text-left transition-colors hover:bg-elevated {filter === status ? 'border-primary' : 'border-border'}" aria-pressed={filter === status} onclick={() => filter = filter === status ? "all" : status}>
                <p class="text-sm capitalize text-muted-foreground">{status}</p>
                <p class="mt-2 text-2xl font-semibold tabular-nums">{workforce.leave.filter(item => item.status === status).length}</p>
            </button>
        {/each}
    </div>
    <div class="flex items-center justify-between gap-3">
        <h2 class="font-semibold">Requests <span class="ml-1 text-sm font-normal text-muted-foreground">({requests.length})</span></h2>
        <select aria-label="Filter leave requests" bind:value={filter} class="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
            <option value="all">All requests</option>
            {#each statuses as status (status)}<option value={status}>{status[0].toUpperCase() + status.slice(1)}</option>{/each}
        </select>
    </div>
    <div class="space-y-3">
        {#each requests as request (request.id)}
            <article class="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
                <div class="min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <h3 class="font-medium">{workforce.employees.find(item => item.id === request.employeeId)?.name ?? "Former employee"}</h3>
                        <span class="rounded-full px-2.5 py-1 text-xs capitalize {badgeClasses[request.status]}">{request.status}</span>
                    </div>
                    <p class="mt-1 text-sm text-muted-foreground">{leaveTypeLabels[request.type]} · {daysBetween(request.startDate, request.endDate)} calendar day(s)</p>
                    <p class="mt-2 text-sm">{request.startDate} – {request.endDate}</p>
                    <p class="mt-2 break-words text-sm text-muted-foreground">{request.reason}</p>
                </div>
                {#if request.status === "pending"}
                    <Button disabled={workforce.busy} onclick={() => { reviewId = request.id; reviewOpen = true; }}>Review impact <ArrowRight size={15}/></Button>
                {/if}
            </article>
        {:else}
            <p class="rounded-xl border border-border p-8 text-center text-sm text-muted-foreground">No matching leave requests.</p>
        {/each}
    </div>
    <section class="rounded-xl border border-border bg-surface p-5">
        <div class="flex items-center gap-2"><History size={17} class="text-primary"/><h2 class="font-semibold">Decision history</h2></div>
        <p class="mt-1 text-xs text-muted-foreground">Latest 50 recorded leave transitions. Sample records created before logging began are not included.</p>
        <div class="mt-4 divide-y divide-border">
            {#each workforce.activity as entry (entry.id)}
                <div class="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div><p class="text-sm font-medium">{workforce.employees.find(item => item.id === entry.employeeId)?.name ?? "Former employee"} <span class="font-normal text-muted-foreground">· Request #{entry.requestId}</span></p><p class="mt-1 text-xs text-muted-foreground">{entry.actorRole === "admin" ? "Administrator" : "Employee"} · {entry.occurredAt.slice(0, 10)} {entry.occurredAt.slice(11, 16)} UTC</p></div>
                    <span class="rounded-full px-2.5 py-1 text-xs capitalize {entry.event === 'approved' ? 'bg-primary/10 text-primary' : entry.event === 'rejected' ? 'bg-danger/10 text-danger' : 'bg-elevated text-muted-foreground'}">{entry.event}</span>
                </div>
            {:else}<p class="py-4 text-sm text-muted-foreground">No recorded changes yet. Submit, approve, reject or withdraw a leave request to see its history.</p>{/each}
        </div>
    </section>
    <p class="text-xs text-muted-foreground">Leave decisions do not change attendance records automatically.</p>
</div>

<Dialog.Root bind:open>
    <Dialog.Content>
        <Dialog.Header><Dialog.Title>New leave request</Dialog.Title><Dialog.Description>Add a request for an employee. Dates are inclusive.</Dialog.Description></Dialog.Header>
        <form onsubmit={submit} class="space-y-4">
            <div class="space-y-2"><label for="leave-employee" class="text-sm">Employee</label><select id="leave-employee" bind:value={employeeId} required class="w-full rounded-lg border border-border bg-background p-2 text-sm">{#each eligible as employee (employee.id)}<option value={employee.id}>{employee.name}</option>{/each}</select></div>
            <div class="space-y-2"><label for="leave-type" class="text-sm">Leave type</label><select id="leave-type" bind:value={type} class="w-full rounded-lg border border-border bg-background p-2 text-sm">{#each Object.entries(leaveTypeLabels) as [value, label] (value)}<option {value}>{label}</option>{/each}</select></div>
            <div class="grid grid-cols-2 gap-3">
                <div class="space-y-2"><label for="leave-start" class="text-sm">Start date</label><Input id="leave-start" type="date" bind:value={start} required /></div>
                <div class="space-y-2"><label for="leave-end" class="text-sm">End date</label><Input id="leave-end" type="date" bind:value={end} min={start} required /></div>
            </div>
            <div class="space-y-2"><label for="leave-reason" class="text-sm">Reason</label><textarea id="leave-reason" bind:value={reason} rows={3} required maxlength={250} class="w-full rounded-lg border border-border bg-background p-3 text-sm"></textarea></div>
            {#if error}<p role="alert" class="text-sm text-danger">{error}</p>{/if}
            <Dialog.Footer><Button type="button" variant="outline" onclick={() => open = false}>Cancel</Button><Button type="submit" disabled={workforce.busy}>Create request</Button></Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>

{#if reviewOpen}<LeaveReview bind:open={reviewOpen} requestId={reviewId}/>{/if}

<script lang="ts">
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import ConfirmDialog from "#lib/components/shared/ConfirmDialog.svelte";
    import { getWorkforce } from "../workforce/workforce.context";

    const workforce = getWorkforce();
    let name = $state<string | null>(null);
    let pageSize = $state<number | null>(null);
    let error = $state("");
    let resetOpen = $state(false);

    function submit(event: SubmitEvent): void {
        event.preventDefault();
        error = workforce.saveSettings({ name: name ?? workforce.settings.name, pageSize: pageSize ?? workforce.settings.pageSize }) ?? "";
        if (!error) { name = null; pageSize = null; }
    }
</script>

<svelte:head><title>Settings · VORN</title></svelte:head>
<div class="max-w-3xl space-y-6">
    <PageHeading title="Settings" description="Manage preferences for this workspace." />
    <section class="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 class="font-semibold">Workspace preferences</h2>
        <form onsubmit={submit} class="mt-5 space-y-5">
            <div class="space-y-2">
                <label for="workspace-name" class="text-sm font-medium">Workspace name</label>
                <Input id="workspace-name" value={name ?? workforce.settings.name} oninput={event => name = event.currentTarget.value} required maxlength={60} />
            </div>
            <div class="space-y-2">
                <label for="page-size" class="text-sm font-medium">Employees per page</label>
                <select id="page-size" value={pageSize ?? workforce.settings.pageSize} onchange={event => pageSize = Number(event.currentTarget.value)} class="w-full rounded-lg border border-border bg-background p-2 text-sm">
                    {#each [5, 10, 20] as size (size)}<option value={size}>{size} rows</option>{/each}
                </select>
            </div>
            {#if error}<p role="alert" class="text-sm text-danger">{error}</p>{/if}
            <Button type="submit">Save preferences</Button>
        </form>
    </section>
    <section class="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <h2 class="font-semibold">Demo data</h2>
        <p class="mt-2 text-sm leading-relaxed text-muted-foreground">This workspace stores sample data in this browser only. There is no authentication, server synchronization or access control. Do not enter real employee information.</p>
        <div class="mt-5 border-t border-border pt-5">
            <h3 class="text-sm font-medium">Restore sample workspace</h3>
            <p class="mb-4 mt-1 text-sm text-muted-foreground">Permanently replace all local changes with the original sample records.</p>
            <Button variant="destructive" onclick={() => resetOpen = true}>Reset demo data</Button>
        </div>
    </section>
</div>
<ConfirmDialog bind:open={resetOpen} title="Reset demo data?" description="All employee records, attendance, requests and preferences saved in this browser will be replaced." action="Reset demo data" onConfirm={() => { workforce.resetDemo(); name = null; pageSize = null; error = ""; }} />

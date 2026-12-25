<script lang="ts">
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import { getWorkforce } from "../workforce/workforce.context";

    const workforce = getWorkforce();
    let name = $state<string | null>(null);
    let pageSize = $state<number | null>(null);
    let error = $state("");

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        error = await workforce.saveSettings({ name: name ?? workforce.settings.name, pageSize: pageSize ?? workforce.settings.pageSize }) ?? "";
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
            <Button type="submit" disabled={workforce.busy}>Save preferences</Button>
        </form>
    </section>
    <section class="rounded-xl border border-border bg-surface p-5 sm:p-6"><h2 class="font-semibold">Access management</h2><p class="mt-2 text-sm text-muted-foreground">Create or revoke employee sign-in credentials from Accounts. Workspace data is stored on the server.</p><a href="/accounts" class="mt-4 inline-block text-sm font-medium text-primary">Manage accounts →</a></section>
</div>

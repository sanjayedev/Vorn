<script lang="ts">
    import { Building2, Plus, Pencil, Trash2, Users } from "lucide-svelte";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import ConfirmDialog from "#lib/components/shared/ConfirmDialog.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import type { Department } from "../workforce/workforce.types";

    const workforce = getWorkforce();
    let open = $state(false);
    let editingId = $state<number | null>(null);
    let name = $state("");
    let description = $state("");
    let error = $state("");
    let deleteOpen = $state(false);
    let deleteId = $state<number | null>(null);
    let deleting = $derived(workforce.departments.find(item => item.id === deleteId));
    let cards = $derived(workforce.departments.map(item => ({
        ...item,
        count: workforce.employees.filter(employee => employee.department === item.name).length
    })));

    function edit(item?: Department): void {
        editingId = item?.id ?? null;
        name = item?.name ?? "";
        description = item?.description ?? "";
        error = "";
        open = true;
    }
    async function submit(event: SubmitEvent) {
        event.preventDefault();
        error = await workforce.saveDepartment(editingId, name, description) ?? "";
        if (!error) open = false;
    }
    async function remove() {
        if (deleteId === null) return;
        error = await workforce.removeDepartment(deleteId) ?? "";
        deleteId = null;
    }
</script>

<svelte:head><title>Departments · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Departments" description="Organize your teams and assign people to the right department.">
        <Button onclick={() => edit()}><Plus size={16} /> Add department</Button>
    </PageHeading>
    {#if error && !open}<p role="alert" class="text-sm text-danger">{error}</p>{/if}
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {#each cards as item (item.id)}
            <article class="flex min-h-44 flex-col rounded-xl border border-border bg-surface p-5">
                <div class="flex items-start justify-between gap-2">
                    <span class="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary"><Building2 size={20} /></span>
                    <div class="flex gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${item.name}`} onclick={() => edit(item)}><Pencil size={15} /></Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.name}`} onclick={() => { error = ""; deleteId = item.id; deleteOpen = true; }} disabled={item.count > 0} title={item.count > 0 ? "Reassign employees first" : "Delete department"}><Trash2 size={15} /></Button>
                    </div>
                </div>
                <h2 class="mt-4 font-semibold">{item.name}</h2>
                <p class="mt-1 flex-1 text-sm text-muted-foreground">{item.description || "No description"}</p>
                <p class="mt-4 flex items-center gap-2 border-t border-border pt-3 text-sm text-muted-foreground"><Users size={15} /> {item.count} {item.count === 1 ? "employee" : "employees"}</p>
            </article>
        {:else}
            <p class="rounded-xl border border-border p-8 text-center text-sm text-muted-foreground sm:col-span-2">No departments. Create your first team.</p>
        {/each}
    </div>
</div>

<Dialog.Root bind:open>
    <Dialog.Content>
        <Dialog.Header><Dialog.Title>{editingId === null ? "Add department" : "Edit department"}</Dialog.Title><Dialog.Description>Changes apply to employee department assignments.</Dialog.Description></Dialog.Header>
        <form onsubmit={submit} class="space-y-4">
            <div class="space-y-2"><label for="department-name" class="text-sm">Department name</label><Input id="department-name" bind:value={name} required maxlength={60} /></div>
            <div class="space-y-2"><label for="department-description" class="text-sm">Description</label><textarea id="department-description" bind:value={description} maxlength={200} rows={3} class="w-full rounded-lg border border-border bg-background p-3 text-sm"></textarea></div>
            {#if error}<p role="alert" class="text-sm text-danger">{error}</p>{/if}
            <Dialog.Footer><Button type="button" variant="outline" onclick={() => open = false}>Cancel</Button><Button type="submit" disabled={workforce.busy}>Save department</Button></Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>
<ConfirmDialog bind:open={deleteOpen} title="Remove department?" description={`Remove ${deleting?.name ?? "this department"} from your workspace.`} action="Remove department" onConfirm={remove} />

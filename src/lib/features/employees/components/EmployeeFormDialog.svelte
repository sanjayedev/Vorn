<script lang="ts">
    import { untrack } from "svelte";
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import * as Select from "#lib/components/ui/select/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import type { EmployeeDraft, EmployeeStatus } from "../employee.types";

    interface Props {
        open: boolean;
        initial?: EmployeeDraft;
        departments: { value: string; label: string }[];
        onSave: (draft: EmployeeDraft) => Promise<string | null>;
    }
    let { open = $bindable(false), initial, departments, onSave }: Props = $props();
    const editing = untrack(() => Boolean(initial));
    let draft = $state<EmployeeDraft>(untrack(() => initial ? { ...initial } : {
        name: "", role: "", department: "", status: "active"
    }));
    let error = $state("");
    let busy = $state(false);
    const statuses: { value: EmployeeStatus; label: string }[] = [
        { value: "active", label: "Active" },
        { value: "on-leave", label: "On leave" },
        { value: "inactive", label: "Inactive" },
    ];

    async function submit(event: SubmitEvent) {
        event.preventDefault();
        if (busy) return;
        busy = true;
        try { error = (await onSave({ ...draft })) ?? ""; if (!error) open = false; } finally { busy = false; }
    }
</script>

<Dialog.Root bind:open>
    <Dialog.Content class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title>{editing ? "Edit employee" : "Add employee"}</Dialog.Title>
            <Dialog.Description>{editing ? "Update the employee profile." : "Register an employee in this workspace."}</Dialog.Description>
        </Dialog.Header>
        <form onsubmit={submit} class="space-y-4">
            <div class="space-y-2">
                <label for="employee-name" class="text-sm font-medium">Full name</label>
                <Input id="employee-name" bind:value={draft.name} placeholder="Employee name" maxlength={100} required />
            </div>
            <div class="space-y-2">
                <label for="employee-role" class="text-sm font-medium">Job title</label>
                <Input id="employee-role" bind:value={draft.role} placeholder="Job title" maxlength={100} required />
            </div>
            <div class="space-y-2">
                <label for="employee-department" class="text-sm font-medium">Department</label>
                <Select.Root type="single" bind:value={draft.department} items={departments}>
                    <Select.Trigger id="employee-department" class="w-full"><Select.Value placeholder="Choose department" /></Select.Trigger>
                    <Select.Content>
                        {#each departments as item (item.value)}
                            <Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
                        {/each}
                    </Select.Content>
                </Select.Root>
            </div>
            <div class="space-y-2">
                <label for="employee-status" class="text-sm font-medium">Status</label>
                <Select.Root type="single" value={draft.status} items={statuses} onValueChange={(value) => {
                    if (value === "active" || value === "on-leave" || value === "inactive") draft.status = value;
                }}>
                    <Select.Trigger id="employee-status" class="w-full"><Select.Value /></Select.Trigger>
                    <Select.Content>
                        {#each statuses as item (item.value)}
                            <Select.Item value={item.value} label={item.label}>{item.label}</Select.Item>
                        {/each}
                    </Select.Content>
                </Select.Root>
            </div>
            {#if error}<p role="alert" class="text-sm text-danger">{error}</p>{/if}
            <Dialog.Footer>
                <Button type="button" variant="outline" onclick={() => open = false}>Cancel</Button>
                <Button type="submit" disabled={busy}>{editing ? "Save changes" : "Add employee"}</Button>
            </Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>

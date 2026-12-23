<script lang="ts">
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import * as Select from "#lib/components/ui/select/index.js";
    import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import { Plus } from "lucide-svelte";
    import type { Employee } from "../employee.types";
    type EmployeeDraft = Omit<Employee, "id">;
    interface Props {
        departments: { value: string; label: string }[];
        onAdd: (employee: EmployeeDraft) => void;
    }
    let { departments, onAdd }: Props = $props();
    // Reactive state
    let open = $state(false);
    let name = $state("");
    let department = $state("");
    let error = $state("");

    // Form submission
    function submit(event: SubmitEvent): void {
        event.preventDefault();

        if (!name.trim() || !department) {
            error = "Complete all fields.";
            return;
        }

        onAdd({
            name: name.trim(),
            department,
            status: "active",
        });

        name = "";
        department = "";
        error = "";
        open = false;
    }
</script>

<Dialog.Root bind:open>
    <Dialog.Trigger class={buttonVariants()}>
        <Plus size={16} />
        Add employee
    </Dialog.Trigger>

    <Dialog.Content class="sm:max-w-md">
        <Dialog.Header>
            <Dialog.Title>Add employee</Dialog.Title>
            <Dialog.Description>
                Register a new employee in your workspace.
            </Dialog.Description>
        </Dialog.Header>

        <form onsubmit={submit} class="space-y-4">
            <div class="space-y-2">
                <label for="employee-name" class="text-sm"> Full name </label>

                <Input
                    id="employee-name"
                    placeholder="Enter full name"
                    bind:value={name}
                />
            </div>

            <div class="space-y-2">
                <label for="employee-department" class="text-sm">
                    Department
                </label>

                <Select.Root
                    type="single"
                    bind:value={department}
                    items={departments}
                >
                    <Select.Trigger id="employee-department" class="w-full">
                        <Select.Value placeholder="Select department" />
                    </Select.Trigger>

                    <Select.Content>
                        {#each departments as option (option.value)}
                            <Select.Item
                                value={option.value}
                                label={option.label}
                            >
                                {option.label}
                            </Select.Item>
                        {/each}
                    </Select.Content>
                </Select.Root>
            </div>

            {#if error}
                <p role="alert" class="text-sm text-danger">
                    {error}
                </p>
            {/if}

            <Dialog.Footer>
                <Button
                    type="button"
                    variant="outline"
                    onclick={() => (open = false)}
                >
                    Cancel
                </Button>

                <Button type="submit">Add employee</Button>
            </Dialog.Footer>
        </form>
    </Dialog.Content>
</Dialog.Root>

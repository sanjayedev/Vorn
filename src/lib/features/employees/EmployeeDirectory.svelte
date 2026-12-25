<script lang="ts">
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import * as Select from "#lib/components/ui/select/index.js";
    import { Plus, Search, ChevronLeft, ChevronRight } from "lucide-svelte";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import ConfirmDialog from "#lib/components/shared/ConfirmDialog.svelte";
    import EmployeeStatus from "./components/EmployeeStatus.svelte";
    import EmployeeFormDialog from "./components/EmployeeFormDialog.svelte";
    import EmployeeActions from "./components/EmployeeActions.svelte";
    import { getWorkforce } from "../workforce/workforce.context";
    import { filterEmployees } from "../workforce/workforce.model";
    import type { EmployeeDraft } from "./employee.types";

    const workforce = getWorkforce();
    type SortOrder = "asc" | "desc";

    const nameOptions = [{ value: "asc", label: "Name: A–Z" }, { value: "desc", label: "Name: Z–A" }];
    const statusOptions = [
        { value: "all", label: "All statuses" }, { value: "active", label: "Active" },
        { value: "on-leave", label: "On leave" }, { value: "inactive", label: "Inactive" },
    ];

    let search = $state("");
    let department = $state("all");
    let status = $state("all");
    let sortOrder = $state<SortOrder>("asc");
    let currentPage = $state(1);
    let editorOpen = $state(false);
    let editingId = $state<number | null>(null);
    let deleteId = $state<number | null>(null);
    let deleteOpen = $state(false);

    let formDepartments = $derived(workforce.departments.map(item => ({ value: item.name, label: item.name })));
    let departmentOptions = $derived([{ value: "all", label: "All departments" }, ...formDepartments]);
    let sortedEmployees = $derived(filterEmployees(workforce.employees, search, department, status, sortOrder));
    let pageSize = $derived(workforce.settings.pageSize);
    let totalPages = $derived(Math.max(1, Math.ceil(sortedEmployees.length / pageSize)));
    let page = $derived(Math.min(currentPage, totalPages));
    let paginatedEmployees = $derived(sortedEmployees.slice((page - 1) * pageSize, page * pageSize));
    let editing = $derived(workforce.employees.find(item => item.id === editingId));
    let deleting = $derived(workforce.employees.find(item => item.id === deleteId));

    function openEditor(id: number | null): void {
        editingId = id;
        editorOpen = true;
    }

    async function saveEmployee(draft: EmployeeDraft): Promise<string | null> {
        const error = await (editingId === null ? workforce.addEmployee(draft) : workforce.editEmployee(editingId, draft));
        if (!error) {
            search = "";
            department = "all";
            status = "all";
            const id = editingId ?? workforce.employees[workforce.employees.length - 1]?.id;
            const index = sortedEmployees.findIndex(employee => employee.id === id);
            currentPage = Math.max(1, Math.floor(index / pageSize) + 1);
        }
        return error;
    }

    function requestDelete(id: number): void {
        deleteId = id;
        deleteOpen = true;
    }

    async function removeEmployee(): Promise<void> {
        if (deleteId !== null) await workforce.removeEmployee(deleteId);
        deleteId = null;
        currentPage = Math.min(page, totalPages);
    }
</script>

<svelte:head><title>Employees · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Employees" description="Manage your people, roles and workforce status.">
        <Button onclick={() => openEditor(null)} disabled={!formDepartments.length}><Plus size={16} /> Add employee</Button>
    </PageHeading>
    {#if !formDepartments.length}
        <p class="rounded-lg border border-border bg-surface p-3 text-sm">Create a <a class="text-primary underline" href="/departments">department</a> before adding employees.</p>
    {/if}
    <section class="overflow-hidden rounded-xl border border-border bg-surface">
        <div class="flex flex-wrap items-center gap-2 border-b border-border p-4">
            <div class="relative min-w-40 flex-1">
                <Search size={16} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input type="search" aria-label="Search employees" placeholder="Search employees..." bind:value={search} oninput={() => currentPage = 1} class="pl-9" />
            </div>
            <Select.Root type="single" items={departmentOptions} bind:value={department} onValueChange={() => currentPage = 1}>
                <Select.Trigger class="min-w-40" aria-label="Filter by department"><Select.Value /></Select.Trigger>
                <Select.Content>
                    {#each departmentOptions as option (option.value)}
                        <Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
                    {/each}
                </Select.Content>
            </Select.Root>
            <Select.Root type="single" items={statusOptions} bind:value={status} onValueChange={() => currentPage = 1}>
                <Select.Trigger class="min-w-32" aria-label="Filter by status"><Select.Value /></Select.Trigger>
                <Select.Content>
                    {#each statusOptions as option (option.value)}
                        <Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
                    {/each}
                </Select.Content>
            </Select.Root>
            <Select.Root type="single" value={sortOrder} items={nameOptions} onValueChange={(value) => {
                if (value === "asc" || value === "desc") { sortOrder = value; currentPage = 1; }
            }}>
                <Select.Trigger aria-label="Sort by name"><Select.Value /></Select.Trigger>
                <Select.Content>
                    {#each nameOptions as option (option.value)}
                        <Select.Item value={option.value} label={option.label}>{option.label}</Select.Item>
                    {/each}
                </Select.Content>
            </Select.Root>
        </div>

        <div class="overflow-x-auto">
            <table class="min-w-[600px] w-full text-left text-sm">
                <thead class="border-b border-border text-muted-foreground">
                    <tr>
                        <th scope="col" class="px-4 py-3 font-medium">Employee</th>
                        <th scope="col" class="px-4 py-3 font-medium">Department</th>
                        <th scope="col" class="px-4 py-3 font-medium">Status</th>
                        <th scope="col" class="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-border">
                    {#each paginatedEmployees as employee (employee.id)}
                        <tr class="hover:bg-elevated/60">
                            <td class="px-4 py-3">
                                <div class="flex items-center gap-3">
                                    <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-xs font-medium text-primary">{employee.name.split(" ").slice(0,2).map(part => part[0]).join("").toUpperCase()}</span>
                                    <div>
                                        <p class="font-medium">{employee.name}</p>
                                        <p class="text-xs text-muted-foreground">{employee.role}</p>
                                    </div>
                                </div>
                            </td>
                            <td class="px-4 py-3 text-muted-foreground">{employee.department}</td>
                            <td class="px-4 py-3"><EmployeeStatus status={employee.status} /></td>
                            <td class="px-4 py-3 text-right"><EmployeeActions {employee} onEdit={openEditor} onDeleteRequest={requestDelete} /></td>
                        </tr>
                    {:else}
                        <tr><td colspan="4" class="px-4 py-12 text-center text-muted-foreground">No employees match your filters.</td></tr>
                    {/each}
                </tbody>
            </table>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
            <p class="text-sm text-muted-foreground">{sortedEmployees.length} {sortedEmployees.length === 1 ? "employee" : "employees"} found</p>
            <div class="flex items-center gap-2">
                <span class="mr-2 text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={page === 1} onclick={() => currentPage = page - 1}><ChevronLeft size={16} /></Button>
                <Button variant="outline" size="icon-sm" aria-label="Next page" disabled={page >= totalPages} onclick={() => currentPage = page + 1}><ChevronRight size={16} /></Button>
            </div>
        </div>
    </section>
</div>

{#if editorOpen}
    <EmployeeFormDialog bind:open={editorOpen} initial={editing} departments={formDepartments} onSave={saveEmployee} />
{/if}
<ConfirmDialog bind:open={deleteOpen} title="Delete employee?" description={`Remove ${deleting?.name ?? "this employee"}, their sign-in account, attendance and leave records from this workspace. This cannot be undone.`} action="Delete employee" onConfirm={removeEmployee} />

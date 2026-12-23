<script lang="ts">
    //  Imports
    import EmployeeStatus from "./components/EmployeeStatus.svelte";
    import type { Employee } from "./employee.types";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import * as Select from "#lib/components/ui/select/index.js";
    import { Search, ChevronRight, ChevronLeft } from "lucide-svelte";
    import AddEmployeeDialog from "./components/AddEmployeeDialog.svelte";

    //  Types
    type SortOrder = "asc" | "desc";

    //  Configuration
    const pageSize = 2;

    //  Source data
    let employees = $state<Employee[]>([
        { id: 1, name: "Arun", department: "Engineering", status: "active" },
        { id: 2, name: "Priya", department: "HR", status: "on-leave" },
        { id: 3, name: "Rahul", department: "Design", status: "active" },
        { id: 4, name: "Rash", department: "Engineering", status: "inactive" },
    ]);
    let nextEmployeeId =
        Math.max(0, ...employees.map((employee) => employee.id)) + 1;
    // Department Option
    const departmentOptions = [
        { value: "all", label: "All department" },
        { value: "Engineering", label: "Engineering" },
        { value: "HR", label: "HR" },
        { value: "Design", label: "Design" },
    ];
    const formDepartments = departmentOptions.filter(
        (option) => option.value !== "all",
    );
    // Name filter Option
    const nameOptions: { value: SortOrder; label: string }[] = [
        { value: "asc", label: "Name" },
        { value: "desc", label: "Name:Z-A" },
    ];
    //  Reactive state
    let search = $state("");
    let department = $state("all");
    let currentPage = $state(1);
    let sortOrder = $state<SortOrder>("asc");

    //  Filtering
    let filteredEmployees = $derived(
        employees.filter((employee) => {
            const matchesSearch = employee.name
                .toLowerCase()
                .includes(search.trim().toLowerCase());

            const matchesDepartment =
                department === "all" || employee.department === department;

            return matchesSearch && matchesDepartment;
        }),
    );

    // Sorting
    let sortedEmployees = $derived.by(() => {
        const result = [...filteredEmployees];

        result.sort((a, b) => {
            return sortOrder === "asc"
                ? a.name.localeCompare(b.name)
                : b.name.localeCompare(a.name);
        });

        return result;
    });

    //  Pagination
    let totalPages = $derived(
        Math.max(1, Math.ceil(sortedEmployees.length / pageSize)),
    );

    let paginatedEmployees = $derived.by(() => {
        const start = (currentPage - 1) * pageSize;
        const end = start + pageSize;

        return sortedEmployees.slice(start, end);
    });
    function addEmployee(employee: Omit<Employee, "id">): void {
        employees.push({
            ...employee,
            id: nextEmployeeId++,
        });
    
        currentPage = 1;
    }
</script>

<div class="flex flex-col">
    <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold">Employees</h2>
    
        <AddEmployeeDialog
            departments={formDepartments}
            onAdd={addEmployee}
        />
    </div>
    <div class="flex justify-between px-3 py-5">
        <div class="flex relative w-1/2">
            <Search
                size={18}
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
                type="search"
                placeholder="search employee"
                bind:value={search}
                oninput={() => (currentPage = 1)}
                class="pl-9"
            />
        </div>

        <Select.Root
            type="single"
            bind:value={department}
            items={departmentOptions}
            onValueChange={() => (currentPage = 1)}
        >
            <Select.Trigger class="w-44" aria-label="Filter by department">
                <Select.Value placeholder="All department" />
            </Select.Trigger>
            <Select.Content>
                {#each departmentOptions as option (option.value)}
                    <Select.Item value={option.value} label={option.label}>
                        {option.label}
                    </Select.Item>
                {/each}
            </Select.Content>
        </Select.Root>
        <Select.Root
            type="single"
            value={sortOrder}
            items={nameOptions}
            onValueChange={(value) => {
                if (value === "asc" || value === "desc") {
                    sortOrder = value;
                    currentPage = 1;
                }
            }}
        >
            <Select.Trigger class="" aria-label="Filter by name">
                <Select.Value class="text-muted" placeholder="Name" />
            </Select.Trigger>
            <Select.Content>
                {#each nameOptions as option (option.value)}
                    <Select.Item value={option.value} label={option.label}>
                        {option.value}
                    </Select.Item>
                {/each}
            </Select.Content>
        </Select.Root>
    </div>

    <p class="text-muted text-sm m-2">
        {filteredEmployees.length} employees found
    </p>
    <div class="border-border bg-surface px-4 rounded-xl overflow-x-auto">
        <table class="w-full text-left text-sm">
            <thead class="border-b border-border bg-surface text-muted">
                <tr>
                    <th scope="col" class="px-4 py-3 font-medium">Name</th>
                    <th scope="col" class="px-4 py-3 font-medium">
                        Department
                    </th>
                    <th scope="col" class="px-4 py-3 font-medium">Status</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-border">
                {#each paginatedEmployees as employee (employee.id)}
                    <tr class="transition-colors hover:bg-surface">
                        <td class="px-4 py-4 font-medium">
                            {employee.name}
                        </td>
                        <td class="px-4 py-4 font-medium">
                            {employee.department}
                        </td>
                        <td class="px-4 py-4">
                            <EmployeeStatus status={employee.status} />
                        </td>
                    </tr>
                {:else}
                    <tr>
                        <td colspan="3" class="py-10 text-center text-muted">
                            no employees found
                        </td>
                    </tr>
                {/each}
            </tbody>
        </table>
        <div class="flex gap-2 flex-col">
            <p class="text-muted text-sm">Page {currentPage} of {totalPages}</p>
            <div class="flex gap-3">
                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Previous Page"
                    onclick={() => currentPage--}
                    disabled={currentPage === 1}
                    class="border-border border-2 p-1 rounded-xl text-sm w-auto text-center"
                >
                    <ChevronLeft size={15} />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    aria-label="Next Page "
                    onclick={() => currentPage++}
                    disabled={currentPage >= totalPages}
                    class="border-border border-2 p-1 rounded-xl text-sm w-auto text-center"
                >
                    <ChevronRight size={15} />
                </Button>
            </div>
        </div>
    </div>
</div>

<script lang="ts">
    // 1. Imports
    import EmployeeStatus from "./components/EmployeeStatus.svelte";
    import type { Employee } from "./employee.types";

    // 2. Types
    type SortOrder = "asc" | "desc";

    // 3. Configuration
    const pageSize = 2;

    // 4. Source data
    const employees: Employee[] = [
        { id: 1, name: "Arun", department: "Engineering", status: "active" },
        { id: 2, name: "Priya", department: "HR", status: "on-leave" },
        { id: 3, name: "Rahul", department: "Design", status: "active" },
        { id: 4, name: "Rash", department: "Engineering", status: "inactive" },
    ];

    // 5. Reactive state
    let search = $state("");
    let department = $state("all");
    let currentPage = $state(1);
    let sortOrder = $state<SortOrder>("asc");

    // 6. Filtering
    let filteredEmployees = $derived(
        employees.filter((employee) => {
            const matchesSearch = employee.name
                .toLowerCase()
                .includes(search.trim().toLowerCase());

            const matchesDepartment =
                department === "all" ||
                employee.department === department;

            return matchesSearch && matchesDepartment;
        })
    );

    // 7. Sorting
    let sortedEmployees = $derived.by(() => {
        const result = [...filteredEmployees];

        result.sort((a, b) => {
            return sortOrder === "asc"
                ? a.name.localeCompare(b.name)
                : b.name.localeCompare(a.name);
        });

        return result;
    });

    // 8. Pagination
    let totalPages = $derived(
        Math.max(1, Math.ceil(sortedEmployees.length / pageSize))
    );

    let paginatedEmployees = $derived.by(() => {
        const start = (currentPage - 1) * pageSize;
        const end = start + pageSize;

        return sortedEmployees.slice(start, end);
    });
</script>

<div class="flex flex-col">
    <div class="flex justify-between px-3 py-5">
        <input
            type="search"
            placeholder="search employee"
            bind:value={search}
            oninput={() => currentPage = 1}
            class="rounded-lg w-1/2 p-2"
        />
        <select
            bind:value={department}
            aria-label="filter by department"
            onchange={() => currentPage = 1}
            class="rounded-xl border-border bg-surface px-3 py-2"
        >
            <option value="all">All department</option>
            <option value="Engineering">Engineering</option>
            <option value="HR">HR</option>
            <option value="Design">Design</option>
        </select>
        <select
            bind:value={sortOrder}
            aria-label="Sort employee by name "
            onchange={() => currentPage = 1}
            class="border-border rounded-xl bg-surface px-3 py-2"
        >
            <option value="asc">Name: A-Z</option>
            <option value="desc">Name:Z-A</option>
        </select>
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
        <div>
            <p>Page{currentPage} of {totalPages}</p>
            <div>
                <button
                    onclick={() => currentPage--}
                    disabled={currentPage === 1}
                    class=""
                >
                    Previous
                </button>
                <button
                    onclick={() => currentPage++}
                    disabled={currentPage >= totalPages}
                    class=""
                >
                    Next
                </button>
            </div>
        </div>
    </div>
</div>

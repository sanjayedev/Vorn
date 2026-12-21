<script lang="ts">
    interface Employee {
        id: number;
        name: string;
        department: string;
        status: 'active' | 'on-leave';
    }

    const employees: Employee[] = [
        { id: 1, name: 'Arun', department: 'Engineering', status: 'active' },
        { id: 2, name: 'Priya', department: 'HR', status: 'on-leave' },
        { id: 3, name: 'Rahul', department: 'Design', status: 'active' },
        { id: 4, name: 'Divya', department: 'Engineering', status: 'active' }
    ];
    let search = $state('');
    let filteredEmployees = $derived(
      employees.filter(employee => employee.name.toLowerCase().includes(search.trim().toLowerCase())
      )
    );
</script>
<div>
<input type="search" placeholder="search employee" bind:value={search} />
<p>{filteredEmployees.length} employees found</p>
{#each filteredEmployees as employee (employee.id)}
<div>
    <p>{employee.name}</p>
    <p>{employee.department}</p>
    <p>{employee.status}</p> 
</div>
{:else}
    <p>no employee found</p>
{/each}
</div>

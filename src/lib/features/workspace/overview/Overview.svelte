<script lang="ts">
    import MetricCard from './components/MetricCard.svelte';
    import {User} from 'lucide-svelte';
</script>
<h1 class="text-2xl font-semibold mb-4">Overview</h1>
<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
    <MetricCard title="Employees" value={248} icon={User}/>
    <MetricCard title="Present" value={216} icon={User}/>
    <MetricCard title="On Leave" value={18} icon={User}/>
    <MetricCard title="Departments" value={6} icon={User} />
    
</div>
<script lang="ts">
    import MetricCard from './components/MetricCard.svelte';
    import {User,Book,X} from 'lucide-svelte';

    interface Metric {
      id:number;
      title:string;
      value: string|number
      icon : typeof User; 
    }
    export const metrics: Metric[] =[
      {id:1, title:'Employee', value:400, icon:User},
      {id:2, title:'present', value:379, icon: Book},
      {id:3, title:'leave', value:11, icon:X},
      
    ]
</script>
{#each metrics as Metric (Metric.id)}
<MetricCard 
    title={Metric.title}
    value={Metric.value}
    icon={Metric.icon}
    />
{/each}
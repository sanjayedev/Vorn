<script lang="ts">
    import type { Component} from 'svelte';
    import type { Users } from 'lucide-svelte';

    interface Props {
      title:string;
      value: string | number;
      icon?: typeof Users;
      description ?: string;
    } 
    let {
      title,
      value,
      icon: Icon,
      description
    }: Props = $props();
</script>
<div class="flex flex-col  hover:border-surface border-2 p-3 m-1/2 rounded-xl border-transparent border-r-surface border-l-surface">
    <div class="flex justify-between items-center  ">
        <p class="text-sm text-muted m-2">{title}</p>
        <Icon size={15} class="rounded-xl" />
    </div>
    <h2 class="font-semibold m-2">{value}</h2>
{#if description}
<p class="">
    {description}
</p>
{/if}
</div>

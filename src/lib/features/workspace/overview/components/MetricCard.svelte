<script lang="ts">
    import type { Users } from "lucide-svelte";
    interface Props {
        title: string;
        value: string | number;
        icon?: typeof Users;
        description?: string;
    }
    let { title, value, icon: Icon, description }: Props = $props();
</script>

<div class="rounded-xl border border-border bg-surface p-5">
    <div class="flex items-center justify-between gap-2">
        <p class="text-sm font-medium text-muted-foreground">{title}</p>
        {#if Icon}<Icon size={17} class="text-muted-foreground" />{/if}
    </div>
    <p class="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
    {#if description}<p class="mt-2 text-xs text-muted-foreground">{description}</p>{/if}
</div>

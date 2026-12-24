<script lang="ts">
    import type { Snippet } from "svelte";
    let { title, description, children }: { title: string; description?: string; children?: Snippet } = $props();
</script>

<div class="flex flex-wrap items-center justify-between gap-4">
    <div>
        <h1 class="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {#if description}
            <p class="mt-1 text-sm text-muted-foreground">{description}</p>
        {/if}
    </div>
    {@render children?.()}
</div>

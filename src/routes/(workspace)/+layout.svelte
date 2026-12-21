<script lang="ts">
    import type { LayoutProps } from './$types';
    import Sidebar from '#lib/features/workspace/components/Sidebar.svelte';

    let { children }: LayoutProps = $props();
</script>

<div class="flex h-dvh overflow-hidden bg-background">
    <Sidebar />

    <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex h-16 shrink-0 items-center justify-between border-b border-border px-6">
            <h2 class="text-sm font-medium">Workspace</h2>
            <span class="text-xs text-muted">VORN / Workspace</span>
        </header>

        <main class="min-h-0 flex-1 overflow-y-auto p-6">
            {@render children()}
        </main>
    </div>
</div>

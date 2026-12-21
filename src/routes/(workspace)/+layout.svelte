<script lang="ts">
    import type { LayoutProps } from './$types';

    import Sidebar from '#lib/features/workspace/components/Sidebar.svelte';
    import Header from '#lib/features/workspace/components/Header.svelte';

    import { WorkspaceState } from '../../lib/features/workspace/workspace.svelte';
    import { setWorkspace } from '../../lib/features/workspace/workspace.context';

    let { children }: LayoutProps = $props();

    const workspace = new WorkspaceState();
    setWorkspace(workspace);
</script>

<div class="flex h-dvh overflow-hidden bg-background">
    <Sidebar />

    <div class="flex min-w-0 flex-1 flex-col">
        <Header />
        <main class="min-h-0 flex-1 overflow-y-auto p-6">
            {@render children()}
        </main>
    </div>
</div>

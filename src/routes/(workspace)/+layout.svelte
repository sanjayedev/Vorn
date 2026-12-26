<script lang="ts">
    import { onMount, untrack } from "svelte";
    import type { LayoutProps } from "./$types";
    import Sidebar from "#lib/features/workspace/components/Sidebar.svelte";
    import Header from "#lib/features/workspace/components/Header.svelte";
    import { WorkspaceState } from "../../lib/features/workspace/workspace.svelte";
    import { setWorkspace } from "../../lib/features/workspace/workspace.context";
    import { WorkforceState } from "../../lib/features/workforce/workforce.svelte";
    import { setWorkforce } from "../../lib/features/workforce/workforce.context";
    import { X } from "lucide-svelte";

    let { children, data }: LayoutProps = $props();
    const workspace = new WorkspaceState();
    const workforce = new WorkforceState(untrack(() => data.workforce), untrack(() => data.activity));
    setWorkspace(workspace);
    setWorkforce(workforce);
    onMount(() => {
        const refresh = () => { void workforce.refresh(); };
        const interval = window.setInterval(refresh, 30_000);
        window.addEventListener("focus", refresh);
        return () => { window.clearInterval(interval); window.removeEventListener("focus", refresh); };
    });

</script>

<div class="flex h-dvh overflow-hidden bg-background">
    <Sidebar />
    <div class="flex min-w-0 flex-1 flex-col">
        <Header user={data.user} demo={data.demo} />
        <main class="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            <div class="mx-auto max-w-7xl">
                {#if workforce.storageError}
                    <p role="alert" class="mb-4 rounded-lg border border-border bg-surface p-3 text-sm text-danger">{workforce.storageError}</p>
                {/if}
                {@render children()}
            </div>
        </main>
    </div>
    {#if workforce.notice}
        <div role="status" class="fixed right-4 bottom-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-4 rounded-lg border border-border bg-surface px-4 py-3 text-sm shadow-xl">
            <span class="size-2 shrink-0 rounded-full bg-primary"></span>
            <span>{workforce.notice}</span>
            <button type="button" class="text-muted-foreground hover:text-foreground" aria-label="Dismiss notification" onclick={() => workforce.notice = ""}><X size={16} /></button>
        </div>
    {/if}
</div>

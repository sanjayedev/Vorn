<script lang="ts">
    import { page } from "$app/state";
    import { PanelLeftOpen, PanelLeftClose } from "lucide-svelte";
    import { navGroup, type NavigationItem } from "../navigation";
    import { getWorkspace } from "../workspace.context";

    const workspace = getWorkspace();

    function isActive(href: string): boolean {
        const pathname = page.url.pathname;

        if (href === "/") {
            return pathname === "/";
        }

        return pathname === href || pathname.startsWith(`${href}/`);
    }
</script>

{#snippet navigationLink(item: NavigationItem)}
    <a
        href={item.href}
        aria-label={item.label}
        title={item.label}
        aria-current={page.url.pathname === item.href ? "page" : undefined}
        class="flex items-center gap-3 rounded-lg px-3 py-2.5
               text-sm transition-colors
               {workspace.collapsed ? 'justify-center' : 'justify-center lg:justify-start'}
               {isActive(item.href)
            ? 'bg-primary/10 text-primary'
            : 'text-muted-foreground hover:bg-elevated hover:text-foreground'}"
    >
        <item.icon size={18} class="shrink-0" />

        {#if !workspace.collapsed}
            <span class="hidden flex-1 lg:block">{item.label}</span>

            {#if isActive(item.href)}
                <span class="hidden lg:block h-4 w-0.5 rounded-full bg-primary"></span>
            {/if}
        {/if}
    </a>
{/snippet}
<aside
    class="flex h-full shrink-0 flex-col border-r
           border-border bg-surface transition-[width] duration-200
           {workspace.collapsed ? 'w-16' : 'w-16 lg:w-64'}"
>
    <div class="flex h-16 shrink-0 items-center justify-center px-4 lg:justify-between">
        <span class="font-semibold text-primary lg:hidden">V.</span>
        {#if !workspace.collapsed}
            <h1 class="hidden lg:block text-xl font-semibold text-primary">VORN.</h1>
        {/if}

        <button
            type="button"
            onclick={() => workspace.toggleSidebar()}
            aria-label={workspace.collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"}
            class="group relative hidden size-8 items-center lg:flex
                   justify-center rounded-md text-muted-foreground
                   hover:bg-elevated"
        >
            {#if workspace.collapsed}
                <span
                    class="font-semibold text-primary
                             group-hover:opacity-0
                             group-focus-visible:opacity-0"
                >
                    V.
                </span>

                <PanelLeftOpen
                    size={18}
                    class="absolute opacity-0
                           group-hover:opacity-100
                           group-focus-visible:opacity-100"
                />
            {:else}
                <PanelLeftClose size={18} />
            {/if}
        </button>
    </div>
    <nav class="flex-1 space-y-6 overflow-y-auto px-2">
        {#each navGroup as group (group.title)}
            <section>
                {#if !workspace.collapsed}
                    <p
                        class="hidden lg:block mb-3 px-3 text-xs font-medium uppercase text-muted-foreground"
                    >
                        {group.title}
                    </p>
                {/if}

                <div class="space-y-1">
                    {#each group.items as item (item.href)}
                        {@render navigationLink(item)}
                    {/each}
                </div>
            </section>
        {/each}
    </nav>
</aside>

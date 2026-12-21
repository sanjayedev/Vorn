<script lang="ts">
    import { page } from '$app/state';
    import {
        workspaceNavigation,
        preferenceNavigation,
        type NavigationItem
    } from '../navigation';

    function isActive(href: string): boolean {
        const pathname = page.url.pathname;

        if (href === '/') {
            return pathname === '/';
        }

        return pathname === href || pathname.startsWith(`${href}/`);
    }
</script>

<aside class="flex h-full w-64 shrink-0 flex-col border-r border-border bg-surface">
    <div class="px-6 py-7">
        <h1 class="text-xl font-semibold tracking-widest text-primary">VORN.</h1>
    </div>

    <nav aria-label="Workspace navigation" class="flex-1 space-y-6 overflow-y-auto px-3">
        <section>
            <p class="mb-3 px-3 text-xs font-medium tracking-wider text-muted">WORKSPACE</p>
            <div class="space-y-1">
                {#each workspaceNavigation as item (item.href)}
                    {@render navigationLink(item)}
                {/each}
            </div>
        </section>

        <section class="border-t border-border pt-5">
            <p class="mb-3 px-3 text-xs font-medium tracking-wider text-muted">PREFERENCES</p>
            <div class="space-y-1">
                {#each preferenceNavigation as item (item.href)}
                    {@render navigationLink(item)}
                {/each}
            </div>
        </section>
    </nav>
</aside>

{#snippet navigationLink(item: NavigationItem)}
    <a
        href={item.href}
        aria-current={page.url.pathname === item.href ? 'page' : undefined}
        class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors
        {isActive(item.href)
            ? 'bg-primary/10 text-primary'
            : 'text-muted hover:bg-elevated hover:text-foreground'}"
    >
        <item.icon size={18} />
        <span class="flex-1">{item.label}</span>
        {#if isActive(item.href)}
            <span class="h-4 w-0.5 rounded-full bg-primary"></span>
        {/if}
    </a>
{/snippet}

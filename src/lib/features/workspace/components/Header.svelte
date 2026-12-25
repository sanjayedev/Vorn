<script lang="ts">
    import { page } from "$app/state";
    import { ChevronRight, LogOut } from "lucide-svelte";
    import { navGroup } from "../navigation";
    import { getWorkforce } from "../../workforce/workforce.context";
    import type { Actor } from "../../../server/commands";
    let { user, demo }: { user: Actor; demo: boolean } = $props();
    const workforce = getWorkforce();
    const navigation = navGroup.flatMap(group => group.items);
    let currentPage = $derived(navigation.find(item => item.href === "/" ? page.url.pathname === "/" : page.url.pathname.startsWith(item.href)));
</script>

<header class="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
    <div class="flex min-w-0 items-center gap-2 text-sm">
        <span class="hidden truncate text-muted-foreground sm:block">{workforce.settings.name}</span>
        <ChevronRight size={14} class="hidden text-muted-foreground sm:block" />
        <span class="truncate font-medium">{currentPage?.label ?? "Workspace"}</span>
    </div>
    <div class="flex shrink-0 items-center gap-3">
        <span class="hidden text-xs text-muted-foreground md:inline">{demo ? "Demo admin" : "Administrator"}</span>
        <a href="/account" class="max-w-32 truncate text-xs text-primary" title={user.email}>Account</a>
        <form method="POST" action="/logout"><button aria-label="Sign out" title="Sign out" class="rounded-md p-2 text-muted-foreground hover:bg-elevated hover:text-foreground"><LogOut size={16}/></button></form>
    </div>
</header>

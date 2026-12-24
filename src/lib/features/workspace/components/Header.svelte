<script lang="ts">
    import { page } from "$app/state";
    import { ChevronRight } from "lucide-svelte";
    import { navGroup } from "../navigation";
    import { getWorkforce } from "../../workforce/workforce.context";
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
    <span class="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Demo workspace</span>
</header>

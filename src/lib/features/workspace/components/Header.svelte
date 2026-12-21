<script lang="ts">
    import { page } from "$app/state";
    import { ChevronRight } from "lucide-svelte";
    import { navGroup } from "../navigation";

    const navigation = navGroup.flatMap((group) => group.items);

    let currentPage = $derived(
        navigation.find((item) =>
            item.href === "/"
                ? page.url.pathname === "/"
                : page.url.pathname === item.href ||
                  page.url.pathname.startsWith(`${item.href}/`),
        ),
    );
</script>

<header
    class="flex h-16 shrink-0 items-center
               gap-3 border-b border-border px-6"
>
    <span class="text-sm text-muted"> Workspace </span>

    <ChevronRight size={14} class="text-muted" />

    <span class="text-sm font-medium">
        {currentPage?.label ?? "Page"}
    </span>
</header>

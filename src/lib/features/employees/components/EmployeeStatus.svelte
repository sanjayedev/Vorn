<script lang="ts">
    type Status = "active" | "on-leave"| "inactive";

    interface Props {
        status: Status;
    }

    let { status }: Props = $props();

    const statusConfig = {
        active: {
            label: "Active",
            class: "bg-emerald-500/10 text-emerald-400",
        },
        "on-leave": {
            label: "On leave",
            class: "bg-amber-500/10 text-amber-400",
        },
        inactive:{
          label: "Inactive",
          class: "bg-red-500/10 text-red-400",
        },
    };

    let config = $derived(statusConfig[status]);
</script>

<span
    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium {config.class}"
>
    <span class="size-1.5 rounded-full bg-current"></span>

    {config.label}
</span>

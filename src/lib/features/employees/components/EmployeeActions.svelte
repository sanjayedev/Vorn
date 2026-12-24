<script lang="ts">
    import * as DropdownMenu from "#lib/components/ui/dropdown-menu/index.js";
    import { buttonVariants } from "#lib/components/ui/button/index.js";
    import { Ellipsis, Pencil, Trash2 } from "lucide-svelte";
    import type { Employee } from "../employee.types";
    let { employee, onEdit, onDeleteRequest }: {
        employee: Pick<Employee, "id" | "name">;
        onEdit: (id: number) => void;
        onDeleteRequest: (id: number) => void;
    } = $props();
</script>

<DropdownMenu.Root>
    <DropdownMenu.Trigger class={buttonVariants({ variant: "ghost", size: "icon-sm" })} aria-label={`Actions for ${employee.name}`}>
        <Ellipsis size={18} />
    </DropdownMenu.Trigger>
    <DropdownMenu.Content align="end" class="w-44">
        <DropdownMenu.Item onSelect={() => onEdit(employee.id)}><Pencil size={16} /> Edit employee</DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.Item variant="destructive" onSelect={() => onDeleteRequest(employee.id)}><Trash2 size={16} /> Delete employee</DropdownMenu.Item>
    </DropdownMenu.Content>
</DropdownMenu.Root>

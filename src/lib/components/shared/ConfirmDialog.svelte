<script lang="ts">
    import * as Dialog from "#lib/components/ui/dialog/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    interface Props {
        open: boolean;
        title: string;
        description: string;
        action?: string;
        onConfirm: () => void;
    }
    let { open = $bindable(false), title, description, action = "Confirm", onConfirm }: Props = $props();
</script>

<Dialog.Root bind:open>
    <Dialog.Content>
        <Dialog.Header>
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Description>{description}</Dialog.Description>
        </Dialog.Header>
        <Dialog.Footer>
            <Button variant="outline" onclick={() => open = false}>Cancel</Button>
            <Button variant="destructive" onclick={() => { onConfirm(); open = false; }}>{action}</Button>
        </Dialog.Footer>
    </Dialog.Content>
</Dialog.Root>

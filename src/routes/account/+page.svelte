<script lang="ts">
    import { enhance } from "$app/forms";
    import { ArrowLeft } from "lucide-svelte";
    import { Input } from "#lib/components/ui/input/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import type { PageProps } from "./$types";
    let { data, form }: PageProps = $props();
    let busy = $state(false);
</script>
<svelte:head><title>My account · VORN</title></svelte:head>
<header class="border-b border-border bg-surface px-6 py-4"><a href={data.user.role === "admin" ? "/" : "/employee"} class="inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft size={16}/> Back to workspace</a></header>
<main class="mx-auto max-w-lg space-y-6 p-6">
    <h1 class="text-3xl font-semibold tracking-tight">My account</h1>
    <section class="rounded-xl border border-border bg-surface p-5"><p class="text-xs text-muted-foreground">Email</p><p class="mt-1 break-all font-medium">{data.user.email}</p><p class="mt-4 text-xs text-muted-foreground">Access</p><p class="mt-1 capitalize">{data.user.role}</p></section>
    <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="font-semibold">Change password</h2>
        <p class="mt-1 text-sm text-muted-foreground">Changing your password ends all existing sessions. Sign in again with the new password.</p>
        <form method="POST" use:enhance={() => {busy=true; return async ({update})=>{try{await update();}finally{busy=false;}};}} class="mt-5 space-y-4">
            <div class="space-y-2"><label for="current" class="text-sm">Current password</label><Input id="current" name="current" type="password" autocomplete="current-password" required maxlength={128}/></div>
            <div class="space-y-2"><label for="new" class="text-sm">New password</label><Input id="new" name="password" type="password" autocomplete="new-password" minlength={12} maxlength={128} required/></div>
            <div class="space-y-2"><label for="confirm" class="text-sm">Confirm password</label><Input id="confirm" name="confirm" type="password" autocomplete="new-password" minlength={12} maxlength={128} required/></div>
            {#if form?.error}<p role="alert" class="text-sm text-danger">{form.error}</p>{/if}
            <Button type="submit" disabled={busy}>Change password</Button>
        </form>
    </section>
</main>

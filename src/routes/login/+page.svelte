<script lang="ts">
    import { ArrowRight, ShieldCheck, Users } from "lucide-svelte";
    import { enhance } from "$app/forms";
    import { Input } from "#lib/components/ui/input/index.js";
    import { Button } from "#lib/components/ui/button/index.js";
    import type { PageProps } from "./$types";
    let { data, form }: PageProps = $props();
    let email = $state("");
    let password = $state("");
    let busy = $state(false);
    function demo(role: "admin" | "employee") {
        email = role === "admin" ? "admin@vorn.test" : "arun@vorn.test";
        password = "VornDemo123!";
    }
</script>
<svelte:head><title>Sign in · VORN</title></svelte:head>
<main class="min-h-dvh bg-background lg:grid lg:grid-cols-[1.1fr_1fr]">
    <section class="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-12 lg:flex">
        <div class="text-xl font-semibold tracking-tight text-primary">VORN.</div>
        <div class="max-w-xl">
            <p class="mb-6 text-sm text-muted-foreground">Workforce operations</p>
            <h1 class="text-6xl font-semibold leading-[1.05] tracking-[-0.05em]">Clarity across <span class="text-primary">your workforce.</span></h1>
            <div class="mt-10 grid gap-3">
                <div class="flex items-center gap-4 rounded-xl border border-border bg-background p-4"><ShieldCheck class="text-primary" size={24}/><div><p class="font-medium">Administration</p><p class="text-sm text-muted-foreground">Manage people, operations and workforce planning.</p></div></div>
                <div class="flex items-center gap-4 rounded-xl border border-border bg-background p-4"><Users class="text-primary" size={24}/><div><p class="font-medium">Employee workspace</p><p class="text-sm text-muted-foreground">Your profile, attendance and leave requests.</p></div></div>
            </div>
        </div>
        <p class="text-xs text-muted-foreground">VORN · Workforce management</p>
    </section>
    <section class="flex min-h-dvh items-center justify-center px-6 py-12">
        <div class="w-full max-w-sm">
            <p class="mb-10 text-xl font-semibold text-primary lg:hidden">VORN.</p>
            <h2 class="text-3xl font-semibold tracking-tight">Sign in</h2>
            <p class="mt-2 text-sm text-muted-foreground">Access your assigned workspace.</p>
            <form method="POST" use:enhance={() => { busy = true; return async ({update}) => { try { await update({reset:false}); } finally {busy=false;} }; }} class="mt-8 space-y-5">
                <div class="space-y-2"><label for="email" class="text-sm font-medium">Email address</label><Input id="email" name="email" type="email" autocomplete="username" bind:value={email} placeholder="you@company.com" required maxlength={254}/></div>
                <div class="space-y-2"><label for="password" class="text-sm font-medium">Password</label><Input id="password" name="password" type="password" autocomplete="current-password" bind:value={password} required maxlength={128}/></div>
                {#if form?.error}<p role="alert" class="text-sm text-danger">{form.error}</p>{/if}
                <Button type="submit" disabled={busy} class="w-full">{busy ? "Signing in…" : "Sign in"} <ArrowRight size={17}/></Button>
            </form>
            {#if data.demo}
                <div class="mt-7 rounded-xl border border-border bg-surface p-4">
                    <p class="text-sm font-medium">Local demo accounts</p><p class="mt-1 text-xs text-muted-foreground">Pre-fill credentials to explore either role. These accounts are only for sample data.</p>
                    <div class="mt-3 grid grid-cols-2 gap-2"><Button type="button" variant="outline" onclick={() => demo("admin")}>Admin</Button><Button type="button" variant="outline" onclick={() => demo("employee")}>Employee</Button></div>
                </div>
            {/if}
        </div>
    </section>
</main>

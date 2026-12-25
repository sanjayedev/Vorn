<script lang="ts">
    import { enhance } from "$app/forms";
    import { Button } from "#lib/components/ui/button/index.js";
    import { Input } from "#lib/components/ui/input/index.js";
    import PageHeading from "#lib/components/shared/PageHeading.svelte";
    import type { PageProps } from "./$types";
    let { data, form }: PageProps = $props();
    let busy = $state(false);
    let revokeId = $state<number | null>(null);
</script>
<svelte:head><title>Accounts · VORN</title></svelte:head>
<div class="space-y-6">
    <PageHeading title="Accounts" description="Create employee sign-in credentials and control access to the workspace."/>
    {#if form?.error}<p role="alert" class="rounded-lg border border-danger/30 bg-surface p-3 text-sm text-danger">{form.error}</p>{/if}
    {#if form?.success}<p role="status" class="rounded-lg border border-primary/30 bg-surface p-3 text-sm text-primary">{form.success}</p>{/if}
    <section class="rounded-xl border border-border bg-surface p-5">
        <h2 class="font-semibold">Provision employee access</h2>
        <p class="mt-1 text-sm text-muted-foreground">Select an existing employee, assign a login, then share the initial password privately. Employees can change it after signing in.</p>
        {#if data.eligible.length}
            <form method="POST" action="?/create" use:enhance={() => { busy = true; return async ({ update }) => {try {await update();} finally {busy = false;}}; }} class="mt-5 grid gap-4 md:grid-cols-2">
                <div class="space-y-2"><label for="employee" class="text-sm">Employee record</label><select id="employee" name="employeeId" required class="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"><option value="">Select employee</option>{#each data.eligible as employee (employee.id)}<option value={employee.id}>{employee.name} · {employee.department}</option>{/each}</select></div>
                <div class="space-y-2"><label for="account-email" class="text-sm">Sign-in email</label><Input id="account-email" name="email" type="email" required maxlength={254}/></div>
                <div class="space-y-2"><label for="initial-password" class="text-sm">Initial password</label><Input id="initial-password" name="password" type="password" autocomplete="new-password" required minlength={12} maxlength={128}/><p class="text-xs text-muted-foreground">12–128 characters</p></div>
                <div class="self-end"><Button type="submit" disabled={busy}>Create employee account</Button></div>
            </form>
        {:else}<p class="mt-4 text-sm text-muted-foreground">No active employees without an account. <a href="/employees" class="text-primary underline">Manage employee records</a>.</p>{/if}
    </section>
    <section class="overflow-hidden rounded-xl border border-border bg-surface">
        <h2 class="px-5 py-4 font-semibold">Active accounts</h2>
        <div class="overflow-x-auto">
            <table class="w-full min-w-[520px] text-left text-sm">
                <thead class="border-y border-border text-muted-foreground"><tr><th scope="col" class="p-4">Email</th><th scope="col" class="p-4">Access</th><th scope="col" class="p-4">Employee</th><th scope="col" class="p-4">Action</th></tr></thead>
                <tbody class="divide-y divide-border">{#each data.accounts as account (account.id)}
                    <tr><td class="p-4">{account.email}</td><td class="p-4 capitalize">{account.role}</td><td class="p-4">{data.employees.find(e => e.id === account.employeeId)?.name ?? "—"}</td>
                        <td class="p-4">{#if account.role === "employee"}{#if revokeId === account.id}
                            <form method="POST" action="?/revoke" use:enhance={() => { busy = true; return async ({update}) => {try {await update(); revokeId = null;} finally {busy = false;}}; }} class="flex gap-2"><input type="hidden" name="id" value={account.id}/><Button type="submit" variant="destructive" size="sm" disabled={busy}>Confirm revoke</Button><Button variant="ghost" type="button" size="sm" onclick={() => revokeId = null}>Cancel</Button></form>
                        {:else}<Button variant="outline" size="sm" onclick={() => revokeId = account.id}>Revoke access</Button>{/if}{:else}<span class="text-xs text-muted-foreground">Administrator</span>{/if}</td>
                    </tr>
                {/each}</tbody>
            </table>
        </div>
    </section>
</div>

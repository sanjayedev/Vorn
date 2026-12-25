import { fail, redirect } from "@sveltejs/kit";
import type { PageServerLoad, Actions } from "./$types";
import { backend } from "../../../lib/server/backend.ts";
import { CommandError } from "../../../lib/server/commands.ts";
export const load: PageServerLoad = ({ locals }) => {
    if (!locals.user || locals.user.role !== "admin") redirect(303, "/login");
    const db = backend();
    const accounts = db.accounts(locals.user);
    const linked = new Set(accounts.map(a => a.employeeId));
    return { accounts, employees: db.read().employees, eligible: db.read().employees.filter(e => e.status !== "inactive" && !linked.has(e.id)) };
};
export const actions: Actions = {
    create: async ({ request, cookies }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor || actor.role !== "admin") return fail(403, { error: "Administrator access required." });
        const id = Number(form.get("employeeId"));
        if (!Number.isSafeInteger(id) || id < 1) return fail(400, { error: "Choose an employee." });
        try {
            backend().createEmployeeAccount(actor, String(form.get("email") ?? ""), String(form.get("password") ?? ""), id);
            return { success: "Employee account created." };
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            console.error(error);
            return fail(500, { error: "Unable to create account." });
        }
    },
    revoke: async ({ request, cookies }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor || actor.role !== "admin") return fail(403, { error: "Administrator access required." });
        try {
            backend().revokeEmployee(actor, Number(form.get("id")));
            return { success: "Employee access revoked. Existing sessions ended." };
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            return fail(500, { error: "Unable to revoke account." });
        }
    }
};

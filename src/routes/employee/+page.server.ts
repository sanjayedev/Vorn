import { fail, redirect } from "@sveltejs/kit";
import type { PageServerLoad, Actions } from "./$types";
import { backend, demoMode } from "../../lib/server/backend.ts";
import { CommandError } from "../../lib/server/commands.ts";

export const load: PageServerLoad = ({ locals }) => {
    if (!locals.user) redirect(303, "/login");
    if (locals.user.role !== "employee") redirect(303, "/");
    const data = backend().view(locals.user);
    return { demo: demoMode(), user: locals.user, workspace: data.settings.name, employee: data.employees[0], attendance: data.attendance, leave: data.leave };
};
export const actions: Actions = {
    request: async ({ request, cookies }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor || actor.role !== "employee") return fail(403, { error: "Employee access required." });
        try {
            backend().mutate(actor, {kind:"addLeave", draft:{ employeeId:actor.employeeId, type:form.get("type"), startDate:form.get("start"), endDate:form.get("end"), reason:form.get("reason") }});
            return { success: "Request submitted for review." };
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            return fail(500, { error: "Unable to save request." });
        }
    },
    withdraw: async ({ request, cookies }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor || actor.role !== "employee") return fail(403, { error: "Employee access required." });
        try {
            backend().mutate(actor, {kind:"cancelLeave", id:Number(form.get("id"))});
            return { success: "Pending request withdrawn." };
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            return fail(500, { error: "Unable to withdraw request." });
        }
    }
};

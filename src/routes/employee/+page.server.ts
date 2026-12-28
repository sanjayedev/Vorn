import { fail, redirect } from "@sveltejs/kit";
import type { PageServerLoad, Actions } from "./$types";
import { backend, demoMode } from "../../lib/server/backend.ts";
import { CommandError } from "../../lib/server/commands.ts";

export const load: PageServerLoad = ({ locals }) => {
    if (!locals.user) redirect(303, "/login");
    if (locals.user.role !== "employee") redirect(303, "/");
    const data = backend().view(locals.user);
    return { demo: demoMode(), user: locals.user, workspace: data.settings.name, employee: data.employees[0], attendance: data.attendance, corrections: data.attendanceCorrections, leave: data.leave, serverNow: new Date().toISOString() };
};
export const actions: Actions = {
    attendance: async ({ request, cookies }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor || actor.role !== "employee") return fail(403, { error: "Employee access required." });
        const kind = form.get("intent");
        if (kind !== "checkIn" && kind !== "checkOut") return fail(400, { error: "Invalid attendance action." });
        try {
            const { notice } = backend().mutate(actor, { kind });
            return { success: notice };
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            return fail(500, { error: "Unable to record attendance." });
        }
    },
    correction: async ({ request, cookies }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor || actor.role !== "employee") return fail(403, { error: "Employee access required." });
        try {
            const { notice } = backend().mutate(actor, { kind: "requestAttendanceCorrection", date: form.get("date"), reason: form.get("reason") });
            return { success: notice };
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            return fail(500, { error: "Unable to request a correction." });
        }
    },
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

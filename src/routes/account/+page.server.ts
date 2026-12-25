import { fail, redirect } from "@sveltejs/kit";
import type { PageServerLoad, Actions } from "./$types";
import { backend } from "../../lib/server/backend.ts";
import { CommandError } from "../../lib/server/commands.ts";
export const load: PageServerLoad = ({ locals }) => {
    if (!locals.user) redirect(303, "/login");
    return { user: locals.user };
};
export const actions: Actions = {
    default: async ({ request, cookies, getClientAddress }) => {
        const form = await request.formData();
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor) redirect(303, "/login");
        const password = String(form.get("password") ?? "");
        if (password !== String(form.get("confirm") ?? "")) return fail(400, { error: "New passwords do not match." });
        try {
            backend().changePassword(actor, String(form.get("current") ?? ""), password, getClientAddress());
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { error: error.message });
            return fail(500, { error: "Unable to change password." });
        }
        cookies.delete("vorn_session", {path:"/"});
        redirect(303, "/login");
    }
};

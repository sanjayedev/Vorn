import { fail, redirect } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";
import { backend, demoMode } from "../../lib/server/backend.ts";
import { CommandError } from "../../lib/server/commands.ts";

export const load: PageServerLoad = ({ locals }) => {
    if (locals.user) redirect(303, locals.user.role === "admin" ? "/" : "/employee");
    return { demo: demoMode() };
};
export const actions: Actions = {
    default: async ({ request, cookies, url, getClientAddress }) => {
        const form = await request.formData();
        const email = String(form.get("email") ?? "").slice(0, 254);
        const password = String(form.get("password") ?? "");
        let result;
        try {
            result = backend().login(email, password, getClientAddress());
        } catch (error) {
            if (error instanceof CommandError) return fail(error.status, { email, error: error.message });
            console.error("Login unavailable", error);
            return fail(503, { email, error: "Workspace unavailable. Check server configuration." });
        }
        if (!result) return fail(400, { email, error: "Email or password is incorrect, or access is disabled." });
        backend().logout(cookies.get("vorn_session"));
        cookies.set("vorn_session", result.token, { path: "/", httpOnly: true, sameSite: "lax", secure: url.protocol === "https:", maxAge: result.maxAge });
        redirect(303, result.actor.role === "admin" ? "/" : "/employee");
    }
};

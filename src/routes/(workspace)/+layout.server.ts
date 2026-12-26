import { redirect } from "@sveltejs/kit";
import type { LayoutServerLoad } from "./$types";
import { backend, demoMode } from "../../lib/server/backend.ts";
export const load: LayoutServerLoad = ({ locals }) => {
    if (!locals.user) redirect(303, "/login");
    if (locals.user.role !== "admin") redirect(303, "/employee");
    return { workforce: backend().view(locals.user), activity: backend().leaveActivity(locals.user), user: locals.user, demo: demoMode() };
};

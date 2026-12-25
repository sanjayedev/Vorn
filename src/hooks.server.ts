import { redirect } from "@sveltejs/kit";
import type { Handle } from "@sveltejs/kit/hooks";
import { backend } from "./lib/server/backend.ts";
export const handle: Handle = async ({ event, resolve }) => {
    const token = event.cookies.get("vorn_session");
    event.locals.user = token ? backend().session(token) : null;
    if (token && !event.locals.user) event.cookies.delete("vorn_session", { path: "/" });
    const route = event.route.id ?? "";
    if (route.startsWith("/(workspace)")) {
        if (!event.locals.user) redirect(303, "/login");
        if (event.locals.user.role !== "admin") redirect(303, "/employee");
    }
    if (route === "/employee" || route === "/account") {
        if (!event.locals.user) redirect(303, "/login");
        if (route === "/employee" && event.locals.user.role !== "employee") redirect(303, "/");
    }
    const response = await resolve(event);
    if (route) {
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("X-Content-Type-Options", "nosniff");
        response.headers.set("Referrer-Policy", "same-origin");
        response.headers.set("X-Frame-Options", "DENY");
    }
    return response;
};

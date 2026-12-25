import { redirect, error } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { backend } from "../../lib/server/backend.ts";

export const POST: RequestHandler = ({ request, url, cookies }) => {
    if (request.headers.get("origin") !== url.origin) error(403, "Invalid origin.");
    backend().logout(cookies.get("vorn_session"));
    cookies.delete("vorn_session", { path: "/" });
    redirect(303, "/login");
};

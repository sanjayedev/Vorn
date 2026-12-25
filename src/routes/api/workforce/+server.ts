import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";
import { backend } from "../../../lib/server/backend.ts";
import { CommandError } from "../../../lib/server/commands.ts";

export const GET: RequestHandler = ({ locals }) => locals.user
    ? json({ data: backend().view(locals.user) })
    : json({ error: "Sign in required." }, { status: 401 });
export const POST: RequestHandler = async ({ locals, request, url, cookies }) => {
    if (!locals.user) return json({ error: "Sign in required." }, { status: 401 });
    if (request.headers.get("origin") !== url.origin) return json({ error: "Invalid origin." }, { status: 403 });
    if (!request.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Expected JSON." }, { status: 415 });
    try {
        const body = await request.text();
        if (body.length > 16_384) return json({ error: "Request too large." }, { status: 413 });
        let command: unknown;
        try { command = JSON.parse(body); } catch { return json({ error: "Invalid request." }, { status: 400 }); }
        // Recheck authorization after reading the body, in case the account was revoked.
        const actor = backend().session(cookies.get("vorn_session"));
        if (!actor) return json({ error: "Sign in required." }, { status: 401 });
        return json(backend().mutate(actor, command));
    } catch (error) {
        if (error instanceof CommandError) return json({ error: error.message }, { status: error.status });
        console.error("Workforce operation failed", error);
        return json({ error: "The operation could not be saved." }, { status: 500 });
    }
};

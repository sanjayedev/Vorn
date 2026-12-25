import { dev } from "$app/env";
const env = process.env;
import { Database } from "./database";

let database: Database | undefined;
export const demoMode = () => env.VORN_DEMO_MODE === "1" || (dev && env.VORN_DEMO_MODE !== "0");
export function backend(): Database {
    if (!database) {
        const demo = demoMode();
        database = new Database(env.VORN_DB_PATH || (demo ? "data/demo.sqlite" : "data/vorn.sqlite"), demo, {
            email: env.VORN_ADMIN_EMAIL ?? "", password: env.VORN_ADMIN_PASSWORD ?? ""
        });
    }
    return database;
}

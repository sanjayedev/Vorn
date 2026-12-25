import type { Actor } from "./lib/server/commands";
declare global {
    namespace App {
        interface Locals { user: Actor | null }
    }
}
export {};

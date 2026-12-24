import { createContext } from "svelte";
import type { WorkforceState } from "./workforce.svelte";

export const [getWorkforce, setWorkforce] = createContext<WorkforceState>();

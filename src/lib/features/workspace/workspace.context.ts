import { createContext } from 'svelte';
import type { WorkspaceState } from './workspace.svelte';

export const [getWorkspace, setWorkspace] =
    createContext<WorkspaceState>();
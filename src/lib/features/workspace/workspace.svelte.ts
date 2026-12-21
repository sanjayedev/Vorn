export class WorkspaceState {
    #collapsed = $state(false);

    get collapsed(): boolean {
        return this.#collapsed;
    }

    toggleSidebar(): void {
        this.#collapsed = !this.#collapsed;
    }
}
export const workspaceSections = [
  "boards",
  "members",
  "settings",
  "trash",
] as const;

export type WorkspaceSection = (typeof workspaceSections)[number];

export type AuthMode = "login" | "register";

export const authSearchParam = "auth";

class Routes {
  readonly home = "/";
  readonly authConfirm = "/auth/confirm";
  readonly workspaces = "/w";

  auth(mode: AuthMode) {
    return `${this.home}?${authSearchParam}=${mode}`;
  }

  workspace(workspaceId: string, section: WorkspaceSection = "boards") {
    const base = `${this.workspaces}/${encodeURIComponent(workspaceId)}`;
    return section === "boards" ? base : `${base}/${section}`;
  }

  board(boardId: string) {
    return `/b/${encodeURIComponent(boardId)}`;
  }
}

export const routes = new Routes();

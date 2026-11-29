import { LayoutGrid, Settings, Trash2, Users } from "lucide-react";

import { Avatar } from "@/shared/ui/avatar";
import { NavItem } from "@/shared/ui/nav-item";
import { WorkspaceMenu } from "@/shared/ui/workspace-menu";
import type { WorkspaceMenuEntry } from "@/shared/ui/workspace-menu";
import { WorkspaceSwitcher } from "@/shared/ui/workspace-switcher";

const sections = [
  {
    label: "Пространство",
    items: [
      { id: "boards", label: "Доски", icon: LayoutGrid },
      { id: "members", label: "Участники", icon: Users },
    ],
  },
  {
    label: "Управление",
    items: [
      { id: "settings", label: "Настройки", icon: Settings },
      { id: "trash", label: "Корзина", icon: Trash2 },
    ],
  },
] as const;

type WorkspaceSection = (typeof sections)[number]["items"][number]["id"];

type WorkspaceSidebarProps = {
  workspace: WorkspaceMenuEntry;
  workspaces: readonly WorkspaceMenuEntry[];
  onSelectWorkspace: (id: string) => void;
  onCreateWorkspace: () => void;
  links: Record<WorkspaceSection, string>;
  currentSection: WorkspaceSection;
  profile: {
    name: string;
    email: string;
    avatarFallback: string;
    avatarSrc?: string;
  };
};

export function WorkspaceSidebar({
  workspace,
  workspaces,
  onSelectWorkspace,
  onCreateWorkspace,
  links,
  currentSection,
  profile,
}: WorkspaceSidebarProps) {
  return (
    <aside
      aria-label="Рабочее пространство"
      className="flex min-h-dvh w-64 max-w-full shrink-0 flex-col gap-[var(--space-16)] border-r border-(--color-sidebar-divider) bg-(--color-surface) p-[var(--space-16)]"
    >
      <WorkspaceMenu
        trigger={
          <WorkspaceSwitcher
            className="w-full"
            name={workspace.name}
            meta={workspace.meta}
            markFallback={workspace.markFallback}
            markSrc={workspace.markSrc}
          />
        }
        items={workspaces}
        selectedId={workspace.id}
        onSelect={onSelectWorkspace}
        onCreate={onCreateWorkspace}
      />

      <nav
        aria-label="Разделы рабочего пространства"
        className="flex flex-col gap-[var(--space-16)]"
      >
        {sections.map(({ label, items }) => (
          <div key={label} className="flex flex-col gap-[var(--space-2)]">
            <p className="text-muted-foreground px-[var(--space-8)] py-[var(--space-4)] [font:var(--type-caption)]">
              {label}
            </p>
            {items.map(({ id, label, icon: Icon }) => (
              <NavItem
                key={id}
                href={links[id]}
                current={id === currentSection}
                icon={<Icon size={16} strokeWidth={1.5} absoluteStrokeWidth />}
              >
                {label}
              </NavItem>
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-auto flex items-center gap-[var(--space-8)] p-[var(--space-8)]">
        <Avatar
          name={profile.name}
          src={profile.avatarSrc}
          fallback={profile.avatarFallback}
        />
        <div className="min-w-0">
          <p className="truncate [font:var(--type-label)]">{profile.name}</p>
          <p className="text-muted-foreground truncate [font:var(--type-caption)]">
            {profile.email}
          </p>
        </div>
      </div>
    </aside>
  );
}

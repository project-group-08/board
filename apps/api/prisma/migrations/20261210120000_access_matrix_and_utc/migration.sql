BEGIN;

ALTER TABLE "users"
  ALTER COLUMN "email_verified_at" TYPE timestamp(6) USING "email_verified_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" TYPE timestamp(6) USING "created_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "updated_at" TYPE timestamp(6) USING "updated_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "updated_at" SET DEFAULT (now() AT TIME ZONE 'UTC');

ALTER TABLE "email_verification_tokens"
  ALTER COLUMN "created_at" TYPE timestamp(6) USING "created_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "expires_at" TYPE timestamp(6) USING "expires_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "used_at" TYPE timestamp(6) USING "used_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "revoked_at" TYPE timestamp(6) USING "revoked_at" AT TIME ZONE 'UTC';

ALTER TABLE "sessions"
  ALTER COLUMN "access_expires_at" TYPE timestamp(6) USING "access_expires_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "refresh_expires_at" TYPE timestamp(6) USING "refresh_expires_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" TYPE timestamp(6) USING "created_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "revoked_at" TYPE timestamp(6) USING "revoked_at" AT TIME ZONE 'UTC';

ALTER TABLE "workspaces"
  ALTER COLUMN "created_at" TYPE timestamp(6) USING "created_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "updated_at" TYPE timestamp(6) USING "updated_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "updated_at" SET DEFAULT (now() AT TIME ZONE 'UTC');

ALTER TABLE "workspace_members"
  ALTER COLUMN "joined_at" TYPE timestamp(6) USING "joined_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "joined_at" SET DEFAULT (now() AT TIME ZONE 'UTC');

ALTER TABLE "boards"
  ALTER COLUMN "created_at" TYPE timestamp(6) USING "created_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "created_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "updated_at" TYPE timestamp(6) USING "updated_at" AT TIME ZONE 'UTC',
  ALTER COLUMN "updated_at" SET DEFAULT (now() AT TIME ZONE 'UTC'),
  ALTER COLUMN "deleted_at" TYPE timestamp(6) USING "deleted_at" AT TIME ZONE 'UTC';

CREATE TABLE roles (
  code role_code PRIMARY KEY,
  name varchar(100) NOT NULL,
  description text
);

CREATE TABLE permissions (
  code varchar(100) PRIMARY KEY,
  description text NOT NULL
);

CREATE TABLE role_permissions (
  role_code role_code NOT NULL REFERENCES roles(code) ON DELETE RESTRICT ON UPDATE CASCADE,
  permission_code varchar(100) NOT NULL REFERENCES permissions(code) ON DELETE RESTRICT ON UPDATE CASCADE,
  PRIMARY KEY (role_code, permission_code)
);

INSERT INTO roles (code, name) VALUES
  ('owner', 'Владелец'),
  ('editor', 'Редактор'),
  ('viewer', 'Наблюдатель');

ALTER TABLE workspace_members ADD CONSTRAINT workspace_members_role_fkey
  FOREIGN KEY (role) REFERENCES roles(code) ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO permissions (code, description) VALUES
  ('workspace.read', 'Просмотр пространства и его досок'),
  ('workspace.board.create', 'Создание доски в пространстве'),
  ('workspace.board.delete', 'Удаление доски из пространства'),
  ('workspace.invite', 'Приглашение в пространство'),
  ('workspace.update', 'Изменение настроек пространства'),
  ('workspace.members.manage', 'Управление участниками пространства'),
  ('workspace.delete', 'Удаление пространства'),
  ('workspace.comment.create', 'Комментарий в пространстве'),
  ('board.read', 'Просмотр доски'),
  ('board.content.edit', 'Редактирование элементов доски'),
  ('board.update', 'Изменение настроек доски'),
  ('board.invite', 'Приглашение на доску'),
  ('board.members.manage', 'Управление участниками доски'),
  ('board.delete', 'Удаление доски'),
  ('board.comment.create', 'Комментарий на доске');

INSERT INTO role_permissions (role_code, permission_code) VALUES
  ('owner', 'workspace.read'),
  ('editor', 'workspace.read'),
  ('viewer', 'workspace.read'),
  ('owner', 'workspace.board.create'),
  ('editor', 'workspace.board.create'),
  ('owner', 'workspace.board.delete'),
  ('editor', 'workspace.board.delete'),
  ('owner', 'workspace.invite'),
  ('editor', 'workspace.invite'),
  ('owner', 'workspace.update'),
  ('owner', 'workspace.members.manage'),
  ('owner', 'workspace.delete'),
  ('owner', 'workspace.comment.create'),
  ('editor', 'workspace.comment.create'),
  ('owner', 'board.read'),
  ('editor', 'board.read'),
  ('viewer', 'board.read'),
  ('owner', 'board.content.edit'),
  ('editor', 'board.content.edit'),
  ('owner', 'board.update'),
  ('owner', 'board.invite'),
  ('editor', 'board.invite'),
  ('owner', 'board.members.manage'),
  ('owner', 'board.delete'),
  ('owner', 'board.comment.create'),
  ('editor', 'board.comment.create');

COMMIT;

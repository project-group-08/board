-- CreateEnum
CREATE TYPE "asset_status" AS ENUM ('pending', 'ready', 'failed', 'deleting', 'deleted');

-- DropIndex
DROP INDEX "boards_workspace_id_idx";

-- AlterTable
ALTER TABLE "boards" RENAME COLUMN "name" TO "title";
ALTER TABLE "boards" ADD COLUMN "deleted_by" INTEGER,
ADD COLUMN     "snapshot" BYTEA;

-- CreateTable
CREATE TABLE "assets" (
    "id" UUID NOT NULL,
    "board_id" UUID,
    "uploaded_by" INTEGER NOT NULL,
    "mime" VARCHAR(100) NOT NULL,
    "size_bytes" BIGINT NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "path" VARCHAR(512) NOT NULL,
    "status" "asset_status" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
    "deleted_at" TIMESTAMP(6),

    CONSTRAINT "assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board_updates" (
    "id" BIGSERIAL NOT NULL,
    "board_id" UUID NOT NULL,
    "data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),

    CONSTRAINT "board_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board_versions" (
    "id" UUID NOT NULL,
    "board_id" UUID NOT NULL,
    "snapshot" BYTEA NOT NULL,
    "author_id" INTEGER,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),

    CONSTRAINT "board_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "board_version_editors" (
    "version_id" UUID NOT NULL,
    "user_id" INTEGER NOT NULL,
    "edits" INTEGER NOT NULL,

    CONSTRAINT "board_version_editors_pkey" PRIMARY KEY ("version_id","user_id")
);

-- CreateTable
CREATE TABLE "comment_threads" (
    "id" UUID NOT NULL,
    "board_id" UUID NOT NULL,
    "element_id" VARCHAR(100),
    "dx" DOUBLE PRECISION NOT NULL,
    "dy" DOUBLE PRECISION NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "created_by" INTEGER NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
    "resolved_at" TIMESTAMP(6),
    "resolved_by" INTEGER,

    CONSTRAINT "comment_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comment_messages" (
    "id" UUID NOT NULL,
    "thread_id" UUID NOT NULL,
    "author_id" INTEGER NOT NULL,
    "text" VARCHAR(5000) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT (now() AT TIME ZONE 'UTC'::text),
    "reply_to_id" UUID,
    "edited_at" TIMESTAMP(6),

    CONSTRAINT "comment_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "assets_path_key" ON "assets"("path");

-- CreateIndex
CREATE INDEX "assets_board_id_idx" ON "assets"("board_id");

-- CreateIndex
CREATE INDEX "assets_status_created_at_idx" ON "assets"("status", "created_at");

-- CreateIndex
CREATE INDEX "board_updates_board_id_id_idx" ON "board_updates"("board_id", "id");

-- CreateIndex
CREATE INDEX "board_versions_board_id_created_at_id_idx" ON "board_versions"("board_id", "created_at" DESC, "id" DESC);

-- CreateIndex
CREATE INDEX "comment_threads_board_id_created_at_idx" ON "comment_threads"("board_id", "created_at");

-- CreateIndex
CREATE INDEX "comment_messages_thread_id_created_at_idx" ON "comment_messages"("thread_id", "created_at");

-- CreateIndex
CREATE INDEX "boards_workspace_id_deleted_at_idx" ON "boards"("workspace_id", "deleted_at");

-- AddForeignKey
ALTER TABLE "boards" ADD CONSTRAINT "boards_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assets" ADD CONSTRAINT "assets_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_updates" ADD CONSTRAINT "board_updates_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_versions" ADD CONSTRAINT "board_versions_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_versions" ADD CONSTRAINT "board_versions_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_version_editors" ADD CONSTRAINT "board_version_editors_version_id_fkey" FOREIGN KEY ("version_id") REFERENCES "board_versions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "board_version_editors" ADD CONSTRAINT "board_version_editors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_threads" ADD CONSTRAINT "comment_threads_board_id_fkey" FOREIGN KEY ("board_id") REFERENCES "boards"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_threads" ADD CONSTRAINT "comment_threads_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_threads" ADD CONSTRAINT "comment_threads_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_messages" ADD CONSTRAINT "comment_messages_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "comment_threads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_messages" ADD CONSTRAINT "comment_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comment_messages" ADD CONSTRAINT "comment_messages_reply_to_id_fkey" FOREIGN KEY ("reply_to_id") REFERENCES "comment_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "assets" ADD CONSTRAINT "assets_size_bytes_check" CHECK ("size_bytes" > 0);

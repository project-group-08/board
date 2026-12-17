import { createReadStream } from "node:fs";

import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { FileStorage } from "./file-storage.js";
import type { UploadedFile } from "./files.service.js";

export type StoredAsset = { id: string; path: string };

const SWEEP_EVERY_MS = 10 * 60 * 1000;
const SWEEP_BATCH = 100;
const STALE_UPLOAD_MS = 60 * 60 * 1000;

@Injectable()
export class AssetsService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(AssetsService.name);
  private sweeper: NodeJS.Timeout | undefined;

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(FileStorage) private readonly storage: FileStorage,
  ) {}

  onApplicationBootstrap() {
    this.sweeper = setInterval(() => {
      this.sweep().catch((error: unknown) => {
        this.logger.warn(`Не удалось убрать файлы: ${String(error)}`);
      });
    }, SWEEP_EVERY_MS);
    this.sweeper.unref();
  }

  onApplicationShutdown() {
    clearInterval(this.sweeper);
  }

  async sweep() {
    const assets = await this.prisma.asset.findMany({
      where: {
        OR: [
          { status: "deleting" },
          {
            status: { in: ["pending", "failed"] },
            created_at: { lt: new Date(Date.now() - STALE_UPLOAD_MS) },
          },
        ],
      },
      select: { id: true, path: true },
      orderBy: { created_at: "asc" },
      take: SWEEP_BATCH,
    });
    for (const asset of assets) {
      await this.discard(asset);
    }
  }

  async store(
    asset: Prisma.AssetUncheckedCreateInput & StoredAsset,
    file: UploadedFile,
  ) {
    await this.prisma.asset.create({ data: asset });

    try {
      await this.storage.put(asset.path, createReadStream(file.path));
    } catch (error) {
      await this.storage.remove(asset.path).catch(() => undefined);
      await this.prisma.asset.updateMany({
        where: { id: asset.id, status: "pending" },
        data: { status: "failed" },
      });
      throw error;
    }
  }

  async forget(asset: StoredAsset) {
    await this.prisma.asset.update({
      where: { id: asset.id },
      data: { status: "deleting", deleted_at: new Date() },
    });
    await this.discard(asset);
  }

  async discard(asset: StoredAsset) {
    try {
      await this.storage.remove(asset.path);
      await this.prisma.asset.update({
        where: { id: asset.id },
        data: { status: "deleted", deleted_at: new Date() },
      });
    } catch {
      return;
    }
  }
}

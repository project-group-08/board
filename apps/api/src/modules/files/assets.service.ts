import { createReadStream } from "node:fs";

import { Inject, Injectable } from "@nestjs/common";

import type { Prisma } from "../../generated/prisma/client.js";
import { PrismaService } from "../../prisma/prisma.service.js";
import { FileStorage } from "./file-storage.js";
import type { UploadedFile } from "./files.service.js";

export type StoredAsset = { id: string; path: string };

@Injectable()
export class AssetsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(FileStorage) private readonly storage: FileStorage,
  ) {}

  async store(
    asset: Prisma.AssetUncheckedCreateInput & StoredAsset,
    file: UploadedFile,
  ) {
    await this.prisma.asset.create({ data: asset });

    try {
      await this.storage.put(asset.path, createReadStream(file.path));
    } catch (error) {
      await this.storage.remove(asset.path).catch(() => undefined);
      await this.prisma.asset.update({
        where: { id: asset.id },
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

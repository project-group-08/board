import type { Uploader } from "apeiro";

export const uploadMedia: Uploader = async (file) => URL.createObjectURL(file);

import type { BoardOptions, FloatingOptions } from "apeiro/react";

import { uploadMedia } from "../lib/upload-media";

export const boardConfig: BoardOptions = {
  camera: {
    minZoom: 0.2,
    maxZoom: 8,
    zoomStep: 1.2,
    wheelZoomSensitivity: 0.5,
  },
  upload: uploadMedia,
};

export const floatingToolbarOptions = {
  gap: 8,
} as const satisfies FloatingOptions;

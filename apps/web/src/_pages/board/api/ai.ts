// Временый код, чисто чтобы проверить UI

import {
  hexColor,
  newId,
  type BoardDraft,
  type BoardElement,
  type Box,
  type ShapeElement,
} from "apeiro";

export type AiRequest = {
  prompt: string;
  elements: readonly BoardElement[];
  near: Box;
};

export type AiReply = {
  text: string;
  draft: BoardDraft | null;
};

export type AiRequester = (request: AiRequest) => Promise<AiReply>;

const STICKY_SIZE = 200;
const GAP = 16;
const OFFSET = 80;
const LATENCY_MS = 1200;

export const requestAi: AiRequester = async ({ prompt, near }) => {
  await new Promise((resolve) => setTimeout(resolve, LATENCY_MS));
  const notes = ["Пример идеи от ИИ", `Черновик по запросу «${prompt}»`];
  return {
    text: "ИИ пока не подключён, это пример ответа. Добавил на доску два стикера: проверьте черновик и примените его, если подходит",
    draft: {
      add: notes.map((text, index) =>
        sticky(text, {
          x: near.maxX + OFFSET + index * (STICKY_SIZE + GAP),
          y: near.minY,
        }),
      ),
    },
  };
};

function sticky(text: string, at: { x: number; y: number }): ShapeElement {
  return {
    id: newId("sticky"),
    type: "sticky",
    ...at,
    width: STICKY_SIZE,
    height: STICKY_SIZE,
    rotation: 0,
    z: 0,
    fill: hexColor("#fce7f3"),
    stroke: 0,
    strokeWidth: 0,
    radius: 4,
    text: {
      runs: [{ text }],
      fontSize: 16,
      align: "left",
      verticalAlign: "top",
      color: hexColor("#18181b"),
      autoFit: true,
    },
  };
}

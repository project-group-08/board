import * as Y from "yjs";

import { BOARD_ELEMENTS_MAP } from "./layout.js";

export function countElements(document: Y.Doc): number {
  return document.getMap(BOARD_ELEMENTS_MAP).size;
}

// Станет ли элементов больше лимита после апдейта. Применённый к документу апдейт не
// откатить, поэтому проверяем до применения, в три шага от дешёвого к точному.
export function exceedsElementLimit(
  document: Y.Doc,
  update: Uint8Array,
  max: number,
): boolean {
  const elements = document.getMap(BOARD_ELEMENTS_MAP);
  // Новый элемент в апдейте занимает больше байта, поэтому байтов в апдейте больше, чем
  // новых элементов. Так проходят почти все правки, и разбирать их не нужно: проверка
  // идёт на каждый апдейт, а при перетаскивании они приходят каждый кадр.
  if (elements.size + update.byteLength <= max) return false;

  // Грубо: новые ключи в корне карты элементов.
  const added = new Set<string>();
  for (const struct of Y.decodeUpdate(update).structs) {
    // В разобранном апдейте родитель из корня — его имя строкой, а не тип: типы Yjs
    // этого не описывают.
    const parent: unknown = struct instanceof Y.Item ? struct.parent : null;
    if (
      struct instanceof Y.Item &&
      parent === BOARD_ELEMENTS_MAP &&
      struct.parentSub !== null &&
      !elements.has(struct.parentSub)
    ) {
      added.add(struct.parentSub);
    }
  }
  if (elements.size + added.size <= max) return false;

  // Точно, на копии документа: апдейт мог и удалить элементы.
  const copy = new Y.Doc({ gc: false });
  try {
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(document));
    Y.applyUpdate(copy, update);
    const after = countElements(copy);
    // Доска уже больше лимита (лимит снизили): удалять и править можно, расти нельзя.
    return after > max && after > elements.size;
  } finally {
    copy.destroy();
  }
}

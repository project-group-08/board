import * as Y from "yjs";

// Склеивает снимок и журнал апдейтов в один апдейт. Через Y.Doc, а не Y.mergeUpdates:
// так сборка мусора Yjs выкидывает содержимое удалённого.
export function compactUpdates(updates: readonly Uint8Array[]): Uint8Array {
  const document = new Y.Doc();
  try {
    for (const update of updates) {
      Y.applyUpdate(document, update);
    }
    return Y.encodeStateAsUpdate(document);
  } finally {
    document.destroy();
  }
}

// Есть ли в апдейте записи, которых документ ещё не видел. Клиент при входе шлёт своё
// состояние целиком, и у наблюдателя оно обычно уже есть на сервере; новые записи значат,
// что клиент разошёлся с сервером.
// Удаления сюда не входят: набор удалений апдейт несёт целиком, и без применения к копии
// документа не отличить новое удаление от уже известного.
export function hasUnknownItems(document: Y.Doc, update: Uint8Array): boolean {
  const missing = Y.diffUpdate(update, Y.encodeStateVector(document));
  return Y.decodeUpdate(missing).structs.length > 0;
}

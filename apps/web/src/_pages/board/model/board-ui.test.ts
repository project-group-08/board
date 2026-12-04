import { describe, expect, it } from "vitest";

import { createBoardUiStore } from "./board-ui";

describe("createBoardUiStore", () => {
  it("закрытие истории возвращает к текущей версии и закрывает восстановление", () => {
    const store = createBoardUiStore();
    store.getState().toggleHistory();
    store.getState().previewVersion("v1");
    store.getState().setRestoreOpen(true);

    store.getState().toggleHistory();

    expect(store.getState()).toMatchObject({
      historyOpen: false,
      previewVersionId: null,
      restoreOpen: false,
    });
  });

  it("возврат к текущей версии закрывает окно восстановления", () => {
    const store = createBoardUiStore();
    store.getState().previewVersion("v1");
    store.getState().setRestoreOpen(true);

    store.getState().previewVersion(null);

    expect(store.getState().restoreOpen).toBe(false);
  });

  it("окно экспорта закрывает поповер «Поделиться»", () => {
    const store = createBoardUiStore();
    store.getState().setShareOpen(true);

    store.getState().setExportOpen(true);

    expect(store.getState()).toMatchObject({
      shareOpen: false,
      exportOpen: true,
    });
  });

  it("режим области закрывает окно экспорта", () => {
    const store = createBoardUiStore();
    store.getState().setExportOpen(true);

    store.getState().startExportArea();

    expect(store.getState()).toMatchObject({
      exportOpen: false,
      exportAreaActive: true,
    });
    store.getState().stopExportArea();
    expect(store.getState().exportAreaActive).toBe(false);
  });
  it("открыт либо новый комментарий, либо обсуждение", () => {
    const store = createBoardUiStore();

    store.getState().startComment({ x: 1, y: 2 });
    store.getState().openThread("t1");
    expect(store.getState()).toMatchObject({
      commentDraft: null,
      openThreadId: "t1",
    });

    store.getState().startComment({ x: 3, y: 4 });
    expect(store.getState()).toMatchObject({
      commentDraft: { x: 3, y: 4 },
      openThreadId: null,
    });

    store.getState().closeComment();
    expect(store.getState()).toMatchObject({
      commentDraft: null,
      openThreadId: null,
    });
  });
});

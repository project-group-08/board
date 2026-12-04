import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BoardDraft, BoardEditor, BoardElement, Box } from "apeiro";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AiReply, AiRequest, AiRequester } from "../../api/ai";
import { AiChatProvider } from "../../model/ai-chat";
import { AiButton } from "./ai-button";
import { AiChat } from "./ai-chat";
import { AiDraft } from "./ai-draft";
import { AskAiMenu } from "./ask-ai-menu";

const sticky = (id: string, x: number) =>
  ({ id, type: "sticky", x, y: 0, width: 100, height: 100 }) as BoardElement;

const engine = vi.hoisted(() => ({
  listeners: new Set<() => void>(),
  board: {} as {
    readOnly: boolean;
    selection: { ids: string[] };
    elements: { getAll: () => unknown[] };
    scene: { getBounds: (id: string) => Box | undefined };
    camera: {
      x: number;
      y: number;
      zoom: number;
      center: () => { x: number; y: number };
      worldToScreen: (point: { x: number; y: number }) => {
        x: number;
        y: number;
      };
    };
    preview: {
      draft: { add: unknown[]; update: unknown[]; remove: string[] } | null;
      show: (draft: BoardDraft) => void;
      apply: () => void;
      discard: () => void;
    };
  },
}));

vi.mock("apeiro/react", async () => {
  const { useSyncExternalStore } = await import("react");
  const subscribe = (onChange: () => void) => {
    engine.listeners.add(onChange);
    return () => engine.listeners.delete(onChange);
  };
  return {
    useBoard: () => engine.board,
    useBoardState: (select: (editor: BoardEditor) => unknown) =>
      select(engine.board as unknown as BoardEditor),
    usePreview: () =>
      useSyncExternalStore(subscribe, () => engine.board.preview.draft),
  };
});

function setDraft(draft: BoardDraft | null) {
  engine.board.preview.draft = draft
    ? { add: [...(draft.add ?? [])], update: [], remove: [] }
    : null;
  for (const listener of engine.listeners) listener();
}

const elements = [sticky("a", 0), sticky("b", 200)];

afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  engine.listeners.clear();
  engine.board = {
    readOnly: false,
    selection: { ids: [] },
    elements: { getAll: () => elements },
    scene: {
      getBounds: (id) => {
        const element = elements.find((item) => item.id === id) as
          | { x: number; y: number; width: number; height: number }
          | undefined;
        return element
          ? {
              minX: element.x,
              minY: element.y,
              maxX: element.x + element.width,
              maxY: element.y + element.height,
            }
          : undefined;
      },
    },
    camera: {
      x: 0,
      y: 0,
      zoom: 1,
      center: () => ({ x: 0, y: 0 }),
      worldToScreen: (point) => point,
    },
    preview: {
      draft: null,
      show: vi.fn<(draft: BoardDraft) => void>((draft) => setDraft(draft)),
      apply: vi.fn<() => void>(() => setDraft(null)),
      discard: vi.fn<() => void>(() => setDraft(null)),
    },
  };
});

const reply: AiReply = {
  text: "Добавил два стикера",
  draft: { add: [sticky("draft", 400)] },
};

function deferred() {
  let resolve: (value: AiReply) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<AiReply>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function setup(request: AiRequester = async () => reply) {
  const spy = vi.fn<AiRequester>(request);
  render(
    <AiChatProvider request={spy}>
      <AiButton />
      <AiChat />
      <AiDraft />
      <AskAiMenu />
    </AiChatProvider>,
  );
  return { user: userEvent.setup(), request: spy };
}

const panel = () => within(screen.getByRole("region", { name: "Чат с ИИ" }));

describe("Чат с ИИ", () => {
  it("кнопка открывает и закрывает панель", async () => {
    const { user } = setup();
    const button = screen.getByRole("button", { name: "Чат с ИИ" });

    expect(button).toHaveAttribute("aria-expanded", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel().getByText(/ИИ строит схему по описанию/)).toBeVisible();
    expect(panel().getByRole("textbox")).toHaveFocus();
    expect(panel().queryByText(/Работает с\sсодержимым доски/)).toBeNull();
    expect(panel().queryByText(/запросов/)).toBeNull();
    expect(panel().queryByText("Быстрые запросы")).toBeNull();
    expect(panel().queryByRole("heading")).toBeNull();

    await user.click(panel().getByRole("button", { name: "Закрыть" }));
    expect(screen.queryByRole("region", { name: "Чат с ИИ" })).toBeNull();
  });

  it("поле и кнопка отправки высотой с кнопки тулбара", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));

    expect(panel().getByRole("textbox")).toHaveClass(
      "h-[36px]",
      "min-h-[36px]",
    );
    expect(panel().getByRole("button", { name: "Отправить" })).toHaveClass(
      "size-[36px]",
    );
  });

  it("маска не растворяет полосу прокрутки", async () => {
    const { user } = setup();
    const scroll = () => screen.getByTestId("ai-chat-scroll");
    const width = (name: string, value: number) =>
      vi
        .spyOn(HTMLElement.prototype, name as "offsetWidth", "get")
        .mockImplementation(function (this: HTMLElement) {
          return this.dataset.testid === "ai-chat-scroll" ? value : 0;
        });
    width("offsetWidth", 300);
    width("clientWidth", 290);

    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));

    expect(scroll().style.getPropertyValue("--scrollbar")).toBe("10px");
  });

  it("закрывается кликом снаружи, но не кликом по себе и по кнопке ИИ", async () => {
    const { user } = setup();
    const button = screen.getByRole("button", { name: "Чат с ИИ" });
    await user.click(button);

    await user.click(panel().getByRole("textbox"));
    expect(screen.getByRole("region", { name: "Чат с ИИ" })).toBeVisible();

    await user.click(button);
    expect(screen.queryByRole("region", { name: "Чат с ИИ" })).toBeNull();
    await user.click(button);

    await user.click(document.body);
    expect(screen.queryByRole("region", { name: "Чат с ИИ" })).toBeNull();
  });

  it("клик по панели черновика не закрывает чат", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));
    act(() => setDraft({ add: [sticky("draft", 400)] }));

    await user.click(
      within(screen.getByRole("group", { name: "Черновик ИИ" })).getByRole(
        "button",
        { name: "Применить" },
      ),
    );
    expect(screen.getByRole("region", { name: "Чат с ИИ" })).toBeVisible();
  });

  it("закрывается по Escape", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));
    await user.click(panel().getByRole("textbox"));

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "Чат с ИИ" })).toBeNull();
  });

  it("в режиме просмотра ИИ недоступен", () => {
    engine.board.readOnly = true;
    setup();

    expect(screen.queryByRole("button", { name: "Чат с ИИ" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Спросить ИИ" })).toBeNull();
  });

  it("отправляет задачу, показывает загрузку, ответ и черновик", async () => {
    const pending = deferred();
    const { user, request } = setup(() => pending.promise);
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));

    await user.type(
      panel().getByRole("textbox", { name: "Задача для ИИ" }),
      "Предложи идеи{Enter}",
    );

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: "Предложи идеи",
        elements,
        near: { minX: 0, minY: 0, maxX: 300, maxY: 100 },
      }),
    );
    expect(panel().getByText("Предложи идеи")).toBeVisible();
    expect(panel().getByText("Готовлю черновик")).toBeVisible();
    expect(screen.getByRole("button", { name: "Чат с ИИ" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(panel().getByRole("button", { name: "Отправить" })).toBeDisabled();

    await act(async () => pending.resolve(reply));

    expect(panel().getByText("Добавил два стикера")).toBeVisible();
    expect(engine.board.preview.show).toHaveBeenCalledWith(reply.draft);
    expect(
      panel().queryByRole("button", { name: "Черновик схемы" }),
    ).toBeNull();

    await user.click(panel().getByRole("button", { name: "Применить" }));
    expect(engine.board.preview.apply).toHaveBeenCalledOnce();
    expect(
      panel().getByRole("button", { name: "Черновик схемы" }),
    ).toBeVisible();
  });

  it("быстрый запрос отправляется сразу", async () => {
    const { user, request } = setup();
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));

    await user.click(panel().getByRole("button", { name: "Черновик схемы" }));

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ prompt: "Черновик схемы" }),
    );
    expect(await panel().findByText("Добавил два стикера")).toBeVisible();
  });

  it("после ошибки повторяет тот же запрос", async () => {
    const attempts = [deferred(), deferred()];
    let call = 0;
    const { user, request } = setup(
      () => (attempts[call++] ?? attempts[1]!).promise,
    );
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));
    await user.click(panel().getByRole("button", { name: "Сделать резюме" }));

    await act(async () => attempts[0]!.reject(new Error("сеть")));
    expect(panel().getByText(/Не\sудалось получить ответ/)).toBeVisible();

    await user.click(panel().getByRole("button", { name: "Повторить" }));
    expect(request).toHaveBeenLastCalledWith(
      expect.objectContaining({ prompt: "Сделать резюме" }),
    );
    expect(panel().getAllByText("Сделать резюме")).toHaveLength(1);

    await act(async () => attempts[1]!.resolve(reply));
    expect(panel().getByText("Добавил два стикера")).toBeVisible();
  });

  it("когда запросы закончились, ввод закрыт", async () => {
    const { user } = setup(async () => ({ text: "Готово", draft: null }));
    await user.click(screen.getByRole("button", { name: "Чат с ИИ" }));

    for (let index = 0; index < 20; index += 1) {
      await user.click(panel().getByRole("button", { name: "Черновик схемы" }));
      await waitFor(() =>
        expect(panel().getAllByText("Готово")).toHaveLength(index + 1),
      );
    }
    expect(panel().getByText(/Новые появятся завтра/)).toBeVisible();
    expect(panel().getByRole("textbox")).toBeDisabled();
    expect(panel().getByPlaceholderText("Запросы закончились")).toBeVisible();
    expect(
      panel().queryByRole("button", { name: "Черновик схемы" }),
    ).toBeNull();
  });
});

describe("Спросить ИИ", () => {
  it("спрашивает про выделенные элементы и открывает чат", async () => {
    engine.board.selection.ids = ["b"];
    const { user, request } = setup();

    await user.click(screen.getByRole("button", { name: "Спросить ИИ" }));
    await user.click(
      await screen.findByRole("menuitem", { name: "Сгруппировать идеи" }),
    );

    const [question] = request.mock.calls[0] as [AiRequest];
    expect(question.prompt).toBe("Сгруппировать идеи");
    expect(question.elements).toEqual([elements[1]]);
    expect(question.near).toEqual({ minX: 200, minY: 0, maxX: 300, maxY: 100 });
    expect(screen.getByRole("region", { name: "Чат с ИИ" })).toBeVisible();
  });
});

describe("Черновик ИИ", () => {
  it("рамка и панель черновика вокруг его элементов", async () => {
    setup();
    act(() => setDraft({ add: [sticky("draft", 400)] }));

    const bar = screen.getByRole("group", { name: "Черновик ИИ" });
    expect(screen.getByTestId("ai-draft-frame")).toHaveStyle({
      left: "384px",
      top: "-16px",
      width: "132px",
      height: "132px",
    });
    expect(bar).toHaveStyle({ left: "384px", top: "124px" });

    await userEvent.click(
      within(bar).getByRole("button", { name: "Отказаться" }),
    );
    expect(engine.board.preview.discard).toHaveBeenCalledOnce();
    expect(screen.queryByRole("group", { name: "Черновик ИИ" })).toBeNull();
  });

  it("применяет черновик", async () => {
    setup();
    act(() =>
      setDraft({ add: [{ ...sticky("draft", 400), y: 200 } as BoardElement] }),
    );

    expect(screen.getByRole("group", { name: "Черновик ИИ" })).toHaveStyle({
      top: "132px",
    });
    await userEvent.click(screen.getByRole("button", { name: "Применить" }));
    expect(engine.board.preview.apply).toHaveBeenCalledOnce();
  });
});

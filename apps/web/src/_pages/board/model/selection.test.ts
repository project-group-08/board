import { hexColor, type BoardEditor, type BoardElement } from "apeiro";
import { describe, expect, it, vi } from "vitest";

import {
  selectionBlocks,
  selectSelectionToolbar,
  swapCaps,
  updateConnector,
  updateFill,
  updateStrokeWidth,
} from "./selection";

function element(
  type: string,
  extra: Record<string, unknown> = {},
): BoardElement {
  return {
    id: type,
    type,
    fill: hexColor("#ffffff"),
    stroke: hexColor("#18181b"),
    strokeWidth: 2,
    ...extra,
  } as unknown as BoardElement;
}

function board(
  elements: BoardElement[],
  { readOnly = false, editing = null as string | null } = {},
) {
  const read = vi.fn<() => BoardElement[]>(() => elements);
  const editor = {
    readOnly,
    text: { editing },
    selection: { elements: read },
  } as unknown as BoardEditor;
  return { editor, read };
}

describe("selectSelectionToolbar", () => {
  it("скрывает панель без выделения", () => {
    expect(selectSelectionToolbar(board([]).editor)).toBeNull();
  });

  it.each([
    ["доска открыта для просмотра", { readOnly: true }],
    ["набирают текст", { editing: "rect" }],
  ])("не читает выделение, пока %s", (_, options) => {
    const { editor, read } = board([element("rect")], options);

    expect(selectSelectionToolbar(editor)).toBeNull();
    expect(read).not.toHaveBeenCalled();
  });

  it("у одной фигуры отдаёт её цвета и толщину", () => {
    const fill = hexColor("#dcfce7");
    const { editor } = board([element("rect", { fill })]);

    expect(selectSelectionToolbar(editor)).toEqual({
      grouping: null,
      image: null,
      fill,
      fillUnthemed: false,
      stroke: hexColor("#18181b"),
      strokeWidth: 2,
      route: null,
      startCap: null,
      endCap: null,
      dash: null,
    });
  });

  it("у стикера цвета не зависят от темы, обводки нет", () => {
    const state = selectSelectionToolbar(board([element("sticky")]).editor);

    expect(state).toMatchObject({
      fillUnthemed: true,
      stroke: undefined,
      strokeWidth: undefined,
    });
  });

  it("у стрелки нет заливки", () => {
    const state = selectSelectionToolbar(board([element("connector")]).editor);

    expect(state).toMatchObject({ fill: undefined, strokeWidth: 2 });
  });

  it("у стрелки отдаёт её вид", () => {
    const arrow = element("connector", {
      route: "elbow",
      startCap: "none",
      endCap: "arrow",
      dash: "dashed",
    });

    expect(selectSelectionToolbar(board([arrow]).editor)).toMatchObject({
      route: "elbow",
      startCap: "none",
      endCap: "arrow",
      dash: "dashed",
    });
  });

  it("у нескольких стрелок вида нет", () => {
    const arrow = element("connector", { route: "curve" });
    const state = selectSelectionToolbar(board([arrow, arrow]).editor);

    expect(state?.route).toBeNull();
  });

  it("у изображения отдаёт его режим, без цвета и толщины", () => {
    const image = element("image", {
      media: { source: "blob:a" },
      imageFit: "crop",
    });

    expect(selectSelectionToolbar(board([image]).editor)).toMatchObject({
      image: "crop",
      fill: undefined,
      stroke: undefined,
      strokeWidth: undefined,
    });
  });

  it("у нескольких изображений режима нет", () => {
    const media = { source: "blob:a" };
    const state = selectSelectionToolbar(
      board([element("image", { media }), element("image", { media })]).editor,
    );

    expect(state?.image).toBeNull();
  });

  it("целую группу предлагает разгруппировать, без цвета", () => {
    const state = selectSelectionToolbar(
      board([
        element("rect", { groupId: "g" }),
        element("ellipse", { groupId: "g" }),
      ]).editor,
    );

    expect(state).toMatchObject({
      grouping: "ungroup",
      fill: undefined,
      strokeWidth: undefined,
    });
  });

  it("несколько элементов не из одной группы предлагает сгруппировать", () => {
    const state = selectSelectionToolbar(
      board([element("rect"), element("ellipse", { groupId: "g" })]).editor,
    );

    expect(state?.grouping).toBe("group");
  });
});

describe("правки выделения", () => {
  it("не добавляют свойство элементу, у которого его нет", () => {
    const fill = hexColor("#2563eb");

    expect(updateFill(fill)(element("rect"))).toEqual({ fill });
    expect(updateFill(fill)(element("connector"))).toBeNull();
    expect(updateStrokeWidth(8)(element("ink"))).toEqual({ strokeWidth: 8 });
    expect(updateStrokeWidth(8)(element("sticky"))).toBeNull();
  });
});

describe("правки стрелки", () => {
  const arrow = element("connector", { startCap: "none", endCap: "arrow" });

  it("меняют вид только у стрелок", () => {
    expect(updateConnector({ dash: "dotted" })(arrow)).toEqual({
      dash: "dotted",
    });
    expect(updateConnector({ dash: "dotted" })(element("rect"))).toBeNull();
  });

  it("разворот меняет наконечники местами", () => {
    expect(swapCaps(arrow)).toEqual({ startCap: "arrow", endCap: "none" });
    expect(swapCaps(element("rect"))).toBeNull();
  });
});

describe("selectionBlocks", () => {
  it("у стрелки даёт блок вида и стиль, у группы только группировку", () => {
    const arrow = element("connector", {
      route: "straight",
      startCap: "none",
      endCap: "arrow",
      dash: "solid",
    });
    const single = selectSelectionToolbar(board([arrow]).editor);
    const group = selectSelectionToolbar(
      board([element("rect"), element("rect")]).editor,
    );

    expect(single && selectionBlocks(single)).toMatchObject({
      line: { route: "straight", startCap: "none", endCap: "arrow" },
      style: { stroke: hexColor("#18181b"), strokeWidth: 2 },
    });
    expect(group && selectionBlocks(group)).toMatchObject({
      grouping: "group",
      line: null,
      style: null,
    });
  });
});

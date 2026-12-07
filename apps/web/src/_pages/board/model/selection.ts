import {
  isConnector,
  type BoardEditor,
  type BoardElement,
  type CapKind,
  type ConnectorElement,
  type ConnectorRoute,
  type ElementPatch,
  type LineDash,
} from "apeiro";

import {
  fillableTypes,
  strokableTypes,
  unthemedTypes,
} from "../config/element-types";
import { imageFitOf, type ImageFit } from "./image";

export type Grouping = "group" | "ungroup";

export type SelectionStyle = {
  fill: number | undefined;
  fillUnthemed: boolean;
  stroke: number | undefined;
  strokeWidth: number | undefined;
};

export type ConnectorLine = Pick<
  ConnectorElement,
  "route" | "startCap" | "endCap" | "dash"
>;

export type SelectionToolbarState = SelectionStyle & {
  grouping: Grouping | null;
  image: ImageFit | null;
  route: ConnectorRoute | null;
  startCap: CapKind | null;
  endCap: CapKind | null;
  dash: LineDash | null;
};

const noConnector = {
  route: null,
  startCap: null,
  endCap: null,
  dash: null,
} as const;

const noStyle: SelectionStyle = {
  fill: undefined,
  fillUnthemed: false,
  stroke: undefined,
  strokeWidth: undefined,
};

export function selectSelectionToolbar(
  board: BoardEditor,
): SelectionToolbarState | null {
  if (board.readOnly || board.text.editing !== null) return null;

  const elements = board.selection.elements();
  const [first] = elements;
  if (first === undefined) return null;

  if (elements.length === 1) {
    return {
      ...styleOf(first),
      ...connectorOf(first),
      grouping: null,
      image: imageFitOf(first),
    };
  }

  return {
    ...noStyle,
    ...noConnector,
    grouping: isWholeGroup(elements) ? "ungroup" : "group",
    image: null,
  };
}

export function selectionBlocks({
  grouping,
  image,
  route,
  startCap,
  endCap,
  dash,
  ...style
}: SelectionToolbarState) {
  const line: ConnectorLine | null =
    route !== null && startCap !== null && endCap !== null && dash !== null
      ? { route, startCap, endCap, dash }
      : null;
  return { grouping, image, line, style: hasStyle(style) ? style : null };
}

function hasStyle({ fill, stroke, strokeWidth }: SelectionStyle) {
  return (
    fill !== undefined || stroke !== undefined || strokeWidth !== undefined
  );
}

function styleOf(element: BoardElement): SelectionStyle {
  return {
    fill: fillOf(element),
    fillUnthemed: unthemedTypes.has(element.type),
    stroke: strokeOf(element),
    strokeWidth: strokeWidthOf(element),
  };
}

function connectorOf(element: BoardElement) {
  if (!isConnector(element)) return noConnector;
  const { route, startCap, endCap, dash } = element;
  return { route, startCap, endCap, dash };
}

function isWholeGroup([first, ...rest]: BoardElement[]) {
  const groupId = first?.groupId;
  return (
    groupId !== undefined &&
    rest.every((element) => element.groupId === groupId)
  );
}

function fillOf(element: BoardElement) {
  return "fill" in element && fillableTypes.has(element.type)
    ? element.fill
    : undefined;
}

function strokeOf(element: BoardElement) {
  return strokableTypes.has(element.type) ? element.stroke : undefined;
}

function strokeWidthOf(element: BoardElement) {
  return strokableTypes.has(element.type) ? element.strokeWidth : undefined;
}

type SelectionPatch = (element: BoardElement) => ElementPatch | null;

export function updateFill(fill: number): SelectionPatch {
  return (element) => (fillOf(element) === undefined ? null : { fill });
}

export function updateStroke(stroke: number): SelectionPatch {
  return (element) => (strokeOf(element) === undefined ? null : { stroke });
}

export function updateStrokeWidth(strokeWidth: number): SelectionPatch {
  return (element) =>
    strokeWidthOf(element) === undefined ? null : { strokeWidth };
}

export function updateConnector(line: Partial<ConnectorLine>): SelectionPatch {
  return (element) => (isConnector(element) ? line : null);
}

export const swapCaps: SelectionPatch = (element) =>
  isConnector(element)
    ? { startCap: element.endCap, endCap: element.startCap }
    : null;

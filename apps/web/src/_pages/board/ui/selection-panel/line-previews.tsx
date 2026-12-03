import type { CapKind, ConnectorRoute, LineDash } from "apeiro";
import type { ReactNode } from "react";

function Preview({
  flip = false,
  children,
}: {
  flip?: boolean;
  children: ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={flip ? "-scale-x-100" : undefined}
    >
      {children}
    </svg>
  );
}

const lineEnd: Record<CapKind, number> = {
  none: 21,
  arrow: 21,
  triangle: 14,
  circle: 15,
  diamond: 13,
};

const caps: Record<CapKind, ReactNode> = {
  none: null,
  arrow: <polyline points="15,6 21,12 15,18" />,
  triangle: <polygon points="14,6 22,12 14,18" fill="currentColor" />,
  circle: <circle cx="18" cy="12" r="3.5" fill="currentColor" />,
  diamond: (
    <polygon points="13,12 17.5,7.5 22,12 17.5,16.5" fill="currentColor" />
  ),
};

export function CapPreview({
  kind,
  side,
}: {
  kind: CapKind;
  side: "start" | "end";
}) {
  return (
    <Preview flip={side === "start"}>
      <line x1="3" y1="12" x2={lineEnd[kind]} y2="12" />
      {caps[kind]}
    </Preview>
  );
}

const routes: Record<ConnectorRoute, ReactNode> = {
  straight: <line x1="4" y1="20" x2="20" y2="4" />,
  elbow: <path d="M4 20H12V4H20" />,
  curve: <path d="M4 20C4 9 20 15 20 4" />,
};

export function RoutePreview({ route }: { route: ConnectorRoute }) {
  return <Preview>{routes[route]}</Preview>;
}

const dashArrays: Record<LineDash, string | undefined> = {
  solid: undefined,
  dashed: "5 4",
  dotted: "0 5",
};

export function DashPreview({ dash }: { dash: LineDash }) {
  return (
    <Preview>
      <line
        x1="3"
        y1="12"
        x2="21"
        y2="12"
        strokeDasharray={dashArrays[dash]}
        strokeWidth={dash === "dotted" ? 3 : 2}
      />
    </Preview>
  );
}

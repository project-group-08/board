"use client";

import dynamic from "next/dynamic";

const Board = dynamic(() => import("./board").then((module) => module.Board), {
  ssr: false,
});

export function BoardClient() {
  return <Board />;
}

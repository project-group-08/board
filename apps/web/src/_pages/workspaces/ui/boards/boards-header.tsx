import React from "react";

const BoardsHeader = ({ actions }: { actions?: React.ReactNode }) => {
  return (
    <header className="flex w-full shrink-0 flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-medium">Доски</h1>
      {actions}
    </header>
  );
};

export default BoardsHeader;

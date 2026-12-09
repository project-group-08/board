import React from "react";

const BoardsHeader = ({ actions }: { actions?: React.ReactNode }) => {
  return (
    <header className="flex w-full shrink-0 items-center justify-between">
      <h1 className="text-2xl font-medium">Доски</h1>
      {actions}
    </header>
  );
};

export default BoardsHeader;

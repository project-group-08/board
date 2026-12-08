import React from "react";

const BoardsHeader = ({ actions }: { actions?: React.ReactNode }) => {
  return (
    <header className="flex items-center justify-between w-full shrink-0">
      <h1 className="text-2xl font-medium">Доски</h1>
      {actions}
    </header>
  );
};

export default BoardsHeader;

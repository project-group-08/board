import { Dispatch, SetStateAction, useEffect, useRef } from "react";

import { SearchInput } from "@/shared/ui/search-input";

import { Filters } from "../../model/filter";
import OwnerFilter from "../filters/owner-filter";
import SortedFilter from "../filters/sort-filter";
import UpdatedFilter from "../filters/updated-filter";
interface BoardsToolbarProps {
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
}

const BoardsToolbar = ({ filters, setFilters }: BoardsToolbarProps) => {
  const handleSearchChange = (search: string) => {
    setFilters((current) => ({ ...current, search }));
  };
  const handleOwnerChange = (owner: string) => {
    setFilters((current) => ({ ...current, owner }));
  };

  const handleUpdatedChange = (updated: string) => {
    setFilters((current) => ({ ...current, updated }));
  };

  const handleSortChange = (sort: string) => {
    setFilters((current) => ({ ...current, sort }));
  };

  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-4">
      <div className="w-full min-w-0 flex-1 sm:max-w-[320px]">
        <SearchInput
          ref={searchRef}
          shortcut="Ctrl K"
          clearLabel="Очистить поиск"
          value={filters.search}
          onValueChange={handleSearchChange}
        />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <OwnerFilter value={filters.owner} onValueChange={handleOwnerChange} />
        <UpdatedFilter
          value={filters.updated}
          onValueChange={handleUpdatedChange}
        />
      </div>

      <div className="ml-auto">
        <SortedFilter value={filters.sort} onValueChange={handleSortChange} />
      </div>
    </div>
  );
};

export default BoardsToolbar;

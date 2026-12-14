import { useState } from "react";

import { FilterButton } from "@/shared/ui/filter-button";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/shared/ui/menu";

import { FilterValueProps } from "./filter-value-props";

const UpdatedFilter = ({ value, onValueChange }: FilterValueProps<string>) => {
  const [open, setOpen] = useState(false);
  return (
    <Menu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
      }}
    >
      <MenuTrigger
        render={
          <FilterButton text={`Изменены: ${value}`} className="shrink-0" />
        }
      />
      <MenuContent>
        <MenuRadioGroup
          value={value}
          onValueChange={(next: string) => {
            onValueChange(next);
          }}
        >
          <MenuRadioItem value="сегодня">сегодня</MenuRadioItem>
          <MenuRadioItem value="вчера">вчера</MenuRadioItem>
          <MenuRadioItem value="за всё время">за всё время</MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
};

export default UpdatedFilter;

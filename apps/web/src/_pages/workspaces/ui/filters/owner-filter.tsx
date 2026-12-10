import React, { useState } from "react";

import { FilterButton } from "@/shared/ui/filter-button";
import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/shared/ui/menu";

import { FilterValueProps } from "./filter-value-props";

const OwnerFilter = ({ value, onValueChange }: FilterValueProps<string>) => {
  const [open, setOpen] = useState(false);
  return (
    <Menu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
      }}
    >
      <MenuTrigger
        render={<FilterButton text={`Владелец: ${value}`} open={open} />}
      />
      <MenuContent>
        <MenuRadioGroup
          value={value}
          onValueChange={(next: string) => {
            onValueChange(next);
          }}
        >
          <MenuRadioItem value="все">Все</MenuRadioItem>
          <MenuRadioItem value="я">Я</MenuRadioItem>
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
};

export default OwnerFilter;

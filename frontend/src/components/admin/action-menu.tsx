// "use client" must be the very first line. the menu reacts to clicks and keys, so it runs in the browser.
"use client";

// borrows the menu of the student pages, so both kinds of menu look and work the same.
import { RowMenu, type RowMenuItem } from "@/components/ui/row-menu";
// borrows the shared button look with small corners.
import { flatButtonStyles } from "@/components/ui/button-styles";
// borrows the small down arrow picture.
import { ChevronDownIcon } from "@/components/ui/icons";

// one row of the menu. it has the same shape as a row of the student menus.
export type MenuItem = RowMenuItem;

/**
 * a small arrow button that opens a short list of actions.
 * "label" tells a screen reader who or what the actions are for.
 */
export function ActionMenu({ label, items }: { label: string; items: MenuItem[] }) {
  return (
    <RowMenu label={label} items={items} className="" triggerClassName={flatButtonStyles({ variant: "outline", size: "sm" })}>
      <ChevronDownIcon className="h-4 w-4 text-accent" />
    </RowMenu>
  );
}

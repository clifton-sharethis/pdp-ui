import { twMerge } from "tailwind-merge";

import SidebarItem, { SidebarItemProps } from "./SidebarItem";

export const SidebarGroupItem = ({
  children,
  className,
  href,
  onClick,
  ...props
}: SidebarItemProps) => {
  return (
    <SidebarItem
      variant="subgroup"
      className={twMerge("text-sm rounded-md font-normal", className)}
      href={href}
      onClick={onClick}
      {...props}
    >
      {children}
    </SidebarItem>
  );
};

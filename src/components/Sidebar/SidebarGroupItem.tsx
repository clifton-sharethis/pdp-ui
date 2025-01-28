import { twMerge } from "tailwind-merge";

import SidebarItem, { SidebarItemProps } from "./SidebarItem";

export const SidebarGroupItem = ({
  children,
  className,
  href,
  ...props
}: SidebarItemProps) => {
  return (
    <SidebarItem
      onClick={props.onClick}
      className={twMerge(
        "text-sm px-2 py-1.5 rounded-md font-normal h-10",
        className
      )}
      href={href}
      {...props}
    >
      {children}
    </SidebarItem>
  );
};

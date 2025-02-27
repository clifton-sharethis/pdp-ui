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
      className={twMerge("text-sm rounded-md font-normal", className)}
      href={href}
      {...props}
    >
      {children}
    </SidebarItem>
  );
};

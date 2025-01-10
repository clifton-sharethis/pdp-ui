"use client";
import { Menu } from "lucide-react";
import { twMerge } from "tailwind-merge";

import IconButton from "./IconButton";
import { useSidebarStore } from "../stores/use-sidebar-store";

interface NavbarProps {
  className?: string;
  children?: React.ReactNode;
}

const Navbar = ({ children, className }: NavbarProps) => {
  const { openSidebar } = useSidebarStore();

  return (
    <div
      className={twMerge(
        "h-[54px] min-h-[54px] flex-0 shadow-md bg-white z-10 px-4 py-2 flex items-center gap-2",
        className
      )}
    >
      <IconButton
        className="md:hidden flex-0"
        onClick={openSidebar}
        tooltip="Open sidebar"
        aria-label="Open sidebar"
      >
        <Menu />
      </IconButton>
      {children}
    </div>
  );
};

export default Navbar;

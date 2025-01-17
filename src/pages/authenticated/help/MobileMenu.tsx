"use client";

import { CircleHelp, X } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router";

import IconButton from "@/components/IconButton";
import { type Routes } from "@/lib/types";

interface MobileMenuProps {
  routes: Routes;
}

export default function MobileMenu({ routes }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const renderRoutes = (routes: Routes) => {
    return routes.map((route) => {
      if ("routes" in route) {
        return (
          <div key={route.label}>
            <h2 className="text-h5 sb mb-2">{route.label}</h2>
            <ul className="pl-4">{renderRoutes(route.routes)}</ul>
          </div>
        );
      }

      const isActive = location.pathname === route.path;

      return (
        <li key={route.path}>
          <Link
            to={route.path}
            className={`text-blue-600 hover:underline ${isActive ? "font-bold" : ""}`}
            onClick={() => setIsOpen(false)}
          >
            {route.label}
          </Link>
        </li>
      );
    });
  };

  return (
    <>
      <IconButton
        onClick={() => setIsOpen(!isOpen)}
        className="whitespace-nowrap justify-self-end ml-auto md:hidden flex items-center gap-2 text-h5 sb border border-neutral-400"
        aria-label="Toggle menu"
      >
        {isOpen ? <X size={20} /> : <CircleHelp size={20} />}
        {isOpen ? "Close" : "Help"}
      </IconButton>

      <div
        className={`grid transition-[grid-template-rows] duration-300 ${
          isOpen
            ? "grid-rows-[1fr] shadow border-b border-neutral-400"
            : "grid-rows-[0fr]"
        } fixed top-14 z-50 w-full bg-white md:hidden left-0`}
      >
        <div className="overflow-hidden">
          <div className="relative py-4 px-16 pb-8">
            <nav>
              <ul className="space-y-2">{renderRoutes(routes)}</ul>
            </nav>
          </div>
        </div>
      </div>
    </>
  );
}

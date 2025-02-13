"use client";

import { Link, useLocation } from "react-router";

import { type Routes } from "@/lib/types";

interface SidebarNavProps {
  routes: Routes;
}

export default function SidebarNav({ routes }: SidebarNavProps) {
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
          >
            {route.label}
          </Link>
        </li>
      );
    });
  };

  return (
    <nav className="sticky top-[4rem] left-0">
      <ul className="space-y-2">{renderRoutes(routes)}</ul>
    </nav>
  );
}

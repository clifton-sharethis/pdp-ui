import { CircleHelp } from "lucide-react";
import { useEffect, useState } from "react";
import { Outlet } from "react-router";

import Navbar from "@/components/Navbar";
import { getRoutes } from "@/lib/help-routes";
import { type Routes } from "@/lib/types";

import MobileMenu from "./MobileMenu";
import SidebarNav from "./SidebarNav";

export default function HelpLayout() {
  const [routes, setRoutes] = useState<Routes>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRoutes() {
      const loadedRoutes = await getRoutes();
      setRoutes(loadedRoutes);
      setLoading(false);
    }
    loadRoutes();
  }, []);

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <main className="relative">
      <Navbar className="sticky top-0 left-0">
        <div className="whitespace-nowrap text-h5 flex items-center gap-2 sb max-md:hidden">
          <CircleHelp size={20} /> Help &amp; Documentation
        </div>
        <MobileMenu routes={routes} />
      </Navbar>
      <div className="flex mx-auto py-12 px-8">
        <aside className="hidden md:block w-64 mr-8 border-r">
          <SidebarNav routes={routes} />
        </aside>
        <div className="prose flex-1 max-w-[100%]">
          <Outlet />
        </div>
      </div>
    </main>
  );
}

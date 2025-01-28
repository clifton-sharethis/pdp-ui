import { Link, Outlet } from "react-router";

import { getButtonClasses } from "@/components/Button";
import Footer from "@/components/Footer";
import Logo from "@/components/Logo";

export const ChangelogLayout = () => {
  return (
    <div className="flex flex-col min-h-full">
      <div className="flex-1 bg-neutral-600 pt-16 flex flex-col items-center py-12">
        <div className="flex flex-col gap-2 justify-start items-center mx-auto max-w-md ">
          <Logo className="mb-8 mx-auto" />
          <h1 className="text-h1 font-semibold mb-4 text-center">Changelog</h1>
          <div className="flex mx-auto py-12 px-8">
            <div className="prose flex-1 max-w-[100%]">
              <Outlet />
            </div>
          </div>
        </div>
        <Link
          to="/"
          className={getButtonClasses({ preset: "royal", className: "mt-6" })}
        >
          Back to home
        </Link>
      </div>
      <Footer />
    </div>
  );
};

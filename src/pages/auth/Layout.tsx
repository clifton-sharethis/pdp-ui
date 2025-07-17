import { Outlet } from "react-router";

import Footer from "@/components/Footer";
import Logo from "@/components/Logo";
import WhiteLogo from "@/components/WhiteLogo";

export function AuthPagesLayout() {
  return (
    <div className="flex flex-col flex-1 h-full">
      <div className="flex flex-1 max-md:flex-wrap">
        <div className="max-md:w-full md:flex-1 px-4 bg-white py-12">
          <Logo className="mt-8 mb-12 mx-auto" />
          <Outlet />
        </div>
        <div className="max-md:w-full max-md:min-h-[480px] md:flex-1 relative login-image overflow-hidden">
          <svg
            width="473"
            height="485"
            viewBox="0 0 473 485"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="absolute bottom-4 left-1/3"
          >
            <path
              opacity="0.1"
              d="M347.838 69.5117L274.371 366.918H315.969C355.046 366.918 389.08 340.339 398.421 302.522L473 0.613495H436.055C394.244 0.613495 357.832 29.0522 347.838 69.5117ZM305.503 186.459C314.059 151.827 287.754 118.375 251.965 118.375H211.047L167.245 295.694C158.296 331.924 185.813 366.918 223.252 366.918H260.925L305.503 186.459ZM36.9463 484.68H0L74.5793 182.772C83.9214 144.954 117.954 118.375 157.033 118.375H198.629L125.162 415.781C115.168 456.241 78.7557 484.68 36.9463 484.68Z"
              fill="white"
            />
          </svg>

          <div className="absolute bottom-16 sm:bottom-28 px-[16%] text-3xl md:text-[40px] leading-[1.5] font-semibold text-white">
            <WhiteLogo></WhiteLogo>
            <p>From Onboarding to Activation, Turn your First-Party Data into your Competitive Advantage</p>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

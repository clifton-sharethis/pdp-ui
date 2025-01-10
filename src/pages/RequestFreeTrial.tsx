import { Check } from "lucide-react";
import { Link } from "react-router";

import { getButtonClasses } from "../components/Button";
import Footer from "../components/Footer";
import Logo from "../components/Logo";

const CHECKLIST_ITEMS = [
  "AI assistant for generating complex insights effortlessly.",
  "Create visuals and charts without technical knowledge.",
  "AI-powered query mechanism with RAG.",
  "Single insight solution for marketing, advertising, and more.",
  "14-day free trial with explore comprehensive audience data.",
  "Join now and start your journey towards smarter data insights!",
];

export const RequestFreeTrial = () => {
  return (
    <div className="flex flex-col flex-1 h-full">
      <div className="flex-1 bg-neutral-600 pt-16">
        <div className="flex flex-col gap-2 justify-start items-center mx-auto max-w-md ">
          <Logo className="mb-8 mx-auto" />
          <h1 className="text-h1 font-semibold mb-10 text-center">
            Free trial benefits <br />
            for{" "}
            <span className="relative after:contents-[''] after:absolute after:left-0 after:top-4 after:w-full after:h-9 after:bg-royal-light-300 after:z-0 after:rounded-full">
              <span className="relative z-10">14 days!</span>
            </span>
          </h1>
          <ul className="text-p space-y-2">
            {CHECKLIST_ITEMS.map((item, index) => (
              <li key={index} className="flex items-center gap-2">
                <Check size={32} className="text-royal" strokeWidth={4} />
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className={getButtonClasses({ preset: "royal", className: "mt-6" })}
          >
            Request Free Trial
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
};

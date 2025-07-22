import { Check } from "lucide-react";

import WhiteLogo from "./WhiteLogo";

const CHECKLIST_ITEMS = [
  "AI Assistant to guide and generate complext insights.",
  "Generate visuals and charts withouth technical knowledge.",
  "Gen AI-powered query mechanism with RAG.",
  "Single insight solution for marketing, advertising, and more.",
  "Unlimited insights and visualizations.",
  "Custom insights tailored to your unique business needs.",
  "Advanced features to customize and download insights.",
  "Access to comprehensive insights data for informed decision-making.",
  "Role-based access with unlimited users.",
  "Dedicated Account Manager.",
  "Email and phone support for personalized assistance.",
  "And much more!",
];

const EnterpriseInfo = () => {
  return (
    <>
      <div className="max-md:w-full md:flex-1 bg-neutral-600 flex flex-col">
        <div className="relative">
          <img
            src="/enterprise-background.webp"
            alt="Request enterprise background"
            className="aspect-auto object-cover w-full h-full"
            loading="eager"
            width={720}
            height={400}
          />
          <div className="absolute bottom-4 sm:bottom-8 lg:bottom-16 px-4 sm:px-12 text-xl lg:text-3xl max-w-lg leading-[1.5] font-semibold text-white flex max-sm:flex-col gap-4">
            <WhiteLogo className="shrink-0 relative top-4"></WhiteLogo>
            <p>From Onboarding to Activation, Turn your First-Party Data into your Competitive Advantage</p>
          </div>
        </div>

        <div className="px-4 max-w-2xl mx-auto py-8 pt-12 flex-1 flex flex-col justify-start">
          <ul className="text-p leading-[1.5] grid lg:grid-cols-2 gap-y-4 gap-x-4">
            {CHECKLIST_ITEMS.map((item, index) => (
              <li key={index} className="flex items-center gap-2">
                <Check
                  size={32}
                  className="shrink-0 text-royal"
                  strokeWidth={4}
                />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
};

export default EnterpriseInfo;

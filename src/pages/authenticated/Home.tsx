import { Helmet } from "react-helmet-async";

import { HeroPrompt } from "./home/HeroPrompt";
import { RecentActivities } from "./home/RecentActivities";

export function Home() {
  return (
    <>
      <Helmet>
        <title>Predactiv Data Platform - Home</title>
      </Helmet>

      <div className="bg-[#F9FAFC]">
        <div className="mx-auto max-w-5xl px-6 py-10 md:py-14">
          <HeroPrompt />

          <div className="mt-14">
            <RecentActivities />
          </div>
        </div>
      </div>
    </>
  );
}

export default Home;

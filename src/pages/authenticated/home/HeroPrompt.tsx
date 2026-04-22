import { useUserStore } from "@/stores/use-user-store";

import { QuickActions } from "./QuickActions";

export function HeroPrompt() {
  const { name } = useUserStore();
  const firstName = name?.split(" ")[0] || "there";

  return (
    <section className="w-full">
      <h1 className="text-h2 sb text-neutral-100">
        Welcome back, {firstName} <span aria-hidden>👋</span>
      </h1>
      <p className="text-p text-neutral-200 mt-1">
        What would you like to do today?
      </p>

      <QuickActions />
    </section>
  );
}

import {
  BarChartHorizontalBig,
  MessagesSquare,
  PackageCheck,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import InfoTooltip from "@/components/InfoTooltip";

export type TTab = "assistant" | "custom-insights" | "audience-delivery";

export function Tabs({
  tabs,
  active,
  notificationTab,
}: {
  tabs: TTab[];
  active: TTab;
  notificationTab?: TTab | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [activeBarPosition, setActiveBarPosition] = useState(0);
  const [activeBarLength, setActiveBarLength] = useState(0);

  const LABELS: Record<string, React.ReactNode> = {
    assistant: (
      <span className="flex items-center gap-2 transition-all">
        <MessagesSquare size={24} />
        AI Assistant
        <InfoTooltip tooltip="Let AI craft your insights" />
      </span>
    ),
    "custom-insights": (
      <span className="flex items-center gap-2 transition-all relative">
        <BarChartHorizontalBig size={24} />
        Custom Insights
        <InfoTooltip tooltip="Customized insights just for you" />
        <span className="hidden h-2 w-2 relative ui-active:flex ">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-royal-100 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-br from-royal-200 to bg-royal-100"></span>
        </span>
      </span>
    ),
    "audience-delivery": (
      <span className="flex items-center gap-2 transition-all">
        <PackageCheck size={24} />
        Audience Delivery
        <InfoTooltip tooltip="Setup the delivery of your data" />
      </span>
    ),
  };

  useEffect(() => {
    const activeButton = containerRef.current?.querySelector(
      `#${active}`
    ) as HTMLElement;
    if (activeButton) {
      // Plus left icon width + padding
      setActiveBarPosition(activeButton.offsetLeft + 40);
      // Minus sum of paddings + icons widths
      setActiveBarLength(
        activeButton.offsetWidth - 72 - (active === notificationTab ? 8 : 0)
      );
    }
  }, [active, notificationTab, tabs]);

  return (
    <div
      ref={containerRef}
      className="flex flex-0 gap-4 pt-1 px-4 relative border-b pb-1 overflow-auto scrollbar-none sm:scrollbar-thin"
    >
      <div
        className="absolute bottom-1 left-0 h-1 bg-royal rounded-full transition-all duration-300"
        style={{
          transform: `translateX(${activeBarPosition}px)`,
          width: `${activeBarLength}px`,
        }}
      />
      {tabs.map((tab) => (
        <Link
          id={tab}
          key={tab}
          to={tab}
          data-testid={`tab-${tab}`}
          className={`whitespace-nowrap flex items-center gap-2 p-2 text-p relative transition-all sb ${
            tab === active ? "text-royal" : ""
          }`}
          data-headlessui-state={
            tab === notificationTab ? "active" : "inactive"
          }
        >
          {LABELS[tab]}
        </Link>
      ))}
    </div>
  );
}

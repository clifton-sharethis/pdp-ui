import { useEffect, useRef, useState } from "react";

export const TAB_ACTIVE_MEMBERS = "activeMembers";
export const TAB_PENDING_INVITATION = "pendingInvitation";
export const TABS_AVAILABLE = [TAB_ACTIVE_MEMBERS, TAB_PENDING_INVITATION];
export const TABS: TabItem[] = TABS_AVAILABLE;

export type TabItem = (typeof TABS_AVAILABLE)[number];
const LABELS: Record<TabItem, React.ReactNode> = {
  activeMembers: (
    <span className="flex items-center gap-2 transition-all">
      {/* no icon */}
      <div className="w-0 h-[24px]" />
      Active Members
    </span>
  ),
  pendingInvitation: (
    <span className="flex items-center gap-2 transition-all">
      {/* no icon */}
      <div className="w-0 h-[24px]" />
      Pending Members
    </span>
  ),
};

export function OrganizationMemberStatusTabs({
  active,
  hidden = [],
  onClick,
}: {
  active: TabItem;
  hidden?: TabItem[] | TabItem;
  onClick: (newTab: TabItem) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeBarPosition, setActiveBarPosition] = useState(0);
  const [activeBarLength, setActiveBarLength] = useState(0);

  useEffect(() => {
    const activeButton = containerRef.current?.querySelector(
      `#${active}`
    ) as HTMLElement;
    if (activeButton) {
      setActiveBarPosition(
        activeButton.offsetLeft + activeButton.offsetWidth / 5
      );
      setActiveBarLength(activeButton.offsetWidth / 1.5);
    }
  }, [active]);

  return (
    <div ref={containerRef} className="flex flex-0 gap-4 pt-1 relative pb-1">
      <div
        className="absolute bottom-1 left-0 h-1 bg-royal rounded-full transition-all duration-300"
        style={{
          transform: `translateX(${activeBarPosition}px)`,
          width: `${activeBarLength}px`,
        }}
      />
      {TABS.filter((tab) => ![hidden].flat().includes(tab)).map((tab) => (
        <button
          id={tab}
          key={tab}
          className={`flex items-center gap-2 p-2 text-p transition-all sb ${
            tab === active ? "text-royal" : ""
          }`}
          onClick={() => onClick(tab)}
        >
          {LABELS[tab]}
        </button>
      ))}
    </div>
  );
}

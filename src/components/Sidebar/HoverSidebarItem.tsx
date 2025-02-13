import { Link } from "react-router";
import { twMerge } from "tailwind-merge";

import { HoverCard, HoverCardTrigger, HoverCardContent } from "../HoverCard";

interface HoverSidebarItemProps {
  icon: React.ReactNode;
  label?: string;
  href?: string;
  onClick?: () => void;
  isOpen?: boolean;
  selected?: boolean;
  hoverContent?: React.ReactNode;
  hoverCardProps?: React.ComponentProps<typeof HoverCardContent>;
}

// Helper components for consistent styling
const HoverCardTitle = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={twMerge("px-2 py-1.5 text-sm font-semibold", className)}
    {...props}
  />
);

const HoverCardItem = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={twMerge(
      "relative flex cursor-default select-none items-center rounded-sm px-2 py-2 text-sm outline-none hover:bg-gray-100",
      className
    )}
    {...props}
  />
);

const HoverCardSeparator = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={twMerge("-mx-1 my-1 h-px bg-muted", className)} {...props} />
);

const HoverSidebarItem = ({
  icon,
  label,
  href,
  onClick,
  isOpen = true,
  selected,
  hoverContent,
  hoverCardProps,
}: HoverSidebarItemProps) => {
  const baseClassName = twMerge(
    "text-h5 sb flex items-center gap-2 p-2 rounded hover:bg-gray-100 w-full overflow-hidden whitespace-nowrap ui-not-open:justify-center",
    selected && "bg-neutral-600"
  );

  const content = (
    <>
      <span className="flex-shrink-0">{icon}</span>
      {isOpen && label}
    </>
  );

  const item = href ? (
    <Link to={href} onClick={onClick} className={baseClassName}>
      {content}
    </Link>
  ) : (
    <div onClick={onClick} className={baseClassName}>
      {content}
    </div>
  );

  if (!hoverContent) {
    return item;
  }

  return (
    <HoverCard openDelay={40} closeDelay={300}>
      <HoverCardTrigger asChild>{item}</HoverCardTrigger>
      <HoverCardContent
        side="right"
        align="start"
        sideOffset={12}
        className="w-[280px] p-2"
        {...hoverCardProps}
      >
        {hoverContent}
      </HoverCardContent>
    </HoverCard>
  );
};

export { HoverCardTitle, HoverCardItem, HoverCardSeparator };
export default HoverSidebarItem;

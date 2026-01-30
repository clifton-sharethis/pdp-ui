import React, { useMemo, useState } from "react";

import Button from "./ui/ShadcnButton";

interface ShowMorePanelProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  initialLimit?: number;
  increment?: number;
  maxLimit?: number;
  className?: string;
  suffix?: React.ReactNode;
}

const INITIAL_LIMIT = 30;
const INCREMENT = 50;

const ShowMorePanel = <T,>({
  items,
  renderItem,
  initialLimit = INITIAL_LIMIT,
  increment = INCREMENT,
  className = "flex gap-1.5 flex-wrap",
  suffix,
}: ShowMorePanelProps<T>) => {
  const [visibleCount, setVisibleCount] = useState(initialLimit);

  const displayedItems = useMemo(() => {
    return items.slice(0, visibleCount);
  }, [items, visibleCount]);

  const remainingItems = items.length - visibleCount;
  const hasMoreItems = remainingItems > 0;
  const canShowAll = remainingItems > increment && visibleCount < items.length;
  const canShowLess = visibleCount > initialLimit;

  const handleShowMore = () => {
    setVisibleCount((prev) => Math.min(prev + increment, items.length));
  };

  const handleShowAll = () => {
    setVisibleCount(items.length);
  };

  const handleShowLess = () => {
    setVisibleCount(initialLimit);
  };

  if (!displayedItems.length) {
    return null;
  }

  return (
    <div className={className}>
      {displayedItems.map(renderItem)}
      {suffix}
      {(hasMoreItems || canShowAll || canShowLess) && (
        <div className="flex gap-1 mt-1 text-blue-900">
          {hasMoreItems && (
            <Button variant="link" size="xs" onClick={handleShowMore}>
              Show more ({Math.min(increment, items.length - visibleCount)}{" "}
              more)
            </Button>
          )}
          {canShowAll && (
            <Button variant="link" size="xs" onClick={handleShowAll}>
              Show all ({items.length} total)
            </Button>
          )}
          {canShowLess && (
            <Button variant="link" size="xs" onClick={handleShowLess}>
              Show less
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default ShowMorePanel;

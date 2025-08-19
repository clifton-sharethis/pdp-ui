import React, { useMemo, useState } from "react";

import Button from "./ui/ShadcnButton";

interface ShowMorePanelProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  initialLimit?: number;
  increment?: number;
  maxLimit?: number;
  className?: string;
}

const INITIAL_LIMIT = 30;
const INCREMENT = 50;
const MAX_LIMIT = 500;

const ShowMorePanel = <T,>({
  items,
  renderItem,
  initialLimit = INITIAL_LIMIT,
  increment = INCREMENT,
  maxLimit = MAX_LIMIT,
  className = "flex gap-1.5 flex-wrap",
}: ShowMorePanelProps<T>) => {
  const [visibleCount, setVisibleCount] = useState(initialLimit);

  const displayedItems = useMemo(() => {
    return items.slice(0, Math.min(visibleCount, maxLimit));
  }, [items, visibleCount, maxLimit]);

  const remainingItems = items.length - visibleCount;
  const hasMoreItems = remainingItems > 0 && visibleCount < maxLimit;
  const canShowAll = visibleCount > initialLimit && remainingItems > 0 && visibleCount < maxLimit;
  const canShowLess = visibleCount > initialLimit;

  const handleShowMore = () => {
    setVisibleCount((prev) =>
      Math.min(prev + increment, items.length, maxLimit)
    );
  };

  const handleShowAll = () => {
    setVisibleCount(Math.min(items.length, maxLimit));
  };

  const handleShowLess = () => {
    setVisibleCount(initialLimit);
  };

  return (
    <div className={className}>
      {displayedItems.map(renderItem)}
      {(hasMoreItems || canShowAll || canShowLess) && (
        <div className="flex gap-1 mt-1 text-blue-900">
          {hasMoreItems && (
            <Button variant="link" size="xs" onClick={handleShowMore}>
              Show more (
              {Math.min(increment, items.length - visibleCount)} more)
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
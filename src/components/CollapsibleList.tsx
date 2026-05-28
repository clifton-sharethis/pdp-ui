import { useState } from "react";

export const CollapsibleList: React.FC<{ items: string[] | string }> = ({
  items,
}) => {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const isArray = Array.isArray(items);
  const shouldCollapse = isArray ? items.length > 4 : false;
  const visibleItems =
    isCollapsed && shouldCollapse && isArray ? items.slice(0, 4) : items;

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setIsCollapsed(!isCollapsed);
  };

  return isArray && items.length > 1 ? (
    <div className="font-semibold">
      <div className="grid grid-cols-2 gap-x-2 gap-y-1">
        {(visibleItems as string[]).map((item, index) => (
          <p className="truncate" key={index} title={item}>
            {item}
          </p>
        ))}
      </div>
      {shouldCollapse && (
        <button
          onClick={handleToggle}
          className="font-normal hover:underline mt-2 text-small"
        >
          {isCollapsed
            ? `Show More (+${items.length - visibleItems.length} hidden)`
            : "Show Less"}
        </button>
      )}
    </div>
  ) : (
    <span className="font-semibold ml-1">{isArray ? items[0] : items}</span>
  );
};

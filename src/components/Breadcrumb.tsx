import { ChevronRight } from "lucide-react";

import Button from "@/components/ui/ShadcnButton";

export interface BreadcrumbItem {
  id: string | number;
  name: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  rootItem?: BreadcrumbItem;
  className?: string;
}

export function Breadcrumb({
  items,
  rootItem,
  className = "",
}: BreadcrumbProps) {
  if (items.length === 0 && !rootItem) {
    return null;
  }

  return (
    <nav className={`flex items-center text-sm text-gray-900 ${className}`}>
      {rootItem && (
        <Button
          variant="link"
          size="sm"
          onClick={rootItem.onClick}
          disabled={!rootItem.onClick}
          className="h-auto p-1 font-normal hover:underline"
        >
          {rootItem.name}
        </Button>
      )}

      {items.map((item, index) => (
        <div key={item.id} className="flex items-center">
          {(rootItem || index > 0) && (
            <ChevronRight size={18} className="text-gray-900 mx-1" />
          )}
          <Button
            variant="link"
            size="sm"
            onClick={item.onClick}
            disabled={index === items.length - 1 || !item.onClick}
            className={`h-auto p-1 ${
              index === items.length - 1
                ? "font-medium cursor-default hover:bg-transparent"
                : "font-normal hover:underline"
            }`}
          >
            {item.name}
          </Button>
        </div>
      ))}
    </nav>
  );
}

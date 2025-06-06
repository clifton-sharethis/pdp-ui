import React, { useEffect } from "react";

import CenteredInfoMessage from "@/components/CenteredInforMessage";
import { Input } from "@/components/Input";
import { cn } from "@/lib/utils";

export interface SearchableContainerProps {
  className?: string;
  contentClassName?: string;
  inputClassName?: string;
  search?: string;
  searchPlaceholder?: string;
  onSearchChange?: (search: string) => void;
  renderContent?: (search: string) => React.ReactNode;
  noContentMessage?: string;
}

/**
 * A container component that renders an input field and dynamically renders content based on the search input.
 *
 * @param {Object} props - The component properties
 * @param {string} [props.className] - Optional CSS class for the container
 * @param {string} [props.contentClassName] - Optional CSS class for the content area
 * @param {string} [props.inputClassName] - Optional CSS class for the input field
 * @param {string} [props.search] - Controlled search value
 * @param {(search: string) => void} [props.onSearchChange] - Controlled callback when search value changes
 * @param {(search: string) => React.ReactNode} [props.renderContent] - Content renderer
 * @param {string} [props.searchPlaceholder="Search..."] - Placeholder text for the search input
 * @param {string} [props.notFoundMessage="No options found"] - Fallback message to display when no content is rendered
 * @returns {React.ReactElement} A searchable container component
 */
const SearchableContainer: React.FC<SearchableContainerProps> = ({
  className,
  contentClassName,
  inputClassName,
  search: initialValue,
  onSearchChange,
  renderContent,
  searchPlaceholder = "Search...",
  noContentMessage = "No options found",
}) => {
  const [search, setSearch] = React.useState(initialValue ?? "");
  useEffect(
    function refreshSearch() {
      setSearch(initialValue ?? "");
    },
    [initialValue]
  );

  function handleSaveChanges(newSearch: string) {
    setSearch(newSearch);
    onSearchChange?.(newSearch);
  }

  return (
    <div className={cn("flex flex-col gap-0", "h-full w-full", className)}>
      <Input
        className={cn(
          "rounded-none px-4 py-6",
          "border-0 border-b border-neutral-500  focus:shadow-none focus:border-neutral-500",
          inputClassName
        )}
        placeholder={searchPlaceholder}
        value={search}
        onChange={(e) => handleSaveChanges(e.target.value)}
      />
      <div className={cn("flex-1 min-h-0 flex", contentClassName)}>
        {renderContent?.(search) ?? (
          <CenteredInfoMessage>{noContentMessage}</CenteredInfoMessage>
        )}
      </div>
    </div>
  );
};

export default SearchableContainer;

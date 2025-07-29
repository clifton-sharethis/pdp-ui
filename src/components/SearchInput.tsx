import { Search, X } from "lucide-react";
import { forwardRef } from "react";
import { twMerge } from "tailwind-merge";

import { Input, InputProps } from "./Input";

interface SearchInputProps extends Omit<InputProps, "leftIcon" | "type"> {
  onClear?: () => void;
}

const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, placeholder = "Search...", onClear, value, ...props }, ref) => {
    const hasValue = value && String(value).length > 0;

    return (
      <div className="relative">
        <Input
          ref={ref}
          type="text"
          placeholder={placeholder}
          className={twMerge(hasValue && onClear ? "pr-10" : "", className)}
          value={value}
          leftIcon={<Search size={16} className="text-neutral-400" />}
          {...props}
        />
        {hasValue && onClear && (
          <X
            size={16}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-neutral-400 hover:text-neutral-600 cursor-pointer"
            onClick={onClear}
          />
        )}
      </div>
    );
  }
);

SearchInput.displayName = "SearchInput";

export { SearchInput };
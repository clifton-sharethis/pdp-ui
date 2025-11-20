import React from "react";
import ReactSelect from "react-select";

export interface Option {
  label?: string;
  value: string | number;
}

export interface MinimalSelectProps {
  className?: string;
  value?: Option | null;
  placeholder?: string;
  options?: Option[];
  onSelect?: (option: Option) => void;
  bordered?: boolean;
}

const MinimalSelect: React.FC<MinimalSelectProps> = ({
  value = null,
  options,
  onSelect,
  placeholder = "Add new...",
  className,
  bordered = false,
}) => {
  return (
    <ReactSelect
      options={options}
      value={value}
      onChange={(selectedOption) => {
        if (selectedOption) {
          onSelect?.(selectedOption as Option);
        }
      }}
      placeholder={placeholder}
      isSearchable
      isClearable
      menuPortalTarget={document.body}
      menuPosition="fixed"
      styles={{
        control: (base: unknown, state: { isFocused: boolean }) => ({
          ...(base as object),
          display: "flex",
          width: "100%",
          height: "1.75rem",
          borderRadius: "0.375rem",
          border: bordered ? "1px solid" : "none",
          borderColor: bordered ? (state.isFocused ? "#9445C8" : "#A4A4B8") : undefined,
          backgroundColor: bordered ? "white" : "transparent",
          padding: "0 0.5rem",
          fontSize: "0.875rem",
          color: "#20262A",
          boxShadow: state.isFocused ? "0 0 0 2px #F3E9F9" : "none",
          minHeight: "1.75rem",
          "&:hover": {
            border: bordered ? "1px solid" : "none",
            borderColor: bordered ? (state.isFocused ? "#9445C8" : "#A4A4B8") : undefined,
          },
        }),
        valueContainer: (base: unknown) => ({
          ...(base as object),
          padding: "0",
        }),
        input: (base: unknown) => ({
          ...(base as object),
          margin: "0",
        }),
        placeholder: (base: unknown) => ({
          ...(base as object),
          color: "#A4A4B8",
        }),
        indicatorSeparator: () => ({
          display: "none",
        }),
        dropdownIndicator: () => ({
          display: "none",
        }),
        clearIndicator: (base: unknown) => ({
          ...(base as object),
          padding: "0",
        }),
        menuPortal: (base: unknown) => ({
          ...(base as object),
          zIndex: 9999,
        }),
      }}
      className={className}
    />
  );
};

export default MinimalSelect;

import React from "react";
import ReactSelect from "react-select";

interface Option {
  label?: string;
  value: string;
}

interface MinimalSelectProps {
  className?: string;
  placeholder?: string;
  options?: Option[];
  onSelect: (option: Option) => void;
}

const MinimalSelect: React.FC<MinimalSelectProps> = ({
  options,
  onSelect,
  placeholder = "Add new...",
  className,
}) => {
  return (
    <ReactSelect
      options={options}
      value={null}
      onChange={(selectedOption) => {
        if (selectedOption) {
          onSelect(selectedOption as Option);
        }
      }}
      placeholder={placeholder}
      isSearchable
      isClearable
      styles={{
        control: (base: unknown) => ({
          ...(base as object),
          border: "none",
          boxShadow: "none",
          minHeight: "24px",
          backgroundColor: "transparent",
          "&:hover": {
            border: "none",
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
      }}
      className={className}
    />
  );
};

export default MinimalSelect;

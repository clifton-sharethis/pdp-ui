import classNames from "classnames";
import { ClipboardEvent, useEffect, useMemo, useRef } from "react";

import InputContainer, { InputContainerProps } from "./InputContainer";
import Select from "./Select";

type Value = string | number;

interface SelectOption {
  type: "select-option";
  label: string;
  value: Value;
  promptDecorator?: string;
  selected?: boolean;
}

interface SelectMultiFreeformProps extends InputContainerProps {
  reverseControls?: boolean;
  value?: Value[];
  options?: SelectOption[];
  freeform?: boolean;
  allValue?: Value;
  withContainer?: boolean;
  placeholder?: string;
  disabled?: boolean;
  notMulti?: boolean;
  chipsTransformer?: (value: Value) => Value;
  onValueChange: (value: Value[]) => void;
  formatCreateLabel?: (value: Value[]) => string;
  name?: string;
}

type Props = SelectMultiFreeformProps;

const SelectMultiFreeform: React.FC<Props> = ({
  className,
  reverseControls,
  placeholder,
  value = [],
  options = [],
  disabled,
  onValueChange,
  chipsTransformer = (value: Value) => value,
  freeform,
  notMulti,
  allValue,
  withContainer,
  formatCreateLabel = (value) => `Add value "${value}"`,
  name,
  ...props
}) => {
  const selectRef = useRef<any>(null);

  const filteredValue = useMemo(
    () => (value ? [value].flat().filter((f) => f) : []),
    [value]
  );

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const rawText = e.clipboardData?.getData("text/plain") || "";
      const pastedValues = rawText
        .split(/\r?\n|,/g)
        .filter((f) => f.trim())
        .map((value) => (chipsTransformer ? chipsTransformer(value) : value));
      onValueChange([...filteredValue, ...pastedValues]);
    };

    //@ts-ignore
    const inputRef = selectRef?.current?.inputRef;

    inputRef?.addEventListener("paste", handlePaste);
    return () => {
      inputRef?.removeEventListener("paste", handlePaste);
    };
  }, [chipsTransformer, filteredValue, onValueChange]);

  const selectedOptions = filteredValue?.map((option) => ({
    label: chipsTransformer(option),
    value: option,
  }));
  const transformedOptions = options?.map((option) => ({
    ...option,
    label: chipsTransformer(option.label),
  }));

  const isOptionAll = ({ value }: { value: Value }) =>
    `${value}`.toLowerCase() === `${allValue}`.toLowerCase();

  const SelectMulti = (
    <Select
      //@ts-ignore
      ref={selectRef}
      className={classNames("bg-transparent lg:w-[300px]", {
        [className || ""]: !withContainer,
      })}
      reverseControls={reverseControls}
      placeholder={
        freeform ? "Type or paste the values..." : "Select a set of values..."
      }
      value={selectedOptions}
      options={
        selectedOptions.length > 0
          ? selectedOptions.find(isOptionAll)
            ? transformedOptions.filter(isOptionAll)
            : transformedOptions.filter((option) => !isOptionAll(option))
          : transformedOptions
      }
      isSearchable
      isClearable
      isMulti={!notMulti}
      isDisabled={disabled}
      freeform={freeform}
      formatCreateLabel={formatCreateLabel}
      name={name}
      onChange={(values: any) => {
        onValueChange([values].flat().map((v: any) => v?.value));
        selectRef.current?.focus();
      }}
      {...props} //TODO: improve this (same props sent to Select and InputContainer)
    />
  );

  const WithContainer = (
    <InputContainer
      className={classNames(
        "flex flex-row gap-2 items-center flex-wrap w-full px-2 py-1",
        className
      )}
      onClick={() => {
        selectRef.current?.focus();
      }}
      {...props}
    >
      {SelectMulti}
    </InputContainer>
  );

  return withContainer ? WithContainer : SelectMulti;
};

export default SelectMultiFreeform;

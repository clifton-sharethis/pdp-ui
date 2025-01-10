import React, { useMemo } from "react";

import DynamicInput from "../../../../components/DynamicInput";
import InputContainer from "../../../../components/InputContainer";
import SelectMultiFreeform from "../../../../components/SelectMultiFreeform";
import { camelCaseToWords } from "../../../../lib/caseUtils";
import { uppercaseWordsFirstLetter } from "../../../../lib/valueFormatters";

export interface ArgumentsFormProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  schema?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value?: any;
  disabled?: boolean;
  hideUndefined?: boolean;
  emptyMessage?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  fieldWrapper?: (child: React.ReactNode, field: any) => React.ReactNode;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  onChange: (value: any) => void;
}

const ArgumentsForm: React.FC<ArgumentsFormProps> = ({
  schema = {},
  value = {},
  disabled,
  hideUndefined,
  emptyMessage = `No value defined yet`,
  fieldWrapper = (child) => child,
  onChange,
}) => {
  const fields = useMemo(
    () =>
      Object.keys(schema)
        .filter((key) =>
          hideUndefined ? [value[key]].flat().filter((f) => f).length > 0 : true
        )
        .map((key) => ({
          key,
          label: uppercaseWordsFirstLetter(camelCaseToWords(key)) + ":",
          value: [value[key]].filter((f) => f).flat(),
          schema: schema[key],
        })),
    [value, schema, hideUndefined]
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleEdit = (key: string, fieldValue: any) => {
    onChange({
      ...value,
      [key]: fieldValue,
    });
  };

  if (fields.length === 0) {
    return <div className="text-neutral-300">{emptyMessage}</div>;
  }

  return fields.map((field) => {
    const componentKey = `${field.key}:${field.value}`;
    const { component, options, allValue } = field.schema || {};
    const notMulti = component === "SELECT";
    const freeform = component === "FREEFORM_MULTI_SELECT";
    const fieldValue = value[field.key];

    if (component === "TEXT_INPUT") {
      return fieldWrapper(
        <InputContainer className="w-full py-0">
          <DynamicInput
            className="bg-transparent py-1.5"
            rows={2}
            value={fieldValue}
            onChange={(e) => handleEdit(field.key, e.target.value)}
          />
        </InputContainer>,
        field
      );
    }

    return fieldWrapper(
      <SelectMultiFreeform
        key={componentKey}
        freeform={freeform}
        options={options}
        value={fieldValue}
        onValueChange={(newValue) =>
          handleEdit(
            field.key,
            component === "SELECT" &&
              Array.isArray(newValue) &&
              newValue.length === 1
              ? newValue[0]
              : [newValue].flat().length > 0
                ? newValue
                : undefined
          )
        }
        disabled={disabled}
        allValue={allValue}
        notMulti={notMulti}
        withContainer
      />,
      field
    );
  });
};

export default ArgumentsForm;

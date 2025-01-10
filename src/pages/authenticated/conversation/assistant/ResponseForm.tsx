import React, { useMemo } from "react";

import { Value } from "../../../../lib/legacyTypes";
import useSchema from "../../../../hooks/useSchema";
import ArgumentsForm, { ArgumentsFormProps } from "./ArgumentsForm";

interface ResponseFormProps extends ArgumentsFormProps {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  response?: any;
}

const ResponseForm: React.FC<ResponseFormProps> = ({
  response = {},
  ...props
}) => {
  const schema = useSchema();
  const responseSchema = schema?.response;

  const enhancedSchema = useMemo(
    () => (responseSchema ? enhanceSchema(responseSchema) : {}),
    [responseSchema]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 mb-4">
        <input
          id="should_display_graph"
          type="checkbox"
          checked={response.should_display_graph}
          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          onChange={(e) => {
            props.onChange({
              ...response,
              should_display_graph: e.target.checked,
            });
          }}
        />
        <label
          htmlFor="should_display_graph"
          className="ms-2 text-sm font-medium text-gray-900"
        >
          Should display graph
        </label>
      </div>

      <ArgumentsForm schema={enhancedSchema} value={response} {...props} />
    </div>
  );
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MAPPINGS: any = {
  audience_countries: {
    component: "MULTI_SELECT",
    allValue: "Global",
  },
  audience_keywords: {
    component: "FREEFORM_MULTI_SELECT",
  },
  audience_suggested_keywords: {
    component: "FREEFORM_MULTI_SELECT",
  },
  graph_description: {
    component: "TEXT_INPUT",
  },
  graph_field: {
    component: "SELECT",
  },
  graph_metric: {
    component: "SELECT",
  },
  graph_title: {
    component: "TEXT_INPUT",
  },
  graph_type: {
    component: "SELECT",
  },
  response: {
    component: "TEXT_INPUT",
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function enhanceSchema(schema: any): Record<string, any> {
  return Object.keys(MAPPINGS).reduce(
    (obj, key) => ({
      ...obj,
      [key]: {
        ...MAPPINGS[key],
        options: schema?.[key]?.enum?.map((enumValue: Value) => ({
          label: enumValue,
          value: enumValue,
        })),
      },
    }),
    {}
  );
}

export default ResponseForm;

import { useEffect } from "react";

import useSchemaStore from "./useSchemaStore";

export default function useSchema() {
  const { schema, refresh: refreshSchema } = useSchemaStore();

  useEffect(() => {
    if (Object.keys(schema).length === 0) {
      refreshSchema();
    }
  }, [schema, refreshSchema]);

  return schema;
}

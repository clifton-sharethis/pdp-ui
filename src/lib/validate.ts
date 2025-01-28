import { ZodSchema } from "zod";

/**
 *  Validate an object against a schema
 *  @param schema - The schema to validate against
 *  @param object - The object to validate
 *  @returns The validated object or the original object if validation failed
 *  Careful when using that, since it will return the original object if validation fails, so any zod transformation won't work
 *  Also, you need to make sure the schema is matching the object type
 */
export const validate = async <T>(schema: ZodSchema, object: T) => {
  const result = schema.safeParse(object);

  if (!result.success) {
    console.error(result.error.errors);
  }

  return (result.success ? result.data : object) as T;
};

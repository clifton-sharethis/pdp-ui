import { ZodSchema } from "zod";

function createTypeGuard<T>(schema: ZodSchema<T>) {
  return (data: unknown, log?: boolean): data is T => {
    const result = schema.safeParse(data);

    if (log === true && !result.success) {
      console.log("Failed to parse data", {
        data,
      });
      console.warn(result);
    }

    return result.success;
  };
}

export default createTypeGuard;

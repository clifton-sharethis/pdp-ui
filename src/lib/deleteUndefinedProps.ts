// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function deleteUndefinedProps(obj: any) {
  Object.keys(obj).forEach((key) => {
    if (obj[key] === undefined) {
      delete obj[key];
    }
  });
  return obj;
}

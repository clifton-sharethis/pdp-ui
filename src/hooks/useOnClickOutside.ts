import { useEffect, RefObject, MouseEvent, useCallback } from "react";

const useOnClickOutside = (
  ref: RefObject<HTMLElement>,
  callback: (event: MouseEvent) => void
): void => {
  const handleClickOutside = useCallback(
    (event: MouseEvent): void => {
      const { current } = ref ?? {};
      if (!current) {
        return;
      }

      if (
        typeof current.contains === "function" &&
        !current.contains(event.target as Node)
      ) {
        callback(event);
      }
    },
    [ref, callback]
  );

  useEffect(() => {
    //@ts-ignore fix types
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      //@ts-ignore fix types
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [handleClickOutside]);
};

export default useOnClickOutside;

import classNames from "classnames";
import { useState, useEffect } from "react";

export function useSmoothReveal(enabled: boolean = false) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(true);
  }, []);

  return [
    enabled
      ? classNames("transition-opacity duration-1000 opacity-0", {
          "!opacity-100": show,
        })
      : "",
  ];
}

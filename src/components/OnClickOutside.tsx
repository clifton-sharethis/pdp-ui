import { HTMLAttributes, MouseEvent, useRef } from "react";

import useOnClickOutside from "../hooks/useOnClickOutside";

const OnClickOutside = ({
  children,
  onClickOutside,
  ...props
}: {
  children: React.ReactNode;
  onClickOutside: (event: MouseEvent) => void;
} & HTMLAttributes<HTMLDivElement>) => {
  const ref = useRef<null | any>(null);
  useOnClickOutside(ref, onClickOutside);

  return (
    <div ref={ref} {...props}>
      {children}
    </div>
  );
};

export default OnClickOutside;

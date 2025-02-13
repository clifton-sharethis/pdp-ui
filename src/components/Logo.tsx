import { HTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

const Logo = ({ className }: HTMLAttributes<HTMLImageElement>) => {
  return (
    <img
      width={213}
      height={60}
      className={twMerge("object-contain", className)}
      src="/logo.webp"
      alt="Logo"
      data-company-logo
    />
  );
};

export default Logo;

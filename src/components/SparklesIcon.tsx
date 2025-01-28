import { HTMLAttributes } from "react";

const SparklesIcon = (props: HTMLAttributes<SVGElement>) => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 29 23"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M11.5 0C9.91216 8.62502 8.62495 9.91216 0 11.5C8.62502 13.0878 9.91216 14.375 11.5 23C13.0878 14.375 14.375 13.0878 23 11.5C14.375 9.91216 13.0878 8.62502 11.5 0Z"
      fill="currentColor"
    />
    <path
      d="M25.5 12C25.0168 14.625 24.625 15.0168 22 15.5C24.625 15.9832 25.0168 16.375 25.5 19C25.9832 16.375 26.3751 15.9832 29 15.5C26.375 15.0168 25.9833 14.625 25.5 12Z"
      fill="currentColor"
    />
  </svg>
);

export default SparklesIcon;

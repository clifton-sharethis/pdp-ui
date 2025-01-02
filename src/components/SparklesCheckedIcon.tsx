import { HTMLAttributes } from "react";

const SparklesCheckedIcon = (props: HTMLAttributes<SVGElement>) => (
  <svg
    width="30"
    height="30"
    viewBox="0 0 31 30"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M11.5 7C9.91216 15.625 8.62495 16.9122 0 18.5C8.62502 20.0878 9.91216 21.375 11.5 30C13.0878 21.375 14.375 20.0878 23 18.5C14.375 16.9122 13.0878 15.625 11.5 7Z"
      fill="currentColor"
    />
    <path
      d="M25.5 19C25.0168 21.625 24.625 22.0168 22 22.5C24.625 22.9832 25.0168 23.375 25.5 26C25.9832 23.375 26.3751 22.9832 29 22.5C26.375 22.0168 25.9833 21.625 25.5 19Z"
      fill="currentColor"
    />
    <circle cx="22.5661" cy="7.56608" r="7.56608" fill="currentColor" />
    <line
      x1="19.5301"
      y1="7.46943"
      x2="22.0807"
      y2="10.0178"
      stroke="#F6F6FF"
      strokeWidth="1.5"
    />
    <line
      x1="21.4697"
      y1="10.4697"
      x2="26.4697"
      y2="5.46967"
      stroke="#F6F6FF"
      strokeWidth="1.5"
    />
  </svg>
);

export default SparklesCheckedIcon;

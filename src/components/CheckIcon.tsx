function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="40"
      height="40"
      viewBox="0 0 65 65"
      fill="none"
      className={className}
    >
      <rect width="65" height="65" rx="16" fill="currentColor" />
      <path
        d="M17 33.5L27.3333 44L48 23"
        stroke="#ffffff"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default CheckIcon;

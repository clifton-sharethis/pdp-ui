interface GoogleLoginButtonProps {
  onClick: () => void;
}

const GoogleLoginButton = ({ onClick }: GoogleLoginButtonProps) => {
  return (
    <button
      className="w-full flex gap-2 bg-white text-neutral-100 border border-neutral-300 hover:bg-neutral-600 rounded-full py-2 px-2 items-center text-small justify-center"
      onClick={onClick}
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          width="24"
          height="24"
          transform="translate(0 0.00390625)"
          fill="transparent"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M23.04 12.2663C23.04 11.4509 22.9668 10.6668 22.8309 9.91406H12V14.3625H18.1891C17.9225 15.8 17.1123 17.0179 15.8943 17.8334V20.7188H19.6109C21.7855 18.7168 23.04 15.7686 23.04 12.2663Z"
          fill="#4285F4"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M11.9995 23.5025C15.1045 23.5025 17.7077 22.4727 19.6104 20.7164L15.8938 17.8309C14.864 18.5209 13.5467 18.9286 11.9995 18.9286C9.00425 18.9286 6.46902 16.9057 5.5647 14.1875H1.72266V17.167C3.61493 20.9255 7.50402 23.5025 11.9995 23.5025Z"
          fill="#34A853"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M5.56523 14.1894C5.33523 13.4994 5.20455 12.7623 5.20455 12.0044C5.20455 11.2464 5.33523 10.5094 5.56523 9.81939V6.83984H1.72318C0.944318 8.39234 0.5 10.1487 0.5 12.0044C0.5 13.8601 0.944318 15.6164 1.72318 17.1689L5.56523 14.1894Z"
          fill="#FBBC05"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M11.9995 5.07777C13.6879 5.07777 15.2038 5.658 16.3956 6.79754L19.694 3.49913C17.7024 1.64345 15.0992 0.503906 11.9995 0.503906C7.50402 0.503906 3.61493 3.08095 1.72266 6.83936L5.5647 9.81891C6.46902 7.10072 9.00425 5.07777 11.9995 5.07777Z"
          fill="#EA4335"
        />
      </svg>
      Continue with Google
    </button>
  );
};

export default GoogleLoginButton;

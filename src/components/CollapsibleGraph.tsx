import { useEffect, useState } from "react";
import { twMerge } from "tailwind-merge";

const CollapsibleGraph = ({
  header,
  id,
  children,
}: {
  header: string;
  id: string;
  children: React.ReactNode;
}) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const storedState = localStorage.getItem(`@apa/collapsible-graph-${id}`);
    if (storedState) {
      setIsOpen(storedState === "false" ? false : true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    localStorage.setItem(
      `@apa/collapsible-graph-${id}`,
      !isOpen ? "true" : "false"
    );
  };

  return (
    <div>
      <h2
        onClick={handleToggle}
        className="text-h5 sm:text-h4 cursor-pointer flex items-center gap-2 select-none hover:bg-gray-100 p-1 rounded-md mb-2"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 22 25"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`transition-all transform ${isOpen ? "rotate-90" : ""}`}
        >
          <path
            d="M21.069 12.4998L0.879262 24.295L0.75919 0.912619L21.069 12.4998Z"
            fill="#590094"
          />
        </svg>

        {header}
      </h2>
      <div
        className={twMerge(
          "grid grid-rows-[0fr] transition-[grid-template-rows,opacity] opacity-0",
          isOpen && "grid-rows-[1fr] opacity-100"
        )}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </div>
  );
};

export default CollapsibleGraph;

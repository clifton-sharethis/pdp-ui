import { Info } from "lucide-react";
import React from "react";

interface CenteredInfoMessageProps {
  children: React.ReactNode;
}

const CenteredInfoMessage: React.FC<CenteredInfoMessageProps> = ({
  children,
}) => {
  return (
    <div className="flex flex-col items-center justify-center gap-2 text-gray-500 w-full h-full ">
      <Info size={30} />
      {children}
    </div>
  );
};

export default CenteredInfoMessage;

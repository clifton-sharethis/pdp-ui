import dayjs from "dayjs";
import { History } from "lucide-react";
import React from "react";

interface StyledDateFromNowProps {
  value: Date;
}

const StyledDateFromNow: React.FC<StyledDateFromNowProps> = ({ value }) => {
  const formatted = dayjs(value).fromNow();

  return (
    <div className="flex flex-row items-center gap-1">
      <History size={16} />
      {formatted}
    </div>
  );
};

export default StyledDateFromNow;

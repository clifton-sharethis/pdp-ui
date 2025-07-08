import React from "react";

import useAudienceSize from "@/hooks/useAudienceSize";

import UsersSize, { UsersSizeProps } from "./UsersSize";

const AudienceSize: React.FC<Omit<UsersSizeProps, "value">> = (props) => {
  const { size, isSizeError, isSizeLoading } = useAudienceSize();

  return (
    !isSizeError && (
      <UsersSize {...props} value={size?.value} loading={isSizeLoading} />
    )
  );
};

export default AudienceSize;

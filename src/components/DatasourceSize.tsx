import React from "react";

import useDatasourceSize from "@/hooks/useDatasourceSize";

import UsersSize, { UsersSizeProps } from "./UsersSize";

const DatasourceSize: React.FC<Omit<UsersSizeProps, "value">> = (props) => {
  const { size, isSizeError, isSizeLoading } = useDatasourceSize();

  return (
    !isSizeError && (
      <UsersSize {...props} value={size?.value} loading={isSizeLoading} />
    )
  );
};

export default DatasourceSize;

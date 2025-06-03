import React from "react";

import Card, { CardProps } from "@/components/Card";

export interface EditorCardProps extends CardProps {
  children: React.ReactNode;
}

const EditorCard: React.FC<EditorCardProps> = ({ children, ...props }) => {
  return <Card {...props}>{children}</Card>;
};

export default EditorCard;

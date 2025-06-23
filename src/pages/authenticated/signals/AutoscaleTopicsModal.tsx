import React from "react";

import Modal, { ModalProps } from "@/components/Modal";
import { Conversation } from "@/models/Conversation";

interface AutoscaleTopicsModalProps extends Omit<ModalProps, "children"> {
  conversation: Conversation;
  onApply: (topics: string[]) => void;
}

const AutoscaleTopicsModal: React.FC<AutoscaleTopicsModalProps> = ({
  ...props
}) => {
  return <Modal {...props}>Content</Modal>;
};

export default AutoscaleTopicsModal;

import Modal, { ModalProps } from "@/ui/Modal";
import UploadBox, { UploadBoxProps } from "./UploadBox";

type Parent = ModalProps & UploadBoxProps;

interface UploadModalProps extends Parent {}

const UploadModal: React.FC<UploadModalProps> = (props) => {
  return (
    <Modal className="text-neutral-200" title="Upload file" {...props}>
      <UploadBox {...props} />
    </Modal>
  );
};

export default UploadModal;

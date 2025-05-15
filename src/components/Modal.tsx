import { Dialog, Transition } from "@headlessui/react";
import { X } from "lucide-react";
import { twMerge } from "tailwind-merge";

import IconButton from "./IconButton";

export interface ModalProps {
  className?: string;
  wrapperClassName?: string;
  contentClassName?: string;
  children?: React.ReactNode;
  title?: string;
  description?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const Modal: React.FC<ModalProps> = ({
  children,
  title,
  description,
  open,
  wrapperClassName,
  contentClassName,
  onOpenChange = () => {},
}) => {
  return (
    <Transition appear show={open}>
      <Dialog
        open={open}
        onClose={() => onOpenChange(false)}
        className="fixed inset-0 z-50 overflow-y-auto w-full"
      >
        <div className="flex items-center justify-center min-h-screen w-full">
          <Transition.Child
            enter="ease-out duration-300 transition-all"
            enterFrom="opacity-0"
            enterTo="opacity-100 "
            leave="ease-in duration-200 transition-all"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <Dialog.Overlay className="fixed inset-0 bg-black bg-opacity-30" />
          </Transition.Child>

          <Transition.Child
            className={twMerge("w-full max-w-md", wrapperClassName)}
            enter="ease-out duration-300"
            enterFrom="opacity-0 scale-95"
            enterTo="opacity-100 scale-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100 scale-100"
            leaveTo="opacity-0 scale-95"
          >
            <Dialog.Panel className="w-full bg-white rounded-md shadow-lg transform transition-all max-h-[80vh] flex flex-col relative">
              <div className="p-4 border-b space-y-2">
                <Dialog.Title className="text-lg font-semibold">
                  {title}
                </Dialog.Title>
                <Dialog.Description className="text-sm text-neutral-300 !mt-0.5">
                  {description}
                </Dialog.Description>
              </div>
              <IconButton className="absolute top-4 right-4">
                <X size={20} onClick={() => onOpenChange(false)} />
              </IconButton>

              <Dialog.Panel
                className={twMerge(
                  "overflow-y-auto custom-scrollbar w-full max-w-5xl flex-1 p-4",
                  contentClassName
                )}
              >
                {children}
              </Dialog.Panel>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition>
  );
};

export default Modal;

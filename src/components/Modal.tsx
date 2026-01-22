import { Dialog, Transition } from "@headlessui/react";
import { X } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { twMerge } from "tailwind-merge";

import IconButton from "@/components/IconButton";
import Trigger from "@/components/Trigger";
import { cn } from "@/lib/utils";

export interface ModalProps {
  className?: string;
  wrapperClassName?: string;
  contentClassName?: string;
  children?: React.ReactNode;
  trigger?: React.ReactNode;
  title?: string;
  description?: React.ReactNode;
  titleAppend?: React.ReactNode;
  footer?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  autoFocus?: boolean;
  autoFocusIndex?: number;
}

/**
 * A modal component that can be controlled internally or externally
 *
 * @param {Object} props - The modal configuration properties
 * @param {React.ReactNode} [props.children] - The content to be rendered inside the modal
 * @param {React.ReactNode} [props.trigger] - Optional trigger element to open the modal
 * @param {string} [props.title] - The title displayed in the modal header
 * @param {React.ReactNode} [props.description] - Optional description in the modal header
 * @param {boolean} [props.open] - External control for modal's open state
 * @param {string} [props.wrapperClassName] - Additional CSS classes for the modal wrapper
 * @param {string} [props.contentClassName] - Additional CSS classes for the modal content
 * @param {(open: boolean) => void} [props.onOpenChange] - Callback function when modal open state changes
 */
const Modal: React.FC<ModalProps> = ({
  children,
  trigger,
  title,
  description,
  titleAppend,
  footer,
  open: externalOpen,
  wrapperClassName,
  contentClassName,
  onOpenChange = () => {},
  autoFocus = false,
  autoFocusIndex = 0,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (externalOpen !== undefined) {
      setInternalOpen(externalOpen);
    }
  }, [externalOpen]);

  useEffect(() => {
    if (internalOpen && autoFocus) {
      setTimeout(() => {
        if (contentRef.current) {
          const focusableElements = contentRef.current.querySelectorAll(
            "input, select, textarea"
          ) as NodeListOf<
            HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
          >;
          const targetElement = focusableElements[autoFocusIndex];
          if (targetElement) {
            targetElement.focus();
          }
        }
      }, 200);
    }
  }, [internalOpen, autoFocus, autoFocusIndex]);

  function handleChange(newOpen: boolean) {
    setInternalOpen(newOpen);
    onOpenChange(newOpen);
  }

  function handleTrigger(e: React.MouseEvent<HTMLDivElement>) {
    e.stopPropagation();
    handleChange(true);
  }

  return (
    <>
      {trigger && <Trigger onTrigger={handleTrigger}>{trigger}</Trigger>}
      <Transition appear show={internalOpen}>
        <Dialog
          open={internalOpen}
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
              className="w-screen h-full"
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel
                ref={contentRef}
                className={cn(
                  "w-full max-w-4xl h-screen sm:h-auto bg-white rounded-xl shadow-lg transform transition-all sm:mx-auto sm:my-32 sm:max-h-[calc(100vh-12rem)] flex flex-col relative",
                  wrapperClassName
                )}
              >
                {(title || description) && (
                  <div className="p-4 border-b space-y-2">
                    {title && (
                      <Dialog.Title className="text-lg font-semibold flex flex-row items-center">
                        {title}
                        {titleAppend}
                      </Dialog.Title>
                    )}
                    {description && (
                      <Dialog.Description className="text-sm text-neutral-300 !mt-0.5">
                        {description}
                      </Dialog.Description>
                    )}
                    <IconButton 
                      className="absolute top-2 right-3"
                      onClick={() => onOpenChange(false)}
                    >
                      <X size={20} />
                    </IconButton>
                  </div>
                )}

                <Dialog.Panel
                  className={twMerge(
                    "overflow-y-auto custom-scrollbar w-full max-w-5xl flex-1 p-4",
                    contentClassName
                  )}
                >
                  {children}
                </Dialog.Panel>

                {footer && (
                  <div className="p-4 border-t bg-gray-50 flex justify-end gap-2">
                    {footer}
                  </div>
                )}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </Dialog>
      </Transition>
    </>
  );
};

export default Modal;

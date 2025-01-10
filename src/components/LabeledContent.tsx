import classNames from "classnames";

import InputContainer, { InputContainerProps } from "./InputContainer";

export interface LabeledContentProps extends InputContainerProps {
  className?: string;
  children?: React.ReactNode;
  label?: React.ReactNode;
  disabled?: boolean;
}

const LabeledContent: React.FC<LabeledContentProps> = ({
  className,
  children,
  label,
  disabled,
  ...props
}) => {
  return (
    <InputContainer
      className={classNames(
        "flex flex-row gap-2 items-center text-p",
        { "!py-5": disabled },
        className
      )}
      {...props}
    >
      {label}
      {children}
    </InputContainer>
  );
};

export default LabeledContent;

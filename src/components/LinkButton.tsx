"use client";
import { ButtonPreset, getButtonClasses } from "./Button";
import { Link } from "react-router";

type LinkButtonProps = {
  preset?: ButtonPreset;
} & React.ComponentProps<typeof Link>;

const LinkButton = (props: LinkButtonProps) => {
  return (
    <Link
      {...props}
      className={getButtonClasses({
        disabled: false,
        selected: false,
        preset: props.preset ?? "royal",
        className: props.className,
      })}
    />
  );
};

export default LinkButton;

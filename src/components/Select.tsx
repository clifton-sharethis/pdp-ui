import { forwardRef } from "react";
import ReactSelect, { StylesConfig } from "react-select";
import CreatableSelect from "react-select/creatable";

export const createCustomStyles = (
  reverseControls: boolean,
  freeform: boolean,
  cursorPointer: boolean,
  menu?: { [x: string]: string }
): StylesConfig => ({
  container: (provided: any) => ({
    ...provided,
    borderRadius: "14px",
    width: "100%",
  }),
  control: (provided: any) => ({
    ...provided,
    border: "none",
    boxShadow: "none",
    paddingTop: 0,
    backgroundColor: "transparent",
    color: "#3D3C68", //TODO: dynamically get this value from the pallete
    "::placeholder": {
      color: "#999", // Specify the placeholder color here
    },
    cursor: cursorPointer && "pointer",
    ...(reverseControls ? { flexDirection: "row-reverse" } : {}),
  }),
  input: (provided: any) => ({
    ...provided,
    border: "none",
    boxShadow: "none",
    paddingTop: 0,
    // fontWeight: "bold",
    color: "#3D3C68", //TODO: dynamically get this value from the pallete
    minWidth: "100px",
  }),
  placeholder: (provided: any) => ({
    ...provided,
    color: "#A4A4B8", //TODO: dynamically get this value from the pallete
  }),
  multiValue: (provided: any) => ({
    ...provided,
    backgroundColor: "#EFEFF3",
    borderRadius: "5px",
    padding: 2,
  }),
  multiValueLabel: (provided: any) => ({
    ...provided,
    color: "#6B6A8D",
    fontWeight: 600,
    lineHeight: "1.2",
  }),
  multiValueRemove: (provided: any) => ({
    ...provided,
    color: "#6B6A8D !important",
    backgroundColor: "transparent !important",
  }),
  menuPortal: (provided: any) => ({
    ...provided,
    zIndex: 99999,
  }),
  menu: (provided: any) => ({
    ...provided,
    marginBottom: 20,
    ...(freeform
      ? {
          width: "content",
        }
      : {}),
    ...(menu || {}),
  }),
  indicatorsContainer: (provided: any) => ({
    ...provided,
    marginLeft: 10,
    ...(reverseControls ? { flexDirection: "row-reverse" } : {}),
  }),
  dropdownIndicator: (provided: any) => ({
    ...provided,
    ...(freeform ? { display: "none" } : {}),
  }),
  indicatorSeparator: (provided: any) => ({
    ...provided,
    ...(freeform ? { display: "none" } : {}),
  }),
  clearIndicator: (provided: any) => ({
    ...provided,
    ...(reverseControls ? { marginRight: -10 } : {}),
  }),
  option: (provided: any, state: any) => ({
    ...provided,
    backgroundColor: state.isFocused ? "#590094" : "white",
    color: state.isFocused ? "white" : "#3D3C68",
    fontWeight: state.isSelected ? "bold" : "normal",
  }),
});

//@ts-ignore TODO: typing
const Select = (
  {
    freeform = false,
    reverseControls = false,
    cursorPointer = false,
    menu = {},
    ...props
  },
  ref: any
) => {
  const Implementation = freeform ? CreatableSelect : ReactSelect;
  return (
    <Implementation
      ref={ref}
      styles={createCustomStyles(
        reverseControls,
        freeform,
        cursorPointer,
        menu
      )}
      menuPortalTarget={document.body}
      menuPlacement="auto"
      noOptionsMessage={freeform ? () => null : undefined}
      {...props}
      onKeyDown={(e) => {
        if (["Home", "End"].includes(e.key)) {
          e.preventDefault();

          //restore Home and End original functionality
          const inputRef = ref.current.inputRef;
          if (inputRef) {
            if (e.key === "Home") {
              inputRef.selectionStart = 0;
              inputRef.selectionEnd = 0;
            } else if (e.key === "End") {
              inputRef.selectionStart = inputRef.value.length;
              inputRef.selectionEnd = inputRef.value.length;
            }
          }
        }
        props.onKeyDown?.(e);
      }}
    />
  );
};

export default forwardRef(Select);

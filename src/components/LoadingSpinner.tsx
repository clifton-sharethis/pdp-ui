import classNames from "classnames";

const LoadingSpinner = ({ className }: { className?: string }) => {
  return (
    <div className={classNames("lds-ellipsis ", className)}>
      <div></div>
      <div></div>
      <div></div>
      <div></div>
    </div>
  );
};

export default LoadingSpinner;

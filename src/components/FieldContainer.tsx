import Card from "./Card";

export const FieldContainer: React.FC<
  {
    children: React.ReactNode;
    label: string;
  } & React.HTMLAttributes<HTMLDivElement>
> = ({ label, children, ...props }) => {
  return (
    <Card {...props}>
      <label className="w-full">
        <span className="block text-p mb-1">{label}:</span>
        {children}
      </label>
    </Card>
  );
};

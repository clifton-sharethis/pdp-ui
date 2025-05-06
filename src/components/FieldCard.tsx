import Card, { CardProps } from "@/components/Card";

export interface FieldCard extends CardProps {
  children: React.ReactNode;
  label: string;
  icon?: React.ReactNode;
}

const FieldCard: React.FC<FieldCard> = ({
  label,
  icon,
  children,
  ...props
}) => {
  return (
    <Card {...props}>
      <label className="w-full">
        <div className="flex items-center gap-1 mb-2">
          {icon && <span>{icon}</span>}
          <span className="block text-p font-medium">{label}</span>
        </div>
        {children}
      </label>
    </Card>
  );
};

export default FieldCard;

import Card, { CardProps } from "@/components/Card";

export interface FieldCard extends CardProps {
  children: React.ReactNode;
  label: string;
}

const FieldCard: React.FC<FieldCard> = ({ label, children, ...props }) => {
  return (
    <Card {...props}>
      <label className="w-full">
        <span className="block text-p mb-1 font-medium">{label}</span>
        {children}
      </label>
    </Card>
  );
};

export default FieldCard;

import dayjs from "dayjs";
import { Edit, Archive } from "lucide-react";
import React, { useState } from "react";

import { StatusBadge } from "@/components/StatusBadge";
import { conversationDeliveryStatusToIntent } from "@/lib/statusIntentMaps";
import Card from "@/components/Card";
import ConfirmDialog from "@/components/ConfirmDialog";
import CountryBadges from "@/components/CountryBadges";
import { uppercaseFirstLetter } from "@/lib/valueFormatters";
import { Delivery } from "@/models/Conversation";

interface DeliveryCardProps {
  delivery: Delivery;
  onEdit: () => void;
  onArchive: () => void;
  isArchiving?: boolean;
  children?: React.ReactNode;
}

const DeliveryCard: React.FC<DeliveryCardProps> = ({
  delivery,
  onEdit,
  onArchive,
  isArchiving = false,
  children,
}) => {
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const formatDate = (dateString: string) => {
    return dayjs(dateString).format("MMM D, YYYY h:mm A");
  };

  const getDestinationNames = (delivery: Delivery) => {
    return (
      delivery.destinations?.map((d) => d.name).join(", ") ||
      "Unknown Destination"
    );
  };

  const actions = [
    {
      id: "edit",
      icon: <Edit size={16} />,
      variant: "ghost" as const,
      onClick: onEdit,
    },
  ];

  if (delivery.status === "active") {
    actions.push({
      id: "archive",
      icon: <Archive size={16} />,
      variant: "ghost" as const,
      onClick: () => setShowArchiveConfirm(true),
    });
  }

  const handleArchiveConfirm = () => {
    onArchive();
    setShowArchiveConfirm(false);
  };

  return (
    <Card variant="outer" actions={actions} actionsFloating={true}>
      <div className="space-y-3">
        {delivery.countries && delivery.countries.length > 0 && (
          <div>
            <CountryBadges countries={delivery.countries} />
          </div>
        )}

        <div className="text-sm text-gray-600">
          <span className="font-medium">Destinations:</span>{" "}
          {getDestinationNames(delivery)}
        </div>

        <div className="text-sm text-gray-600">
          <span className="font-medium">Updated At:</span>{" "}
          {formatDate(delivery.updated_at || delivery.created_at)}
        </div>

        {delivery.datasphere_id && (
          <div className="text-sm text-gray-600">
            <span className="font-medium">Delivery ID:</span>{" "}
            {delivery.datasphere_id}
          </div>
        )}

        <div className="text-sm text-gray-600 flex items-center gap-2">
          <span className="font-medium">Status:</span>
          <StatusBadge intent={conversationDeliveryStatusToIntent(delivery.status)}>
            {uppercaseFirstLetter(delivery.status)}
          </StatusBadge>
        </div>

        {children && (
          <div className="border-t border-gray-200 pt-3 mt-3">{children}</div>
        )}
      </div>

      <ConfirmDialog
        open={showArchiveConfirm}
        title="Archive Delivery"
        description={`Are you sure you want to archive this delivery to "${getDestinationNames(delivery)}"?`}
        onSubmit={handleArchiveConfirm}
        onClose={() => setShowArchiveConfirm(false)}
        isLoading={isArchiving}
      />
    </Card>
  );
};

export default DeliveryCard;

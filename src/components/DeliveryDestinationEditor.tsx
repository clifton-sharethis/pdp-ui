import { Plus, Trash } from "lucide-react";
import React from "react";

import useOrganizationDestinations from "@/hooks/useOrganizationDestinations";
import { Destination } from "@/models/Destination";

import Card from "./Card";
import Select from "./Select";

interface DeliveryDestinationEditorProps {
  destinations: Partial<Destination>[];
  onDestinationsChange: (destinations: Partial<Destination>[]) => void;
  className?: string;
}

const DeliveryDestinationEditor: React.FC<DeliveryDestinationEditorProps> = ({
  destinations,
  onDestinationsChange,
  className,
}) => {
  const availableDestinationsQuery = useOrganizationDestinations();

  const handleAddDestination = () => {
    const newDestination: Partial<Destination> = {};
    onDestinationsChange([...destinations, newDestination]);
  };

  const handleDeleteDestination = (index: number) => {
    const updatedDestinations = destinations.filter((_, i) => i !== index);
    onDestinationsChange(updatedDestinations);
  };

  const handleUpdateDestination = (index: number, selected: { value: string; label: string } | null) => {
    if (selected) {
      const updatedDestinations = [...destinations];
      updatedDestinations[index] = {
        ...availableDestinationsQuery.find((d) => d.slug === selected.value),
      };
      onDestinationsChange(updatedDestinations);
    }
  };

  return (
    <div className={className}>
      <Card
        variant="outer"
        label="Destinations"
        actions={[
          {
            id: "add",
            icon: <Plus size={16} />,
            label: "Add Destinations",
            onClick: handleAddDestination,
          },
        ]}
      >
        {destinations.length === 0 ? (
          <div className="text-sm text-gray-500 italic py-4">
            No destinations added yet
          </div>
        ) : (
          <div className="space-y-4">
            {destinations.map((destination, index) => (
              <Card
                key={index}
                variant="inner"
                label={destination.name || "New Destination"}
                actions={[
                  {
                    id: "delete",
                    icon: <Trash size={16} />,
                    label: "Delete",
                    onClick: () => handleDeleteDestination(index),
                  },
                ]}
              >
                <Select
                  className="border border-neutral-300 !rounded-md text-sm"
                  placeholder="Select Destination"
                  value={
                    destination.slug
                      ? {
                          value: destination.slug,
                          label: destination.name,
                        }
                      : null
                  }
                  options={availableDestinationsQuery
                    .filter(
                      (dest) =>
                        !destinations.some(
                          (d, i) => i !== index && d.slug === dest.slug
                        )
                    )
                    .map((dest) => ({
                      value: dest.slug,
                      label: dest.name,
                    }))}
                  onChange={(selected: { value: string; label: string } | null) =>
                    handleUpdateDestination(index, selected)
                  }
                />
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default DeliveryDestinationEditor;
import { Plus, Trash } from "lucide-react";
import React from "react";

import useOrganizationDestinations from "@/hooks/useOrganizationDestinations";
import { Destination } from "@/models/Destination";

import Card from "./Card";
import ErrorMessage from "./ErrorMessage";
import { Input } from "./Input";
import Select from "./Select";

interface DestinationWithFields extends Partial<Destination> {
  fields?: Record<string, string>;
}

interface DeliveryDestinationEditorProps {
  destinations: DestinationWithFields[];
  onDestinationsChange: (destinations: DestinationWithFields[]) => void;
  className?: string;
  errors?: Record<string, string>;
}

const DeliveryDestinationEditor: React.FC<DeliveryDestinationEditorProps> = ({
  destinations,
  onDestinationsChange,
  className,
  errors = {},
}) => {
  const availableDestinationsQuery = useOrganizationDestinations();

  const handleAddDestination = () => {
    const newDestination: DestinationWithFields = { fields: {} };
    onDestinationsChange([...destinations, newDestination]);
  };

  const handleDeleteDestination = (index: number) => {
    const updatedDestinations = destinations.filter((_, i) => i !== index);
    onDestinationsChange(updatedDestinations);
  };

  const handleUpdateDestination = (
    index: number,
    selected: { value: string; label: string } | null
  ) => {
    if (selected) {
      const selectedDestination = availableDestinationsQuery.find(
        (d) => d.slug === selected.value
      );
      const updatedDestinations = [...destinations];

      const fields: Record<string, string> = {};
      if (selectedDestination?.apaInputFields) {
        selectedDestination.apaInputFields.forEach((field) => {
          fields[field.field] =
            updatedDestinations[index]?.fields?.[field.field] || "";
        });
      }

      updatedDestinations[index] = {
        ...selectedDestination,
        fields,
      };
      onDestinationsChange(updatedDestinations);
    }
  };

  const handleFieldChange = (
    destinationIndex: number,
    fieldName: string,
    value: string
  ) => {
    const updatedDestinations = [...destinations];
    if (!updatedDestinations[destinationIndex].fields) {
      updatedDestinations[destinationIndex].fields = {};
    }
    updatedDestinations[destinationIndex].fields![fieldName] = value;
    onDestinationsChange(updatedDestinations);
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
                <div className="space-y-4">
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
                    onChange={(
                      selected: { value: string; label: string } | null
                    ) => handleUpdateDestination(index, selected)}
                  />

                  {destination.apaInputFields &&
                    destination.apaInputFields.length > 0 && (
                      <Card variant="outer">
                        {destination.apaInputFields.map((field) => {
                          const fieldKey = `${destination.slug}_${field.field}`;
                          return (
                            <div key={field.field} className="space-y-2">
                              <label className="text-sm text-gray-600">
                                {field.name}
                              </label>
                              <Input
                                type={
                                  field.type === "number" ? "number" : "text"
                                }
                                value={destination.fields?.[field.field] || ""}
                                onChange={(e) =>
                                  handleFieldChange(
                                    index,
                                    field.field,
                                    e.target.value
                                  )
                                }
                                placeholder={`Enter ${field.name}...`}
                                className="text-sm"
                              />
                              {errors[fieldKey] && (
                                <ErrorMessage className="text-xs">
                                  {errors[fieldKey]}
                                </ErrorMessage>
                              )}
                            </div>
                          );
                        })}
                      </Card>
                    )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

export default DeliveryDestinationEditor;

import React, { useState, useEffect } from "react";

import DeliveryDestinationEditor from "@/components/DeliveryDestinationEditor";
import Select from "@/components/Select";
import Button from "@/components/ui/ShadcnButton";
import countryNames from "@/lib/ISO3166-1.alpha2.json";
import * as constants from "@/models/Audience/constants";
import { Delivery } from "@/models/Conversation";
import { Destination } from "@/models/Destination";
import { SelectedDestination } from "@/models/Taxonomy";

interface DeliveryEditPanelProps {
  delivery: Delivery;
  onSave: (updatedDelivery: Partial<Delivery>) => void;
  onCancel: () => void;
  isLoading?: boolean;
  hideBulkReplaceCountries?: boolean;
}

const DeliveryEditPanel: React.FC<DeliveryEditPanelProps> = ({
  delivery,
  onSave,
  onCancel,
  isLoading = false,
  hideBulkReplaceCountries = false,
}) => {
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<Partial<Destination>[]>([]);

  useEffect(() => {
    setSelectedCountries(delivery.countries || []);
    setDestinations(delivery.destinations || []);
  }, [delivery]);

  const countryOptions = constants.countries.map((country) => ({
    value: country,
    label:
      country === "Global"
        ? country
        : (countryNames as Record<string, string>)[country] || country,
  }));

  const handleSave = () => {
    const filteredDestinations: SelectedDestination[] = destinations
      .filter((d): d is Required<Pick<Destination, '_id' | 'name' | 'slug'>> => 
        Boolean(d._id && d.name && d.slug)
      )
      .map(d => ({
        _id: d._id!,
        name: d.name!,
        slug: d.slug!
      }));

    const updatedDelivery: Partial<Delivery> = {
      destinations: filteredDestinations,
      ...(selectedCountries.length > 0 && { countries: selectedCountries }),
    };
    onSave(updatedDelivery);
  };

  const canSave = destinations.length > 0 && destinations.some((d) => d.slug);

  return (
    <div className="space-y-4 p-4 bg-gray-50 rounded-md">
      {!hideBulkReplaceCountries && (
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-900">
            Bulk Replace Countries
          </label>
          <Select
            className="border border-neutral-300 !rounded-md text-sm"
            isMulti={true}
            placeholder="Select countries..."
            value={selectedCountries.map((country) => ({
              value: country,
              label:
                country === "Global"
                  ? country
                  : (countryNames as Record<string, string>)[country] ||
                    country,
            }))}
            options={countryOptions}
            onChange={(selected: { value: string; label: string }[] | null) => {
              setSelectedCountries(
                selected ? selected.map((s) => s.value) : []
              );
            }}
          />
        </div>
      )}

      <DeliveryDestinationEditor
        destinations={destinations}
        onDestinationsChange={setDestinations}
      />

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="ghost" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          disabled={!canSave || isLoading}
          loading={isLoading}
        >
          Submit
        </Button>
      </div>
    </div>
  );
};

export default DeliveryEditPanel;

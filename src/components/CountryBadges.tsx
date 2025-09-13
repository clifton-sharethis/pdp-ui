import React, { useState } from "react";

import countryNames from "@/lib/ISO3166-1.alpha2.json";

import { Badge } from "./Badge";
import Button from "./ui/ShadcnButton";

interface CountryBadgesProps {
  countries: string[];
  maxVisible?: number;
  className?: string;
}

const CountryBadges: React.FC<CountryBadgesProps> = ({
  countries,
  maxVisible = 5,
  className,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!countries || countries.length === 0) {
    return null;
  }

  const getCountryLabel = (country: string) => {
    return country === "Global"
      ? country
      : (countryNames as Record<string, string>)[country] || country;
  };

  const visibleCountries = isExpanded
    ? countries
    : countries.slice(0, maxVisible);
  const hasMore = countries.length > maxVisible;

  return (
    <div className={`flex flex-wrap gap-1 ${className || ""}`}>
      {visibleCountries.map((country, index) => (
        <Badge
          key={index}
          variant="default"
          className="rounded-md h-8 bg-slate-300 text-royal-50"
        >
          {getCountryLabel(country)}
        </Badge>
      ))}

      {hasMore && (
        <Button
          variant="link"
          size="sm"
          className="text-xs mt-1 text-blue-900"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded
            ? "Show less"
            : `Show more (${countries.length - maxVisible} more)`}
        </Button>
      )}
    </div>
  );
};

export default CountryBadges;

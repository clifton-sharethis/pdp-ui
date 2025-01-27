import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { API } from "@/lib/services/api";
import { Organization } from "@/models/Organization";
import { useUserStore } from "@/stores/use-user-store";

// Create a global event emitter for logo updates
export const logoEvents = new EventTarget();
export const LOGO_UPDATED = "logo_updated";

function useCurrentOrganization() {
  const { _id: userId, currentOrganization } = useUserStore();
  const [logoVersion, setLogoVersion] = useState(0);

  // Listen for logo update events
  useEffect(() => {
    const handleLogoUpdate = () => {
      setLogoVersion((v) => v + 1);
    };

    logoEvents.addEventListener(LOGO_UPDATED, handleLogoUpdate);
    return () => {
      logoEvents.removeEventListener(LOGO_UPDATED, handleLogoUpdate);
    };
  }, []);

  const query = useQuery({
    queryKey: ["organizations", "current", userId, currentOrganization?._id],
    queryFn: API.getOrganizations,
    enabled: !!userId && !!currentOrganization?._id,
    structuralSharing: false,
    select: (
      data
    ): {
      organization?: Organization;
      logo: string;
      refetchLogo: () => void;
    } => {
      const org = data.items?.find(
        (org) => org._id === currentOrganization?._id
      );

      const logoUrl = org?.logo || "/predactiv-square-logo.webp";
      // Only add version to force reload for non-default logos
      const logo = org?.logo
        ? `${logoUrl}?v=${logoVersion}`
        : `${logoUrl}?t=${Date.now()}`;

      return {
        organization: org,
        logo,
        refetchLogo: () => {
          logoEvents.dispatchEvent(new Event(LOGO_UPDATED));
        },
      };
    },
  });

  return query;
}

export default useCurrentOrganization;

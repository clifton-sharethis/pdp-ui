import { Navigate, Outlet } from "react-router";

import useOrganizationFeatureFlags from "@/hooks/useOrganizationFeatureFlags";

interface BlockWhenFlagProps {
  /** Org feature flag that, when set, blocks access to the nested routes. */
  flag: string;
  /** Where to redirect when the routes are blocked. */
  redirectTo?: string;
}

/**
 * Route guard for controlled rollouts. When the given org feature flag is set,
 * the nested routes are inaccessible and the user is redirected away — the
 * route-level counterpart to hiding the corresponding sidebar items.
 *
 * Rendered under AuthenticatedLayout, which already waits for the organizations
 * query (the source of feature flags) to load, so the flag is resolved before
 * this guard runs — no flash of the blocked page.
 */
export function BlockWhenFlag({ flag, redirectTo = "/home" }: BlockWhenFlagProps) {
  const featureFlags = useOrganizationFeatureFlags();

  if (featureFlags[flag] === true) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export default BlockWhenFlag;

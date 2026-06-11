import { useMutation } from "@tanstack/react-query";

import { API } from "@/lib/services/api";

/**
 * Fire-and-forget analytics tracking for UI events (e.g. page views).
 *
 * Failures are intentionally swallowed: tracking must never surface an error to
 * the user or block rendering. The org/user are resolved from the auth token on
 * the server, so callers only pass the event name and optional context.
 */
export const useTrackPageView = () => {
  const { mutate } = useMutation({
    mutationFn: (payload: { eventName: string; conversationId?: string }) =>
      API.trackEvent(payload),
    onError: (error) => {
      // Background tracking — log only, never toast.
      console.error("Failed to record analytics event", error);
    },
  });

  return mutate;
};

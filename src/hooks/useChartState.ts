import { useEffect, useState } from "react";

export function useChartState(chartId: string) {
  const [isEditMode, setIsEditMode] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(function loadStateFromLocalStorage() {
    const editMode = localStorage.getItem(`@apa/chart-${chartId}-editMode`);
    const favorited = localStorage.getItem(`@apa/chart-${chartId}-favorited`);
    const hidden = localStorage.getItem(`@apa/chart-${chartId}-hidden`);

    if (editMode !== null) setIsEditMode(editMode === "true");
    if (favorited !== null) setIsFavorited(favorited === "true");
    if (hidden !== null) setIsHidden(hidden === "true");
  }, [chartId]);

  // Listen for chart state changes from other components
  useEffect(
    function listenForStateChanges() {
      const handleStateChange = (event: Event) => {
        const customEvent = event as CustomEvent<{
          chartId: string;
          property: string;
        }>;
        if (customEvent.detail.chartId === chartId) {
          const { property } = customEvent.detail;

          if (property === "editMode") {
            const value = localStorage.getItem(
              `@apa/chart-${chartId}-editMode`
            );
            if (value !== null) setIsEditMode(value === "true");
          } else if (property === "favorited") {
            const value = localStorage.getItem(
              `@apa/chart-${chartId}-favorited`
            );
            if (value !== null) setIsFavorited(value === "true");
          } else if (property === "hidden") {
            const value = localStorage.getItem(`@apa/chart-${chartId}-hidden`);
            if (value !== null) setIsHidden(value === "true");
          }
        }
      };

      window.addEventListener(CHART_STATE_CHANGE_EVENT, handleStateChange);
      return () => {
        window.removeEventListener(CHART_STATE_CHANGE_EVENT, handleStateChange);
      };
    },
    [chartId]
  );

  const toggleEditMode = () => {
    const newValue = !isEditMode;
    setIsEditMode(newValue);
    localStorage.setItem(`@apa/chart-${chartId}-editMode`, String(newValue));
    dispatchChartStateChange(chartId, "editMode");
  };

  const toggleFavorite = () => {
    const newValue = !isFavorited;
    setIsFavorited(newValue);
    localStorage.setItem(`@apa/chart-${chartId}-favorited`, String(newValue));
    dispatchChartStateChange(chartId, "favorited");
  };

  const remove = () => {
    setIsHidden(true);
    localStorage.setItem(`@apa/chart-${chartId}-hidden`, "true");
    dispatchChartStateChange(chartId, "hidden");
  };

  const restore = () => {
    setIsHidden(false);
    localStorage.setItem(`@apa/chart-${chartId}-hidden`, "false");
    dispatchChartStateChange(chartId, "hidden");
  };

  return {
    isEditMode,
    isFavorited,
    isHidden,
    toggleEditMode,
    toggleFavorite,
    remove,
    restore,
  };
}

const CHART_STATE_CHANGE_EVENT = "chartStateChange";

function dispatchChartStateChange(chartId: string, property: string) {
  window.dispatchEvent(
    new CustomEvent(CHART_STATE_CHANGE_EVENT, {
      detail: { chartId, property },
    })
  );
}
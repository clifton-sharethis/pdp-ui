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

  const toggleEditMode = () => {
    const newValue = !isEditMode;
    setIsEditMode(newValue);
    localStorage.setItem(`@apa/chart-${chartId}-editMode`, String(newValue));
  };

  const toggleFavorite = () => {
    const newValue = !isFavorited;
    setIsFavorited(newValue);
    localStorage.setItem(`@apa/chart-${chartId}-favorited`, String(newValue));
  };

  const remove = () => {
    setIsHidden(true);
    localStorage.setItem(`@apa/chart-${chartId}-hidden`, "true");
  };

  const restore = () => {
    setIsHidden(false);
    localStorage.setItem(`@apa/chart-${chartId}-hidden`, "false");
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

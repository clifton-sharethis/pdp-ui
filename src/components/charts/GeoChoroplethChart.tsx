import classNames from "classnames";
import { scaleQuantile } from "d3-scale";
import React, {
  Fragment,
  MouseEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ComposableMap,
  ComposableMapProps,
  Geographies,
  Geography,
} from "react-simple-maps";
import { Tooltip as ReactTooltip } from "react-tooltip";

import { GRAPH_TYPES } from "@/lib/pptx-export/types";

interface GeoChartProps extends ComposableMapProps {
  className?: string;
  scoreKey: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  viewport?: string;
}

const colors = [
  "#C0B4E1",
  "#B4A5DC",
  "#9C88D0",
  "#846BC4",
  "#6B4DB9",
  "#593F9F",
  "#493382",
  "#382864",
];

const GeoChoroplethChart: React.FC<GeoChartProps> = ({
  className,
  scoreKey,
  data = [],
  viewport,
  ...props
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [hoverGeoIsoA2, setHoverGeoIsoA2] = useState<string>();
  const [geoData, setGeoData] = useState({});

  const domain = useMemo(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    () => data.map((geo: any) => geo[scoreKey] as number),
    [data, scoreKey]
  );

  const colorScale = useMemo(
    () => scaleQuantile<string>().domain(domain).range(colors),
    [domain]
  );

  useEffect(() => {
    async function fetchGeoData() {
      const file = "/geo/world-110m.json";
      const response = await fetch(file);
      if (response.ok) {
        const json = await response.json();
        setGeoData(json);
      }
    }

    fetchGeoData();
  }, []);

  useEffect(() => {
    if (viewport) {
      containerRef.current
        ?.querySelector("svg")
        ?.setAttribute("viewBox", viewport);
    }
  }, [viewport]);

  const getGeographyStrokeWidth = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (_: any, hovered: boolean) => {
      return hovered ? 1 : 0.5;
    },
    []
  );

  const getGeographyFill = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (geoData: any) => {
      return geoData ? colorScale(geoData[scoreKey]) : "lightgray";
    },
    [colorScale, scoreKey]
  );

  const getGeographyStyle = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (data: any, hovered: boolean) => {
      const fill = getGeographyFill(data);
      return {
        stroke: "#Fefefe",
        strokeWidth: getGeographyStrokeWidth(data, hovered),
        fill: fill,
        //removes black rectangle around the geo shape
        style: {
          default: { outline: "none" },
          hover: { outline: "none" },
          pressed: { outline: "none" },
        },
      };
    },
    [getGeographyStrokeWidth, getGeographyFill]
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleMouseEnterGeography = (_: MouseEvent, geo: any) => {
    setHoverGeoIsoA2(geo.properties.ISO_A2);
  };

  const handleMouseLeaveGeography = () => {
    setHoverGeoIsoA2(undefined);
  };

  return (
    <div
      ref={containerRef}
      className={classNames("geo-choropleth-chart h-fit", className)}
      data-graph-type={GRAPH_TYPES.GEO}
      data-geo-map
    >
      <ReactTooltip id="geo-choropleth-chart-tooltip"></ReactTooltip>
      <ComposableMap {...props}>
        {data.length > 0 && Object.keys(geoData).length !== 0 && (
          <Geographies geography={geoData}>
            {({ geographies }) => {
              return geographies
                .sort((geo) =>
                  geo.properties.ISO_A2 === hoverGeoIsoA2 ? 1 : -1
                )
                .map((geo) => {
                  const isoA2 = geo.properties.ISO_A2;
                  const curr = data.find((s) => s.id === isoA2);
                  const hovered = hoverGeoIsoA2 === isoA2;

                  const geoStyle = getGeographyStyle(curr, hovered);

                  return (
                    <Fragment key={geo.rsmKey}>
                      <Geography
                        geography={geo}
                        {...geoStyle}
                        onMouseEnter={(e) => handleMouseEnterGeography(e, geo)}
                        onMouseLeave={handleMouseLeaveGeography}
                        data-tooltip-id="geo-choropleth-chart-tooltip"
                        data-tooltip-content={geo.properties.NAME}
                      />
                    </Fragment>
                  );
                });
            }}
          </Geographies>
        )}
      </ComposableMap>
    </div>
  );
};

export default GeoChoroplethChart;

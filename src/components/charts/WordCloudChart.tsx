import { scaleLog } from "@visx/scale";
import { Text } from "@visx/text";
import Wordcloud from "@visx/wordcloud/lib/Wordcloud";
import React, { useMemo } from "react";

import { GRAPH_TYPES } from "../../lib/pptx-export/types";

interface CustomWordcloudProps {
  width: number;
  height: number;
  data: {
    text: string;
    value: number;
  }[];
}

const colors: string[] = [
  "#493382",
  "#593F9F",
  "#6B4DB9",
  "#846BC4",
  "#9C88D0",
  "#B4A5DC",
  "#C0B4E1",
];

const WordCloudChart: React.FC<CustomWordcloudProps> = ({
  width,
  height,
  data,
}) => {
  const fontScale = useMemo(
    () =>
      scaleLog({
        domain: [
          Math.min(...data.map((w) => w.value)),
          Math.max(...data.map((w) => w.value)),
        ],
        range: [10, 100],
      }),
    [data]
  );

  const fontSizeSetter = (datum: { text: string; value: number }) =>
    fontScale(datum.value);

  return (
    <Wordcloud
      words={data}
      width={width}
      height={height}
      fontSize={fontSizeSetter}
      font="Poppins"
      fontWeight="bold"
      padding={5}
      spiral="rectangular"
      rotate={0}
      random={() => 0.5}
      data-graph-type={GRAPH_TYPES.WORD_CLOUD}
    >
      {(cloudWords) =>
        cloudWords.map((w, i) => (
          <Text
            key={w.text}
            fill={colors[i % colors.length]}
            textAnchor={"middle"}
            transform={`translate(${w.x}, ${w.y})`}
            fontSize={w.size}
            fontWeight="bold"
            fontFamily={w.font}
          >
            {w.text}
          </Text>
        ))
      }
    </Wordcloud>
  );
};

export default WordCloudChart;

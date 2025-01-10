import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { API } from "@/lib/services/api";

import WordCloudChart from "./charts/WordCloudChart";

const CategoryWorldCloud = ({
  category,
  width,
  height,
}: {
  category: string;
  width: number;
  height: number;
}) => {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["wordcloud", category],
    queryFn: () => API.getCategoryConcepts(category),
    select: (data) =>
      data.map(({ name, size }) => ({ text: name, value: size })),
  });

  if (isLoading) {
    return (
      <div
        className="w-full h-full grid place-items-center"
        style={{
          width: width,
          height: height,
        }}
      >
        <Loader2 className="animate-spin text-royal" />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="w-full h-full grid place-items-center"
        style={{
          width: width,
          height: height,
        }}
      >
        <p>Failed to load wordcloud</p>
      </div>
    );
  }

  return <WordCloudChart width={width} height={height} data={data!} />;
};

export default CategoryWorldCloud;

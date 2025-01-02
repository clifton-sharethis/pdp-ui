import { API } from "@/lib/services/api";
import LoadingSpinner from "./LoadingSpinner";
import WordCloudChart from "./charts/WordCloudChart";
import { useQuery } from "@tanstack/react-query";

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
        <LoadingSpinner />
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

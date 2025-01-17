import { useEffect, useState } from "react";
import { useParams } from "react-router";

type MDXModule = {
  default: React.ComponentType;
};

export default function Article() {
  const [content, setContent] = useState<React.ComponentType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const params = useParams();
  const helproute = params["*"] || "";

  useEffect(() => {
    async function loadContent() {
      try {
        // Using Vite's glob import to get all MD/MDX files
        const mdxFiles = import.meta.glob<MDXModule>("/help/**/*.mdx");
        const mdFiles = import.meta.glob<MDXModule>("/help/**/*.md");
        const allFiles = { ...mdxFiles, ...mdFiles };

        // Find the matching file
        const filePath = Object.keys(allFiles).find(
          (path) =>
            path.endsWith(`/${helproute}.mdx`) ||
            path.endsWith(`/${helproute}.md`)
        );

        if (!filePath) {
          throw new Error(`No matching file found for ${helproute}`);
        }

        const module = await allFiles[filePath]();
        setContent(() => module.default);
        setError(null);
      } catch (error) {
        console.error("Failed to load help content:", error);
        setError(`Content not found: ${helproute}`);
        setContent(null);
      }
    }

    if (helproute) {
      loadContent();
    }
  }, [helproute]);

  if (error) {
    return <div className="text-red-500">{error}</div>;
  }

  if (!content) {
    return <div>Loading...</div>;
  }

  const ContentComponent = content;
  return <ContentComponent />;
}

import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams } from "react-router";

type MDXModule = {
  default: React.ComponentType<object>;
};

export default function Article() {
  const [content, setContent] = useState<MDXModule | null>(null);
  const [error, setError] = useState<string | null>(null);
  const params = useParams();
  const helproute = params["*"] || "";

  // Convert route to title
  const pageTitle =
    helproute
      .split("/")
      .pop()
      ?.replace(/-/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase()) || "Help Article";

  useEffect(() => {
    async function loadContent() {
      try {
        // Using Vite's glob import to get all MD/MDX files
        const mdxFiles = import.meta.glob<MDXModule>("/pdp-ui-help-submodule/help/**/*.mdx");
        const mdFiles = import.meta.glob<MDXModule>("/pdp-ui-help-submodule/help/**/*.md");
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
        setContent(module);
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

  return (
    <>
      <Helmet>
        <title>Predactiv Data Platform - {pageTitle}</title>
        <meta
          name="description"
          content={`Learn about ${pageTitle} in Predactiv Data Platform's documentation.`}
        />
      </Helmet>
      {error ? (
        <div className="text-red-500">{error}</div>
      ) : !content ? (
        <div>Loading...</div>
      ) : (
        <content.default />
      )}
    </>
  );
}

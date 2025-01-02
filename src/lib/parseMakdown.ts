import { remark } from "remark";
import html from "remark-html";

export default async function parseMarkdown(text: string | string[]) {
  return (
    await Promise.all(
      [text]
        .flat()
        .map(async (paragraph) => await remark().use(html).process(paragraph))
    )
  )
    .join("")
    .trim();
}

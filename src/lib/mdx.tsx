import "server-only";
import { compileMDX } from "next-mdx-remote/rsc";
import rehypePrettyCode from "rehype-pretty-code";
import remarkGfm from "remark-gfm";
import { Callout, Compare } from "@/components/mdx/blocks";
import FindingBuilder from "@/components/mdx/FindingBuilder";
import SeverityMatrix from "@/components/mdx/SeverityMatrix";

/** Components lesson authors may use in lesson.mdx. JavaScript expressions are blocked (blockJS). */
const components = { Callout, Compare, SeverityMatrix, FindingBuilder };

export async function renderLesson(source: string) {
  const { content } = await compileMDX({
    source,
    components,
    options: {
      blockJS: true,
      blockDangerousJS: true,
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [[rehypePrettyCode, { theme: "github-dark-dimmed", keepBackground: false, defaultLang: "plaintext" }]],
      },
    },
  });
  return content;
}

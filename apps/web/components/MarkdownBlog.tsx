import { marked } from "marked";

export default function MarkdownBlog({ contenido }: { contenido: string }) {
  const html = marked.parse(contenido, { async: false }) as string;
  return <div className="blog-content mt-6" dangerouslySetInnerHTML={{ __html: html }} />;
}

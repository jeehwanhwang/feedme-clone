import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Markdown을 React 요소로 렌더링한다. 원본 HTML은 삽입하지 않는다(rehype-raw 미사용). */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div className="markdown-body px-5 pt-2 pb-6" data-testid="markdown-view">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => {
            void node;
            return <a {...props} target="_blank" rel="noopener noreferrer" />;
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}

import ReactMarkdown from 'react-markdown';

export function MarkdownRenderer({ content = '', className = '' }) {
  return (
    <div className={`markdown-content text-sm ${className}`}>
      <ReactMarkdown>{content || ''}</ReactMarkdown>
    </div>
  );
}

export default MarkdownRenderer;

// shows "text" with every match of "query" highlighted
export default function Highlight({ text, query }: { text: string; query: string }) {
    if (!query) return <>{text}</>;
  
    // treat characters like ( or ? as normal text
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  
    // splitting with ( ) keeps the matches, at positions 1, 3, 5...
    const parts = text.split(new RegExp(`(${safeQuery})`, "gi"));
  
    return (
      <>
        {parts.map((part, i) =>
          i % 2 === 1 ? <mark key={i} className="rounded bg-yellow-200">{part}</mark> : part,
        )}
      </>
    );
  }
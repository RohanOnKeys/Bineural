/** A short Python listing with line numbers, coloured in the site's one hue. */
const TOKEN = /(#.*$)|("[^"]*")|\b(import|for|in|from|as|with)\b|(\w+)(?=\()/g;

function line(src: string) {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of src.matchAll(TOKEN)) {
    if (m.index > at) out.push(src.slice(at, m.index));
    const cls = m[1] ? "c-note" : m[2] ? "c-str" : m[3] ? "c-key" : "c-fn";
    out.push(
      <span key={m.index} className={cls}>
        {m[0]}
      </span>,
    );
    at = m.index + m[0].length;
  }
  out.push(src.slice(at));
  return out;
}

export function Code({ src }: { src: string }) {
  return (
    <pre className="code" tabIndex={0}>
      <code>
        {src
          .trim()
          .split("\n")
          .map((l, i) => (
            <span key={i} className="code-line">
              {line(l)}
              {"\n"}
            </span>
          ))}
      </code>
    </pre>
  );
}

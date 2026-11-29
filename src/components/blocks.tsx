import Image from "next/image";
import Link from "next/link";

type Pic = { src: string; w: number; h: number; alt: string };

/** One photograph, full width of the section. */
export function Figure({ pic, ratio = "21 / 9" }: { pic: Pic; ratio?: string }) {
  return (
    <figure className="figure" style={{ aspectRatio: ratio }}>
      <Image src={pic.src} alt={pic.alt} width={pic.w} height={pic.h} sizes="(max-width: 1440px) 100vw, 1312px" />
    </figure>
  );
}

/** A row of photographs, each with a short caps caption. */
export function Gallery({ label, items }: { label?: string; items: (Pic & { caption: string })[] }) {
  return (
    <div className="cells-wrap">
      {label && <p className="caps cells-label">{label}</p>}
      <div className="gallery">
        {items.map((it) => (
          <figure key={it.src} className="gallery-item">
            <div className="gallery-img">
              <Image src={it.src} alt={it.alt} width={it.w} height={it.h} sizes="(max-width: 820px) 100vw, 33vw" />
            </div>
            <figcaption>{it.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

/** A solid band of paper over the animated background, with a hairline on top. */
export function Sheet({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <section className="sheet" id={id}>
      <div className="sheet-in">{children}</div>
    </section>
  );
}

/** A big statement on the left, the explanation on the right. */
export function Split({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="split">
      <h2>{title}</h2>
      <div className="split-body">{children}</div>
    </div>
  );
}

/** A grid of cells divided by hairlines: caps label, serif title, text. */
export function Cells({
  label,
  items,
  cols = 3,
}: {
  label?: string;
  items: { title: string; text: string }[];
  cols?: 2 | 3;
}) {
  return (
    <div className="cells-wrap">
      {label && <p className="caps cells-label">{label}</p>}
      <div className={`cells cells--${cols}`}>
        {items.map((it) => (
          <div className="cell" key={it.title}>
            <h3>{it.title}</h3>
            <p>{it.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Square buttons. */
export function Actions({ items }: { items: { href: string; label: string; ghost?: boolean }[] }) {
  return (
    <div className="actions">
      {items.map((a) =>
        a.href.startsWith("mailto:") ? (
          <a key={a.href} href={a.href} className={a.ghost ? "btn btn--ghost" : "btn"}>
            {a.label}
          </a>
        ) : (
          <Link key={a.href} href={a.href} className={a.ghost ? "btn btn--ghost" : "btn"}>
            {a.label}
          </Link>
        ),
      )}
    </div>
  );
}

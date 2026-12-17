import { SiteHeader } from "@/components/site-chrome";

/** A plain page for the legal texts: a title, the date it was last changed, then numbered sections. */
export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="root">
      <SiteHeader float />
      <main>
        <article className="legal">
          <h1>{title}</h1>
          <p className="legal-date">Last updated {updated}</p>
          {children}
        </article>
      </main>
    </div>
  );
}

/**
 * The opening screen of every page: a full-height dark band with a large
 * headline in the lower left (the header sits over it). An optional muted,
 * looping video fills the band; with reduced motion the poster frame shows
 * instead.
 */
export function Stage({
  title,
  video,
  image,
  children,
}: {
  title: string;
  video?: { src: string; poster: string };
  /** a still photograph instead of a video */
  image?: string;
  children?: React.ReactNode;
}) {
  const bg = video?.poster ?? image;
  return (
    <section
      className={bg ? "stage stage--media" : "stage"}
      style={bg ? ({ "--poster": `url(${bg})` } as React.CSSProperties) : undefined}
    >
      {video && (
        <video className="stage-video" src={video.src} poster={video.poster} autoPlay muted loop playsInline preload="auto" aria-hidden />
      )}
      <div className="stage-in">
        <h1>{title}</h1>
        {children && <div className="stage-sub">{children}</div>}
      </div>
    </section>
  );
}

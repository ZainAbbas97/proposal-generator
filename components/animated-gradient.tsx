export function AnimatedGradient(): JSX.Element {
  return (
    <>
      <div className="gradient-layer gradient-layer--base" aria-hidden />
      <div className="gradient-layer gradient-layer--blob-a" aria-hidden />
      <div className="gradient-layer gradient-layer--blob-b" aria-hidden />
      <div className="gradient-layer gradient-layer--blob-c" aria-hidden />
      <div className="noise-overlay" aria-hidden />
      <div className="vignette-overlay" aria-hidden />
    </>
  );
}

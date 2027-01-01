/** Panel sayfası hazırlanırken menü yerinde kalır, içerik alanında bu iskelet görünür. */
export function PanelLoading() {
  return (
    <div role="status" className="flex flex-col gap-5">
      <span className="sr-only">Yükleniyor</span>
      <div className="h-8 w-48 animate-pulse rounded-lg bg-border motion-reduce:animate-none" />
      <div className="h-24 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />
      <div className="h-72 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />
    </div>
  );
}

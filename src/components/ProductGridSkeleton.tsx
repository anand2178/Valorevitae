export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3"
      aria-busy="true"
      aria-label="Loading collection"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex flex-col animate-pulse">
          <div className="aspect-[3/4] w-full bg-[#ECE6DA] border border-[#111111]/10" />
          <div className="pt-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-4">
              <div className="h-3 w-24 bg-[#ECE6DA]" />
              <div className="h-3 w-14 bg-[#ECE6DA]" />
            </div>
            <div className="h-5 w-3/4 bg-[#ECE6DA]" />
            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="h-4 w-20 bg-[#ECE6DA]" />
              <div className="flex gap-1.5">
                <div className="h-4 w-4 rounded-full bg-[#ECE6DA]" />
                <div className="h-4 w-4 rounded-full bg-[#ECE6DA]" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Loading() {
  return (
    <div>
      <div className="skeleton h-[52vh] w-full" />
      {[0, 1].map((r) => (
        <div key={r} className="mt-8 px-4 sm:px-6">
          <div className="skeleton h-6 w-44 rounded" />
          <div className="mt-3 flex gap-3 overflow-hidden">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton aspect-poster w-[118px] shrink-0 rounded-xl sm:w-[140px]" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

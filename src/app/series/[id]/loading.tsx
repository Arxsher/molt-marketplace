export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <div className="skeleton mt-4 h-64 w-full rounded-2xl" />
      <div className="skeleton mt-5 h-8 w-2/3 rounded" />
      <div className="skeleton mt-3 h-4 w-full rounded" />
      <div className="skeleton mt-2 h-4 w-5/6 rounded" />
      <div className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton h-11 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

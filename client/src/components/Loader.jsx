const Loader = ({ cards = 8, columns = "sm:grid-cols-2 lg:grid-cols-3" }) => (
  <div className={`grid gap-8 ${columns}`} aria-label="Loading products">
    {Array.from({ length: cards }).map((_, index) => (
      <div key={index} className="animate-pulse bg-white">
        <div className="aspect-[3/4] bg-softGray" />
        <div className="mt-5 h-4 bg-softGray" />
        <div className="mt-2 h-4 w-2/3 bg-softGray" />
        <div className="mt-4 h-10 bg-softGray" />
      </div>
    ))}
  </div>
);

export default Loader;

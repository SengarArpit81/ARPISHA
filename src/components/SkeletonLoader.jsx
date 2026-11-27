
import "./Loader.css";

function SkeletonLoader({ count = 6 }) {
  return (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          className="product-skeleton"
          key={`skeleton-${index}`}
          aria-hidden="true"
        >
          <div className="skeleton-image skeleton-shimmer" />

          <div className="skeleton-content">
            <div className="skeleton-line skeleton-category skeleton-shimmer" />
            <div className="skeleton-line skeleton-title skeleton-shimmer" />
            <div className="skeleton-line skeleton-price skeleton-shimmer" />
            <div className="skeleton-button skeleton-shimmer" />
          </div>
        </div>
      ))}
    </>
  );
}

export default SkeletonLoader;

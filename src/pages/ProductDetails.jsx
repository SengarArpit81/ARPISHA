import { useEffect, useState } from "react";
import "../styles/ProductDetails.css";

const API_URL = "http://localhost:5000/api";
const API_ORIGIN = "http://localhost:5000";

function ProductDetails({
  product,
  cart,
  setCart,
  onBack,
  wishlist = [],
  setWishlist,
  loggedInUser,
  onLoginRequired,
}) {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [reviewText, setReviewText] = useState("");

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [loadingReviews, setLoadingReviews] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");

  // Fetch product reviews
  useEffect(() => {
    if (!product?.id) return;

    const controller = new AbortController();

    async function fetchReviews() {
      setLoadingReviews(true);
      setReviewError("");
      setReviews([]);
      setAverageRating(0);
      setTotalReviews(0);

      try {
        const response = await fetch(
          `${API_URL}/reviews/${product.id}`,
          {
            method: "GET",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load reviews.");
        }

        setReviews(data.reviews || []);
        setAverageRating(Number(data.averageRating || 0));
        setTotalReviews(Number(data.totalReviews || 0));
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Fetch reviews error:", error);
          setReviewError("Reviews load nahi ho paaye.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingReviews(false);
        }
      }
    }

    fetchReviews();

    return () => controller.abort();
  }, [product?.id]);

  // Create and clean up local preview URLs
  useEffect(() => {
    const previews = selectedFiles.map((item) =>
      URL.createObjectURL(item.file)
    );

    setSelectedFiles((current) =>
      current.map((item, index) => ({
        ...item,
        preview: previews[index],
      }))
    );

    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFiles.map((item) => item.id).join(",")]);

  if (!product) {
    return <p>Product not found.</p>;
  }

  const cartItem = cart.find(
    (item) => String(item.id) === String(product.id)
  );

  const isWishlisted = wishlist.some(
    (item) => String(item.id) === String(product.id)
  );

  function handleAddToCart() {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    setCart((previousCart) => {
      const existingProduct = previousCart.find(
        (item) => String(item.id) === String(product.id)
      );

      if (existingProduct) {
        return previousCart.map((item) =>
          String(item.id) === String(product.id)
            ? {
                ...item,
                quantity: Number(item.quantity || 0) + 1,
              }
            : item
        );
      }

      return [...previousCart, { ...product, quantity: 1 }];
    });
  }

  function handleToggleWishlist() {
    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (!setWishlist) return;

    setWishlist((previousWishlist) => {
      const alreadyAdded = previousWishlist.some(
        (item) => String(item.id) === String(product.id)
      );

      if (alreadyAdded) {
        return previousWishlist.filter(
          (item) => String(item.id) !== String(product.id)
        );
      }

      return [...previousWishlist, product];
    });
  }

  // Handle both camera and gallery selections
  function handleFileSelection(event) {
    const incomingFiles = Array.from(event.target.files || []);

    setReviewError("");
    setReviewMessage("");

    setSelectedFiles((previousFiles) => {
      const combined = [...previousFiles];

      for (const file of incomingFiles) {
        if (combined.length >= 4) {
          setReviewError("Maximum 4 photos/videos select kar sakte ho.");
          break;
        }

        const allowedTypes = [
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/gif",
          "video/mp4",
          "video/webm",
          "video/quicktime",
        ];

        if (!allowedTypes.includes(file.type)) {
          setReviewError(
            "JPG, PNG, WEBP, GIF, MP4, WEBM ya MOV file select karo."
          );
          continue;
        }

        if (file.size > 20 * 1024 * 1024) {
          setReviewError("Har file ka size 20 MB se kam hona chahiye.");
          continue;
        }

        const duplicate = combined.some(
          (item) =>
            item.file.name === file.name &&
            item.file.size === file.size &&
            item.file.lastModified === file.lastModified
        );

        if (!duplicate) {
          combined.push({
            id: `${file.name}-${file.lastModified}-${Math.random()}`,
            file,
            preview: "",
          });
        }
      }

      return combined;
    });

    // Reset both inputs so the same file can be selected again
    setFileInputKey((key) => key + 1);
  }

  function handleRemoveFile(fileId) {
    setSelectedFiles((previousFiles) =>
      previousFiles.filter((item) => item.id !== fileId)
    );
  }

  async function refreshReviews() {
    const response = await fetch(
      `${API_URL}/reviews/${product.id}`,
      {
        credentials: "include",
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to refresh reviews.");
    }

    setReviews(data.reviews || []);
    setAverageRating(Number(data.averageRating || 0));
    setTotalReviews(Number(data.totalReviews || 0));
  }

  async function handleSubmitReview(event) {
    event.preventDefault();
    setReviewError("");
    setReviewMessage("");

    if (!loggedInUser) {
      onLoginRequired?.();
      return;
    }

    if (rating < 1 || rating > 5) {
      setReviewError("Please select a rating from 1 to 5 stars.");
      return;
    }

    if (!reviewText.trim() || reviewText.trim().length > 1000) {
      setReviewError("Review 1–1000 characters ka hona chahiye.");
      return;
    }

    setSubmittingReview(true);

    try {
      const formData = new FormData();

      formData.append("rating", String(rating));
      formData.append("reviewText", reviewText.trim());

      selectedFiles.forEach(({ file }) => {
        formData.append("media", file);
      });

      const response = await fetch(
        `${API_URL}/reviews/${product.id}`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Review submit nahi ho paaya."
        );
      }

      await refreshReviews();

      setRating(0);
      setHoverRating(0);
      setReviewText("");
      setSelectedFiles([]);
      setFileInputKey((key) => key + 1);

      setReviewMessage("Your review has been submitted successfully!");
    } catch (error) {
      console.error("Submit review error:", error);
      setReviewError(error.message || "Unable to submit review.");
    } finally {
      setSubmittingReview(false);
    }
  }

  function getMediaUrl(mediaUrl) {
    if (!mediaUrl) return "";

    if (
      mediaUrl.startsWith("http://") ||
      mediaUrl.startsWith("https://")
    ) {
      return mediaUrl;
    }

    return `${API_ORIGIN}${mediaUrl.startsWith("/") ? "" : "/"}${mediaUrl}`;
  }

  function renderStars(value, interactive = false) {
    const displayedRating = interactive
      ? hoverRating || rating
      : Math.round(Number(value || 0));

    return (
      <div className="review-stars">
        {[1, 2, 3, 4, 5].map((star) =>
          interactive ? (
            <button
              key={star}
              type="button"
              className={`review-star ${
                star <= displayedRating ? "active" : ""
              }`}
              aria-label={`Rate ${star} out of 5 stars`}
              aria-pressed={rating === star}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(0)}
              onClick={() => setRating(star)}
            >
              ★
            </button>
          ) : (
            <span
              key={star}
              className={`review-star ${
                star <= displayedRating ? "active" : ""
              }`}
            >
              ★
            </span>
          )
        )}
      </div>
    );
  }

  return (
    <main className="product-details-page">
      <button
        type="button"
        className="back-button"
        onClick={onBack}
      >
        ← Back to Products
      </button>

      <section className="product-details">
        <div className="details-image">
          <img src={product.image} alt={product.name} />
        </div>

        <div className="details-info">
          <span className="details-category">{product.category}</span>

          <h1>{product.name}</h1>

          <p className="details-description">
            Discover quality and style with this carefully selected
            product from ShopKart. A great addition to your everyday
            collection.
          </p>

          <div className="details-rating-summary">
            {renderStars(averageRating)}
            <span>
              {averageRating.toFixed(1)} ({totalReviews}{" "}
              {totalReviews === 1 ? "review" : "reviews"})
            </span>
          </div>

          <h2>₹{Number(product.price).toLocaleString("en-IN")}</h2>

          <button
            type="button"
            className="details-cart-button"
            onClick={handleAddToCart}
          >
            Add to Cart
            {cartItem ? ` (${cartItem.quantity})` : ""}
          </button>

          <button
            type="button"
            className="details-wishlist-button"
            onClick={handleToggleWishlist}
          >
            {isWishlisted
              ? "♥ Remove from Wishlist"
              : "♡ Add to Wishlist"}
          </button>
        </div>
      </section>

      <section className="product-reviews-section">
        <div className="reviews-heading">
          <div>
            <p className="reviews-eyebrow">CUSTOMER FEEDBACK</p>
            <h2>Ratings & Reviews</h2>
          </div>

          <div className="reviews-overview">
            <strong>{averageRating.toFixed(1)}</strong>
            {renderStars(averageRating)}
            <span>{totalReviews} reviews</span>
          </div>
        </div>

        <div className="review-form-card">
          <h3>Write a Review</h3>
          <p>Share your experience with this product.</p>

          <form onSubmit={handleSubmitReview}>
            <label className="review-form-label">Your Rating</label>

            {renderStars(rating, true)}

            <label className="review-form-label" htmlFor="reviewText">
              Your Review
            </label>

            <textarea
              id="reviewText"
              value={reviewText}
              onChange={(event) => setReviewText(event.target.value)}
              placeholder="What did you think about this product?"
              rows={4}
              maxLength={1000}
              required
            />

            <div className="review-character-count">
              {reviewText.length}/1000
            </div>

            {/* Camera and gallery upload options */}
            <div className="review-media-picker">
              <label className="review-form-label">
                Add Photos or Videos (optional)
              </label>

              {/* Camera: one image at a time */}
              <input
                key={`camera-${fileInputKey}`}
                id="reviewCamera"
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileSelection}
                disabled={
                  selectedFiles.length >= 4 || submittingReview
                }
                style={{ display: "none" }}
              />

              <label
                htmlFor="reviewCamera"
                className="review-camera-button"
                aria-disabled={
                  selectedFiles.length >= 4 || submittingReview
                }
              >
                📸 Take Photo
              </label>

              {/* Gallery: multiple images or videos */}
              <input
                key={`gallery-${fileInputKey}`}
                id="reviewMedia"
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                multiple
                onChange={handleFileSelection}
                disabled={
                  selectedFiles.length >= 4 || submittingReview
                }
                style={{ display: "none" }}
              />

              <label
                htmlFor="reviewMedia"
                className="review-gallery-button"
                aria-disabled={
                  selectedFiles.length >= 4 || submittingReview
                }
              >
                🖼️ Choose from Gallery
              </label>

              <p className="review-media-help">
                Maximum 4 files, up to 20 MB each.
              </p>

              {selectedFiles.length > 0 && (
                <div className="review-media-previews">
                  {selectedFiles.map(({ id, file, preview }) => (
                    <div className="review-media-preview" key={id}>
                      {file.type.startsWith("video/") ? (
                        <video
                          src={preview}
                          controls
                          preload="metadata"
                        />
                      ) : (
                        <img src={preview} alt={file.name} />
                      )}

                      <span title={file.name}>{file.name}</span>

                      <button
                        type="button"
                        onClick={() => handleRemoveFile(id)}
                        disabled={submittingReview}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {reviewError && (
              <p className="review-error" role="alert">
                {reviewError}
              </p>
            )}

            {reviewMessage && (
              <p className="review-success" role="status">
                {reviewMessage}
              </p>
            )}

            <button
              type="submit"
              className="review-submit-button"
              disabled={submittingReview}
            >
              {submittingReview ? "Submitting..." : "Submit Review"}
            </button>

            {!loggedInUser && (
              <p className="review-login-note">
                Please log in to submit your review.
              </p>
            )}
          </form>
        </div>

        <div className="reviews-list-section">
          <h3>Customer Reviews ({totalReviews})</h3>

          {loadingReviews ? (
            <p className="reviews-info">Loading reviews...</p>
          ) : reviewError && reviews.length === 0 ? (
            <p className="review-error">{reviewError}</p>
          ) : reviews.length === 0 ? (
            <div className="reviews-empty">
              <span>☆</span>
              <h4>No reviews yet</h4>
              <p>Be the first to review this product.</p>
            </div>
          ) : (
            <div className="reviews-list">
              {reviews.map((review) => (
                <article className="review-card" key={review.id}>
                  <div className="review-card-header">
                    <div>
                      <strong>
                        {review.customer_name || "Customer"}
                      </strong>
                      <span>
                        {review.created_at
                          ? new Date(
                              review.created_at
                            ).toLocaleDateString("en-IN")
                          : ""}
                      </span>
                    </div>

                    {renderStars(review.rating)}
                  </div>

                  <p className="review-card-text">
                    {review.review_text}
                  </p>

                  {Array.isArray(review.media) &&
                    review.media.length > 0 && (
                      <div className="review-media-gallery">
                        {review.media.map((media) => {
                          const mediaUrl = getMediaUrl(media.media_url);

                          return (
                            <div
                              className="review-media-item"
                              key={media.id}
                            >
                              {media.media_type === "video" ? (
                                <video
                                  src={mediaUrl}
                                  controls
                                  preload="metadata"
                                />
                              ) : (
                                <a
                                  href={mediaUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <img
                                    src={mediaUrl}
                                    alt="Customer review"
                                    loading="lazy"
                                  />
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default ProductDetails;

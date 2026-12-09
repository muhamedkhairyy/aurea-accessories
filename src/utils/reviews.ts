// Customer review screenshots in public/reviews, named review-01.jpeg … review-NN.jpeg.
// Each is cropped to the part of the chat that holds the review, with no phone numbers,
// names or addresses (uncropped originals live in /review-originals, which is gitignored).
// To add one: drop review-11.jpeg into public/reviews and bump REVIEW_COUNT.
export const REVIEW_COUNT = 10;

// Crops are roughly square; used for layout so cards don't jump while loading
export const REVIEW_IMAGE_WIDTH = 738;
export const REVIEW_IMAGE_HEIGHT = 720;

export const REVIEW_IMAGES = Array.from(
  { length: REVIEW_COUNT },
  (_, i) => `/reviews/review-${String(i + 1).padStart(2, "0")}.jpeg`
);

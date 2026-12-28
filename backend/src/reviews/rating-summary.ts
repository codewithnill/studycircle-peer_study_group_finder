// the average and the count of some reviews. members and the admin see the same rounding.

// turns the database average into a number with one decimal, or null when there are no reviews.
export function ratingSummary(result: { _avg: { rating: number | null }; _count: number }) {
  const average = result._avg.rating;
  return {
    // "* 10, round, / 10" keeps one digit after the point.
    averageRating: average === null ? null : Math.round(average * 10) / 10,
    reviewCount: result._count,
  };
}

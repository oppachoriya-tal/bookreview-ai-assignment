import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Heart, Share2, BookOpen, Star, Calendar, User, Edit, Trash2 } from 'lucide-react';
import bookService from '@/services/bookService';
import reviewService from '@/services/reviewService';
import favoriteService from '@/services/favoriteService';
import Button from '@/components/common/Button';
import Card from '@/components/common/Card';
import StarRating from '@/components/common/StarRating';
import { useAuthStore } from '@/stores/authStore';
import { useToastActions } from '@/stores/toastStore';
import { Book, Review, CreateReviewRequest } from '@/types';

const BookDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useAuthStore();
  const { addToast } = useToastActions();

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    text: '',
    rating: 5
  });

  // Fetch book details
  const { data: book, isLoading: bookLoading, error: bookError } = useQuery({
    queryKey: ['book', id],
    queryFn: () => bookService.getBookById(id!),
    enabled: !!id,
  });

  // Fetch reviews for the book
  const { data: reviewsData, isLoading: reviewsLoading } = useQuery({
    queryKey: ['reviews', id],
    queryFn: () => reviewService.getBookReviews(id!),
    enabled: !!id,
  });

  // Check if book is in user's favorites
  const { data: isFavorite } = useQuery({
    queryKey: ['favorite', id],
    queryFn: () => favoriteService.checkIfFavorite(id!),
    enabled: !!id && isAuthenticated,
  });

  // Create review mutation
  const createReviewMutation = useMutation({
    mutationFn: (reviewData: CreateReviewRequest) => reviewService.createReview(reviewData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['book', id] });
      setShowReviewForm(false);
      setReviewForm({ text: '', rating: 5 });
      addToast({
        type: 'success',
        message: 'Review submitted successfully!',
        duration: 3000
      });
    },
    onError: (error) => {
      addToast({
        type: 'error',
        message: 'Failed to submit review. Please try again.',
        duration: 5000
      });
    }
  });

  // Toggle favorite mutation
  const toggleFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorite) {
        await favoriteService.removeFromFavorites(id!);
      } else {
        await favoriteService.addToFavorites(id!);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorite', id] });
      queryClient.invalidateQueries({ queryKey: ['book', id] });
      addToast({
        type: 'success',
        message: isFavorite ? 'Removed from favorites' : 'Added to favorites',
        duration: 3000
      });
    },
    onError: () => {
      addToast({
        type: 'error',
        message: 'Failed to update favorites. Please try again.',
        duration: 5000
      });
    }
  });

  // Delete review mutation
  const deleteReviewMutation = useMutation({
    mutationFn: (reviewId: string) => reviewService.deleteReview(reviewId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews', id] });
      queryClient.invalidateQueries({ queryKey: ['book', id] });
      addToast({
        type: 'success',
        message: 'Review deleted successfully!',
        duration: 3000
      });
    },
    onError: () => {
      addToast({
        type: 'error',
        message: 'Failed to delete review. Please try again.',
        duration: 5000
      });
    }
  });

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    createReviewMutation.mutate({
      bookId: id,
      text: reviewForm.text,
      rating: reviewForm.rating
    });
  };

  const handleFavoriteToggle = () => {
    if (!isAuthenticated) {
      addToast({
        type: 'warning',
        message: 'Please log in to add books to favorites',
        duration: 5000
      });
      return;
    }
    toggleFavoriteMutation.mutate();
  };

  const handleReviewDelete = (reviewId: string) => {
    if (window.confirm('Are you sure you want to delete this review?')) {
      deleteReviewMutation.mutate(reviewId);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: book?.title,
          text: `Check out "${book?.title}" by ${book?.author}`,
          url: window.location.href,
        });
      } catch (error) {
        // User cancelled sharing
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      addToast({
        type: 'success',
        message: 'Link copied to clipboard!',
        duration: 3000
      });
    }
  };

  if (bookLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (bookError || !book) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="p-8 text-center">
            <div className="text-red-600 mb-4">
              <BookOpen className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">Book Not Found</h3>
              <p className="text-neutral-600 mb-6">
                The book you're looking for doesn't exist or has been removed.
              </p>
              <Button onClick={() => navigate('/books')}>
                Back to Books
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  const reviews = reviewsData?.data || [];
  const userReview = reviews.find(review => review.user.id === user?.id);

  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate('/books')}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Books
        </Button>

        {/* Book Header */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          {/* Book Cover */}
          <div className="lg:col-span-1">
            <div className="aspect-[3/4] bg-neutral-200 rounded-lg overflow-hidden shadow-lg">
              {book.coverImageUrl ? (
                <img
                  src={book.coverImageUrl}
                  alt={`Cover of ${book.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-neutral-300">
                  <span className="text-neutral-500 text-lg font-medium">
                    No Cover
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Book Information */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h1 className="text-4xl font-bold text-neutral-900 mb-2">
                {book.title}
              </h1>
              <p className="text-xl text-neutral-600 mb-4">
                by {book.author}
              </p>
              
              {/* Rating and Review Count */}
              <div className="flex items-center gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <StarRating rating={book.averageRating} size="lg" interactive={false} />
                  <span className="text-lg font-semibold text-neutral-900">
                    {book.averageRating.toFixed(1)}
                  </span>
                </div>
                <span className="text-neutral-600">
                  ({book.reviewCount} reviews)
                </span>
              </div>

              {/* Genres */}
              <div className="flex flex-wrap gap-2 mb-4">
                {book.genres.map((genre) => (
                  <span
                    key={genre}
                    className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm font-medium"
                  >
                    {genre}
                  </span>
                ))}
              </div>

              {/* Published Year */}
              {book.publishedYear && (
                <div className="flex items-center gap-2 text-neutral-600 mb-4">
                  <Calendar className="w-4 h-4" />
                  <span>Published {book.publishedYear}</span>
                </div>
              )}

              {/* Description */}
              {book.description && (
                <p className="text-neutral-700 leading-relaxed mb-6">
                  {book.description}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4">
                <Button
                  variant={isFavorite ? 'secondary' : 'primary'}
                  onClick={handleFavoriteToggle}
                  disabled={toggleFavoriteMutation.isPending}
                  className="flex items-center gap-2"
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  {isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                </Button>

                <Button
                  variant="outline"
                  onClick={handleShare}
                  className="flex items-center gap-2"
                >
                  <Share2 className="w-4 h-4" />
                  Share
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-neutral-900">
              Reviews ({book.reviewCount})
            </h2>
            
            {isAuthenticated && !userReview && (
              <Button
                onClick={() => setShowReviewForm(true)}
                className="flex items-center gap-2"
              >
                <Edit className="w-4 h-4" />
                Write a Review
              </Button>
            )}
          </div>

          {/* Review Form */}
          {showReviewForm && (
            <Card className="p-6">
              <h3 className="text-lg font-semibold text-neutral-900 mb-4">
                Write Your Review
              </h3>
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Rating
                  </label>
                  <StarRating
                    rating={reviewForm.rating}
                    onRatingChange={(rating) => setReviewForm(prev => ({ ...prev, rating }))}
                    size="lg"
                    interactive={true}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Review
                  </label>
                  <textarea
                    value={reviewForm.text}
                    onChange={(e) => setReviewForm(prev => ({ ...prev, text: e.target.value }))}
                    rows={4}
                    className="input-field w-full"
                    placeholder="Share your thoughts about this book..."
                    required
                  />
                </div>

                <div className="flex gap-4">
                  <Button
                    type="submit"
                    disabled={createReviewMutation.isPending}
                    loading={createReviewMutation.isPending}
                  >
                    Submit Review
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowReviewForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Reviews List */}
          {reviewsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
            </div>
          ) : reviews.length > 0 ? (
            <div className="space-y-6">
              {reviews.map((review) => (
                <Card key={review.id} className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-primary-600" />
                      </div>
                      <div>
                        <p className="font-medium text-neutral-900">
                          {review.user.name}
                        </p>
                        <p className="text-sm text-neutral-500">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    {user?.id === review.user.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReviewDelete(review.id)}
                        disabled={deleteReviewMutation.isPending}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>

                  <div className="mb-3">
                    <StarRating rating={review.rating} size="sm" interactive={false} />
                  </div>

                  <p className="text-neutral-700 leading-relaxed">
                    {review.text}
                  </p>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <div className="text-neutral-500">
                <BookOpen className="w-16 h-16 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">No Reviews Yet</h3>
                <p className="text-neutral-600 mb-6">
                  Be the first to review this book!
                </p>
                {isAuthenticated && (
                  <Button onClick={() => setShowReviewForm(true)}>
                    Write the First Review
                  </Button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookDetailPage;

import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Filter, Star, Calendar, User, BookOpen, MessageSquare, ThumbsUp, Eye } from 'lucide-react';
import reviewService from '@/services/reviewService';
import bookService from '@/services/bookService';
import { Review, ReviewSearchParams, CreateReviewRequest, Book } from '@/types';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import Card from '@/components/common/Card';
import StarRating from '@/components/common/StarRating';
import { useToastActions } from '@/stores/toastStore';
import { useAuthStore } from '@/stores/authStore';

const ReviewsPage: React.FC = () => {
  const { addToast } = useToastActions();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  
  // State for search and filters
  const [searchParams, setSearchParams] = useState<ReviewSearchParams>({
    page: 1,
    limit: 12,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRating, setSelectedRating] = useState<number | undefined>();
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBook, setSelectedBook] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<string>('');
  
  // State for review form
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewForm, setReviewForm] = useState<CreateReviewRequest>({
    bookId: '',
    text: '',
    rating: 5
  });
  
  // Log component mount
  useEffect(() => {
    console.log('ReviewsPage: Component mounted');
    console.log('ReviewsPage: User authenticated:', !!user);
  }, [user]);
  
  // Fetch reviews
  const { data: reviewsData, isLoading, error } = useQuery({
    queryKey: ['reviews', searchParams],
    queryFn: () => reviewService.getReviews(searchParams),
    placeholderData: (previousData) => previousData,
  });
  
  // Fetch books for filter
  const { data: booksData } = useQuery({
    queryKey: ['books'],
    queryFn: () => bookService.getBooks(),
  });
  
  // Create review mutation
  const createReviewMutation = useMutation({
    mutationFn: (reviewData: CreateReviewRequest) => reviewService.createReview(reviewData),
    onSuccess: () => {
      console.log('ReviewsPage: Review created successfully');
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setShowReviewForm(false);
      setReviewForm({ bookId: '', text: '', rating: 5 });
      addToast({
        type: 'success',
        message: 'Review created successfully!',
        duration: 3000
      });
    },
    onError: (error: any) => {
      console.error('ReviewsPage: Failed to create review:', error);
      addToast({
        type: 'error',
        message: error.response?.data?.message || 'Failed to create review',
        duration: 5000
      });
    }
  });
  
  // Handle search
  const handleSearch = () => {
    console.log('ReviewsPage: Search triggered with query:', searchQuery);
    setSearchParams(prev => ({
      ...prev,
      page: 1,
      query: searchQuery || undefined
    }));
  };
  
  // Handle filter changes
  const handleFilterChange = (key: keyof ReviewSearchParams, value: any) => {
    console.log('ReviewsPage: Filter changed:', key, value);
    setSearchParams(prev => ({
      ...prev,
      [key]: value,
      page: 1
    }));
  };
  
  // Handle pagination
  const handlePageChange = (page: number) => {
    console.log('ReviewsPage: Page changed to:', page);
    setSearchParams(prev => ({ ...prev, page }));
  };
  
  // Handle review submission
  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('ReviewsPage: Review form submitted:', reviewForm);
    if (!reviewForm.bookId || !reviewForm.text) {
      addToast({
        type: 'error',
        message: 'Please fill in all required fields',
        duration: 3000
      });
      return;
    }
    createReviewMutation.mutate(reviewForm);
  };
  
  // Clear filters
  const clearFilters = () => {
    console.log('ReviewsPage: Filters cleared');
    setSearchParams({
      page: 1,
      limit: 12,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
    setSearchQuery('');
    setSelectedRating(undefined);
    setSelectedBook('');
    setSelectedUser('');
  };
  
  // Get book title by ID
  const getBookTitle = (bookId: string) => {
    if (!booksData?.data) return '';
    const book = booksData.data.find(b => b.id === bookId);
    return book?.title || '';
  };
  
  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };
  
  // Get rating label
  const getRatingLabel = (rating: number) => {
    const labels = ['Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
    return labels[rating - 1] || '';
  };
  
  // Log data changes
  useEffect(() => {
    if (reviewsData) {
      console.log('ReviewsPage: Reviews data loaded:', reviewsData.data?.length, 'reviews');
    }
  }, [reviewsData]);
  
  useEffect(() => {
    if (booksData) {
      console.log('ReviewsPage: Books data loaded:', booksData.data?.length, 'books');
    }
  }, [booksData]);
  
  if (error) {
    console.error('ReviewsPage: Error loading reviews:', error);
    addToast({
      type: 'error',
      message: 'Failed to load reviews. Please try again.',
      duration: 5000
    });
  }
  
  const reviews = reviewsData?.data || [];
  const pagination = reviewsData?.pagination;
  
  return (
    <div className="min-h-screen bg-neutral-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-neutral-900 mb-4">
            Book Reviews
          </h1>
          <p className="text-lg text-neutral-600">
            Discover what readers think about their favorite books
          </p>
        </div>
        
        {/* Search and Filters */}
        <Card className="p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 mb-6">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-neutral-400 w-5 h-5" />
                <Input
                  type="search"
                  placeholder="Search reviews by text, book title, or author..."
                  value={searchQuery}
                  onChange={setSearchQuery}
                  className="pl-10"
                />
              </div>
            </div>
            
            {/* Filter Toggle */}
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <Filter className="w-4 h-4" />
              Filters
            </Button>
            
            {/* Add Review Button */}
            {user && (
              <Button
                onClick={() => setShowReviewForm(true)}
                className="flex items-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                Write Review
              </Button>
            )}
          </div>
          
          {/* Advanced Filters */}
          {showFilters && (
            <div className="border-t pt-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Rating
                  </label>
                  <select
                    value={selectedRating || ''}
                    onChange={(e) => setSelectedRating(e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Ratings</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4+ Stars</option>
                    <option value="3">3+ Stars</option>
                    <option value="2">2+ Stars</option>
                    <option value="1">1+ Stars</option>
                  </select>
                </div>
                
                {/* Book Filter */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Book
                  </label>
                  <select
                    value={selectedBook}
                    onChange={(e) => setSelectedBook(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Books</option>
                    {booksData?.data?.map((book) => (
                      <option key={book.id} value={book.id}>
                        {book.title}
                      </option>
                    ))}
                  </select>
                </div>
                
                {/* Sort By */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Sort By
                  </label>
                  <select
                    value={searchParams.sortBy}
                    onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="createdAt">Date</option>
                    <option value="rating">Rating</option>
                  </select>
                </div>
                
                {/* Sort Order */}
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-2">
                    Order
                  </label>
                  <select
                    value={searchParams.sortOrder}
                    onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="desc">Newest First</option>
                    <option value="asc">Oldest First</option>
                  </select>
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <Button
                  variant="outline"
                  onClick={clearFilters}
                  className="text-sm"
                >
                  Clear Filters
                </Button>
                
                <Button
                  onClick={handleSearch}
                  className="flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Search
                </Button>
              </div>
            </div>
          )}
        </Card>
        
        {/* Review Form Modal */}
        {showReviewForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-neutral-900">Write a Review</h2>
                  <Button
                    variant="ghost"
                    onClick={() => setShowReviewForm(false)}
                    className="text-neutral-500 hover:text-neutral-700"
                  >
                    ✕
                  </Button>
                </div>
                
                <form onSubmit={handleReviewSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Book *
                    </label>
                    <select
                      required
                      value={reviewForm.bookId}
                      onChange={(e) => setReviewForm(prev => ({ ...prev, bookId: e.target.value }))}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select a book</option>
                      {booksData?.data?.map((book) => (
                        <option key={book.id} value={book.id}>
                          {book.title} by {book.author}
                        </option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Rating *
                    </label>
                    <StarRating
                      rating={reviewForm.rating}
                      onRatingChange={(rating) => setReviewForm(prev => ({ ...prev, rating }))}
                      interactive={true}
                      showValue={true}
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-neutral-700 mb-2">
                      Review Text *
                    </label>
                    <textarea
                      required
                      value={reviewForm.text}
                      onChange={(e) => setReviewForm(prev => ({ ...prev, text: e.target.value }))}
                      rows={4}
                      className="w-full px-3 py-2 border border-neutral-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Share your thoughts about this book..."
                    />
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowReviewForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      loading={createReviewMutation.isPending}
                    >
                      Submit Review
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          </div>
        )}
        
        {/* Reviews Grid */}
        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : reviews.length > 0 ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {reviews.map((review) => (
                <Card key={review.id} className="p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start gap-4">
                    {/* Book Info */}
                    <div className="flex-shrink-0">
                      <div className="w-16 h-20 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                        <BookOpen className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    
                    {/* Review Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="text-lg font-semibold text-neutral-900 truncate">
                          {getBookTitle(review.bookId)}
                        </h3>
                      </div>
                      
                      <div className="flex items-center gap-4 mb-3 text-sm text-neutral-600">
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-500" />
                          <span>{review.rating}/5</span>
                          <span className="text-neutral-500">({getRatingLabel(review.rating)})</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{formatDate(review.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          <span>{review.user.name}</span>
                        </div>
                      </div>
                      
                      <p className="text-neutral-700 line-clamp-3 mb-3">
                        {review.text}
                      </p>
                      
                      <div className="flex items-center gap-4 text-sm text-neutral-500">
                        <div className="flex items-center gap-1">
                          <Eye className="w-4 h-4" />
                          <span>Review</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MessageSquare className="w-4 h-4" />
                          <span>Comment</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <ThumbsUp className="w-4 h-4" />
                          <span>Helpful</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
            
            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  size="sm"
                >
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    const page = Math.max(1, Math.min(pagination.totalPages - 4, pagination.page - 2)) + i;
                    if (page > pagination.totalPages) return null;
                    
                    return (
                      <Button
                        key={page}
                        variant={page === pagination.page ? 'primary' : 'outline'}
                        onClick={() => handlePageChange(page)}
                        size="sm"
                        className="w-10"
                      >
                        {page}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  size="sm"
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        ) : (
          <Card className="p-12 text-center">
            <div className="text-neutral-500">
              <MessageSquare className="w-16 h-16 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Reviews Found</h3>
              <p className="text-neutral-600 mb-6">
                {searchQuery || selectedRating || selectedBook
                  ? 'Try adjusting your search criteria or filters.'
                  : 'Be the first to write a review for your favorite books!'
                }
              </p>
              {user && (
                <Button onClick={() => setShowReviewForm(true)}>
                  Write Your First Review
                </Button>
              )}
            </div>
          </Card>
        )}
        
        {/* Stats Summary */}
        {reviews.length > 0 && (
          <Card className="p-6 mt-8">
            <h3 className="text-lg font-semibold text-neutral-900 mb-4">Review Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {pagination?.total || 0}
                </div>
                <div className="text-sm text-neutral-600">Total Reviews</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : '0'}
                </div>
                <div className="text-sm text-neutral-600">Average Rating</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  {booksData?.data?.length || 0}
                </div>
                <div className="text-sm text-neutral-600">Books Reviewed</div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ReviewsPage;

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon, 
  StarIcon,
  ThumbUpIcon,
  ChatBubbleLeftIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import { ThumbUpIcon as ThumbUpIconSolid } from '@heroicons/react/24/solid';
import reviewService from '@/services/reviewService';
import { Review, ReviewFilters } from '@/services/reviewService';

interface ReviewListProps {
  className?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  limit?: number;
  filters?: ReviewFilters;
  bookId?: string;
  userId?: string;
}

const ReviewList: React.FC<ReviewListProps> = ({
  className = '',
  showFilters = true,
  showPagination = true,
  limit = 20,
  filters: initialFilters = {},
  bookId,
  userId
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState<ReviewFilters>(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'createdAt' | 'helpfulCount' | 'commentCount'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  // Fetch reviews with filters and pagination
  const { data: reviewsData, isLoading, error, refetch } = useQuery({
    queryKey: ['reviews', currentPage, filters, sortBy, sortOrder, limit, bookId, userId],
    queryFn: () => {
      if (bookId) {
        return reviewService.getBookReviews(bookId, filters, {
          page: currentPage,
          limit,
          sortBy,
          sortOrder
        });
      } else if (userId) {
        return reviewService.getUserReviews(userId, filters, {
          page: currentPage,
          limit,
          sortBy,
          sortOrder
        });
      } else {
        return reviewService.getAllReviews(filters, {
          page: currentPage,
          limit,
          sortBy,
          sortOrder
        });
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      setFilters(prev => ({ ...prev, content: searchQuery.trim() }));
      setCurrentPage(1);
    }
  };

  // Handle filter changes
  const handleFilterChange = (key: keyof ReviewFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // Handle sort changes
  const handleSortChange = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({});
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle like/unlike review
  const handleLikeReview = async (reviewId: string) => {
    try {
      // This would typically check if user already liked the review
      // For now, just toggle the like state
      await reviewService.likeReview(reviewId);
      refetch();
    } catch (error) {
      console.error('Error liking review:', error);
    }
  };

  const reviews = reviewsData?.data?.data || [];
  const pagination = reviewsData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading reviews. Please try again.</div>
        <button 
          onClick={() => refetch()}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Search and Filter Header */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search reviews by content..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilterPanel(!showFilterPanel)}
              className="flex items-center px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <FunnelIcon className="h-5 w-5 mr-2" />
              Filters
            </button>

            {/* Sort */}
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortBy(field as typeof sortBy);
                setSortOrder(order as typeof sortOrder);
              }}
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="createdAt-desc">Newest First</option>
              <option value="createdAt-asc">Oldest First</option>
              <option value="rating-desc">Highest Rated</option>
              <option value="rating-asc">Lowest Rated</option>
              <option value="helpfulCount-desc">Most Helpful</option>
              <option value="helpfulCount-asc">Least Helpful</option>
              <option value="commentCount-desc">Most Commented</option>
              <option value="commentCount-asc">Least Commented</option>
            </select>
          </div>

          {/* Filter Panel */}
          {showFilterPanel && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                  <select
                    value={filters.rating || ''}
                    onChange={(e) => handleFilterChange('rating', e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Ratings</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </div>

                {/* Date Range Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
                  <select
                    value={filters.dateRange || ''}
                    onChange={(e) => handleFilterChange('dateRange', e.target.value || undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Time</option>
                    <option value="24h">Last 24 Hours</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="1y">Last Year</option>
                  </select>
                </div>

                {/* Helpful Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Helpful</label>
                  <select
                    value={filters.helpful || ''}
                    onChange={(e) => handleFilterChange('helpful', e.target.value === 'true')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Reviews</option>
                    <option value="true">Helpful Only</option>
                    <option value="false">Not Helpful</option>
                  </select>
                </div>

                {/* Verified Purchase Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Verified</label>
                  <select
                    value={filters.verifiedPurchase || ''}
                    onChange={(e) => handleFilterChange('verifiedPurchase', e.target.value === 'true')}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Reviews</option>
                    <option value="true">Verified Purchase Only</option>
                    <option value="false">Non-Verified Only</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              <div className="mt-4 flex justify-end">
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading reviews...</p>
        </div>
      )}

      {/* Reviews List */}
      {!isLoading && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-lg shadow-md p-6">
              {/* Review Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    {review.user?.avatar ? (
                      <img
                        src={review.user.avatar}
                        alt={review.user.username}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <UserIcon className="h-6 w-6 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{review.user?.username || 'Anonymous'}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                
                {/* Rating */}
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <StarIcon
                      key={i}
                      className={`h-5 w-5 ${
                        i < review.rating
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-sm text-gray-600">{review.rating}/5</span>
                </div>
              </div>

              {/* Review Content */}
              <div className="mb-4">
                <h3 className="font-semibold text-lg text-gray-900 mb-2">{review.title}</h3>
                <p className="text-gray-700 leading-relaxed">{review.content}</p>
              </div>

              {/* Review Metadata */}
              <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                <div className="flex items-center space-x-4">
                  {review.verifiedPurchase && (
                    <span className="flex items-center text-green-600">
                      ✓ Verified Purchase
                    </span>
                  )}
                  {review.book && (
                    <span className="flex items-center">
                      <span className="font-medium">Book:</span> {review.book.title}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center space-x-4">
                  <span className="flex items-center">
                    <ChatBubbleLeftIcon className="h-4 w-4 mr-1" />
                    {review.commentCount || 0} comments
                  </span>
                </div>
              </div>

              {/* Review Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => handleLikeReview(review.id)}
                    className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 transition-colors"
                  >
                    <ThumbUpIcon className="h-5 w-5" />
                    <span>{review.helpfulCount || 0} helpful</span>
                  </button>
                  
                  <button className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 transition-colors">
                    <ChatBubbleLeftIcon className="h-5 w-5" />
                    <span>Comment</span>
                  </button>
                </div>

                <div className="flex space-x-2">
                  <button className="px-3 py-1 text-sm text-blue-600 hover:text-blue-700 underline">
                    Report
                  </button>
                  <button className="px-3 py-1 text-sm text-blue-600 hover:text-blue-700 underline">
                    Share
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No Reviews Found */}
      {!isLoading && reviews.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <StarIcon className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No reviews found</h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your search criteria or filters.
          </p>
          <button
            onClick={clearFilters}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Pagination */}
      {showPagination && pagination && totalPages > 1 && (
        <div className="flex justify-center">
          <nav className="flex items-center space-x-2">
            {/* Previous Page */}
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>

            {/* Page Numbers */}
            {[...Array(totalPages)].map((_, i) => {
              const page = i + 1;
              const isCurrentPage = page === currentPage;
              
              if (
                page === 1 ||
                page === totalPages ||
                (page >= currentPage - 2 && page <= currentPage + 2)
              ) {
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-3 py-2 text-sm font-medium rounded-md ${
                      isCurrentPage
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {page}
                  </button>
                );
              } else if (
                page === currentPage - 3 ||
                page === currentPage + 3
              ) {
                return <span key={page} className="px-3 py-2 text-gray-500">...</span>;
              }
              return null;
            })}

            {/* Next Page */}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </nav>
        </div>
      )}

      {/* Results Summary */}
      {pagination && (
        <div className="text-center text-sm text-gray-600">
          Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, pagination.total)} of {pagination.total} reviews
        </div>
      )}
    </div>
  );
};

export default ReviewList;

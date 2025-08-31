import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  BookOpenIcon, 
  StarIcon, 
  HeartIcon, 
  UserIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  ChartBarIcon,
  ClockIcon,
  TagIcon,
  EyeIcon,
  BookmarkIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import recommendationService from '@/services/recommendationService';
import bookService from '@/services/bookService';
import favoriteService from '@/services/favoriteService';
import { BookRecommendation, RecommendationType } from '@/services/recommendationService';

interface BookRecommendationsProps {
  className?: string;
  userId?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  limit?: number;
  recommendationType?: RecommendationType;
}

const BookRecommendations: React.FC<BookRecommendationsProps> = ({
  className = '',
  userId,
  showFilters = true,
  showPagination = true,
  limit = 20,
  recommendationType = 'personalized'
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    genre: '',
    rating: '',
    publicationYear: '',
    language: '',
    format: '',
    priceRange: '',
    availability: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'rating' | 'popularity' | 'date' | 'price'>('relevance');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedRecommendationType, setSelectedRecommendationType] = useState<RecommendationType>(recommendationType);
  const queryClient = useQueryClient();

  // Fetch book recommendations
  const { data: recommendationsData, isLoading, error, refetch } = useQuery({
    queryKey: ['book-recommendations', userId, selectedRecommendationType, currentPage, filters, sortBy, sortOrder, limit],
    queryFn: () => recommendationService.getBookRecommendations({
      userId,
      type: selectedRecommendationType,
      filters,
      page: currentPage,
      limit,
      sortBy,
      sortOrder
    }),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch available genres for filtering
  const { data: genresData } = useQuery({
    queryKey: ['genres'],
    queryFn: () => bookService.getGenres(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch available languages for filtering
  const { data: languagesData } = useQuery({
    queryKey: ['languages'],
    queryFn: () => bookService.getLanguages(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch available formats for filtering
  const { data: formatsData } = useQuery({
    queryKey: ['formats'],
    queryFn: () => bookService.getFormats(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Add to favorites mutation
  const addToFavoritesMutation = useMutation({
    mutationFn: (bookId: string) => favoriteService.addToFavorites({ bookId }),
    onSuccess: () => {
      queryClient.invalidateQueries(['book-recommendations']);
      queryClient.invalidateQueries(['user-favorites']);
    },
  });

  // Remove from favorites mutation
  const removeFromFavoritesMutation = useMutation({
    mutationFn: (bookId: string) => favoriteService.removeFromFavorites(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries(['book-recommendations']);
      queryClient.invalidateQueries(['user-favorites']);
    },
  });

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Implement search within recommendations
      setCurrentPage(1);
    }
  };

  // Handle filter changes
  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      genre: '',
      rating: '',
      publicationYear: '',
      language: '',
      format: '',
      priceRange: '',
      availability: ''
    });
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Handle sort changes
  const handleSortChange = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle recommendation type change
  const handleRecommendationTypeChange = (type: RecommendationType) => {
    setSelectedRecommendationType(type);
    setCurrentPage(1);
  };

  // Handle favorite toggle
  const handleFavoriteToggle = async (bookId: string, isFavorited: boolean) => {
    if (isFavorited) {
      await removeFromFavoritesMutation.mutateAsync(bookId);
    } else {
      await addToFavoritesMutation.mutateAsync(bookId);
    }
  };

  const recommendations = recommendationsData?.data?.data || [];
  const pagination = recommendationsData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;
  const genres = genresData?.data || [];
  const languages = languagesData?.data || [];
  const formats = formatsData?.data || [];

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading recommendations. Please try again.</div>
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
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center">
              <SparklesIcon className="h-6 w-6 text-purple-600 mr-2" />
              Book Recommendations
            </h1>
            <p className="text-gray-600">Discover your next favorite book with AI-powered recommendations</p>
          </div>
          
          {/* Recommendation Type Selector */}
          <div className="flex space-x-2">
            {[
              { type: 'personalized', label: 'Personalized', icon: UserIcon },
              { type: 'trending', label: 'Trending', icon: ChartBarIcon },
              { type: 'new_releases', label: 'New Releases', icon: ClockIcon },
              { type: 'similar_books', label: 'Similar Books', icon: BookOpenIcon },
              { type: 'genre_based', label: 'Genre Based', icon: TagIcon }
            ].map((type) => (
              <button
                key={type.type}
                onClick={() => handleRecommendationTypeChange(type.type as RecommendationType)}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md border transition-colors ${
                  selectedRecommendationType === type.type
                    ? 'border-purple-500 bg-purple-50 text-purple-700'
                    : 'border-gray-300 hover:border-gray-400'
                }`}
              >
                <type.icon className="h-4 w-4" />
                <span className="hidden sm:inline">{type.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      {showFilters && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search within recommendations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                />
                <MagnifyingGlassIcon className="absolute left-3 top-2.5 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFiltersPanel(!showFiltersPanel)}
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
              className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="relevance-desc">Most Relevant</option>
              <option value="rating-desc">Highest Rated</option>
              <option value="rating-asc">Lowest Rated</option>
              <option value="popularity-desc">Most Popular</option>
              <option value="popularity-asc">Least Popular</option>
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="price-asc">Lowest Price</option>
              <option value="price-desc">Highest Price</option>
            </select>
          </div>

          {/* Filter Panel */}
          {showFiltersPanel && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Genre Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
                  <select
                    value={filters.genre}
                    onChange={(e) => handleFilterChange('genre', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">All Genres</option>
                    {genres.map((genre) => (
                      <option key={genre.id} value={genre.id}>
                        {genre.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
                  <select
                    value={filters.rating}
                    onChange={(e) => handleFilterChange('rating', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Any Rating</option>
                    <option value="4">4+ Stars</option>
                    <option value="3">3+ Stars</option>
                    <option value="2">2+ Stars</option>
                    <option value="1">1+ Stars</option>
                  </select>
                </div>

                {/* Publication Year Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Publication Year</label>
                  <select
                    value={filters.publicationYear}
                    onChange={(e) => handleFilterChange('publicationYear', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Any Year</option>
                    <option value="2024">2024</option>
                    <option value="2023">2023</option>
                    <option value="2022">2022</option>
                    <option value="2021">2021</option>
                    <option value="2020">2020</option>
                    <option value="older">Older</option>
                  </select>
                </div>

                {/* Language Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
                  <select
                    value={filters.language}
                    onChange={(e) => handleFilterChange('language', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Any Language</option>
                    {languages.map((language) => (
                      <option key={language.id} value={language.id}>
                        {language.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Format Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Format</label>
                  <select
                    value={filters.format}
                    onChange={(e) => handleFilterChange('format', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Any Format</option>
                    {formats.map((format) => (
                      <option key={format.id} value={format.id}>
                        {format.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Price Range Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Price Range</label>
                  <select
                    value={filters.priceRange}
                    onChange={(e) => handleFilterChange('priceRange', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Any Price</option>
                    <option value="0-10">$0 - $10</option>
                    <option value="10-20">$10 - $20</option>
                    <option value="20-30">$20 - $30</option>
                    <option value="30-50">$30 - $50</option>
                    <option value="50+">$50+</option>
                  </select>
                </div>

                {/* Availability Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Availability</label>
                  <select
                    value={filters.availability}
                    onChange={(e) => handleFilterChange('availability', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">Any Availability</option>
                    <option value="in_stock">In Stock</option>
                    <option value="limited">Limited Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                    <option value="pre_order">Pre-order</option>
                  </select>
                </div>

                {/* Clear Filters */}
                <div className="flex items-end">
                  <button
                    onClick={clearFilters}
                    className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
                  >
                    Clear All Filters
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Finding perfect books for you...</p>
        </div>
      )}

      {/* Recommendations Grid */}
      {!isLoading && recommendations.length > 0 && (
        <div className="space-y-4">
          {/* Results Count */}
          {pagination && (
            <div className="text-center text-sm text-gray-600">
              Found {pagination.total} recommendations for you
            </div>
          )}

          {/* Recommendations List */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {recommendations.map((recommendation) => (
              <div key={recommendation.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                {/* Book Cover */}
                <div className="relative">
                  <div className="aspect-[3/4] bg-gray-200 flex items-center justify-center">
                    {recommendation.book?.coverImage ? (
                      <img
                        src={recommendation.book.coverImage}
                        alt={recommendation.book.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <BookOpenIcon className="h-16 w-16 text-gray-400" />
                    )}
                  </div>
                  
                  {/* Recommendation Score Badge */}
                  <div className="absolute top-2 right-2 bg-purple-600 text-white px-2 py-1 rounded-full text-xs font-medium">
                    {Math.round((recommendation.score || 0) * 100)}% match
                  </div>

                  {/* Favorite Button */}
                  <button
                    onClick={() => handleFavoriteToggle(recommendation.book.id, recommendation.book.isFavorited || false)}
                    className={`absolute top-2 left-2 p-2 rounded-full transition-colors ${
                      recommendation.book.isFavorited
                        ? 'bg-red-500 text-white'
                        : 'bg-white/80 text-gray-600 hover:bg-red-500 hover:text-white'
                    }`}
                  >
                    <HeartIcon className="h-4 w-4" />
                  </button>
                </div>

                {/* Book Information */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 mb-2">
                    {recommendation.book.title}
                  </h3>
                  
                  <p className="text-gray-600 text-xs mb-2">
                    by {recommendation.book.author}
                  </p>

                  {/* Rating */}
                  <div className="flex items-center mb-2">
                    <div className="flex items-center">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon
                          key={i}
                          className={`h-3 w-3 ${
                            i < (recommendation.book.averageRating || 0)
                              ? 'text-yellow-400 fill-current'
                              : 'text-gray-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-gray-500 ml-1">
                      {recommendation.book.averageRating?.toFixed(1) || '0'}
                    </span>
                    <span className="text-xs text-gray-500 ml-1">
                      ({recommendation.book.reviewCount || 0})
                    </span>
                  </div>

                  {/* Recommendation Details */}
                  <div className="space-y-1 mb-3">
                    <div className="flex items-center text-xs text-gray-500">
                      <TagIcon className="h-3 w-3 mr-1" />
                      {recommendation.book.genre}
                    </div>
                    <div className="flex items-center text-xs text-gray-500">
                      <ClockIcon className="h-3 w-3 mr-1" />
                      {recommendation.book.publicationYear}
                    </div>
                    <div className="flex items-center text-xs text-gray-500">
                      <BookOpenIcon className="h-3 w-3 mr-1" />
                      {recommendation.book.format}
                    </div>
                  </div>

                  {/* Price and Actions */}
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-gray-900">
                      ${recommendation.book.price?.toFixed(2) || '0.00'}
                    </div>
                    <div className="flex space-x-2">
                      <button className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      <button className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
                        <BookmarkIcon className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Why Recommended */}
                  {recommendation.reason && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <p className="text-xs text-gray-600">
                        <span className="font-medium">Why recommended:</span> {recommendation.reason}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Recommendations Found */}
      {!isLoading && recommendations.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <SparklesIcon className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No recommendations found</h3>
          <p className="text-gray-600 mb-4">
            Try adjusting your filters or preferences to get better recommendations.
          </p>
          <button
            onClick={clearFilters}
            className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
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
                        ? 'bg-purple-600 text-white'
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
      {pagination && recommendations.length > 0 && (
        <div className="text-center text-sm text-gray-600">
          Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, pagination.total)} of {pagination.total} recommendations
        </div>
      )}
    </div>
  );
};

export default BookRecommendations;

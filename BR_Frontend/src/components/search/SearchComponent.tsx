import React, { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  MagnifyingGlassIcon, 
  FunnelIcon, 
  BookOpenIcon,
  StarIcon,
  UserIcon,
  ChatBubbleLeftIcon,
  HeartIcon
} from '@heroicons/react/24/outline';
import searchService from '@/services/searchService';
import { SearchResult, SearchFilters } from '@/services/searchService';
import { debounce } from 'lodash';

interface SearchComponentProps {
  className?: string;
  showAdvancedSearch?: boolean;
  defaultQuery?: string;
  onResultClick?: (result: SearchResult) => void;
}

const SearchComponent: React.FC<SearchComponentProps> = ({
  className = '',
  showAdvancedSearch = true,
  defaultQuery = '',
  onResultClick
}) => {
  const [searchQuery, setSearchQuery] = useState(defaultQuery);
  const [searchType, setSearchType] = useState<'all' | 'books' | 'reviews' | 'users'>('all');
  const [filters, setFilters] = useState<SearchFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<'relevance' | 'date' | 'rating' | 'popularity'>('relevance');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((query: string) => {
      if (query.trim().length >= 2) {
        setCurrentPage(1);
      }
    }, 500),
    []
  );

  // Handle search input changes
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    debouncedSearch(value);
  };

  // Fetch search results
  const { data: searchData, isLoading, error, refetch } = useQuery({
    queryKey: ['search', searchQuery, searchType, filters, currentPage, sortBy, sortOrder],
    queryFn: () => {
      if (!searchQuery.trim() || searchQuery.trim().length < 2) {
        return Promise.resolve({ success: true, data: { data: [], pagination: { total: 0, page: 1, limit: 20, totalPages: 0 } } });
      }

      const searchParams = {
        query: searchQuery.trim(),
        type: searchType,
        filters,
        page: currentPage,
        limit: 20,
        sortBy,
        sortOrder
      };

      if (searchType === 'books') {
        return searchService.searchBooks(searchParams);
      } else if (searchType === 'reviews') {
        return searchService.searchReviews(searchParams);
      } else if (searchType === 'users') {
        return searchService.searchUsers(searchParams);
      } else {
        return searchService.searchAll(searchParams);
      }
    },
    enabled: searchQuery.trim().length >= 2,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Get autocomplete suggestions
  const { data: suggestionsData } = useQuery({
    queryKey: ['search-suggestions', searchQuery],
    queryFn: () => searchService.getAutocompleteSuggestions(searchQuery),
    enabled: searchQuery.trim().length >= 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Handle search submission
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      refetch();
    }
  };

  // Handle filter changes
  const handleFilterChange = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({});
    setCurrentPage(1);
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle result click
  const handleResultClick = (result: SearchResult) => {
    onResultClick?.(result);
  };

  const results = searchData?.data?.data || [];
  const pagination = searchData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;
  const suggestions = suggestionsData?.data || [];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Search Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <form onSubmit={handleSearch} className="space-y-4">
          {/* Main Search Input */}
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search for books, reviews, users, or anything..."
              className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
            />
            <MagnifyingGlassIcon className="absolute left-4 top-3.5 h-6 w-6 text-gray-400" />
            
            {/* Search Button */}
            <button
              type="submit"
              className="absolute right-2 top-2 bg-blue-600 text-white px-4 py-1.5 rounded-md hover:bg-blue-700 transition-colors"
            >
              Search
            </button>
          </div>

          {/* Search Type and Filters */}
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search Type */}
            <div className="flex space-x-2">
              {[
                { value: 'all', label: 'All', icon: MagnifyingGlassIcon },
                { value: 'books', label: 'Books', icon: BookOpenIcon },
                { value: 'reviews', label: 'Reviews', icon: StarIcon },
                { value: 'users', label: 'Users', icon: UserIcon }
              ].map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setSearchType(type.value as any)}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-md border transition-colors ${
                    searchType === type.value
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <type.icon className="h-4 w-4" />
                  <span>{type.label}</span>
                </button>
              ))}
            </div>

            {/* Filter Toggle */}
            {showAdvancedSearch && (
              <button
                type="button"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                <FunnelIcon className="h-5 w-5 mr-2" />
                Advanced Filters
              </button>
            )}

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
              <option value="relevance-desc">Most Relevant</option>
              <option value="date-desc">Newest First</option>
              <option value="date-asc">Oldest First</option>
              <option value="rating-desc">Highest Rated</option>
              <option value="rating-asc">Lowest Rated</option>
              <option value="popularity-desc">Most Popular</option>
              <option value="popularity-asc">Least Popular</option>
            </select>
          </div>

          {/* Advanced Filters */}
          {showFilters && showAdvancedSearch && (
            <div className="pt-4 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Date Range Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date Range</label>
                  <select
                    value={filters.dateRange || ''}
                    onChange={(e) => handleFilterChange('dateRange', e.target.value || undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Any Time</option>
                    <option value="24h">Last 24 Hours</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="1y">Last Year</option>
                  </select>
                </div>

                {/* Rating Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
                  <select
                    value={filters.minRating || ''}
                    onChange={(e) => handleFilterChange('minRating', e.target.value ? Number(e.target.value) : undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Any Rating</option>
                    <option value="4">4+ Stars</option>
                    <option value="3">3+ Stars</option>
                    <option value="2">2+ Stars</option>
                    <option value="1">1+ Stars</option>
                  </select>
                </div>

                {/* Language Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Language</label>
                  <select
                    value={filters.language || ''}
                    onChange={(e) => handleFilterChange('language', e.target.value || undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Any Language</option>
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                    <option value="it">Italian</option>
                  </select>
                </div>

                {/* Format Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Format</label>
                  <select
                    value={filters.format || ''}
                    onChange={(e) => handleFilterChange('format', e.target.value || undefined)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Any Format</option>
                    <option value="hardcover">Hardcover</option>
                    <option value="paperback">Paperback</option>
                    <option value="ebook">E-Book</option>
                    <option value="audiobook">Audiobook</option>
                  </select>
                </div>
              </div>

              {/* Clear Filters */}
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
                >
                  Clear All Filters
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Search Suggestions */}
        {suggestions.length > 0 && searchQuery.trim().length >= 2 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <h4 className="text-sm font-medium text-gray-700 mb-2">Popular searches:</h4>
            <div className="flex flex-wrap gap-2">
              {suggestions.slice(0, 8).map((suggestion, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    setSearchQuery(suggestion.term);
                    refetch();
                  }}
                  className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
                >
                  {suggestion.term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Search Results */}
      {searchQuery.trim().length >= 2 && (
        <>
          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Searching...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="text-center py-8">
              <div className="text-red-600">Error performing search. Please try again.</div>
              <button 
                onClick={() => refetch()}
                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Retry
              </button>
            </div>
          )}

          {/* Results */}
          {!isLoading && !error && (
            <>
              {/* Results Count */}
              {pagination && (
                <div className="text-center text-sm text-gray-600">
                  Found {pagination.total} results for "{searchQuery}"
                </div>
              )}

              {/* Results List */}
              {results.length > 0 ? (
                <div className="space-y-4">
                  {results.map((result) => (
                    <div
                      key={result.id}
                      onClick={() => handleResultClick(result)}
                      className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow cursor-pointer"
                    >
                      {/* Result Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          {/* Result Type Icon */}
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            {result.type === 'book' && <BookOpenIcon className="h-5 w-5 text-blue-600" />}
                            {result.type === 'review' && <StarIcon className="h-5 w-5 text-yellow-600" />}
                            {result.type === 'user' && <UserIcon className="h-5 w-5 text-green-600" />}
                          </div>
                          
                          <div>
                            <h3 className="font-semibold text-lg text-gray-900">{result.title}</h3>
                            <p className="text-sm text-gray-500 capitalize">{result.type}</p>
                          </div>
                        </div>

                        {/* Relevance Score */}
                        {result.relevanceScore && (
                          <span className="text-sm text-gray-500">
                            {Math.round(result.relevanceScore * 100)}% match
                          </span>
                        )}
                      </div>

                      {/* Result Content */}
                      <p className="text-gray-700 mb-3">{result.excerpt}</p>

                      {/* Result Metadata */}
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <div className="flex items-center space-x-4">
                          {result.type === 'book' && result.book && (
                            <>
                              <span>by {result.book.author}</span>
                              <span>{result.book.genre}</span>
                              {result.book.averageRating && (
                                <span className="flex items-center">
                                  <StarIcon className="h-4 w-4 text-yellow-400 mr-1" />
                                  {result.book.averageRating.toFixed(1)}
                                </span>
                              )}
                            </>
                          )}
                          
                          {result.type === 'review' && result.review && (
                            <>
                              <span className="flex items-center">
                                <StarIcon className="h-4 w-4 text-yellow-400 mr-1" />
                                {result.review.rating}/5
                              </span>
                              <span>{result.review.helpfulCount} helpful</span>
                            </>
                          )}
                          
                          {result.type === 'user' && result.user && (
                            <>
                              <span>{result.user.reviewCount} reviews</span>
                              <span>Member since {new Date(result.user.createdAt).getFullYear()}</span>
                            </>
                          )}
                        </div>

                        <span>{new Date(result.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* No Results */
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                    <MagnifyingGlassIcon className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No results found</h3>
                  <p className="text-gray-600 mb-4">
                    Try adjusting your search terms or filters.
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
              {pagination && totalPages > 1 && (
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
              {pagination && results.length > 0 && (
                <div className="text-center text-sm text-gray-600">
                  Showing {((currentPage - 1) * 20) + 1} to {Math.min(currentPage * 20, pagination.total)} of {pagination.total} results
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default SearchComponent;

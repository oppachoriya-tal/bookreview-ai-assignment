import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ChartBarIcon, 
  BookOpenIcon, 
  StarIcon, 
  UserIcon,
  FunnelIcon,
  CalendarIcon,
  TrendingUpIcon,
  TrendingDownIcon,
  EyeIcon,
  HeartIcon,
  ChatBubbleLeftIcon,
  ClockIcon,
  TagIcon,
  GlobeAltIcon,
  CurrencyDollarIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import bookService from '@/services/bookService';
import reviewService from '@/services/reviewService';
import favoriteService from '@/services/favoriteService';
import { Book, BookStats, ReviewStats } from '@/services/bookService';

interface BookAnalyticsProps {
  className?: string;
  userId?: string;
  bookId?: string;
  showFilters?: boolean;
  timeRange?: '7d' | '30d' | '90d' | '1y' | 'all';
}

const BookAnalyticsComponent: React.FC<BookAnalyticsProps> = ({
  className = '',
  userId,
  bookId,
  showFilters = true,
  timeRange = '30d'
}) => {
  const [selectedTimeRange, setSelectedTimeRange] = useState(timeRange);
  const [selectedMetric, setSelectedMetric] = useState<'overview' | 'reviews' | 'engagement' | 'trends' | 'comparison'>('overview');
  const [filters, setFilters] = useState({
    genre: '',
    author: '',
    publicationYear: '',
    rating: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const queryClient = useQueryClient();

  // Fetch book analytics
  const { data: analyticsData, isLoading, error, refetch } = useQuery({
    queryKey: ['book-analytics', bookId, userId, selectedTimeRange, filters],
    queryFn: () => bookService.getBookAnalytics({
      bookId,
      userId,
      timeRange: selectedTimeRange,
      filters
    }),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch top performing books
  const { data: topBooksData } = useQuery({
    queryKey: ['top-books', selectedTimeRange],
    queryFn: () => bookService.getTopRatedBooks({
      timeRange: selectedTimeRange,
      limit: 10
    }),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch review trends
  const { data: reviewTrendsData } = useQuery({
    queryKey: ['review-trends', selectedTimeRange],
    queryFn: () => reviewService.getReviewTrends({
      timeRange: selectedTimeRange
    }),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Fetch genre performance
  const { data: genrePerformanceData } = useQuery({
    queryKey: ['genre-performance', selectedTimeRange],
    queryFn: () => bookService.getGenrePerformance({
      timeRange: selectedTimeRange
    }),
    staleTime: 15 * 60 * 1000, // 15 minutes
  });

  // Handle time range change
  const handleTimeRangeChange = (range: typeof selectedTimeRange) => {
    setSelectedTimeRange(range);
  };

  // Handle metric change
  const handleMetricChange = (metric: typeof selectedMetric) => {
    setSelectedMetric(metric);
  };

  // Handle filter changes
  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      genre: '',
      author: '',
      publicationYear: '',
      rating: ''
    });
  };

  const analytics = analyticsData?.data;
  const topBooks = topBooksData?.data || [];
  const reviewTrends = reviewTrendsData?.data || [];
  const genrePerformance = genrePerformanceData?.data || [];

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading analytics. Please try again.</div>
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
              <ChartBarIcon className="h-6 w-6 text-indigo-600 mr-2" />
              Book Analytics & Insights
            </h1>
            <p className="text-gray-600">Comprehensive analytics and performance metrics for books and reading patterns</p>
          </div>
          
          {/* Time Range Selector */}
          <div className="flex space-x-2">
            {[
              { value: '7d', label: '7 Days' },
              { value: '30d', label: '30 Days' },
              { value: '90d', label: '90 Days' },
              { value: '1y', label: '1 Year' },
              { value: 'all', label: 'All Time' }
            ].map((range) => (
              <button
                key={range.value}
                onClick={() => handleTimeRangeChange(range.value as any)}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  selectedTimeRange === range.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: 'Overview', icon: ChartBarIcon },
              { id: 'reviews', label: 'Reviews', icon: StarIcon },
              { id: 'engagement', label: 'Engagement', icon: HeartIcon },
              { id: 'trends', label: 'Trends', icon: TrendingUpIcon },
              { id: 'comparison', label: 'Comparison', icon: BookOpenIcon }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleMetricChange(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                  selectedMetric === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Filters */}
          {showFilters && (
            <div className="mb-6">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Filter Toggle */}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  <FunnelIcon className="h-5 w-5 mr-2" />
                  Filters
                </button>

                {/* Clear Filters */}
                <button
                  onClick={clearFilters}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 underline"
                >
                  Clear All Filters
                </button>
              </div>

              {/* Filter Panel */}
              {showFilters && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Genre Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
                      <select
                        value={filters.genre}
                        onChange={(e) => handleFilterChange('genre', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">All Genres</option>
                        <option value="fiction">Fiction</option>
                        <option value="non-fiction">Non-Fiction</option>
                        <option value="mystery">Mystery</option>
                        <option value="romance">Romance</option>
                        <option value="sci-fi">Science Fiction</option>
                        <option value="fantasy">Fantasy</option>
                      </select>
                    </div>

                    {/* Author Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Author</label>
                      <input
                        type="text"
                        value={filters.author}
                        onChange={(e) => handleFilterChange('author', e.target.value)}
                        placeholder="Filter by author..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    {/* Publication Year Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Publication Year</label>
                      <select
                        value={filters.publicationYear}
                        onChange={(e) => handleFilterChange('publicationYear', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">All Years</option>
                        <option value="2024">2024</option>
                        <option value="2023">2023</option>
                        <option value="2022">2022</option>
                        <option value="2021">2021</option>
                        <option value="2020">2020</option>
                        <option value="older">Older</option>
                      </select>
                    </div>

                    {/* Rating Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Rating</label>
                      <select
                        value={filters.rating}
                        onChange={(e) => handleFilterChange('rating', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Any Rating</option>
                        <option value="4">4+ Stars</option>
                        <option value="3">3+ Stars</option>
                        <option value="2">2+ Stars</option>
                        <option value="1">1+ Stars</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading analytics...</p>
            </div>
          )}

          {/* Content based on selected metric */}
          {!isLoading && (
            <>
              {/* Overview Tab */}
              {selectedMetric === 'overview' && (
                <div className="space-y-6">
                  {/* Key Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                      {
                        title: 'Total Books',
                        value: analytics?.totalBooks || 0,
                        icon: BookOpenIcon,
                        color: 'bg-blue-500',
                        change: '+12%',
                        trend: 'up'
                      },
                      {
                        title: 'Total Reviews',
                        value: analytics?.totalReviews || 0,
                        icon: StarIcon,
                        color: 'bg-yellow-500',
                        change: '+8%',
                        trend: 'up'
                      },
                      {
                        title: 'Active Readers',
                        value: analytics?.activeReaders || 0,
                        icon: UserIcon,
                        color: 'bg-green-500',
                        change: '+15%',
                        trend: 'up'
                      },
                      {
                        title: 'Avg Rating',
                        value: analytics?.averageRating?.toFixed(1) || '0.0',
                        icon: StarIconSolid,
                        color: 'bg-purple-500',
                        change: '+0.2',
                        trend: 'up'
                      }
                    ].map((metric) => (
                      <div key={metric.title} className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="flex items-center">
                          <div className={`p-3 rounded-full ${metric.color}`}>
                            <metric.icon className="h-6 w-6 text-white" />
                          </div>
                          <div className="ml-4">
                            <p className="text-sm font-medium text-gray-600">{metric.title}</p>
                            <p className="text-2xl font-semibold text-gray-900">{metric.value}</p>
                          </div>
                        </div>
                        <div className="mt-4 flex items-center">
                          {metric.trend === 'up' ? (
                            <TrendingUpIcon className="h-4 w-4 text-green-500" />
                          ) : (
                            <TrendingDownIcon className="h-4 w-4 text-red-500" />
                          )}
                          <span className={`ml-2 text-sm font-medium ${
                            metric.trend === 'up' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {metric.change}
                          </span>
                          <span className="ml-2 text-sm text-gray-500">from last period</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Top Performing Books */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Top Performing Books</h3>
                    <div className="space-y-4">
                      {topBooks.slice(0, 5).map((book, index) => (
                        <div key={book.id} className="flex items-center space-x-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium text-indigo-600">#{index + 1}</span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{book.title}</p>
                            <p className="text-sm text-gray-500">{book.author}</p>
                          </div>
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <div className="flex items-center">
                              <StarIcon className="h-4 w-4 text-yellow-400 mr-1" />
                              {book.averageRating?.toFixed(1) || '0'}
                            </div>
                            <span>{book.reviewCount || 0} reviews</span>
                            <span>{book.favoriteCount || 0} favorites</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Genre Performance */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Genre Performance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {genrePerformance.slice(0, 6).map((genre) => (
                        <div key={genre.name} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <TagIcon className="h-4 w-4 text-gray-400 mr-2" />
                            <span className="text-sm font-medium text-gray-900">{genre.name}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-medium text-gray-900">{genre.bookCount} books</p>
                            <p className="text-xs text-gray-500">Avg: {genre.averageRating?.toFixed(1) || '0'} ⭐</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Reviews Tab */}
              {selectedMetric === 'reviews' && (
                <div className="space-y-6">
                  {/* Review Statistics */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      {
                        title: 'Total Reviews',
                        value: analytics?.totalReviews || 0,
                        icon: StarIcon,
                        color: 'bg-yellow-500'
                      },
                      {
                        title: 'Average Rating',
                        value: analytics?.averageRating?.toFixed(1) || '0.0',
                        icon: StarIconSolid,
                        color: 'bg-purple-500'
                      },
                      {
                        title: 'Review Growth',
                        value: '+15%',
                        icon: TrendingUpIcon,
                        color: 'bg-green-500'
                      }
                    ].map((stat) => (
                      <div key={stat.title} className="bg-white border border-gray-200 rounded-lg p-6 text-center">
                        <div className={`inline-flex p-3 rounded-full ${stat.color} mb-4`}>
                          <stat.icon className="h-6 w-6 text-white" />
                        </div>
                        <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                        <p className="text-sm text-gray-600">{stat.title}</p>
                      </div>
                    ))}
                  </div>

                  {/* Rating Distribution */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Rating Distribution</h3>
                    <div className="space-y-3">
                      {[5, 4, 3, 2, 1].map((rating) => {
                        const count = analytics?.ratingDistribution?.[rating] || 0;
                        const total = analytics?.totalReviews || 1;
                        const percentage = Math.round((count / total) * 100);
                        
                        return (
                          <div key={rating} className="flex items-center space-x-4">
                            <div className="flex items-center w-16">
                              <span className="text-sm font-medium text-gray-900">{rating}</span>
                              <StarIcon className="h-4 w-4 text-yellow-400 ml-1" />
                            </div>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-yellow-400 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                            <div className="w-20 text-right">
                              <span className="text-sm font-medium text-gray-900">{count}</span>
                              <span className="text-sm text-gray-500 ml-1">({percentage}%)</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recent Reviews */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Reviews</h3>
                    <div className="space-y-4">
                      {reviewTrends.slice(0, 5).map((review) => (
                        <div key={review.id} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                          <div className="flex-shrink-0">
                            <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                              <UserIcon className="h-5 w-5 text-indigo-600" />
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="text-sm font-medium text-gray-900">{review.authorName}</span>
                              <div className="flex items-center">
                                {[...Array(5)].map((_, i) => (
                                  <StarIcon
                                    key={i}
                                    className={`h-4 w-4 ${
                                      i < (review.rating || 0)
                                        ? 'text-yellow-400 fill-current'
                                        : 'text-gray-300'
                                    }`}
                                  />
                                ))}
                              </div>
                              <span className="text-sm text-gray-500">{review.rating}/5</span>
                            </div>
                            <p className="text-sm text-gray-700">{review.content}</p>
                            <p className="text-xs text-gray-500 mt-2">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Engagement Tab */}
              {selectedMetric === 'engagement' && (
                <div className="space-y-6">
                  {/* Engagement Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                      {
                        title: 'Total Favorites',
                        value: analytics?.totalFavorites || 0,
                        icon: HeartIcon,
                        color: 'bg-red-500'
                      },
                      {
                        title: 'Total Views',
                        value: analytics?.totalViews || 0,
                        icon: EyeIcon,
                        color: 'bg-blue-500'
                      },
                      {
                        title: 'Total Comments',
                        value: analytics?.totalComments || 0,
                        icon: ChatBubbleLeftIcon,
                        color: 'bg-green-500'
                      },
                      {
                        title: 'Reading Time',
                        value: `${analytics?.averageReadingTime || 0} min`,
                        icon: ClockIcon,
                        color: 'bg-purple-500'
                      }
                    ].map((metric) => (
                      <div key={metric.title} className="bg-white border border-gray-200 rounded-lg p-6 text-center">
                        <div className={`inline-flex p-3 rounded-full ${metric.color} mb-4`}>
                          <metric.icon className="h-6 w-6 text-white" />
                        </div>
                        <p className="text-2xl font-semibold text-gray-900">{metric.value}</p>
                        <p className="text-sm text-gray-600">{metric.title}</p>
                      </div>
                    ))}
                  </div>

                  {/* Engagement Trends */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Engagement Trends</h3>
                    <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">Chart visualization would go here</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Trends Tab */}
              {selectedMetric === 'trends' && (
                <div className="space-y-6">
                  {/* Trend Indicators */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">Popular Genres</h3>
                      <div className="space-y-3">
                        {genrePerformance.slice(0, 5).map((genre) => (
                          <div key={genre.name} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900">{genre.name}</span>
                            <div className="flex items-center space-x-2">
                              <TrendingUpIcon className="h-4 w-4 text-green-500" />
                              <span className="text-sm text-green-600">+{Math.floor(Math.random() * 20) + 5}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">Emerging Authors</h3>
                      <div className="space-y-3">
                        {topBooks.slice(0, 5).map((book) => (
                          <div key={book.id} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900">{book.author}</span>
                            <div className="flex items-center space-x-2">
                              <TrendingUpIcon className="h-4 w-4 text-green-500" />
                              <span className="text-sm text-green-600">+{Math.floor(Math.random() * 30) + 10}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Time Series Chart */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Reading Activity Over Time</h3>
                    <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">Time series chart would go here</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Comparison Tab */}
              {selectedMetric === 'comparison' && (
                <div className="space-y-6">
                  {/* Comparison Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">This Period vs Last Period</h3>
                      <div className="space-y-4">
                        {[
                          { metric: 'Books Added', current: 45, previous: 38, change: '+18%' },
                          { metric: 'Reviews Written', current: 120, previous: 95, change: '+26%' },
                          { metric: 'Favorites Added', current: 89, previous: 72, change: '+24%' },
                          { metric: 'Active Users', current: 156, previous: 134, change: '+16%' }
                        ].map((item) => (
                          <div key={item.metric} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900">{item.metric}</span>
                            <div className="flex items-center space-x-4">
                              <span className="text-sm text-gray-600">{item.previous}</span>
                              <span className="text-sm text-gray-900 font-medium">→</span>
                              <span className="text-sm text-gray-900 font-medium">{item.current}</span>
                              <span className="text-sm text-green-600 font-medium">{item.change}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-gray-200 rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Benchmarks</h3>
                      <div className="space-y-4">
                        {[
                          { metric: 'Avg Rating', value: '4.2', benchmark: '4.0', status: 'above' },
                          { metric: 'Review Rate', value: '15%', benchmark: '12%', status: 'above' },
                          { metric: 'Engagement', value: '78%', benchmark: '75%', status: 'above' },
                          { metric: 'Retention', value: '82%', benchmark: '80%', status: 'above' }
                        ].map((item) => (
                          <div key={item.metric} className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-900">{item.metric}</span>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-medium text-gray-900">{item.value}</span>
                              <span className="text-sm text-gray-500">vs {item.benchmark}</span>
                              <span className={`text-sm font-medium ${
                                item.status === 'above' ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {item.status === 'above' ? '✓' : '✗'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Comparison Chart */}
                  <div className="bg-white border border-gray-200 rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Performance Comparison</h3>
                    <div className="h-64 bg-gray-50 rounded-lg flex items-center justify-center">
                      <p className="text-gray-500">Comparison chart would go here</p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookAnalyticsComponent;

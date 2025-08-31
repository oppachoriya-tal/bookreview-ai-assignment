import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  BookOpenIcon, 
  StarIcon, 
  HeartIcon, 
  PlusIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  BookmarkIcon,
  ClockIcon,
  CheckCircleIcon,
  PauseIcon,
  PlayIcon,
  TrashIcon,
  EyeIcon,
  ChartBarIcon,
  CalendarIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import favoriteService from '@/services/favoriteService';
import bookService from '@/services/bookService';
import { ReadingList, ReadingStatus, CreateReadingListData } from '@/services/favoriteService';

interface ReadingListProps {
  className?: string;
  userId?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  limit?: number;
}

const ReadingListComponent: React.FC<ReadingListProps> = ({
  className = '',
  userId,
  showFilters = true,
  showPagination = true,
  limit = 20
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    status: '',
    genre: '',
    priority: '',
    dateAdded: '',
    estimatedCompletion: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'title' | 'author' | 'status' | 'priority' | 'dateAdded' | 'progress'>('dateAdded');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [selectedBook, setSelectedBook] = useState<any>(null);
  const [readingProgress, setReadingProgress] = useState(0);
  const [showProgressModal, setShowProgressModal] = useState(false);
  const queryClient = useQueryClient();

  // Fetch reading list
  const { data: readingListData, isLoading, error, refetch } = useQuery({
    queryKey: ['reading-list', userId, currentPage, filters, sortBy, sortOrder, limit],
    queryFn: () => favoriteService.getReadingList(userId, {
      page: currentPage,
      limit,
      filters,
      sortBy,
      sortOrder
    }),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch available genres for filtering
  const { data: genresData } = useQuery({
    queryKey: ['genres'],
    queryFn: () => bookService.getGenres(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });

  // Update reading progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: ({ bookId, progress, status }: { bookId: string; progress: number; status: ReadingStatus }) => 
      favoriteService.updateReadingProgress(bookId, { progress, status }),
    onSuccess: () => {
      queryClient.invalidateQueries(['reading-list']);
      setShowProgressModal(false);
      setSelectedBook(null);
    },
  });

  // Remove from reading list mutation
  const removeFromReadingListMutation = useMutation({
    mutationFn: (bookId: string) => favoriteService.removeFromReadingList(bookId),
    onSuccess: () => {
      queryClient.invalidateQueries(['reading-list']);
    },
  });

  // Update reading status mutation
  const updateStatusMutation = useMutation({
    mutationFn: ({ bookId, status }: { bookId: string; status: ReadingStatus }) => 
      favoriteService.updateReadingStatus(bookId, status),
    onSuccess: () => {
      queryClient.invalidateQueries(['reading-list']);
    },
  });

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Implement search within reading list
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
      status: '',
      genre: '',
      priority: '',
      dateAdded: '',
      estimatedCompletion: ''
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

  // Handle progress update
  const handleProgressUpdate = (book: any) => {
    setSelectedBook(book);
    setReadingProgress(book.readingProgress || 0);
    setShowProgressModal(true);
  };

  // Submit progress update
  const submitProgressUpdate = () => {
    if (selectedBook) {
      updateProgressMutation.mutate({
        bookId: selectedBook.id,
        progress: readingProgress,
        status: readingProgress >= 100 ? 'completed' : 'in_progress'
      });
    }
  };

  // Handle status change
  const handleStatusChange = (bookId: string, newStatus: ReadingStatus) => {
    updateStatusMutation.mutate({ bookId, status: newStatus });
  };

  // Handle priority change
  const handlePriorityChange = (bookId: string, priority: 'low' | 'medium' | 'high') => {
    // Update priority logic
  };

  const readingList = readingListData?.data?.data || [];
  const pagination = readingListData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;
  const genres = genresData?.data || [];

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading reading list. Please try again.</div>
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
              <BookOpenIcon className="h-6 w-6 text-blue-600 mr-2" />
              My Reading List
            </h1>
            <p className="text-gray-600">Track your reading progress and manage your book collection</p>
          </div>
          
          <div className="flex space-x-3">
            <button 
              onClick={() => setShowAddBookModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="h-4 w-4 mr-2 inline" />
              Add Book
            </button>
            <button className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors">
              <ChartBarIcon className="h-4 w-4 mr-2 inline" />
              Reading Stats
            </button>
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
                  placeholder="Search your reading list..."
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
              onClick={() => setShowFilters(!showFilters)}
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
              <option value="dateAdded-desc">Recently Added</option>
              <option value="dateAdded-asc">Oldest Added</option>
              <option value="title-asc">Title A-Z</option>
              <option value="title-desc">Title Z-A</option>
              <option value="author-asc">Author A-Z</option>
              <option value="author-desc">Author Z-A</option>
              <option value="status-asc">Status</option>
              <option value="priority-desc">Priority</option>
              <option value="progress-desc">Progress</option>
            </select>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {/* Status Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <select
                    value={filters.status}
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="to_read">To Read</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="paused">Paused</option>
                    <option value="abandoned">Abandoned</option>
                  </select>
                </div>

                {/* Genre Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
                  <select
                    value={filters.genre}
                    onChange={(e) => handleFilterChange('genre', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Genres</option>
                    {genres.map((genre) => (
                      <option key={genre.id} value={genre.id}>
                        {genre.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Priority Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Priority</label>
                  <select
                    value={filters.priority}
                    onChange={(e) => handleFilterChange('priority', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Priorities</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                {/* Date Added Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date Added</label>
                  <select
                    value={filters.dateAdded}
                    onChange={(e) => handleFilterChange('dateAdded', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Any Time</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="1y">Last Year</option>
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
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your reading list...</p>
        </div>
      )}

      {/* Reading List */}
      {!isLoading && readingList.length > 0 && (
        <div className="space-y-4">
          {/* Results Count */}
          {pagination && (
            <div className="text-center text-sm text-gray-600">
              {pagination.total} book{pagination.total !== 1 ? 's' : ''} in your reading list
            </div>
          )}

          {/* Reading List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {readingList.map((item) => (
              <div key={item.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                {/* Book Cover */}
                <div className="relative">
                  <div className="aspect-[3/4] bg-gray-200 flex items-center justify-center">
                    {item.book?.coverImage ? (
                      <img
                        src={item.book.coverImage}
                        alt={item.book.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <BookOpenIcon className="h-16 w-16 text-gray-400" />
                    )}
                  </div>
                  
                  {/* Status Badge */}
                  <div className={`absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium ${
                    item.status === 'completed' ? 'bg-green-600 text-white' :
                    item.status === 'in_progress' ? 'bg-blue-600 text-white' :
                    item.status === 'paused' ? 'bg-yellow-600 text-white' :
                    item.status === 'abandoned' ? 'bg-red-600 text-white' :
                    'bg-gray-600 text-white'
                  }`}>
                    {item.status.replace('_', ' ')}
                  </div>

                  {/* Priority Badge */}
                  {item.priority && (
                    <div className={`absolute top-2 left-2 px-2 py-1 rounded-full text-xs font-medium ${
                      item.priority === 'high' ? 'bg-red-600 text-white' :
                      item.priority === 'medium' ? 'bg-yellow-600 text-white' :
                      'bg-green-600 text-white'
                    }`}>
                      {item.priority}
                    </div>
                  )}
                </div>

                {/* Book Information */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 mb-2">
                    {item.book.title}
                  </h3>
                  
                  <p className="text-gray-600 text-xs mb-2">
                    by {item.book.author}
                  </p>

                  {/* Reading Progress */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                      <span>Progress</span>
                      <span>{item.readingProgress || 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${item.readingProgress || 0}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Book Details */}
                  <div className="space-y-1 mb-3">
                    <div className="flex items-center text-xs text-gray-500">
                      <TagIcon className="h-3 w-3 mr-1" />
                      {item.book.genre}
                    </div>
                    <div className="flex items-center text-xs text-gray-500">
                      <CalendarIcon className="h-3 w-3 mr-1" />
                      Added {new Date(item.dateAdded).toLocaleDateString()}
                    </div>
                    {item.estimatedCompletion && (
                      <div className="flex items-center text-xs text-gray-500">
                        <ClockIcon className="h-3 w-3 mr-1" />
                        Complete by {new Date(item.estimatedCompletion).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleProgressUpdate(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        title="Update Progress"
                      >
                        <ChartBarIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleStatusChange(item.id, 'completed')}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-md transition-colors"
                        title="Mark Complete"
                      >
                        <CheckCircleIcon className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleStatusChange(item.id, 'paused')}
                        className="p-2 text-yellow-600 hover:bg-yellow-50 rounded-md transition-colors"
                        title="Pause Reading"
                      >
                        <PauseIcon className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromReadingListMutation.mutate(item.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                      title="Remove from List"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Books Found */}
      {!isLoading && readingList.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpenIcon className="h-8 w-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Your reading list is empty</h3>
          <p className="text-gray-600 mb-4">
            Start building your reading list by adding books you want to read.
          </p>
          <button
            onClick={() => setShowAddBookModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Add Your First Book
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
      {pagination && readingList.length > 0 && (
        <div className="text-center text-sm text-gray-600">
          Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, pagination.total)} of {pagination.total} books
        </div>
      )}

      {/* Progress Update Modal */}
      {showProgressModal && selectedBook && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Update Reading Progress</h3>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Progress: {readingProgress}%
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={readingProgress}
                onChange={(e) => setReadingProgress(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowProgressModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={submitProgressUpdate}
                disabled={updateProgressMutation.isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {updateProgressMutation.isLoading ? 'Updating...' : 'Update Progress'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReadingListComponent;

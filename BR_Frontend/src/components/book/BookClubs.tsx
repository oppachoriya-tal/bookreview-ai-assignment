import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  UserGroupIcon, 
  ChatBubbleLeftIcon, 
  BookOpenIcon, 
  PlusIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  CalendarIcon,
  MapPinIcon,
  UsersIcon,
  StarIcon,
  HeartIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  ClockIcon,
  TagIcon
} from '@heroicons/react/24/outline';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import bookService from '@/services/bookService';
import { BookClub, BookClubMember, BookClubDiscussion } from '@/services/bookService';

interface BookClubsProps {
  className?: string;
  userId?: string;
  showFilters?: boolean;
  showPagination?: boolean;
  limit?: number;
}

const BookClubsComponent: React.FC<BookClubsProps> = ({
  className = '',
  userId,
  showFilters = true,
  showPagination = true,
  limit = 20
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({
    category: '',
    status: '',
    memberCount: '',
    meetingFrequency: '',
    location: ''
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'memberCount' | 'createdAt' | 'activity' | 'rating'>('activity');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedClub, setSelectedClub] = useState<BookClub | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showDiscussionModal, setShowDiscussionModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'clubs' | 'discussions' | 'my-clubs'>('clubs');
  const queryClient = useQueryClient();

  // Fetch book clubs
  const { data: clubsData, isLoading, error, refetch } = useQuery({
    queryKey: ['book-clubs', currentPage, filters, sortBy, sortOrder, limit],
    queryFn: () => bookService.getBookClubs({
      page: currentPage,
      limit,
      filters,
      sortBy,
      sortOrder
    }),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Fetch user's book clubs
  const { data: userClubsData } = useQuery({
    queryKey: ['user-book-clubs', userId],
    queryFn: () => bookService.getUserBookClubs(userId),
    enabled: !!userId && activeTab === 'my-clubs',
    staleTime: 2 * 60 * 1000,
  });

  // Fetch book club discussions
  const { data: discussionsData } = useQuery({
    queryKey: ['book-club-discussions', currentPage, limit],
    queryFn: () => bookService.getBookClubDiscussions({
      page: currentPage,
      limit
    }),
    enabled: activeTab === 'discussions',
    staleTime: 2 * 60 * 1000,
  });

  // Join book club mutation
  const joinClubMutation = useMutation({
    mutationFn: (clubId: string) => bookService.joinBookClub(clubId),
    onSuccess: () => {
      queryClient.invalidateQueries(['book-clubs']);
      queryClient.invalidateQueries(['user-book-clubs']);
      setShowJoinModal(false);
      setSelectedClub(null);
    },
  });

  // Leave book club mutation
  const leaveClubMutation = useMutation({
    mutationFn: (clubId: string) => bookService.leaveBookClub(clubId),
    onSuccess: () => {
      queryClient.invalidateQueries(['book-clubs']);
      queryClient.invalidateQueries(['user-book-clubs']);
    },
  });

  // Create discussion mutation
  const createDiscussionMutation = useMutation({
    mutationFn: (data: { clubId: string; title: string; content: string }) => 
      bookService.createBookClubDiscussion(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['book-club-discussions']);
      setShowDiscussionModal(false);
    },
  });

  // Handle search
  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Implement search within book clubs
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
      category: '',
      status: '',
      memberCount: '',
      meetingFrequency: '',
      location: ''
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

  // Handle join club
  const handleJoinClub = (club: BookClub) => {
    setSelectedClub(club);
    setShowJoinModal(true);
  };

  // Handle leave club
  const handleLeaveClub = (clubId: string) => {
    if (confirm('Are you sure you want to leave this book club?')) {
      leaveClubMutation.mutate(clubId);
    }
  };

  // Handle create discussion
  const handleCreateDiscussion = (clubId: string) => {
    setSelectedClub({ id: clubId } as BookClub);
    setShowDiscussionModal(true);
  };

  const clubs = clubsData?.data?.data || [];
  const userClubs = userClubsData?.data || [];
  const discussions = discussionsData?.data?.data || [];
  const pagination = clubsData?.data?.pagination;
  const totalPages = pagination?.totalPages || 1;

  if (error) {
    return (
      <div className={`text-center py-8 ${className}`}>
        <div className="text-red-600">Error loading book clubs. Please try again.</div>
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
              <UserGroupIcon className="h-6 w-6 text-green-600 mr-2" />
              Book Clubs & Discussions
            </h1>
            <p className="text-gray-600">Join book clubs, participate in discussions, and connect with fellow readers</p>
          </div>
          
          <div className="flex space-x-3">
            <button 
              onClick={() => setShowCreateModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              <PlusIcon className="h-4 w-4 mr-2 inline" />
              Create Club
            </button>
            <button className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors">
              <ChatBubbleLeftIcon className="h-4 w-4 mr-2 inline" />
              Start Discussion
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'clubs', label: 'All Clubs', icon: UserGroupIcon },
              { id: 'discussions', label: 'Discussions', icon: ChatBubbleLeftIcon },
              { id: 'my-clubs', label: 'My Clubs', icon: UsersIcon }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center ${
                  activeTab === tab.id
                    ? 'border-green-500 text-green-600'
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
          {/* Search and Filters */}
          {showFilters && (
            <div className="mb-6">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Search */}
                <div className="flex-1">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={`Search ${activeTab === 'clubs' ? 'book clubs' : activeTab === 'discussions' ? 'discussions' : 'your clubs'}...`}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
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
                  className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                >
                  <option value="activity-desc">Most Active</option>
                  <option value="activity-asc">Least Active</option>
                  <option value="memberCount-desc">Most Members</option>
                  <option value="memberCount-asc">Least Members</option>
                  <option value="createdAt-desc">Recently Created</option>
                  <option value="createdAt-asc">Oldest Created</option>
                  <option value="rating-desc">Highest Rated</option>
                  <option value="rating-asc">Lowest Rated</option>
                </select>
              </div>

              {/* Filter Panel */}
              {showFilters && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Category Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                      <select
                        value={filters.category}
                        onChange={(e) => handleFilterChange('category', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">All Categories</option>
                        <option value="fiction">Fiction</option>
                        <option value="non-fiction">Non-Fiction</option>
                        <option value="mystery">Mystery</option>
                        <option value="romance">Romance</option>
                        <option value="sci-fi">Science Fiction</option>
                        <option value="fantasy">Fantasy</option>
                        <option value="biography">Biography</option>
                        <option value="history">History</option>
                      </select>
                    </div>

                    {/* Status Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                      <select
                        value={filters.status}
                        onChange={(e) => handleFilterChange('status', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="invite_only">Invite Only</option>
                        <option value="public">Public</option>
                      </select>
                    </div>

                    {/* Member Count Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Members</label>
                      <select
                        value={filters.memberCount}
                        onChange={(e) => handleFilterChange('memberCount', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">Any Size</option>
                        <option value="1-10">1-10 members</option>
                        <option value="11-25">11-25 members</option>
                        <option value="26-50">26-50 members</option>
                        <option value="50+">50+ members</option>
                      </select>
                    </div>

                    {/* Meeting Frequency Filter */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Meetings</label>
                      <select
                        value={filters.meetingFrequency}
                        onChange={(e) => handleFilterChange('meetingFrequency', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">Any Frequency</option>
                        <option value="weekly">Weekly</option>
                        <option value="biweekly">Bi-weekly</option>
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="flexible">Flexible</option>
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
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading book clubs...</p>
            </div>
          )}

          {/* Content based on active tab */}
          {!isLoading && (
            <>
              {/* Book Clubs Tab */}
              {activeTab === 'clubs' && (
                <div className="space-y-4">
                  {clubs.length > 0 ? (
                    <>
                      {/* Results Count */}
                      {pagination && (
                        <div className="text-center text-sm text-gray-600">
                          Found {pagination.total} book club{pagination.total !== 1 ? 's' : ''}
                        </div>
                      )}

                      {/* Clubs Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {clubs.map((club) => (
                          <div key={club.id} className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                            {/* Club Header */}
                            <div className="p-4 border-b border-gray-200">
                              <div className="flex items-start justify-between mb-3">
                                <h3 className="font-semibold text-gray-900 text-lg">{club.name}</h3>
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                  club.status === 'active' ? 'bg-green-100 text-green-800' :
                                  club.status === 'invite_only' ? 'bg-purple-100 text-purple-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {club.status}
                                </span>
                              </div>
                              
                              <p className="text-gray-600 text-sm mb-3">{club.description}</p>
                              
                              {/* Club Stats */}
                              <div className="flex items-center justify-between text-sm text-gray-500">
                                <div className="flex items-center">
                                  <UsersIcon className="h-4 w-4 mr-1" />
                                  {club.memberCount} members
                                </div>
                                <div className="flex items-center">
                                  <StarIcon className="h-4 w-4 mr-1 text-yellow-400" />
                                  {club.rating?.toFixed(1) || '0'}
                                </div>
                              </div>
                            </div>

                            {/* Club Details */}
                            <div className="p-4 space-y-3">
                              <div className="flex items-center text-sm text-gray-600">
                                <TagIcon className="h-4 w-4 mr-2" />
                                {club.category}
                              </div>
                              <div className="flex items-center text-sm text-gray-600">
                                <CalendarIcon className="h-4 w-4 mr-2" />
                                {club.meetingFrequency} meetings
                              </div>
                              {club.location && (
                                <div className="flex items-center text-sm text-gray-600">
                                  <MapPinIcon className="h-4 w-4 mr-2" />
                                  {club.location}
                                </div>
                              )}
                              <div className="flex items-center text-sm text-gray-600">
                                <ClockIcon className="h-4 w-4 mr-2" />
                                Created {new Date(club.createdAt).toLocaleDateString()}
                              </div>
                            </div>

                            {/* Club Actions */}
                            <div className="p-4 border-t border-gray-200">
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleJoinClub(club)}
                                  className="flex-1 bg-green-600 text-white px-3 py-2 rounded-md hover:bg-green-700 transition-colors text-sm"
                                >
                                  Join Club
                                </button>
                                <button className="p-2 text-gray-400 hover:text-blue-600 transition-colors">
                                  <EyeIcon className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-12">
                      <UserGroupIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No book clubs found</h3>
                      <p className="text-gray-600 mb-4">
                        Try adjusting your search criteria or filters.
                      </p>
                      <button
                        onClick={clearFilters}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                      >
                        Clear Filters
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Discussions Tab */}
              {activeTab === 'discussions' && (
                <div className="space-y-4">
                  {discussions.length > 0 ? (
                    <div className="space-y-4">
                      {discussions.map((discussion) => (
                        <div key={discussion.id} className="bg-white border border-gray-200 rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <h3 className="font-semibold text-gray-900">{discussion.title}</h3>
                              <p className="text-sm text-gray-600">in {discussion.clubName}</p>
                            </div>
                            <span className="text-xs text-gray-500">
                              {new Date(discussion.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          
                          <p className="text-gray-700 mb-3">{discussion.content}</p>
                          
                          <div className="flex items-center justify-between text-sm text-gray-500">
                            <div className="flex items-center space-x-4">
                              <span>by {discussion.authorName}</span>
                              <span>{discussion.replyCount} replies</span>
                            </div>
                            <button className="text-blue-600 hover:text-blue-700">
                              View Discussion
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <ChatBubbleLeftIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No discussions found</h3>
                      <p className="text-gray-600 mb-4">
                        Start a discussion in your book club!
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* My Clubs Tab */}
              {activeTab === 'my-clubs' && (
                <div className="space-y-4">
                  {userClubs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {userClubs.map((club) => (
                        <div key={club.id} className="bg-white border border-gray-200 rounded-lg shadow-sm">
                          <div className="p-4">
                            <h3 className="font-semibold text-gray-900 text-lg mb-2">{club.name}</h3>
                            <p className="text-gray-600 text-sm mb-3">{club.description}</p>
                            
                            <div className="flex items-center justify-between text-sm text-gray-500 mb-3">
                              <span>{club.memberCount} members</span>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                club.memberRole === 'admin' ? 'bg-red-100 text-red-800' :
                                club.memberRole === 'moderator' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                              }`}>
                                {club.memberRole}
                              </span>
                            </div>
                            
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleCreateDiscussion(club.id)}
                                className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm"
                              >
                                Start Discussion
                              </button>
                              <button
                                onClick={() => handleLeaveClub(club.id)}
                                className="px-3 py-2 text-red-600 hover:bg-red-50 rounded-md transition-colors text-sm"
                              >
                                Leave
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <UsersIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">You haven't joined any book clubs yet</h3>
                      <p className="text-gray-600 mb-4">
                        Join a book club to start participating in discussions!
                      </p>
                      <button
                        onClick={() => setActiveTab('clubs')}
                        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                      >
                        Browse Clubs
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* Pagination */}
          {showPagination && pagination && totalPages > 1 && activeTab === 'clubs' && (
            <div className="mt-6 flex justify-center">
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
                            ? 'bg-green-600 text-white'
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
          {pagination && clubs.length > 0 && activeTab === 'clubs' && (
            <div className="text-center text-sm text-gray-600">
              Showing {((currentPage - 1) * limit) + 1} to {Math.min(currentPage * limit, pagination.total)} of {pagination.total} book clubs
            </div>
          )}
        </div>
      </div>

      {/* Join Club Modal */}
      {showJoinModal && selectedClub && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Join Book Club</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to join "{selectedClub.name}"? You'll be able to participate in discussions and meetings.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowJoinModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => joinClubMutation.mutate(selectedClub.id)}
                disabled={joinClubMutation.isLoading}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {joinClubMutation.isLoading ? 'Joining...' : 'Join Club'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Discussion Modal */}
      {showDiscussionModal && selectedClub && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-2xl mx-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Start a Discussion</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              createDiscussionMutation.mutate({
                clubId: selectedClub.id,
                title: formData.get('title') as string,
                content: formData.get('content') as string
              });
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Discussion Title</label>
                  <input
                    type="text"
                    name="title"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Enter discussion title..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Content</label>
                  <textarea
                    name="content"
                    required
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                    placeholder="Share your thoughts, questions, or discussion points..."
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowDiscussionModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createDiscussionMutation.isLoading}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
                >
                  {createDiscussionMutation.isLoading ? 'Creating...' : 'Start Discussion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookClubsComponent;

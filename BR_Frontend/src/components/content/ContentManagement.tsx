import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon,
  CheckIcon,
  XMarkIcon,
  ClockIcon,
  DocumentDuplicateIcon,
  ArchiveBoxIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon as ClockIconSolid,
  UserIcon,
  CalendarIcon,
  TagIcon,
  GlobeAltIcon,
  ChartBarIcon,
  CogIcon,
  FilterIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import contentService from '@/services/contentService';
import RichTextEditor from './RichTextEditor';

interface ContentManagementProps {
  className?: string;
}

const ContentManagement: React.FC<ContentManagementProps> = ({ className = '' }) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'all' | 'drafts' | 'published' | 'pending' | 'moderation'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showWorkflowModal, setShowWorkflowModal] = useState(false);
  const [showModerationModal, setShowModerationModal] = useState(false);
  const [selectedContent, setSelectedContent] = useState<contentService.Content | null>(null);
  const [filters, setFilters] = useState<contentService.ContentFilters>({
    status: '',
    type: '',
    author: '',
    dateFrom: '',
    dateTo: '',
    tags: [],
    search: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'title' | 'createdAt' | 'updatedAt' | 'status' | 'author'>('updatedAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Form handling
  const { control, handleSubmit, reset, watch, setValue, formState: { errors } } = useForm<contentService.CreateContentData>({
    defaultValues: {
      title: '',
      content: '',
      excerpt: '',
      type: 'article',
      status: 'draft',
      tags: [],
      seoTitle: '',
      seoDescription: '',
      seoKeywords: '',
      ogImage: '',
      isPublic: true,
      allowComments: true,
      publishDate: '',
      authorId: '',
      categoryId: '',
      featured: false
    }
  });

  const watchedContent = watch('content');

  // Queries
  const { data: contentData, isLoading: isLoadingContent, error: contentError } = useQuery({
    queryKey: ['content', activeTab, filters, sortBy, sortOrder, currentPage, pageSize],
    queryFn: () => contentService.getContent({
      ...filters,
      page: currentPage,
      limit: pageSize,
      sortBy,
      sortOrder
    })
  });

  const { data: contentStats } = useQuery({
    queryKey: ['content-stats'],
    queryFn: contentService.getContentStats
  });

  const { data: contentTypes } = useQuery({
    queryKey: ['content-types'],
    queryFn: contentService.getContentTypes
  });

  const { data: moderationQueue } = useQuery({
    queryKey: ['moderation-queue'],
    queryFn: contentService.getModerationQueue,
    enabled: activeTab === 'moderation'
  });

  // Mutations
  const createContentMutation = useMutation({
    mutationFn: contentService.createContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
      setShowCreateModal(false);
      reset();
    }
  });

  const updateContentMutation = useMutation({
    mutationFn: contentService.updateContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
      setShowEditModal(false);
      setSelectedContent(null);
    }
  });

  const publishContentMutation = useMutation({
    mutationFn: contentService.publishContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
    }
  });

  const deleteContentMutation = useMutation({
    mutationFn: contentService.deleteContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      queryClient.invalidateQueries({ queryKey: ['content-stats'] });
    }
  });

  const moderateContentMutation = useMutation({
    mutationFn: contentService.moderateContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      queryClient.invalidateQueries({ queryKey: ['moderation-queue'] });
    }
  });

  // Handlers
  const handleCreateContent = (data: contentService.CreateContentData) => {
    createContentMutation.mutate(data);
  };

  const handleUpdateContent = (data: contentService.UpdateContentData) => {
    if (selectedContent) {
      updateContentMutation.mutate({
        id: selectedContent.id,
        ...data
      });
    }
  };

  const handleEditContent = (content: contentService.Content) => {
    setSelectedContent(content);
    setValue('title', content.title);
    setValue('content', content.content);
    setValue('excerpt', content.excerpt || '');
    setValue('type', content.type);
    setValue('status', content.status);
    setValue('tags', content.tags || []);
    setValue('seoTitle', content.seoTitle || '');
    setValue('seoDescription', content.seoDescription || '');
    setValue('seoKeywords', content.seoKeywords || '');
    setValue('ogImage', content.ogImage || '');
    setValue('isPublic', content.isPublic);
    setValue('allowComments', content.allowComments);
    setValue('publishDate', content.publishDate || '');
    setValue('authorId', content.authorId);
    setValue('categoryId', content.categoryId || '');
    setValue('featured', content.featured);
    setShowEditModal(true);
  };

  const handlePublishContent = (contentId: string) => {
    publishContentMutation.mutate(contentId);
  };

  const handleDeleteContent = (contentId: string) => {
    if (window.confirm('Are you sure you want to delete this content? This action cannot be undone.')) {
      deleteContentMutation.mutate(contentId);
    }
  };

  const handleModerateContent = (contentId: string, action: 'approve' | 'reject', reason?: string) => {
    moderateContentMutation.mutate({
      contentId,
      action,
      reason,
      moderatorId: 'current-user-id' // This would come from auth context
    });
  };

  const handleFilterChange = (key: keyof contentService.ContentFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', icon: ClockIcon },
      published: { color: 'bg-green-100 text-green-800', icon: CheckCircleIcon },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: ExclamationTriangleIcon },
      rejected: { color: 'bg-red-100 text-red-800', icon: XCircleIcon },
      archived: { color: 'bg-gray-100 text-gray-600', icon: ArchiveBoxIcon }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="h-3 w-3" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getContentTypeIcon = (type: string) => {
    const typeIcons: Record<string, React.ComponentType<any>> = {
      article: DocumentDuplicateIcon,
      blog: DocumentDuplicateIcon,
      guide: DocumentDuplicateIcon,
      review: DocumentDuplicateIcon,
      news: DocumentDuplicateIcon
    };

    const Icon = typeIcons[type] || DocumentDuplicateIcon;
    return <Icon className="h-5 w-5" />;
  };

  if (contentError) {
    return (
      <div className="text-center py-12">
        <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading content</h3>
        <p className="text-gray-600">Please try again later.</p>
      </div>
    );
  }

  return (
    <div className={`content-management ${className}`}>
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Content Management</h1>
            <p className="text-gray-600">Create, edit, and manage your content</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <PlusIcon className="h-5 w-5" />
            Create Content
          </button>
        </div>
      </div>

      {/* Stats Overview */}
      {contentStats && (
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{contentStats.totalContent}</div>
              <div className="text-sm text-gray-600">Total Content</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{contentStats.publishedContent}</div>
              <div className="text-sm text-gray-600">Published</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">{contentStats.draftContent}</div>
              <div className="text-sm text-gray-600">Drafts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{contentStats.pendingModeration}</div>
              <div className="text-sm text-gray-600">Pending Review</div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {[
            { key: 'all', label: 'All Content', count: contentStats?.totalContent },
            { key: 'drafts', label: 'Drafts', count: contentStats?.draftContent },
            { key: 'published', label: 'Published', count: contentStats?.publishedContent },
            { key: 'pending', label: 'Pending', count: contentStats?.pendingContent },
            { key: 'moderation', label: 'Moderation', count: contentStats?.pendingModeration }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2.5 rounded-full text-xs font-medium">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* Filters and Search */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <MagnifyingGlassIcon className="h-5 w-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search content..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <FilterIcon className="h-4 w-4" />
              Filters
              {showFilters ? <ChevronUpIcon className="h-4 w-4" /> : <ChevronDownIcon className="h-4 w-4" />}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={10}>10 per page</option>
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
            </select>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
            </select>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="article">Article</option>
              <option value="blog">Blog</option>
              <option value="guide">Guide</option>
              <option value="review">Review</option>
              <option value="news">News</option>
            </select>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="From date"
            />
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="To date"
            />
          </div>
        )}
      </div>

      {/* Content List */}
      <div className="bg-white">
        {isLoadingContent ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading content...</p>
          </div>
        ) : contentData?.items && contentData.items.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {contentData.items.map((content) => (
              <div key={content.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      {getContentTypeIcon(content.type)}
                      <h3 className="text-lg font-medium text-gray-900 truncate">{content.title}</h3>
                      {getStatusBadge(content.status)}
                      {content.featured && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-gray-600 text-sm mb-2 line-clamp-2">
                      {content.excerpt || 'No excerpt available'}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserIcon className="h-4 w-4" />
                        {content.authorName || 'Unknown Author'}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="h-4 w-4" />
                        {new Date(content.updatedAt).toLocaleDateString()}
                      </span>
                      {content.tags && content.tags.length > 0 && (
                        <span className="flex items-center gap-1">
                          <TagIcon className="h-4 w-4" />
                          {content.tags.slice(0, 3).join(', ')}
                          {content.tags.length > 3 && ` +${content.tags.length - 3}`}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => {
                        setSelectedContent(content);
                        setShowPreviewModal(true);
                      }}
                      className="p-2 text-gray-400 hover:text-gray-600"
                      title="Preview"
                    >
                      <EyeIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleEditContent(content)}
                      className="p-2 text-gray-400 hover:text-blue-600"
                      title="Edit"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    {content.status === 'draft' && (
                      <button
                        onClick={() => handlePublishContent(content.id)}
                        className="p-2 text-gray-400 hover:text-green-600"
                        title="Publish"
                      >
                        <CheckIcon className="h-5 w-5" />
                      </button>
                    )}
                    {content.status === 'pending' && (
                      <button
                        onClick={() => setShowModerationModal(true)}
                        className="p-2 text-gray-400 hover:text-yellow-600"
                        title="Moderate"
                      >
                        <CogIcon className="h-5 w-5" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteContent(content.id)}
                      className="p-2 text-gray-400 hover:text-red-600"
                      title="Delete"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <DocumentDuplicateIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No content found</h3>
            <p className="text-gray-600">Get started by creating your first piece of content.</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {contentData && contentData.totalPages > 1 && (
        <div className="bg-white border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, contentData.totalItems)} of {contentData.totalItems} results
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <span className="px-3 py-2 text-sm text-gray-700">
                Page {currentPage} of {contentData.totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(contentData.totalPages, prev + 1))}
                disabled={currentPage === contentData.totalPages}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Content Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Create New Content</h2>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit(handleCreateContent)} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                  <Controller
                    name="title"
                    control={control}
                    rules={{ required: 'Title is required' }}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter content title"
                      />
                    )}
                  />
                  {errors.title && <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type *</label>
                  <Controller
                    name="type"
                    control={control}
                    rules={{ required: 'Type is required' }}
                    render={({ field }) => (
                      <select
                        {...field}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="article">Article</option>
                        <option value="blog">Blog Post</option>
                        <option value="guide">Guide</option>
                        <option value="review">Review</option>
                        <option value="news">News</option>
                      </select>
                    )}
                  />
                  {errors.type && <p className="text-red-600 text-sm mt-1">{errors.type.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Excerpt</label>
                  <Controller
                    name="excerpt"
                    control={control}
                    render={({ field }) => (
                      <textarea
                        {...field}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Brief description of the content"
                      />
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Tags</label>
                  <Controller
                    name="tags"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="tag1, tag2, tag3"
                        onChange={(e) => field.onChange(e.target.value.split(',').map(tag => tag.trim()))}
                      />
                    )}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Content *</label>
                <Controller
                  name="content"
                  control={control}
                  rules={{ required: 'Content is required' }}
                  render={({ field }) => (
                    <RichTextEditor
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Start writing your content..."
                      className="min-h-[400px]"
                    />
                  )}
                />
                {errors.content && <p className="text-red-600 text-sm mt-1">{errors.content.message}</p>}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SEO Title</label>
                  <Controller
                    name="seoTitle"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="SEO optimized title"
                      />
                    )}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">SEO Description</label>
                  <Controller
                    name="seoDescription"
                    control={control}
                    render={({ field }) => (
                      <textarea
                        {...field}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Meta description for search engines"
                      />
                    )}
                  />
                </div>
              </div>

              <div className="flex items-center gap-6">
                <label className="flex items-center">
                  <Controller
                    name="isPublic"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    )}
                  />
                  <span className="ml-2 text-sm text-gray-700">Make content public</span>
                </label>

                <label className="flex items-center">
                  <Controller
                    name="allowComments"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    )}
                  />
                  <span className="ml-2 text-sm text-gray-700">Allow comments</span>
                </label>

                <label className="flex items-center">
                  <Controller
                    name="featured"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                    )}
                  />
                  <span className="ml-2 text-sm text-gray-700">Featured content</span>
                </label>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createContentMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {createContentMutation.isPending ? 'Creating...' : 'Create Content'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Content Modal */}
      {showEditModal && selectedContent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Edit Content</h2>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit(handleUpdateContent)} className="p-6 space-y-6">
              {/* Same form fields as create modal */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Title *</label>
                  <Controller
                    name="title"
                    control={control}
                    rules={{ required: 'Title is required' }}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="text"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    )}
                  />
                </div>
                {/* Add other form fields similarly */}
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateContentMutation.isPending}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {updateContentMutation.isPending ? 'Updating...' : 'Update Content'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && selectedContent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Content Preview</h2>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{selectedContent.title}</h1>
              {selectedContent.excerpt && (
                <p className="text-lg text-gray-600 mb-6">{selectedContent.excerpt}</p>
              )}
              <div 
                className="prose max-w-none"
                dangerouslySetInnerHTML={{ __html: selectedContent.content }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Moderation Modal */}
      {showModerationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Content Moderation</h2>
              <button
                onClick={() => setShowModerationModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-600">Review the content and take appropriate action.</p>
              <div className="flex space-x-3">
                <button
                  onClick={() => {
                    if (selectedContent) {
                      handleModerateContent(selectedContent.id, 'approve');
                    }
                    setShowModerationModal(false);
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Approve
                </button>
                <button
                  onClick={() => {
                    if (selectedContent) {
                      handleModerateContent(selectedContent.id, 'reject');
                    }
                    setShowModerationModal(false);
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  Reject
                </button>
                <button
                  onClick={() => setShowModerationModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContentManagement;

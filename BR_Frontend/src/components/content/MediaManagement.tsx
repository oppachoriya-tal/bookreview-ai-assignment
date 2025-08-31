import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  DownloadIcon,
  CogIcon,
  FilterIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PhotoIcon,
  VideoCameraIcon,
  MusicalNoteIcon,
  DocumentIcon,
  FolderIcon
} from '@heroicons/react/24/outline';
import mediaService from '@/services/mediaService';

interface MediaManagementProps {
  className?: string;
}

const MediaManagement: React.FC<MediaManagementProps> = ({ className = '' }) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'all' | 'images' | 'videos' | 'audio' | 'documents'>('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<mediaService.Media | null>(null);
  const [filters, setFilters] = useState<mediaService.MediaFilters>({
    type: '',
    size: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'size' | 'uploadDate' | 'type'>('uploadDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [isUploading, setIsUploading] = useState(false);

  // Queries
  const { data: mediaData, isLoading, error } = useQuery({
    queryKey: ['media', activeTab, filters, sortBy, sortOrder, currentPage, pageSize],
    queryFn: () => mediaService.getMedia({
      ...filters,
      page: currentPage,
      limit: pageSize,
      sortBy,
      sortOrder
    })
  });

  const { data: mediaStats } = useQuery({
    queryKey: ['media-stats'],
    queryFn: mediaService.getMediaStats
  });

  const { data: storageQuota } = useQuery({
    queryKey: ['storage-quota'],
    queryFn: mediaService.getStorageQuota
  });

  // Mutations
  const uploadMediaMutation = useMutation({
    mutationFn: mediaService.uploadFile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media'] });
      queryClient.invalidateQueries({ queryKey: ['media-stats'] });
      queryClient.invalidateQueries({ queryKey: ['storage-quota'] });
      setShowUploadModal(false);
      setIsUploading(false);
      setUploadProgress({});
    }
  });

  const deleteMediaMutation = useMutation({
    mutationFn: mediaService.deleteMedia,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['media'] });
      queryClient.invalidateQueries({ queryKey: ['media-stats'] });
      queryClient.invalidateQueries({ queryKey: ['storage-quota'] });
    }
  });

  // Handlers
  const handleFileUpload = async (files: FileList) => {
    setIsUploading(true);
    const fileArray = Array.from(files);
    
    try {
      for (const file of fileArray) {
        const validation = mediaService.validateFile(file);
        if (!validation.isValid) {
          alert(`File ${file.name}: ${validation.errors.join(', ')}`);
          continue;
        }

        await uploadMediaMutation.mutateAsync(
          file,
          { title: file.name },
          [],
          [],
          (progress) => {
            setUploadProgress(prev => ({
              ...prev,
              [file.name]: progress.percentage
            }));
          }
        );
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Please try again.');
    }
  };

  const handleDeleteMedia = (mediaId: string) => {
    if (window.confirm('Are you sure you want to delete this media? This action cannot be undone.')) {
      deleteMediaMutation.mutate(mediaId);
    }
  };

  const handleFilterChange = (key: keyof mediaService.MediaFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const getMediaIcon = (mimeType: string) => {
    if (mediaService.isImage(mimeType)) return PhotoIcon;
    if (mediaService.isVideo(mimeType)) return VideoCameraIcon;
    if (mediaService.isAudio(mimeType)) return MusicalNoteIcon;
    if (mediaService.isDocument(mimeType)) return DocumentIcon;
    return FolderIcon;
  };

  const getMediaTypeColor = (mimeType: string) => {
    if (mediaService.isImage(mimeType)) return 'text-blue-600 bg-blue-100';
    if (mediaService.isVideo(mimeType)) return 'text-purple-600 bg-purple-100';
    if (mediaService.isAudio(mimeType)) return 'text-green-600 bg-green-100';
    if (mediaService.isDocument(mimeType)) return 'text-orange-600 bg-orange-100';
    return 'text-gray-600 bg-gray-100';
  };

  if (error) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 mb-2">Error loading media</h3>
        <p className="text-gray-600">Please try again later.</p>
      </div>
    );
  }

  return (
    <div className={`media-management ${className}`}>
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Media Management</h1>
            <p className="text-gray-600">Upload, organize, and manage your media files</p>
          </div>
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            <PlusIcon className="h-5 w-5" />
            Upload Media
          </button>
        </div>
      </div>

      {/* Stats and Storage */}
      {mediaStats && storageQuota && (
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{mediaStats.totalFiles}</div>
              <div className="text-sm text-gray-600">Total Files</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{mediaStats.totalSize}</div>
              <div className="text-sm text-gray-600">Total Size</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{mediaStats.images}</div>
              <div className="text-sm text-gray-600">Images</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{storageQuota.usedPercentage}%</div>
              <div className="text-sm text-gray-600">Storage Used</div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {[
            { key: 'all', label: 'All Media', count: mediaStats?.totalFiles },
            { key: 'images', label: 'Images', count: mediaStats?.images },
            { key: 'videos', label: 'Videos', count: mediaStats?.videos },
            { key: 'audio', label: 'Audio', count: mediaStats?.audio },
            { key: 'documents', label: 'Documents', count: mediaStats?.documents }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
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
                placeholder="Search media..."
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
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
              <option value="audio">Audio</option>
              <option value="document">Documents</option>
            </select>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => handleFilterChange('dateTo', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      {/* Media Grid */}
      <div className="bg-white p-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading media...</p>
          </div>
        ) : mediaData?.items && mediaData.items.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
            {mediaData.items.map((media) => {
              const Icon = getMediaIcon(media.mimeType);
              const typeColor = getMediaTypeColor(media.mimeType);
              
              return (
                <div key={media.id} className="group relative">
                  <div className="aspect-square bg-gray-100 rounded-lg border border-gray-200 overflow-hidden hover:border-blue-500 transition-colors">
                    {mediaService.isImage(media.mimeType) ? (
                      <img
                        src={media.url}
                        alt={media.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Icon className="h-12 w-12 text-gray-400" />
                      </div>
                    )}
                    
                    {/* Overlay Actions */}
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => window.open(media.url, '_blank')}
                          className="p-2 bg-white rounded-full text-gray-700 hover:bg-gray-100"
                          title="View"
                        >
                          <EyeIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedMedia(media);
                            setShowEditModal(true);
                          }}
                          className="p-2 bg-white rounded-full text-gray-700 hover:bg-gray-100"
                          title="Edit"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteMedia(media.id)}
                          className="p-2 bg-white rounded-full text-gray-700 hover:bg-gray-100"
                          title="Delete"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-2">
                    <div className="text-xs text-gray-600 truncate" title={media.title}>
                      {media.title}
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${typeColor}`}>
                        {mediaService.getFileType(media.mimeType)}
                      </span>
                      <span>{mediaService.formatFileSize(media.size)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12">
            <FolderIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No media found</h3>
            <p className="text-gray-600">Upload your first media file to get started.</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {mediaData && mediaData.totalPages > 1 && (
        <div className="bg-white border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, mediaData.totalItems)} of {mediaData.totalItems} results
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
                Page {currentPage} of {mediaData.totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(mediaData.totalPages, prev + 1))}
                disabled={currentPage === mediaData.totalPages}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Upload Media</h2>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <PlusIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
                  onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer">
                  <PlusIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-lg font-medium text-gray-900 mb-2">Drop files here or click to upload</p>
                  <p className="text-sm text-gray-600">Supports images, videos, audio, and documents</p>
                </label>
              </div>
              {isUploading && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Uploading files...</p>
                  {Object.entries(uploadProgress).map(([filename, progress]) => (
                    <div key={filename} className="mb-2">
                      <div className="flex justify-between text-sm text-gray-600 mb-1">
                        <span>{filename}</span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${progress}%` }}></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MediaManagement;

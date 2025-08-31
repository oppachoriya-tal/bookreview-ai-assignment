import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  PlusIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  CheckIcon,
  XMarkIcon,
  ClockIcon,
  UserIcon,
  CalendarIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowRightIcon,
  CogIcon,
  FilterIcon,
  MagnifyingGlassIcon,
  ChevronDownIcon,
  ChevronUpIcon
} from '@heroicons/react/24/outline';
import contentService from '@/services/contentService';

interface PublishingWorkflowsProps {
  className?: string;
}

const PublishingWorkflows: React.FC<PublishingWorkflowsProps> = ({ className = '' }) => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'workflows' | 'approvals' | 'scheduled' | 'templates'>('workflows');
  const [showCreateWorkflowModal, setShowCreateWorkflowModal] = useState(false);
  const [showEditWorkflowModal, setShowEditWorkflowModal] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState<contentService.PublishingWorkflow | null>(null);
  const [selectedApproval, setSelectedApproval] = useState<contentService.ApprovalItem | null>(null);
  const [filters, setFilters] = useState({
    status: '',
    assignee: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Queries
  const { data: workflowsData, isLoading: isLoadingWorkflows } = useQuery({
    queryKey: ['publishing-workflows', activeTab, filters, currentPage, pageSize],
    queryFn: () => contentService.getPublishingWorkflows({
      ...filters,
      page: currentPage,
      limit: pageSize
    }),
    enabled: activeTab === 'workflows'
  });

  const { data: approvalsData, isLoading: isLoadingApprovals } = useQuery({
    queryKey: ['publishing-approvals', activeTab, filters, currentPage, pageSize],
    queryFn: () => contentService.getApprovals({
      ...filters,
      page: currentPage,
      limit: pageSize
    }),
    enabled: activeTab === 'approvals'
  });

  const { data: scheduledData, isLoading: isLoadingScheduled } = useQuery({
    queryKey: ['publishing-scheduled', activeTab, filters, currentPage, pageSize],
    queryFn: () => contentService.getScheduledContent({
      ...filters,
      page: currentPage,
      limit: pageSize
    }),
    enabled: activeTab === 'scheduled'
  });

  const { data: templatesData, isLoading: isLoadingTemplates } = useQuery({
    queryKey: ['publishing-templates', activeTab, filters, currentPage, pageSize],
    queryFn: () => contentService.getPublishingTemplates({
      ...filters,
      page: currentPage,
      limit: pageSize
    }),
    enabled: activeTab === 'templates'
  });

  // Mutations
  const createWorkflowMutation = useMutation({
    mutationFn: contentService.createPublishingWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publishing-workflows'] });
      setShowCreateWorkflowModal(false);
    }
  });

  const updateWorkflowMutation = useMutation({
    mutationFn: contentService.updatePublishingWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publishing-workflows'] });
      setShowEditWorkflowModal(false);
      setSelectedWorkflow(null);
    }
  });

  const deleteWorkflowMutation = useMutation({
    mutationFn: contentService.deletePublishingWorkflow,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publishing-workflows'] });
    }
  });

  const approveContentMutation = useMutation({
    mutationFn: contentService.approveContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publishing-approvals'] });
      setShowApprovalModal(false);
      setSelectedApproval(null);
    }
  });

  const rejectContentMutation = useMutation({
    mutationFn: contentService.rejectContent,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['publishing-approvals'] });
      setShowApprovalModal(false);
      setSelectedApproval(null);
    }
  });

  // Handlers
  const handleCreateWorkflow = (data: contentService.CreatePublishingWorkflowData) => {
    createWorkflowMutation.mutate(data);
  };

  const handleUpdateWorkflow = (data: contentService.UpdatePublishingWorkflowData) => {
    if (selectedWorkflow) {
      updateWorkflowMutation.mutate({
        id: selectedWorkflow.id,
        ...data
      });
    }
  };

  const handleDeleteWorkflow = (workflowId: string) => {
    if (window.confirm('Are you sure you want to delete this workflow? This action cannot be undone.')) {
      deleteWorkflowMutation.mutate(workflowId);
    }
  };

  const handleApproval = (approvalId: string, action: 'approve' | 'reject', reason?: string) => {
    if (action === 'approve') {
      approveContentMutation.mutate({ approvalId, reason });
    } else {
      rejectContentMutation.mutate({ approvalId, reason });
    }
  };

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', icon: ClockIcon },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: ExclamationTriangleIcon },
      approved: { color: 'bg-green-100 text-green-800', icon: CheckCircleIcon },
      rejected: { color: 'bg-red-100 text-red-800', icon: XCircleIcon },
      published: { color: 'bg-blue-100 text-blue-800', icon: CheckCircleIcon },
      scheduled: { color: 'bg-purple-100 text-purple-800', icon: CalendarIcon }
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

  const getCurrentData = () => {
    switch (activeTab) {
      case 'workflows':
        return { data: workflowsData, isLoading: isLoadingWorkflows };
      case 'approvals':
        return { data: approvalsData, isLoading: isLoadingApprovals };
      case 'scheduled':
        return { data: scheduledData, isLoading: isLoadingScheduled };
      case 'templates':
        return { data: templatesData, isLoading: isLoadingTemplates };
      default:
        return { data: null, isLoading: false };
    }
  };

  const { data, isLoading } = getCurrentData();

  return (
    <div className={`publishing-workflows ${className}`}>
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Publishing Workflows</h1>
            <p className="text-gray-600">Manage content publishing processes and approvals</p>
          </div>
          {activeTab === 'workflows' && (
            <button
              onClick={() => setShowCreateWorkflowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              <PlusIcon className="h-5 w-5" />
              Create Workflow
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {[
            { key: 'workflows', label: 'Workflows' },
            { key: 'approvals', label: 'Pending Approvals' },
            { key: 'scheduled', label: 'Scheduled Content' },
            { key: 'templates', label: 'Templates' }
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
                placeholder="Search..."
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
        </div>

        {showFilters && (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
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

      {/* Content List */}
      <div className="bg-white">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        ) : data?.items && data.items.length > 0 ? (
          <div className="divide-y divide-gray-200">
            {activeTab === 'workflows' && data.items.map((workflow: contentService.PublishingWorkflow) => (
              <div key={workflow.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <DocumentDuplicateIcon className="h-5 w-5 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900">{workflow.name}</h3>
                      {getStatusBadge(workflow.status)}
                    </div>
                    <p className="text-gray-600 text-sm mb-2">{workflow.description}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserIcon className="h-4 w-4" />
                        {workflow.createdBy}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="h-4 w-4" />
                        {new Date(workflow.createdAt).toLocaleDateString()}
                      </span>
                      <span>{workflow.stages?.length || 0} stages</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => {
                        setSelectedWorkflow(workflow);
                        setShowEditWorkflowModal(true);
                      }}
                      className="p-2 text-gray-400 hover:text-blue-600"
                      title="Edit"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteWorkflow(workflow.id)}
                      className="p-2 text-gray-400 hover:text-red-600"
                      title="Delete"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {activeTab === 'approvals' && data.items.map((approval: contentService.ApprovalItem) => (
              <div key={approval.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <DocumentDuplicateIcon className="h-5 w-5 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900">{approval.contentTitle}</h3>
                      {getStatusBadge(approval.status)}
                    </div>
                    <p className="text-gray-600 text-sm mb-2">Waiting for approval from {approval.approverName}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserIcon className="h-4 w-4" />
                        {approval.authorName}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="h-4 w-4" />
                        {new Date(approval.createdAt).toLocaleDateString()}
                      </span>
                      <span>Priority: {approval.priority}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => {
                        setSelectedApproval(approval);
                        setShowApprovalModal(true);
                      }}
                      className="p-2 text-gray-400 hover:text-blue-600"
                      title="Review"
                    >
                      <EyeIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {activeTab === 'scheduled' && data.items.map((item: any) => (
              <div key={item.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <DocumentDuplicateIcon className="h-5 w-5 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900">{item.title}</h3>
                      {getStatusBadge('scheduled')}
                    </div>
                    <p className="text-gray-600 text-sm mb-2">Scheduled for {new Date(item.publishDate).toLocaleString()}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserIcon className="h-4 w-4" />
                        {item.authorName}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="h-4 w-4" />
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {activeTab === 'templates' && data.items.map((template: any) => (
              <div key={template.id} className="px-6 py-4 hover:bg-gray-50">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <DocumentDuplicateIcon className="h-5 w-5 text-gray-400" />
                      <h3 className="text-lg font-medium text-gray-900">{template.name}</h3>
                    </div>
                    <p className="text-gray-600 text-sm mb-2">{template.description}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <UserIcon className="h-4 w-4" />
                        {template.createdBy}
                      </span>
                      <span className="flex items-center gap-1">
                        <CalendarIcon className="h-4 w-4" />
                        {new Date(template.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => {
                        setSelectedWorkflow(template);
                        setShowEditWorkflowModal(true);
                      }}
                      className="p-2 text-gray-400 hover:text-blue-600"
                      title="Edit"
                    >
                      <PencilIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteWorkflow(template.id)}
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
            <h3 className="text-lg font-medium text-gray-900 mb-2">No items found</h3>
            <p className="text-gray-600">Get started by creating your first workflow.</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="bg-white border-t border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, data.totalItems)} of {data.totalItems} results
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
                Page {currentPage} of {data.totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(data.totalPages, prev + 1))}
                disabled={currentPage === data.totalPages}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Workflow Modal */}
      {showCreateWorkflowModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Create Publishing Workflow</h2>
              <button
                onClick={() => setShowCreateWorkflowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleCreateWorkflow({
                  name: formData.get('name') as string,
                  description: formData.get('description') as string,
                  stages: [],
                  isActive: true
                });
              }}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Workflow Name</label>
                    <input
                      name="name"
                      type="text"
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter workflow name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                    <textarea
                      name="description"
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Describe the workflow"
                    />
                  </div>
                </div>
                <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowCreateWorkflowModal(false)}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Create Workflow
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Approval Modal */}
      {showApprovalModal && selectedApproval && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full mx-4">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h2 className="text-xl font-semibold text-gray-900">Review Content</h2>
              <button
                onClick={() => setShowApprovalModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">{selectedApproval.contentTitle}</h3>
                <p className="text-gray-600 text-sm mb-4">{selectedApproval.contentExcerpt}</p>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-gray-700">Author:</span> {selectedApproval.authorName}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Priority:</span> {selectedApproval.priority}
                  </div>
                  <div>
                    <span className="font-medium text-gray-700">Submitted:</span> {new Date(selectedApproval.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div className="flex space-x-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleApproval(selectedApproval.id, 'approve')}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  <CheckIcon className="h-4 w-4 inline mr-2" />
                  Approve
                </button>
                <button
                  onClick={() => handleApproval(selectedApproval.id, 'reject')}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                >
                  <XMarkIcon className="h-4 w-4 inline mr-2" />
                  Reject
                </button>
                <button
                  onClick={() => setShowApprovalModal(false)}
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

export default PublishingWorkflows;

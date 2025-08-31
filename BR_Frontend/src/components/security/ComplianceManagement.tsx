import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  DocumentTextIcon, 
  CheckCircleIcon, 
  ExclamationTriangleIcon, 
  XCircleIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  PlusIcon,
  FunnelIcon,
  DownloadIcon,
  ChartBarIcon,
  ClockIcon,
  UserIcon,
  DocumentDuplicateIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import complianceService from '@/services/complianceService';
import { 
  ComplianceFramework, 
  ComplianceRequirement, 
  ComplianceAssessment, 
  ComplianceFinding,
  ComplianceReport,
  ComplianceFilters 
} from '@/services/complianceService';

const ComplianceManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'frameworks' | 'requirements' | 'assessments' | 'reports'>('frameworks');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<ComplianceFilters>({
    page: 1,
    limit: 20,
    sortBy: 'lastUpdated',
    sortOrder: 'desc'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const queryClient = useQueryClient();

  // Fetch compliance data
  const { data: frameworksData, isLoading: frameworksLoading } = useQuery({
    queryKey: ['compliance-frameworks', filters],
    queryFn: () => complianceService.getFrameworks(filters),
    enabled: activeTab === 'frameworks'
  });

  const { data: requirementsData, isLoading: requirementsLoading } = useQuery({
    queryKey: ['compliance-requirements', filters],
    queryFn: () => complianceService.getRequirements(undefined, filters),
    enabled: activeTab === 'requirements'
  });

  const { data: assessmentsData, isLoading: assessmentsLoading } = useQuery({
    queryKey: ['compliance-assessments', filters],
    queryFn: () => complianceService.getAssessments(filters),
    enabled: activeTab === 'assessments'
  });

  const { data: reportsData, isLoading: reportsLoading } = useQuery({
    queryKey: ['compliance-reports', filters],
    queryFn: () => complianceService.getReports(filters),
    enabled: activeTab === 'reports'
  });

  const { data: statsData } = useQuery({
    queryKey: ['compliance-stats'],
    queryFn: () => complianceService.getComplianceStats(),
    refetchInterval: 60000
  });

  // Mutations
  const deleteFrameworkMutation = useMutation({
    mutationFn: (id: string) => complianceService.deleteFramework(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-frameworks'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-stats'] });
    }
  });

  const deleteRequirementMutation = useMutation({
    mutationFn: (id: string) => complianceService.deleteRequirement(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-requirements'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-stats'] });
    }
  });

  const deleteAssessmentMutation = useMutation({
    mutationFn: (id: string) => complianceService.deleteAssessment(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-assessments'] });
      queryClient.invalidateQueries({ queryKey: ['compliance-stats'] });
    }
  });

  const deleteReportMutation = useMutation({
    mutationFn: (id: string) => complianceService.deleteReport(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['compliance-reports'] });
    }
  });

  // Handle filters
  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setFilters(prev => ({ ...prev, search: value, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      page: 1,
      limit: 20,
      sortBy: 'lastUpdated',
      sortOrder: 'desc'
    });
    setSearchTerm('');
  };

  // Handle pagination
  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  // Handle bulk actions
  const handleBulkAction = (action: string) => {
    if (selectedItems.length === 0) return;
    
    switch (action) {
      case 'delete':
        selectedItems.forEach(id => {
          switch (activeTab) {
            case 'frameworks':
              deleteFrameworkMutation.mutate(id);
              break;
            case 'requirements':
              deleteRequirementMutation.mutate(id);
              break;
            case 'assessments':
              deleteAssessmentMutation.mutate(id);
              break;
            case 'reports':
              deleteReportMutation.mutate(id);
              break;
          }
        });
        break;
    }
    setSelectedItems([]);
  };

  // Get risk level color
  const getRiskLevelColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'deprecated': return 'text-red-600 bg-red-100';
      case 'draft': return 'text-yellow-600 bg-yellow-100';
      case 'compliant': return 'text-green-600 bg-green-100';
      case 'non_compliant': return 'text-red-600 bg-red-100';
      case 'partially_compliant': return 'text-yellow-600 bg-yellow-100';
      case 'exempt': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const isLoading = frameworksLoading || requirementsLoading || assessmentsLoading || reportsLoading;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Compliance Management</h1>
              <p className="text-gray-600 mt-2">Manage compliance frameworks, requirements, assessments, and reports</p>
            </div>
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                <FunnelIcon className="h-4 w-4 mr-2" />
                Filters
              </button>
              <button className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700">
                <DownloadIcon className="h-4 w-4 mr-2" />
                Export
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          {statsData && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <DocumentTextIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Total Frameworks</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.totalFrameworks}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircleIcon className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Compliant Requirements</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.compliantRequirements}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-red-100 rounded-lg">
                    <XCircleIcon className="h-6 w-6 text-red-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Non-Compliant</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.nonCompliantRequirements}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <ChartBarIcon className="h-6 w-6 text-purple-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Avg Compliance Score</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.averageComplianceScore.toFixed(1)}%</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="bg-white rounded-lg shadow mb-6 p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search frameworks, requirements..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <select
                  value={filters.category || ''}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Categories</option>
                  <option value="security">Security</option>
                  <option value="privacy">Privacy</option>
                  <option value="financial">Financial</option>
                  <option value="industry">Industry</option>
                  <option value="international">International</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="deprecated">Deprecated</option>
                  <option value="draft">Draft</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Risk Level</label>
                <select
                  value={filters.riskLevel || ''}
                  onChange={(e) => handleFilterChange('riskLevel', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Risk Levels</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
              >
                Clear Filters
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              {[
                { id: 'frameworks', label: 'Frameworks', count: frameworksData?.pagination.total || 0 },
                { id: 'requirements', label: 'Requirements', count: requirementsData?.pagination.total || 0 },
                { id: 'assessments', label: 'Assessments', count: assessmentsData?.pagination.total || 0 },
                { id: 'reports', label: 'Reports', count: reportsData?.pagination.total || 0 }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  {tab.label}
                  <span className="ml-2 bg-gray-100 text-gray-900 py-0.5 px-2.5 rounded-full text-xs font-medium">
                    {tab.count}
                  </span>
                </button>
              ))}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {/* Bulk Actions */}
            {selectedItems.length > 0 && (
              <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-800">
                    {selectedItems.length} item(s) selected
                  </span>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleBulkAction('delete')}
                      className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      Delete Selected
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Content */}
            {isLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : (
              <div>
                {/* Frameworks Tab */}
                {activeTab === 'frameworks' && frameworksData && (
                  <div className="space-y-4">
                    {frameworksData.data.map((framework: ComplianceFramework) => (
                      <div key={framework.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(framework.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems(prev => [...prev, framework.id]);
                                } else {
                                  setSelectedItems(prev => prev.filter(id => id !== framework.id));
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(framework.status)}`}>
                                  {framework.status}
                                </span>
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskLevelColor(framework.riskLevel)}`}>
                                  {framework.riskLevel}
                                </span>
                                <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                                  {framework.category}
                                </span>
                              </div>
                              <h3 className="text-lg font-medium text-gray-900 mt-1">{framework.name} v{framework.version}</h3>
                              <p className="text-gray-600 mt-1">{framework.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Requirements: {framework.requirements.length}</span>
                                <span>Controls: {framework.controls.length}</span>
                                <span>Updated: {new Date(framework.lastUpdated).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <PencilIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteFrameworkMutation.mutate(framework.id)}
                              className="p-2 text-red-400 hover:text-red-600"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Requirements Tab */}
                {activeTab === 'requirements' && requirementsData && (
                  <div className="space-y-4">
                    {requirementsData.data.map((requirement: ComplianceRequirement) => (
                      <div key={requirement.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(requirement.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems(prev => [...prev, requirement.id]);
                                } else {
                                  setSelectedItems(prev => prev.filter(id => id !== requirement.id));
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(requirement.status)}`}>
                                  {requirement.status}
                                </span>
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskLevelColor(requirement.priority)}`}>
                                  {requirement.priority}
                                </span>
                                <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                                  {requirement.category}
                                </span>
                              </div>
                              <h3 className="text-lg font-medium text-gray-900 mt-1">{requirement.code}: {requirement.title}</h3>
                              <p className="text-gray-600 mt-1">{requirement.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Frequency: {requirement.frequency}</span>
                                <span>Team: {requirement.responsibleTeam}</span>
                                <span>Mandatory: {requirement.mandatory ? 'Yes' : 'No'}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <PencilIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteRequirementMutation.mutate(requirement.id)}
                              className="p-2 text-red-400 hover:text-red-600"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Assessments Tab */}
                {activeTab === 'assessments' && assessmentsData && (
                  <div className="space-y-4">
                    {assessmentsData.data.map((assessment: ComplianceAssessment) => (
                      <div key={assessment.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(assessment.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems(prev => [...prev, assessment.id]);
                                } else {
                                  setSelectedItems(prev => prev.filter(id => id !== assessment.id));
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(assessment.status)}`}>
                                  {assessment.status}
                                </span>
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskLevelColor(assessment.riskLevel)}`}>
                                  {assessment.riskLevel}
                                </span>
                                <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                                  {assessment.type}
                                </span>
                              </div>
                              <h3 className="text-lg font-medium text-gray-900 mt-1">{assessment.name}</h3>
                              <p className="text-gray-600 mt-1">{assessment.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Score: {assessment.overallScore}%</span>
                                <span>Assessor: {assessment.assessor}</span>
                                <span>Start: {new Date(assessment.startDate).toLocaleDateString()}</span>
                                {assessment.endDate && (
                                  <span>End: {new Date(assessment.endDate).toLocaleDateString()}</span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <PencilIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteAssessmentMutation.mutate(assessment.id)}
                              className="p-2 text-red-400 hover:text-red-600"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Reports Tab */}
                {activeTab === 'reports' && reportsData && (
                  <div className="space-y-4">
                    {reportsData.data.map((report: ComplianceReport) => (
                      <div key={report.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(report.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems(prev => [...prev, report.id]);
                                } else {
                                  setSelectedItems(prev => prev.filter(id => id !== report.id));
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(report.status)}`}>
                                  {report.status}
                                </span>
                                <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                                  {report.type}
                                </span>
                                <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                                  {report.complianceStatus.overall}
                                </span>
                              </div>
                              <h3 className="text-lg font-medium text-gray-900 mt-1">{report.title}</h3>
                              <p className="text-gray-600 mt-1">{report.executiveSummary}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Generated: {new Date(report.generatedAt).toLocaleDateString()}</span>
                                <span>By: {report.generatedBy}</span>
                                <span>Period: {new Date(report.period.start).toLocaleDateString()} - {new Date(report.period.end).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <DownloadIcon className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => deleteReportMutation.mutate(report.id)}
                              className="p-2 text-red-400 hover:text-red-600"
                            >
                              <TrashIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {(() => {
                  const data = activeTab === 'frameworks' ? frameworksData : 
                               activeTab === 'requirements' ? requirementsData :
                               activeTab === 'assessments' ? assessmentsData : reportsData;
                  
                  if (!data) return null;
                  
                  const { pagination } = data;
                  const totalPages = Math.ceil(pagination.total / pagination.limit);
                  
                  if (totalPages <= 1) return null;
                  
                  return (
                    <div className="flex items-center justify-between mt-6">
                      <div className="text-sm text-gray-700">
                        Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
                        {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
                        {pagination.total} results
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handlePageChange(pagination.page - 1)}
                          disabled={pagination.page <= 1}
                          className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Previous
                        </button>
                        <span className="px-3 py-2 text-sm font-medium text-gray-700">
                          Page {pagination.page} of {totalPages}
                        </span>
                        <button
                          onClick={() => handlePageChange(pagination.page + 1)}
                          disabled={pagination.page >= totalPages}
                          className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplianceManagement;

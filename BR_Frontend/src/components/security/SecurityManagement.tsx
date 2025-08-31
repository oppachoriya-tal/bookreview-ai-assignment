import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ShieldExclamationIcon, 
  ExclamationTriangleIcon, 
  CheckCircleIcon, 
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
  GlobeAltIcon,
  DevicePhoneMobileIcon
} from '@heroicons/react/24/outline';
import securityService from '@/services/securityService';
import { SecurityThreat, IPBlacklistEntry, RiskScore, SecurityEvent, SecurityFilters } from '@/services/securityService';

const SecurityManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'threats' | 'blacklist' | 'risks' | 'events'>('threats');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<SecurityFilters>({
    page: 1,
    limit: 20,
    sortBy: 'detectedAt',
    sortOrder: 'desc'
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const queryClient = useQueryClient();

  // Fetch security data
  const { data: threatsData, isLoading: threatsLoading } = useQuery({
    queryKey: ['security-threats', filters],
    queryFn: () => securityService.getThreats(filters),
    enabled: activeTab === 'threats'
  });

  const { data: blacklistData, isLoading: blacklistLoading } = useQuery({
    queryKey: ['security-blacklist', filters],
    queryFn: () => securityService.getBlacklistedIPs(filters),
    enabled: activeTab === 'blacklist'
  });

  const { data: risksData, isLoading: risksLoading } = useQuery({
    queryKey: ['security-risks', filters],
    queryFn: () => securityService.getRiskScores(filters),
    enabled: activeTab === 'risks'
  });

  const { data: eventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['security-events', filters],
    queryFn: () => securityService.getSecurityEvents(filters),
    enabled: activeTab === 'events'
  });

  const { data: statsData } = useQuery({
    queryKey: ['security-stats'],
    queryFn: () => securityService.getSecurityStats(),
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  // Mutations
  const resolveThreatMutation = useMutation({
    mutationFn: ({ id, resolutionData }: { id: string; resolutionData: any }) =>
      securityService.resolveThreat(id, resolutionData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security-threats'] });
      queryClient.invalidateQueries({ queryKey: ['security-stats'] });
    }
  });

  const removeFromBlacklistMutation = useMutation({
    mutationFn: (id: string) => securityService.removeFromBlacklist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security-blacklist'] });
      queryClient.invalidateQueries({ queryKey: ['security-stats'] });
    }
  });

  const updateRiskScoreMutation = useMutation({
    mutationFn: ({ id, riskData }: { id: string; riskData: any }) =>
      securityService.updateRiskScore(id, riskData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['security-risks'] });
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
      sortBy: 'detectedAt',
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
      case 'resolve':
        selectedItems.forEach(id => {
          resolveThreatMutation.mutate({
            id,
            resolutionData: { status: 'resolved', resolvedBy: 'admin' }
          });
        });
        break;
      case 'delete':
        selectedItems.forEach(id => {
          if (activeTab === 'blacklist') {
            removeFromBlacklistMutation.mutate(id);
          }
        });
        break;
    }
    setSelectedItems([]);
  };

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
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
      case 'active': return 'text-red-600 bg-red-100';
      case 'mitigated': return 'text-yellow-600 bg-yellow-100';
      case 'resolved': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const isLoading = threatsLoading || blacklistLoading || risksLoading || eventsLoading;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Security Management</h1>
              <p className="text-gray-600 mt-2">Monitor and manage security threats, IP blacklists, risk scores, and security events</p>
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
                  <div className="p-2 bg-red-100 rounded-lg">
                    <ShieldExclamationIcon className="h-6 w-6 text-red-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Active Threats</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.activeThreats}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <ExclamationTriangleIcon className="h-6 w-6 text-orange-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Blocked IPs</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.blockedIPs}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <ChartBarIcon className="h-6 w-6 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Avg Risk Score</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.averageRiskScore.toFixed(1)}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircleIcon className="h-6 w-6 text-green-600" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-600">Resolved Threats</p>
                    <p className="text-2xl font-semibold text-gray-900">{statsData.resolvedThreats}</p>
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
                  placeholder="Search threats, IPs, events..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Severity</label>
                <select
                  value={filters.severity || ''}
                  onChange={(e) => handleFilterChange('severity', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Severities</option>
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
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
                  <option value="mitigated">Mitigated</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Date From</label>
                <input
                  type="date"
                  value={filters.dateFrom || ''}
                  onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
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
                { id: 'threats', label: 'Security Threats', count: threatsData?.pagination.total || 0 },
                { id: 'blacklist', label: 'IP Blacklist', count: blacklistData?.pagination.total || 0 },
                { id: 'risks', label: 'Risk Scores', count: risksData?.pagination.total || 0 },
                { id: 'events', label: 'Security Events', count: eventsData?.pagination.total || 0 }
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
                    {activeTab === 'threats' && (
                      <button
                        onClick={() => handleBulkAction('resolve')}
                        className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                      >
                        Resolve Selected
                      </button>
                    )}
                    {activeTab === 'blacklist' && (
                      <button
                        onClick={() => handleBulkAction('delete')}
                        className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                      >
                        Remove Selected
                      </button>
                    )}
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
                {/* Threats Tab */}
                {activeTab === 'threats' && threatsData && (
                  <div className="space-y-4">
                    {threatsData.data.map((threat: SecurityThreat) => (
                      <div key={threat.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(threat.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems(prev => [...prev, threat.id]);
                                } else {
                                  setSelectedItems(prev => prev.filter(id => id !== threat.id));
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(threat.severity)}`}>
                                  {threat.severity}
                                </span>
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(threat.status)}`}>
                                  {threat.status}
                                </span>
                              </div>
                              <h3 className="text-lg font-medium text-gray-900 mt-1">{threat.type}</h3>
                              <p className="text-gray-600 mt-1">{threat.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Source: {threat.source}</span>
                                <span>Risk Score: {threat.riskScore}</span>
                                <span>Detected: {new Date(threat.detectedAt).toLocaleDateString()}</span>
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
                              onClick={() => resolveThreatMutation.mutate({
                                id: threat.id,
                                resolutionData: { status: 'resolved', resolvedBy: 'admin' }
                              })}
                              className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700"
                            >
                              Resolve
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Blacklist Tab */}
                {activeTab === 'blacklist' && blacklistData && (
                  <div className="space-y-4">
                    {blacklistData.data.map((entry: IPBlacklistEntry) => (
                      <div key={entry.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4">
                            <input
                              type="checkbox"
                              checked={selectedItems.includes(entry.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItems(prev => [...prev, entry.id]);
                                } else {
                                  setSelectedItems(prev => prev.filter(id => id !== entry.id));
                                }
                              }}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(entry.threatLevel)}`}>
                                  {entry.threatLevel}
                                </span>
                                <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-800">
                                  {entry.source}
                                </span>
                              </div>
                              <h3 className="text-lg font-medium text-gray-900 mt-1">{entry.ipAddress}</h3>
                              <p className="text-gray-600 mt-1">{entry.description}</p>
                              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                                <span>Reason: {entry.reason}</span>
                                <span>Added: {new Date(entry.addedAt).toLocaleDateString()}</span>
                                {entry.expiresAt && (
                                  <span>Expires: {new Date(entry.expiresAt).toLocaleDateString()}</span>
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
                              onClick={() => removeFromBlacklistMutation.mutate(entry.id)}
                              className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Risk Scores Tab */}
                {activeTab === 'risks' && risksData && (
                  <div className="space-y-4">
                    {risksData.data.map((risk: RiskScore) => (
                      <div key={risk.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(risk.status)}`}>
                                {risk.status}
                              </span>
                              <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                                Score: {risk.score}
                              </span>
                            </div>
                            <div className="mt-2">
                              {risk.userId && <span className="text-sm text-gray-600 mr-4">User: {risk.userId}</span>}
                              {risk.ipAddress && <span className="text-sm text-gray-600 mr-4">IP: {risk.ipAddress}</span>}
                              {risk.sessionId && <span className="text-sm text-gray-600">Session: {risk.sessionId}</span>}
                            </div>
                            <div className="mt-2 text-sm text-gray-500">
                              Calculated: {new Date(risk.calculatedAt).toLocaleDateString()}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <PencilIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Security Events Tab */}
                {activeTab === 'events' && eventsData && (
                  <div className="space-y-4">
                    {eventsData.data.map((event: SecurityEvent) => (
                      <div key={event.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(event.severity)}`}>
                                {event.severity}
                              </span>
                              <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-100 text-purple-800">
                                {event.type}
                              </span>
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 mt-1">{event.description}</h3>
                            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                              <span>IP: {event.ipAddress}</span>
                              <span>Risk Score: {event.riskScore}</span>
                              <span>Time: {new Date(event.timestamp).toLocaleString()}</span>
                            </div>
                            {event.userId && (
                              <div className="mt-1 text-sm text-gray-500">
                                User: {event.userId}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <EyeIcon className="h-4 w-4" />
                            </button>
                            <button className="p-2 text-gray-400 hover:text-gray-600">
                              <PencilIcon className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {(() => {
                  const data = activeTab === 'threats' ? threatsData : 
                               activeTab === 'blacklist' ? blacklistData :
                               activeTab === 'risks' ? risksData : eventsData;
                  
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

export default SecurityManagement;

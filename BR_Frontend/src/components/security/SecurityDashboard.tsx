import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  ShieldCheckIcon, 
  ExclamationTriangleIcon, 
  LockClosedIcon, 
  EyeIcon,
  ChartBarIcon,
  ClockIcon,
  UserIcon,
  GlobeAltIcon
} from '@heroicons/react/24/outline';
import securityService from '@/services/securityService';
import complianceService from '@/services/complianceService';
import auditService from '@/services/auditService';
import encryptionService from '@/services/encryptionService';

interface SecurityDashboardProps {
  className?: string;
}

const SecurityDashboard: React.FC<SecurityDashboardProps> = ({ className = '' }) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'24h' | '7d' | '30d' | '90d'>('30d');
  const [selectedView, setSelectedView] = useState<'overview' | 'threats' | 'compliance' | 'audit' | 'encryption'>('overview');

  // Fetch security dashboard data
  const { data: securityData, isLoading: securityLoading } = useQuery({
    queryKey: ['security-dashboard', selectedPeriod],
    queryFn: () => securityService.getSecurityDashboard(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch compliance dashboard data
  const { data: complianceData, isLoading: complianceLoading } = useQuery({
    queryKey: ['compliance-dashboard', selectedPeriod],
    queryFn: () => complianceService.getComplianceDashboard(),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch audit dashboard data
  const { data: auditData, isLoading: auditLoading } = useQuery({
    queryKey: ['audit-dashboard', selectedPeriod],
    queryFn: () => auditService.getAuditDashboard(),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch encryption dashboard data
  const { data: encryptionData, isLoading: encryptionLoading } = useQuery({
    queryKey: ['encryption-dashboard', selectedPeriod],
    queryFn: () => encryptionService.getEncryptionDashboard(),
    staleTime: 5 * 60 * 1000,
  });

  const isLoading = securityLoading || complianceLoading || auditLoading || encryptionLoading;

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'critical': return 'text-red-600 bg-red-100';
      case 'high': return 'text-orange-600 bg-orange-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'low': return 'text-green-600 bg-green-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'text-red-600 bg-red-100';
      case 'resolved': return 'text-green-600 bg-green-100';
      case 'mitigated': return 'text-yellow-600 bg-yellow-100';
      case 'investigating': return 'text-blue-600 bg-blue-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  if (isLoading) {
    return (
      <div className={`animate-pulse ${className}`}>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <ShieldCheckIcon className="h-8 w-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Security & Compliance Dashboard</h1>
              <p className="text-gray-600">Monitor security threats, compliance status, and system health</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as any)}
              className="border border-gray-300 rounded-md px-3 py-2 text-sm"
            >
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: 'overview', name: 'Overview', icon: ChartBarIcon },
              { id: 'threats', name: 'Security Threats', icon: ExclamationTriangleIcon },
              { id: 'compliance', name: 'Compliance', icon: LockClosedIcon },
              { id: 'audit', name: 'Audit Logs', icon: EyeIcon },
              { id: 'encryption', name: 'Encryption', icon: LockClosedIcon }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedView(tab.id as any)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  selectedView === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-5 w-5" />
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Overview Dashboard */}
      {selectedView === 'overview' && (
        <div className="space-y-6">
          {/* Security Metrics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-2 bg-red-100 rounded-lg">
                  <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Active Threats</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {securityData?.data?.stats?.activeThreats || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <LockClosedIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Blocked IPs</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {securityData?.data?.stats?.blockedIPs || 0}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <ShieldCheckIcon className="h-6 w-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Compliance Score</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {complianceData?.data?.stats?.overallCompliance || 0}%
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <EyeIcon className="h-6 w-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Audit Events</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {auditData?.data?.stats?.totalEvents || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Security Alerts */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Recent Security Alerts</h3>
            </div>
            <div className="p-6">
              {securityData?.data?.threats?.slice(0, 5).map((threat) => (
                <div key={threat.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                  <div className="flex items-center space-x-3">
                    <div className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(threat.severity)}`}>
                      {threat.severity}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{threat.type.replace('_', ' ').toUpperCase()}</p>
                      <p className="text-sm text-gray-600">{threat.description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">{new Date(threat.detectedAt).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-500">Source: {threat.source}</p>
                  </div>
                </div>
              ))}
              {(!securityData?.data?.threats || securityData.data.threats.length === 0) && (
                <p className="text-gray-500 text-center py-4">No active security threats</p>
              )}
            </div>
          </div>

          {/* Compliance Status */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Compliance Status</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {complianceData?.data?.stats?.compliantRequirements || 0}
                  </p>
                  <p className="text-sm text-gray-600">Compliant Requirements</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-red-600">
                    {complianceData?.data?.stats?.nonCompliantRequirements || 0}
                  </p>
                  <p className="text-sm text-gray-600">Non-Compliant</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-yellow-600">
                    {complianceData?.data?.stats?.inProgressRequirements || 0}
                  </p>
                  <p className="text-sm text-gray-600">In Progress</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Security Threats View */}
      {selectedView === 'threats' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Security Threats</h3>
            </div>
            <div className="p-6">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Threat</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Detected</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {securityData?.data?.threats?.map((threat) => (
                      <tr key={threat.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{threat.type.replace('_', ' ').toUpperCase()}</p>
                            <p className="text-sm text-gray-600">{threat.description}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(threat.severity)}`}>
                            {threat.severity}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(threat.status)}`}>
                            {threat.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{threat.source}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(threat.detectedAt).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compliance View */}
      {selectedView === 'compliance' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Compliance Frameworks</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {complianceData?.data?.frameworks?.map((framework) => (
                  <div key={framework.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-lg font-medium text-gray-900">{framework.name}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        framework.complianceLevel === 'full' ? 'bg-green-100 text-green-800' :
                        framework.complianceLevel === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {framework.complianceLevel}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{framework.description}</p>
                    <div className="text-sm text-gray-500">
                      <p>Category: {framework.category}</p>
                      <p>Version: {framework.version}</p>
                      <p>Last Updated: {new Date(framework.lastUpdated).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Audit Logs View */}
      {selectedView === 'audit' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Recent Audit Logs</h3>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                {auditData?.data?.logs?.slice(0, 10).map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className={`w-3 h-3 rounded-full ${
                        log.success ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{log.action}</p>
                        <p className="text-sm text-gray-600">{log.resource} {log.resourceId}</p>
                        <p className="text-xs text-gray-500">{log.ipAddress}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-900">{log.username || 'System'}</p>
                      <p className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Encryption View */}
      {selectedView === 'encryption' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">Encryption Keys</h3>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {encryptionData?.data?.keys?.map((key) => (
                  <div key={key.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-lg font-medium text-gray-900">{key.name}</h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        key.status === 'active' ? 'bg-green-100 text-green-800' :
                        key.status === 'expired' ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {key.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">Algorithm: {key.algorithm}</p>
                    <div className="text-sm text-gray-500">
                      <p>Type: {key.type}</p>
                      <p>Created: {new Date(key.createdAt).toLocaleDateString()}</p>
                      <p>Last Rotated: {new Date(key.lastRotated).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SecurityDashboard;

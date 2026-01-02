import React from 'react';
import type { DockAllocation } from '@/domain/dock-rebalancing/entities/DockRebalancing';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';

interface DockAllocationTableProps {
  allocations: DockAllocation[];
  title: string;
}

export const DockAllocationTable: React.FC<DockAllocationTableProps> = ({ allocations, title }) => {
  const getUtilizationColor = (utilization: number) => {
    if (utilization > 90) return 'text-red-600 font-bold';
    if (utilization < 30) return 'text-yellow-600 font-bold';
    return 'text-green-600 font-bold';
  };

  const getUtilizationBadge = (utilization: number) => {
    if (utilization > 90) return '🔴 Overloaded';
    if (utilization < 30) return '🟡 Underutilized';
    return '🟢 Balanced';
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dock
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vessels
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Containers
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Utilization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {allocations.map((allocation) => (
                <tr key={allocation.dockId}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {allocation.dockName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {allocation.vesselVisitIds.length} vessel(s)
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {allocation.totalContainers}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm ${getUtilizationColor(allocation.utilizationPercentage)}`}>
                    {allocation.utilizationPercentage.toFixed(1)}%
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {getUtilizationBadge(allocation.utilizationPercentage)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};


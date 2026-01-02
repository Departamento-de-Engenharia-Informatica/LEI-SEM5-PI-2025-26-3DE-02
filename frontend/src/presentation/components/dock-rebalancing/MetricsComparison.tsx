import React from 'react';
import type { PerformanceMetrics } from '@/domain/dock-rebalancing/entities/DockRebalancing';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { ArrowDown, ArrowUp } from 'lucide-react';

interface MetricsComparisonProps {
  originalMetrics: PerformanceMetrics;
  proposedMetrics: PerformanceMetrics;
  improvementPercentage: number;
}

export const MetricsComparison: React.FC<MetricsComparisonProps> = ({
  originalMetrics,
  proposedMetrics,
  improvementPercentage,
}) => {
  const renderMetric = (label: string, original: number, proposed: number, unit: string = '') => {
    const isImprovement = proposed < original;
    const difference = original - proposed;

    return (
      <div className="mb-4">
        <div className="text-sm font-medium text-gray-600 mb-2">{label}</div>
        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg text-gray-400 line-through">{original.toFixed(1)}{unit}</span>
            <span className="text-2xl font-bold text-gray-900 ml-3">{proposed.toFixed(1)}{unit}</span>
          </div>
          <div className={`flex items-center ${isImprovement ? 'text-green-600' : 'text-red-600'}`}>
            {isImprovement ? <ArrowDown className="w-4 h-4 mr-1" /> : <ArrowUp className="w-4 h-4 mr-1" />}
            <span className="text-sm font-medium">{Math.abs(difference).toFixed(1)}{unit}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance Improvement</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <div className="text-center">
            <div className="text-sm text-gray-600 mb-1">Overall Improvement</div>
            <div className="text-4xl font-bold text-blue-600">
              {improvementPercentage >= 0 ? '+' : ''}{improvementPercentage.toFixed(1)}%
            </div>
          </div>
        </div>

        {renderMetric('Total Expected Delay', originalMetrics.totalExpectedDelay, proposedMetrics.totalExpectedDelay, ' hours')}
        {renderMetric('Average Utilization', originalMetrics.averageUtilization, proposedMetrics.averageUtilization, '%')}
        {renderMetric('Overloaded Docks', originalMetrics.overloadedDocks, proposedMetrics.overloadedDocks, '')}
        {renderMetric('Underutilized Docks', originalMetrics.underutilizedDocks, proposedMetrics.underutilizedDocks, '')}
      </CardContent>
    </Card>
  );
};


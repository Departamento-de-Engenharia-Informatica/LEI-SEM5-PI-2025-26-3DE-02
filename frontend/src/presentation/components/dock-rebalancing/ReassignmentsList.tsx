import React from 'react';
import type { DockReassignment } from '@/domain/dock-rebalancing/entities/DockRebalancing';
import { Card, CardContent, CardHeader, CardTitle } from '@/presentation/components/ui/card';
import { MoveRight } from 'lucide-react';

interface ReassignmentsListProps {
  reassignments: DockReassignment[];
}

export const ReassignmentsList: React.FC<ReassignmentsListProps> = ({ reassignments }) => {
  const changedReassignments = reassignments.filter(r => r.originalDockId !== r.newDockId);

  if (changedReassignments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Proposed Reassignments</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500 text-center py-4">
            No reassignments needed. Current allocation is already optimal.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Proposed Reassignments ({changedReassignments.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {changedReassignments.map((reassignment, index) => (
            <div key={index} className="flex items-center p-3 bg-gray-50 rounded-lg">
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-900">
                  Vessel Visit #{reassignment.vesselVisitId}
                </div>
                <div className="text-xs text-gray-500 mt-1">{reassignment.reason}</div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <div className="text-xs text-gray-500">From</div>
                  <div className="text-sm font-medium">Dock {reassignment.originalDockId}</div>
                </div>
                <MoveRight className="w-5 h-5 text-blue-500" />
                <div className="text-left">
                  <div className="text-xs text-gray-500">To</div>
                  <div className="text-sm font-medium text-blue-600">Dock {reassignment.newDockId}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};


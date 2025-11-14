import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/presentation/components/ui/table';
import { Organization } from '@/modules/organization';
import { Button } from '@/presentation/components/ui/button';
import { Badge } from '@/presentation/components/ui/badge';
import { Users } from 'lucide-react';

interface OrganizationTableProps {
  organizations: Organization[];
  onRowClick: (organization: Organization) => void;
  onManageRepresentatives: (organization: Organization, e: React.MouseEvent) => void;
}

export function OrganizationTable({
  organizations,
  onRowClick,
  onManageRepresentatives
}: OrganizationTableProps) {
  if (organizations.length === 0) {
    return (
      <div className="rounded-md border">
        <Table>
          <OrganizationTableHeader />
          <TableBody>
            <TableRow>
              <TableCell colSpan={6} className="text-center text-muted-foreground">
                No organizations found
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <OrganizationTableHeader />
        <TableBody>
          {organizations.map((organization) => (
            <OrganizationTableRow
              key={organization.id}
              organization={organization}
              onClick={() => onRowClick(organization)}
              onManageRepresentatives={onManageRepresentatives}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function OrganizationTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>ID</TableHead>
        <TableHead>Legal Name</TableHead>
        <TableHead>Alternative Name</TableHead>
        <TableHead>Tax Number</TableHead>
        <TableHead>Address</TableHead>
        <TableHead className="text-center">Representatives</TableHead>
      </TableRow>
    </TableHeader>
  );
}

interface OrganizationTableRowProps {
  organization: Organization;
  onClick: () => void;
  onManageRepresentatives: (organization: Organization, e: React.MouseEvent) => void;
}

function OrganizationTableRow({
  organization,
  onClick,
  onManageRepresentatives
}: OrganizationTableRowProps) {
  return (
    <TableRow
      className="cursor-pointer hover:bg-muted/50"
      onClick={onClick}
    >
      <TableCell className="font-medium">{organization.id}</TableCell>
      <TableCell className="font-medium">{organization.legalName}</TableCell>
      <TableCell className="text-muted-foreground">{organization.alternativeName || '-'}</TableCell>
      <TableCell>{organization.taxNumber}</TableCell>
      <TableCell>
        <div className="text-sm">
          <div>{organization.city}, {organization.country}</div>
          <div className="text-muted-foreground text-xs">{organization.street}</div>
        </div>
      </TableCell>
      <TableCell className="text-center">
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => onManageRepresentatives(organization, e)}
          className="gap-1"
        >
          <Users className="h-3 w-3" />
          <Badge variant="secondary" className="ml-1">
            {organization.representatives?.length || 0}
          </Badge>
        </Button>
      </TableCell>
    </TableRow>
  );
}


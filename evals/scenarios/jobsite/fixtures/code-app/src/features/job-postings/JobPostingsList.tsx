// code-app/src/features/job-postings/JobPostingsList.tsx
// Admin list of job postings with workflow actions. Fluent UI v9 only. All data
// comes from an injected IJobPostingService (IoC) — the component never talks to
// the network or the platform directly.

import * as React from 'react';
import {
  DataGrid,
  DataGridHeader,
  DataGridRow,
  DataGridHeaderCell,
  DataGridBody,
  DataGridCell,
  TableColumnDefinition,
  createTableColumn,
  Button,
  Spinner,
} from '@fluentui/react-components';
import type { IJobPostingService } from '../../services/interfaces';
import type { JobPosting } from '../../models';

const STATUS_LABEL: Record<number, string> = {
  86000000: 'Draft',
  86000001: 'In Review',
  86000002: 'Approved',
  86000003: 'Published',
  86000004: 'Closed',
};

export interface JobPostingsListProps {
  service: IJobPostingService;
}

export const JobPostingsList: React.FC<JobPostingsListProps> = ({ service }) => {
  const [rows, setRows] = React.useState<JobPosting[] | null>(null);

  const load = React.useCallback(async () => {
    setRows(await service.list());
  }, [service]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const publish = React.useCallback(
    async (posting: JobPosting) => {
      await service.runAction(posting.id, 'Publish');
      await load();
    },
    [service, load],
  );

  const columns: TableColumnDefinition<JobPosting>[] = [
    createTableColumn<JobPosting>({
      columnId: 'title',
      renderHeaderCell: () => 'Title',
      renderCell: (item) => item.title,
    }),
    createTableColumn<JobPosting>({
      columnId: 'status',
      renderHeaderCell: () => 'Status',
      renderCell: (item) => STATUS_LABEL[item.publishingStatus] ?? 'Unknown',
    }),
    createTableColumn<JobPosting>({
      columnId: 'actions',
      renderHeaderCell: () => 'Actions',
      renderCell: (item) => (
        <Button
          appearance="primary"
          disabled={item.publishingStatus !== 86000002}
          onClick={() => void publish(item)}
        >
          Publish
        </Button>
      ),
    }),
  ];

  if (rows === null) return <Spinner label="Loading postings…" />;

  return (
    <DataGrid items={rows} columns={columns} getRowId={(item) => item.id}>
      <DataGridHeader>
        <DataGridRow>
          {({ renderHeaderCell }) => <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>}
        </DataGridRow>
      </DataGridHeader>
      <DataGridBody<JobPosting>>
        {({ item, rowId }) => (
          <DataGridRow<JobPosting> key={rowId}>
            {({ renderCell }) => <DataGridCell>{renderCell(item)}</DataGridCell>}
          </DataGridRow>
        )}
      </DataGridBody>
    </DataGrid>
  );
};

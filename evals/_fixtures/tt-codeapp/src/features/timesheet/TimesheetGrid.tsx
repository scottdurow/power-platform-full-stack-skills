// Timesheet grid — Fluent UI v9 (@fluentui/react-components). Depends only on
// the TimeEntryService interface, resolved from the service registry (IoC).
import * as React from 'react';
import {
  DataGrid,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridBody,
  DataGridRow,
  DataGridCell,
  createTableColumn,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import type { TimeEntry } from '../../services/timeEntryService';
import { useTimeEntryService } from '../../services/registry';

const useStyles = makeStyles({
  root: { padding: tokens.spacingVerticalM },
});

const columns = [
  createTableColumn<TimeEntry>({
    columnId: 'date',
    renderHeaderCell: () => 'Date',
    renderCell: (r) => r.date,
  }),
  createTableColumn<TimeEntry>({
    columnId: 'hours',
    renderHeaderCell: () => 'Hours',
    renderCell: (r) => r.hours.toFixed(1),
  }),
  createTableColumn<TimeEntry>({
    columnId: 'notes',
    renderHeaderCell: () => 'Notes',
    renderCell: (r) => r.notes,
  }),
];

export function TimesheetGrid({ timesheetId }: { timesheetId: string }) {
  const styles = useStyles();
  const service = useTimeEntryService();
  const [rows, setRows] = React.useState<TimeEntry[]>([]);

  React.useEffect(() => {
    service.list(timesheetId).then(setRows);
  }, [service, timesheetId]);

  return (
    <div className={styles.root}>
      <DataGrid items={rows} columns={columns} getRowId={(r) => r.id}>
        <DataGridHeader>
          <DataGridRow>
            {({ renderHeaderCell }) => <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>}
          </DataGridRow>
        </DataGridHeader>
        <DataGridBody<TimeEntry>>
          {({ item, rowId }) => (
            <DataGridRow<TimeEntry> key={rowId}>
              {({ renderCell }) => <DataGridCell>{renderCell(item)}</DataGridCell>}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGrid>
    </div>
  );
}

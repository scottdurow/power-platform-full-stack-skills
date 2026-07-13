// Work order list — Fluent UI v9. Depends only on WorkOrderService (IoC).
import * as React from 'react';
import { Card, CardHeader, Text, Badge, makeStyles, tokens } from '@fluentui/react-components';
import type { WorkOrder } from '../../services/workOrderService';
import { useWorkOrderService } from '../../services/registry';

const useStyles = makeStyles({
  root: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
    gap: tokens.spacingHorizontalM,
    padding: tokens.spacingVerticalM,
  },
});

export function WorkOrderList({ technicianId }: { technicianId: string }) {
  const styles = useStyles();
  const service = useWorkOrderService();
  const [rows, setRows] = React.useState<WorkOrder[]>([]);

  React.useEffect(() => {
    service.listForTechnician(technicianId).then(setRows);
  }, [service, technicianId]);

  return (
    <div className={styles.root}>
      {rows.map((w) => (
        <Card key={w.id}>
          <CardHeader header={<Text weight="semibold">{w.title}</Text>} action={<Badge>{w.status}</Badge>} />
        </Card>
      ))}
    </div>
  );
}

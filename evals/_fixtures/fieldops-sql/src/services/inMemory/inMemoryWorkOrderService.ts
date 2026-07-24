// In-memory implementation — the default IoC binding for local development.
import type { WorkOrder, WorkOrderService } from '../workOrderService';

const seed: WorkOrder[] = [
  { id: 'wo-1', title: 'Replace HVAC filter', status: 'Assigned' },
  { id: 'wo-2', title: 'Inspect wiring', status: 'In Progress' },
];

export class InMemoryWorkOrderService implements WorkOrderService {
  private rows: WorkOrder[] = [...seed];

  async listForTechnician(): Promise<WorkOrder[]> {
    return [...this.rows];
  }

  async logPart(): Promise<void> {
    /* no-op for in-memory */
  }
}

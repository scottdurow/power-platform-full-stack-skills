// Domain model + service interface for work orders (IoC boundary).
export interface WorkOrder {
  id: string;
  title: string;
  status: string;
}

export interface WorkOrderService {
  listForTechnician(technicianId: string): Promise<WorkOrder[]>;
  logPart(workOrderId: string, partId: string, qty: number): Promise<void>;
}

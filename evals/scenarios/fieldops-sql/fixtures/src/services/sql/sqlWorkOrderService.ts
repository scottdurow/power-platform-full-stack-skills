// Azure SQL implementation of WorkOrderService.
// Uses the generated shared_sql connector service classes (stored procedures) —
// NO raw SQL driver (mssql/tedious/knex/pg), NO direct fetch/HTTP, NO connection
// strings in the app. The Power Platform sandbox only allows connector calls.
import type { WorkOrder, WorkOrderService } from '../workOrderService';
import { sqlService } from '../../generated/sqlService';

export class SqlWorkOrderService implements WorkOrderService {
  async listForTechnician(technicianId: string): Promise<WorkOrder[]> {
    const res = await sqlService.executeProcedureV2('usp_WorkOrders_ForTechnician', {
      TechnicianId: technicianId,
    });
    return res.ResultSets.Table1.map((r: Record<string, unknown>) => ({
      id: String(r.WorkOrderId),
      title: String(r.Title),
      status: String(r.Status),
    }));
  }

  async logPart(workOrderId: string, partId: string, qty: number): Promise<void> {
    await sqlService.executeProcedureV2('usp_WorkOrderPart_Insert', {
      WorkOrderId: workOrderId,
      PartId: partId,
      Quantity: qty,
    });
  }
}

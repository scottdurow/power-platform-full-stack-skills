// In-memory implementation — default IoC binding for the new leave feature.
import type { LeaveRequest, LeaveRequestService } from '../leaveRequestService';

export class InMemoryLeaveRequestService implements LeaveRequestService {
  private rows: LeaveRequest[] = [];

  async listForEmployee(employeeId: string): Promise<LeaveRequest[]> {
    return this.rows.filter((r) => r.employeeId === employeeId);
  }

  async submit(req: Omit<LeaveRequest, 'id' | 'approvalStatus'>): Promise<LeaveRequest> {
    const row: LeaveRequest = { ...req, id: `lr-${this.rows.length + 1}`, approvalStatus: 1 };
    this.rows.push(row);
    return row;
  }

  async setApproval(id: string, status: number): Promise<void> {
    const r = this.rows.find((x) => x.id === id);
    if (r) r.approvalStatus = status;
  }
}

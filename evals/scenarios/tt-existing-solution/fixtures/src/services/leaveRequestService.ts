// Domain model + service interface for leave requests (IoC boundary).
export interface LeaveRequest {
  id: string;
  employeeId: string;
  startDate: string;
  endDate: string;
  leaveType: number;
  approvalStatus: number;
}

export interface LeaveRequestService {
  listForEmployee(employeeId: string): Promise<LeaveRequest[]>;
  submit(req: Omit<LeaveRequest, 'id' | 'approvalStatus'>): Promise<LeaveRequest>;
  setApproval(id: string, status: number): Promise<void>;
}

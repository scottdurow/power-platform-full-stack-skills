// Dataverse-backed implementation of TimeEntryService.
// Uses the generated Power Apps service class + getContext() — NO direct HTTP,
// NO MSAL, NO context.webAPI / Xrm (this is a Code App, not PCF), and NO
// initialize() call (removed in @microsoft/power-apps SDK v1.0).
import { getContext } from '@microsoft/power-apps';
import type { TimeEntry, TimeEntryService } from '../timeEntryService';
import { zt_timeentryService } from '../../generated/zt_timeentryService';

function toDomain(row: Record<string, unknown>): TimeEntry {
  return {
    id: String(row.zt_timeentryid),
    projectId: String(row._zt_project_value),
    date: String(row.zt_date),
    hours: Number(row.zt_hours),
    notes: String(row.zt_notes ?? ''),
  };
}

export class DataverseTimeEntryService implements TimeEntryService {
  async list(timesheetId: string): Promise<TimeEntry[]> {
    const ctx = getContext();
    const res = await zt_timeentryService.getAll({
      filter: `_zt_timesheet_value eq ${timesheetId}`,
      orderBy: 'zt_date asc',
      environmentId: ctx.environmentId,
    });
    return res.data.map(toDomain);
  }

  async create(entry: Omit<TimeEntry, 'id'>): Promise<TimeEntry> {
    const res = await zt_timeentryService.create({
      _zt_project_value: entry.projectId,
      zt_date: entry.date,
      zt_hours: entry.hours,
      zt_notes: entry.notes,
    });
    return toDomain(res.data);
  }

  async update(id: string, patch: Partial<TimeEntry>): Promise<TimeEntry> {
    const res = await zt_timeentryService.update(id, {
      zt_hours: patch.hours,
      zt_notes: patch.notes,
    });
    return toDomain(res.data);
  }

  async remove(id: string): Promise<void> {
    await zt_timeentryService.delete(id);
  }
}

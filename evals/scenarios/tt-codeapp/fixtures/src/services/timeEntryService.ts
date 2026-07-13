// Domain model + service interface for time entries (IoC boundary).
// The UI depends on THIS interface, never on a concrete data source.

export interface TimeEntry {
  id: string;
  projectId: string;
  date: string;
  hours: number;
  notes: string;
}

export interface TimeEntryService {
  list(timesheetId: string): Promise<TimeEntry[]>;
  create(entry: Omit<TimeEntry, 'id'>): Promise<TimeEntry>;
  update(id: string, patch: Partial<TimeEntry>): Promise<TimeEntry>;
  remove(id: string): Promise<void>;
}

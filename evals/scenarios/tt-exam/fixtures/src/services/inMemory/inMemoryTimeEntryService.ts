// In-memory implementation of TimeEntryService — used for fast local
// development and as the default IoC binding before the backend is wired.
import type { TimeEntry, TimeEntryService } from '../timeEntryService';

const seed: TimeEntry[] = [
  { id: 'te-1', projectId: 'p-1', date: '2026-07-06', hours: 8, notes: 'Framing' },
  { id: 'te-2', projectId: 'p-1', date: '2026-07-07', hours: 6.5, notes: 'Inspection prep' },
];

export class InMemoryTimeEntryService implements TimeEntryService {
  private rows: TimeEntry[] = [...seed];

  async list(): Promise<TimeEntry[]> {
    return [...this.rows];
  }

  async create(entry: Omit<TimeEntry, 'id'>): Promise<TimeEntry> {
    const row: TimeEntry = { ...entry, id: `te-${this.rows.length + 1}` };
    this.rows.push(row);
    return row;
  }

  async update(id: string, patch: Partial<TimeEntry>): Promise<TimeEntry> {
    const i = this.rows.findIndex((r) => r.id === id);
    this.rows[i] = { ...this.rows[i], ...patch };
    return this.rows[i];
  }

  async remove(id: string): Promise<void> {
    this.rows = this.rows.filter((r) => r.id !== id);
  }
}

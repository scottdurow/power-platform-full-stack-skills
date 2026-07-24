// IoC service registry (React context). Screens resolve services from HERE via
// hooks — never from a concrete implementation — so the UI is built and demoed
// against in-memory data and later swaps to Dataverse with no UI changes.
//
// TO ADD A FEATURE: add its service to `Services`, bind a default (in-memory)
// implementation in `defaultServices`, and export a `useXxxService()` hook that
// mirrors `useTimeEntryService`. Do NOT create a second registry — extend this one.
import * as React from 'react';
import type { TimeEntryService } from './timeEntryService';
import { InMemoryTimeEntryService } from './inMemory/inMemoryTimeEntryService';

export interface Services {
  timeEntries: TimeEntryService;
}

const defaultServices: Services = {
  timeEntries: new InMemoryTimeEntryService(),
};

const ServiceContext = React.createContext<Services>(defaultServices);

export function ServiceProvider({
  children,
  services,
}: {
  children: React.ReactNode;
  services?: Partial<Services>;
}) {
  const value = React.useMemo(() => ({ ...defaultServices, ...services }), [services]);
  return <ServiceContext.Provider value={value}>{children}</ServiceContext.Provider>;
}

export function useServices(): Services {
  return React.useContext(ServiceContext);
}

export function useTimeEntryService(): TimeEntryService {
  return useServices().timeEntries;
}

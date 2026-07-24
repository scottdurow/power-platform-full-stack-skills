// Dataverse Web API helper for the Power Pages site.
// Power Pages proxies /_api server-side and enforces table permissions using the
// signed-in partner's session cookie — there is NO bearer token in the client.
export interface PortalProject {
  id: string;
  name: string;
  status: number;
}

async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(`/_api/${path}`, {
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
  });
  if (!res.ok) throw new Error(`Web API ${res.status}`);
  return res.json();
}

export async function getMyProjects(): Promise<PortalProject[]> {
  const data = await apiGet<{ value: Array<Record<string, unknown>> }>(
    'zava_projects?$select=zava_projectid,zava_name,zava_status'
  );
  return data.value.map((r) => ({
    id: String(r.zava_projectid),
    name: String(r.zava_name),
    status: Number(r.zava_status),
  }));
}

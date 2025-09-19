type Env = {
  SANDBOX_API_KEY: string;
  PROD_API_KEY: string;
};

type SeamDevicesResponse = {
  devices?: any[];
  has_next_page?: boolean;
  next_page_cursor?: string | null;
  has_more?: boolean;
  paging?: {
    has_next_page?: boolean;
    next_page_cursor?: string | null;
    has_more?: boolean;
    next_cursor?: string | null;
  };
  pagination?: {
    has_next_page?: boolean;
    next_page_cursor?: string | null;
    has_more?: boolean;
    next_cursor?: string | null;
  };
};

async function fetchPaged(urlBase: string, apiKey: string): Promise<any[]> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  let allItems: any[] = [];
  let pageCursor: string | null | undefined = null;
  let hasNextPage = true;
  while (hasNextPage) {
    const url = new URL(urlBase);
    url.searchParams.set("limit", "500");
    if (pageCursor) url.searchParams.set("page_cursor", pageCursor);
    const res = await fetch(url.toString(), { method: "GET", headers });
    if (!res.ok) throw new Error(`Seam API error ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as SeamDevicesResponse;
    const devicesCandidate: any = (data as any).devices ?? (data as any).data?.devices ?? [];
    const devices = Array.isArray(devicesCandidate) ? devicesCandidate : [];
    allItems = allItems.concat(devices);
    const paging = (data as any).paging || (data as any).pagination || {};
    const rootHasNext = (data as any).has_next_page ?? (data as any).has_more;
    const nestedHasNext = paging.has_next_page ?? paging.has_more;
    hasNextPage = rootHasNext !== undefined ? Boolean(rootHasNext) : Boolean(nestedHasNext);
    const nextFromRoot = (data as any).next_page_cursor ?? (data as any).next_cursor;
    const nextFromNested = paging.next_page_cursor ?? paging.next_cursor;
    pageCursor = (nextFromRoot ?? nextFromNested) ?? null;
  }
  return allItems;
}

function standardizeDevices(devices: any[]) {
  return devices.map((device) => {
    const accountId = device.connected_account_id || device.account_id || device.workspace_id || null;
    const deviceId = device.device_id || device.id || null;
    const isManagedBool = typeof device.is_managed === "boolean" ? device.is_managed : Boolean(device.managed);
    const name =
      (device.properties && (device.properties.name || device.properties.label || device.properties.nickname)) ||
      device.display_name ||
      device.name ||
      device.device_type ||
      String(deviceId ?? "");

    return {
      api_account_id: accountId ?? "",
      api_device_id: deviceId ?? "",
      api_device_name: name ?? "",
      api_is_managed: isManagedBool ? "yes" : "no",
    };
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({ ok: true, message: "Use /devices?env=sandbox|prod" }),
        { headers: { "content-type": "application/json" } }
      );
    }

    if (url.pathname === "/devices") {
      try {
        const envParam = (url.searchParams.get("env") || "prod").toLowerCase();
        const apiKey = envParam === "sandbox" ? env.SANDBOX_API_KEY : env.PROD_API_KEY;
        if (!apiKey) {
          return new Response(
            JSON.stringify({ ok: false, error: `Missing API key for env: ${envParam}` }),
            { status: 500, headers: { "content-type": "application/json" } }
          );
        }

        const [managed, unmanaged] = await Promise.all([
          fetchPaged("https://connect.getseam.com/devices/list", apiKey),
          fetchPaged("https://connect.getseam.com/devices/unmanaged/list", apiKey),
        ]);
        const merged = [...managed, ...unmanaged];
        const api_data = standardizeDevices(merged);
        return new Response(JSON.stringify({ api_data }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: any) {
        return new Response(
          JSON.stringify({ ok: false, error: err?.message || "Unknown error" }),
          { status: 502, headers: { "content-type": "application/json" } }
        );
      }
    }

    return new Response(JSON.stringify({ ok: false, error: "Not found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  },
};

type Env = {
  SANDBOX_API_KEY: string;
  PROD_API_KEY: string;
};

type SeamDevicesResponse = {
  devices?: any[];
  has_next_page?: boolean;
  next_page_cursor?: string | null;
  has_more?: boolean;
  paging?: {
    has_next_page?: boolean;
    next_page_cursor?: string | null;
    has_more?: boolean;
    next_cursor?: string | null;
  };
  pagination?: {
    has_next_page?: boolean;
    next_page_cursor?: string | null;
    has_more?: boolean;
    next_cursor?: string | null;
  };
};

async function fetchAllSeamDevices(apiKey: string): Promise<any[]> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  let allDevices: any[] = [];
  let pageCursor: string | null | undefined = null;
  let hasNextPage = true;

  while (hasNextPage) {
    const url = new URL("https://connect.getseam.com/devices/list");
    url.searchParams.set("limit", "500");
    if (pageCursor) url.searchParams.set("page_cursor", pageCursor);

    const res = await fetch(url.toString(), { method: "GET", headers });
    if (!res.ok) {
      throw new Error(`Seam API error ${res.status}: ${await res.text()}`);
    }
    const data = (await res.json()) as SeamDevicesResponse;
    const devicesCandidate: any = (data as any).devices ?? (data as any).data?.devices ?? [];
    const devices = Array.isArray(devicesCandidate) ? devicesCandidate : [];
    allDevices = allDevices.concat(devices);
    const paging = (data as any).paging || (data as any).pagination || {};
    const rootHasNext = (data as any).has_next_page ?? (data as any).has_more;
    const nestedHasNext = paging.has_next_page ?? paging.has_more;
    hasNextPage = rootHasNext !== undefined ? Boolean(rootHasNext) : Boolean(nestedHasNext);
    const nextFromRoot = (data as any).next_page_cursor ?? (data as any).next_cursor;
    const nextFromNested = paging.next_page_cursor ?? paging.next_cursor;
    pageCursor = (nextFromRoot ?? nextFromNested) ?? null;
  }

  return allDevices;
}

function standardizeDevices(devices: any[]) {
  return devices.map((device) => {
    const accountId = device.connected_account_id || device.account_id || device.workspace_id || null;
    const deviceId = device.device_id || device.id || null;
    const isManagedBool = typeof device.is_managed === "boolean" ? device.is_managed : Boolean(device.managed);
    const name =
      (device.properties && (device.properties.name || device.properties.label || device.properties.nickname)) ||
      device.display_name ||
      device.name ||
      device.device_type ||
      String(deviceId ?? "");

    return {
      api_account_id: accountId ?? "",
      api_device_id: deviceId ?? "",
      api_device_name: name ?? "",
      api_is_managed: isManagedBool ? "yes" : "no",
    };
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({ ok: true, message: "Use /devices?env=sandbox|prod" }),
        { headers: { "content-type": "application/json" } }
      );
    }

    if (url.pathname === "/devices") {
      try {
        const envParam = (url.searchParams.get("env") || "prod").toLowerCase();
        const apiKey = envParam === "sandbox" ? env.SANDBOX_API_KEY : env.PROD_API_KEY;
        if (!apiKey) {
          return new Response(
            JSON.stringify({ ok: false, error: `Missing API key for env: ${envParam}` }),
            { status: 500, headers: { "content-type": "application/json" } }
          );
        }

        const devices = await fetchAllSeamDevices(apiKey);
        const api_data = standardizeDevices(devices);
        return new Response(JSON.stringify({ api_data }), {
          headers: { "content-type": "application/json" },
        });
      } catch (err: any) {
        return new Response(
          JSON.stringify({ ok: false, error: err?.message || "Unknown error" }),
          { status: 502, headers: { "content-type": "application/json" } }
        );
      }
    }

    return new Response(JSON.stringify({ ok: false, error: "Not found" }), {
      status: 404,
      headers: { "content-type": "application/json" },
    });
  },
};



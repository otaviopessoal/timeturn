import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import {
  appUserReconnectRequired,
  authorizeAppUserOAuth,
  callAsAppUser,
  disconnectAppUser,
  exchangeAppUserOAuthCode,
} from "@/integrations/lovable/appUserConnector";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const GATEWAY_BASE_URL = "https://connector-gateway.lovable.dev";
const CONNECTOR_ID = "notion";
const NOTION_VERSION = "2025-09-03";

type NotionTask = { pageId: string; title: string; done: boolean; due: string | null };

async function loadKey(userId: string) {
  const { getConnectionForUser } = await import("@/server/appUserConnections.server");
  return getConnectionForUser(userId, CONNECTOR_ID);
}

async function notion(connectionAPIKey: string, path: string, init?: RequestInit) {
  const res = await callAsAppUser({
    gatewayBaseUrl: GATEWAY_BASE_URL,
    connectionAPIKey,
    connectorId: CONNECTOR_ID,
    path,
    init: {
      ...init,
      headers: {
        "Content-Type": "application/json",
        "Notion-Version": NOTION_VERSION,
        ...(init?.headers ?? {}),
      },
    },
  });
  if (await appUserReconnectRequired(res)) {
    throw new Error("RECONNECT_REQUIRED");
  }
  if (!res.ok) {
    const body = await res.text();
    console.error(`Notion request failed [${res.status}]: ${body}`);
    throw new Error(`Notion request failed [${res.status}]: ${body.slice(0, 300)}`);
  }
  return res.json() as Promise<Record<string, unknown>>;
}

/** Starts Notion consent for the signed-in user. */
export const startNotionConnect = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const clientAPIKey = process.env['NOTION_APP_USER_CONNECTOR_CLIENT_API_KEY'];
    if (!clientAPIKey) throw new Error("NOTION_APP_USER_CONNECTOR_CLIENT_API_KEY is not set");
    const request = getRequest();
    if (!request) throw new Error("OAuth must start from an app request.");
    const url = new URL(request.url);
    const sandboxHost =
      url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
    const returnUrl = new URL(
      "/oauth/notion/return",
      sandboxHost ? `https://${sandboxHost}` : url.origin,
    ).toString();

    const existing = await loadKey(context.userId);
    const { authorizationUrl } = await authorizeAppUserOAuth({
      gatewayBaseUrl: GATEWAY_BASE_URL,
      connectorId: CONNECTOR_ID,
      appUserId: context.userId,
      clientAPIKey,
      returnUrl,
      connectionAPIKey: existing?.connectionAPIKey,
    });
    return { authorizationUrl };
  });

export const completeNotionConnection = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) => z.object({ code: z.string() }).parse(input))
  .handler(async ({ data, context }) => {
    const { connectionAPIKey, connectorId } = await exchangeAppUserOAuthCode(
      GATEWAY_BASE_URL,
      data.code,
    );
    if (connectorId !== CONNECTOR_ID) throw new Error("Wrong connector returned");
    const { saveConnectionKeyForUser } = await import("@/server/appUserConnections.server");
    await saveConnectionKeyForUser(context.userId, CONNECTOR_ID, connectionAPIKey, null);
    return { ok: true };
  });

type NotionStatus = {
  connected: boolean;
  workspaceName: string | null;
  reconnectRequired: boolean;
  sourceId: string | null;
};

export const notionStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<NotionStatus> => {
    const conn = await loadKey(context.userId);
    const empty: NotionStatus = {
      connected: false,
      workspaceName: null,
      reconnectRequired: false,
      sourceId: null,
    };
    if (!conn) return empty;
    const scopes = (conn.syncScopes ?? {}) as { sourceId?: string };
    try {
      const me = await notion(conn.connectionAPIKey, "/v1/users/me");
      const bot = me["bot"] as { workspace_name?: string } | undefined;
      const workspaceName = bot?.workspace_name ?? conn.workspaceName ?? null;
      if (workspaceName && workspaceName !== conn.workspaceName) {
        const { setWorkspaceName } = await import("@/server/appUserConnections.server");
        await setWorkspaceName(context.userId, CONNECTOR_ID, workspaceName);
      }
      return {
        connected: true,
        workspaceName,
        reconnectRequired: false,
        sourceId: scopes.sourceId ?? null,
      };
    } catch (e) {
      if (e instanceof Error && e.message === "RECONNECT_REQUIRED") {
        return { ...empty, reconnectRequired: true };
      }
      throw e;
    }
  });


/** Lists the databases (data sources) the user shared with TIME TURN. */
export const listNotionSources = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const conn = await loadKey(context.userId);
    if (!conn) return { sources: [] as { id: string; title: string }[] };
    const body = await notion(conn.connectionAPIKey, "/v1/search", {
      method: "POST",
      body: JSON.stringify({
        filter: { property: "object", value: "data_source" },
        page_size: 50,
      }),
    });
    const results = (body["results"] ?? []) as Array<Record<string, unknown>>;
    const sources = results.map((r) => {
      const title = (r["title"] ?? []) as Array<{ plain_text?: string }>;
      return {
        id: String(r["id"]),
        title: title.map((t) => t.plain_text ?? "").join("") || "Untitled",
      };
    });
    return { sources };
  });

function plainTitle(props: Record<string, unknown>): string {
  for (const value of Object.values(props)) {
    const prop = value as { type?: string; title?: Array<{ plain_text?: string }> };
    if (prop?.type === "title") return (prop.title ?? []).map((t) => t.plain_text ?? "").join("");
  }
  return "Untitled";
}

function checkboxDone(props: Record<string, unknown>): boolean {
  for (const value of Object.values(props)) {
    const prop = value as { type?: string; checkbox?: boolean };
    if (prop?.type === "checkbox") return Boolean(prop.checkbox);
  }
  return false;
}

function dateValue(props: Record<string, unknown>): string | null {
  for (const value of Object.values(props)) {
    const prop = value as { type?: string; date?: { start?: string } | null };
    if (prop?.type === "date" && prop.date?.start) return prop.date.start;
  }
  return null;
}

/** Reads rows of one chosen database as tasks. */
export const pullNotionTasks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { sourceId: string }) =>
    z.object({ sourceId: z.string().min(1) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const conn = await loadKey(context.userId);
    if (!conn) throw new Error("Notion is not connected");
    const body = await notion(conn.connectionAPIKey, `/v1/data_sources/${data.sourceId}/query`, {
      method: "POST",
      body: JSON.stringify({ page_size: 100 }),
    });
    const results = (body["results"] ?? []) as Array<Record<string, unknown>>;
    const tasks: NotionTask[] = results.map((page) => {
      const props = (page["properties"] ?? {}) as Record<string, unknown>;
      return {
        pageId: String(page["id"]),
        title: plainTitle(props),
        done: checkboxDone(props),
        due: dateValue(props),
      };
    });
    const { setSyncScopes } = await import("@/server/notionScopes.server");
    await setSyncScopes(context.userId, { sourceId: data.sourceId });
    return { tasks };
  });

/** Creates a page in the chosen database for a TIME TURN task. */
export const pushNotionTask = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { sourceId: string; title: string; done: boolean }) =>
    z
      .object({ sourceId: z.string().min(1), title: z.string().min(1), done: z.boolean() })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const conn = await loadKey(context.userId);
    if (!conn) throw new Error("Notion is not connected");
    const schema = await notion(conn.connectionAPIKey, `/v1/data_sources/${data.sourceId}`);
    const props = (schema["properties"] ?? {}) as Record<string, { type?: string }>;
    const titleKey = Object.keys(props).find((k) => props[k]?.type === "title") ?? "Name";
    const checkboxKey = Object.keys(props).find((k) => props[k]?.type === "checkbox");

    const properties: Record<string, unknown> = {
      [titleKey]: { title: [{ text: { content: data.title } }] },
    };
    if (checkboxKey) properties[checkboxKey] = { checkbox: data.done };

    const page = await notion(conn.connectionAPIKey, "/v1/pages", {
      method: "POST",
      body: JSON.stringify({
        parent: { type: "data_source_id", data_source_id: data.sourceId },
        properties,
      }),
    });
    return { pageId: String(page["id"]) };
  });

export const disconnectNotion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const conn = await loadKey(context.userId);
    if (conn) {
      try {
        await disconnectAppUser({
          gatewayBaseUrl: GATEWAY_BASE_URL,
          connectionAPIKey: conn.connectionAPIKey,
          connectorId: CONNECTOR_ID,
        });
      } catch (e) {
        console.error("Notion gateway disconnect failed", e);
      }
      const { deleteConnectionForUser } = await import("@/server/appUserConnections.server");
      await deleteConnectionForUser(context.userId, CONNECTOR_ID);
    }
    return { ok: true };
  });

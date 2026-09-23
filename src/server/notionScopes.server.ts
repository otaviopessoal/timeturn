export async function setSyncScopes(userId: string, scopes: Record<string, unknown>) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin
    .from("app_user_connections")
    .update({ sync_scopes: scopes as never, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("connector_id", "notion");
}

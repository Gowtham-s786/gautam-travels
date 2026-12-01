import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getAdminSupabase() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  try {
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || !claims?.claims?.sub) return null;
    const { data: isAdmin, error: adminError } = await supabase.rpc("is_admin");
    return adminError || !isAdmin ? null : supabase;
  } catch {
    return null;
  }
}

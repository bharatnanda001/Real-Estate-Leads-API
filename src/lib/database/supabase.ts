import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a server-only Supabase client configured with the service-role key.
 * Uses a lazy singleton so build-time imports without runtime env vars do not fail.
 */
export function getSupabaseClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("Supabase service-role client must never be used in a browser environment.");
  }

  if (cachedClient) {
    return cachedClient;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl) {
    throw new Error("Missing required environment variable: SUPABASE_URL");
  }

  if (!serviceRoleKey) {
    throw new Error("Missing required environment variable: SUPABASE_SERVICE_ROLE_KEY");
  }

  cachedClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  return cachedClient;
}

/**
 * Verifies connectivity to the leads table in Supabase PostgreSQL.
 */
export async function verifyDatabaseConnection(): Promise<void> {
  const client = getSupabaseClient();
  const { error } = await client.from("leads").select("id").limit(1);

  if (error) {
    throw new Error(`Supabase connectivity check failed: ${error.message}`);
  }
}

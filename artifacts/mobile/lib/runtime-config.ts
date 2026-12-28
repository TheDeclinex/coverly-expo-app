export type AppEnvironment = "development" | "preview" | "production";

export interface BackendRuntimeConfigInput {
  appEnvironment: AppEnvironment;
  supabaseUrl: string;
  supabaseAnonKey: string;
  expectedSupabaseProjectRef: string | null;
}

export {
  resolveAppEnvironment,
  revenueCatEnvironmentIssue,
  supabaseProjectRefFromUrl,
  validateBackendRuntimeConfig,
} from "./environment-policy.mjs";

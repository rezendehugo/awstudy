export type AppMode = "local" | "production";
export type AppProfile = "core" | "full" | "production";

function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value || undefined;
}

const appOrigin = optional("APP_ORIGIN");

export const config = {
  mode: (optional("APP_MODE") ?? "local") as AppMode,
  appOrigin: appOrigin ?? "http://127.0.0.1:4173",
  supabaseUrl: optional("SUPABASE_URL"),
  supabaseAnonKey: optional("SUPABASE_ANON_KEY"),
  supabaseServiceRoleKey: optional("SUPABASE_SERVICE_ROLE_KEY"),
  stripeSecretKey: optional("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: optional("STRIPE_WEBHOOK_SECRET"),
  stripeMonthlyPriceId: optional("STRIPE_MONTHLY_PRICE_ID"),
  stripeAnnualPriceId: optional("STRIPE_ANNUAL_PRICE_ID"),
  billingEnabled: optional("BILLING_ENABLED") === "true",
  profile: (optional("APP_PROFILE") ?? (process.env.NODE_ENV === "production" ? "core" : "full")) as AppProfile,
  maxLabJobs: Number(optional("MAX_LAB_JOBS") ?? (process.env.NODE_ENV === "production" ? "0" : "1")),
};

if (!["core", "full", "production"].includes(config.profile)) {
  throw new Error("APP_PROFILE must be core, full, or production");
}

export function labsEnabled(): boolean {
  return config.profile !== "core" && config.maxLabJobs > 0;
}

export function assertProductionConfig(): void {
  if (config.mode !== "production") return;
  const required: Array<[string, string | undefined]> = [["APP_ORIGIN", appOrigin]];
  if (config.billingEnabled) required.push(
    ["SUPABASE_URL", config.supabaseUrl], ["SUPABASE_ANON_KEY", config.supabaseAnonKey],
    ["SUPABASE_SERVICE_ROLE_KEY", config.supabaseServiceRoleKey],
    ["STRIPE_SECRET_KEY", config.stripeSecretKey], ["STRIPE_WEBHOOK_SECRET", config.stripeWebhookSecret],
    ["STRIPE_MONTHLY_PRICE_ID", config.stripeMonthlyPriceId], ["STRIPE_ANNUAL_PRICE_ID", config.stripeAnnualPriceId],
  );
  const missing = required.filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`Production configuration is incomplete: ${missing.join(", ")}`);

  const origin = URL.parse(config.appOrigin);
  if (origin?.protocol !== "https:" || origin.origin !== config.appOrigin) {
    throw new Error("APP_ORIGIN must be a valid HTTPS origin, such as https://study.example.com");
  }
}

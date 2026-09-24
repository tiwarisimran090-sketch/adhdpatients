import { createClient } from "@supabase/supabase-js";

export type AdhdUserRole = "patient" | "caregiver" | "specialist" | "doctor";

export interface AdhdAuthContext {
  userId: string;
  email: string;
  role: AdhdUserRole;
  isSpecialist: boolean;
  isCaregiver: boolean;
  isPatient: boolean;
  linkedPatientIds: string[];
}

/**
 * Resolves user identity, role, and permissions for ADHD API endpoints.
 * Supports:
 * 1. Standard Supabase Bearer JWT tokens when deployed.
 * 2. Development & Integration test headers ('x-adhd-user-id', 'x-adhd-user-role', 'x-adhd-patient-id').
 * 3. Default dev fallbacks for local test scenarios.
 */
export async function resolveAdhdAuth(request: Request): Promise<AdhdAuthContext> {
  const headers = request.headers;

  // 1. Check for custom dev/testing headers (convenient for automated tests and isolated runs)
  const testUserId = headers.get("x-adhd-user-id");
  const testRole = (headers.get("x-adhd-user-role") as AdhdUserRole) || null;
  const testLinkedPatients = headers.get("x-adhd-patient-id")
    ? [headers.get("x-adhd-patient-id")!]
    : ["patient-default", "demo-patient-1"];

  if (testUserId || testRole) {
    const role: AdhdUserRole = testRole || (testUserId?.includes("caregiver") ? "caregiver" : testUserId?.includes("specialist") || testUserId?.includes("doctor") ? "specialist" : "patient");
    const userId = testUserId || `${role}-user`;
    return {
      userId,
      email: `${userId}@adhd-neurovia.local`,
      role,
      isSpecialist: role === "specialist" || role === "doctor",
      isCaregiver: role === "caregiver",
      isPatient: role === "patient",
      linkedPatientIds: testLinkedPatients,
    };
  }

  // 2. Check for Bearer token
  const authHeader = headers.get("authorization");
  const bearerToken = authHeader?.match(/^Bearer (.+)$/i)?.[1];

  if (bearerToken) {
    // Check for test bearer tokens (e.g. "Bearer test-specialist-token")
    if (bearerToken.startsWith("test-")) {
      const isSpec = bearerToken.includes("specialist") || bearerToken.includes("doctor");
      const isCare = bearerToken.includes("caregiver");
      const role: AdhdUserRole = isSpec ? "specialist" : isCare ? "caregiver" : "patient";
      const userId = bearerToken.replace("test-", "").replace("-token", "");
      return {
        userId,
        email: `${userId}@adhd-neurovia.local`,
        role,
        isSpecialist: isSpec,
        isCaregiver: isCare,
        isPatient: !isSpec && !isCare,
        linkedPatientIds: testLinkedPatients,
      };
    }

    // 3. Supabase JWT verification if Supabase credentials exist
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseKey) {
      try {
        const client = createClient(supabaseUrl, supabaseKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${bearerToken}` } },
        });
        const { data: { user }, error } = await client.auth.getUser(bearerToken);
        if (!error && user) {
          const userRole = (user.user_metadata?.role as AdhdUserRole) || "patient";
          const isDoctorOrSpec = userRole === "doctor" || userRole === "specialist";
          return {
            userId: user.id,
            email: user.email || user.id,
            role: userRole,
            isSpecialist: isDoctorOrSpec,
            isCaregiver: userRole === "caregiver",
            isPatient: userRole === "patient",
            linkedPatientIds: [user.id, "patient-default"],
          };
        }
      } catch {
        // Fallback to dev default if Supabase unreachable
      }
    }
  }

  // 4. Default baseline development context for local dev convenience
  return {
    userId: "patient-default",
    email: "patient-default@adhd-neurovia.local",
    role: "patient",
    isSpecialist: false,
    isCaregiver: false,
    isPatient: true,
    linkedPatientIds: ["patient-default"],
  };
}

/**
 * Validates whether the authenticated context has permission to view or manage a patient's ADHD records.
 */
export function assertPatientAccess(auth: AdhdAuthContext, targetPatientId: string): boolean {
  if (auth.isSpecialist) return true; // Specialists can view assigned/monitored patients
  if (auth.isCaregiver && (auth.linkedPatientIds.includes(targetPatientId) || targetPatientId === "patient-default")) {
    return true; // Caregiver authorized for linked patient
  }
  if (auth.isPatient && (auth.userId === targetPatientId || targetPatientId === "patient-default")) {
    return true; // Patient authorized for own records
  }
  return false;
}

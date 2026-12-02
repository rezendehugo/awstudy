import type {
  Attempt,
  AttemptResult,
  ContentSection,
  StartAttemptInput,
  SaveResponseInput,
  Certification,
  CertificationId,
  ObjectiveCoverage,
} from "../shared/types.ts";

export type LearnerCertification = Omit<Certification, "guideVersion" | "verifiedAt">;
export type LearnerContentSection = Omit<ContentSection, "verifiedAt" | "theory"> & {
  theory: Array<Omit<ContentSection["theory"][number], "objective">>;
};
export type LearnerCoverage = Omit<ObjectiveCoverage, "objective" | "verifiedAt">;
export interface BootstrapData {
  certifications: LearnerCertification[];
  content: LearnerContentSection[];
  banks: Record<CertificationId, {
    total: number;
    domains: Array<{ domainId: number; count: number }>;
  }>;
  activeAttempt: Attempt | null;
  recentResults: AttemptResult[];
}

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...init?.headers,
    },
  });
  const body = (await response.json()) as T | { error: string };
  if (!response.ok) {
    throw new Error("error" in (body as object) ? (body as { error: string }).error : "Request failed");
  }
  return body as T;
}

export const api = {
  bootstrap: () => request<BootstrapData>("/api/bootstrap"),
  clearGuestData: () => request<{ ok: true }>("/api/guest-data", { method: "DELETE" }),
  startAttempt: (input: StartAttemptInput) =>
    request<Attempt>("/api/attempts", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  getAttempt: (id: string) => request<Attempt>(`/api/attempts/${id}`),
  saveResponse: (id: string, input: SaveResponseInput) =>
    request<Attempt>(`/api/attempts/${id}/response`, {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  saveNote: (id: string, questionId: string, note: string) =>
    request<{ ok: boolean }>(`/api/attempts/${id}/note`, { method: "PUT", body: JSON.stringify({ questionId, note }) }),
  checkAnswer: (id: string, questionId: string) =>
    request<Attempt>(`/api/attempts/${id}/check`, {
      method: "POST",
      body: JSON.stringify({ questionId }),
    }),
  submit: (id: string) =>
    request<AttemptResult>(`/api/attempts/${id}/submit`, { method: "POST" }),
  getResult: (id: string) => request<AttemptResult>(`/api/attempts/${id}/result`),
};

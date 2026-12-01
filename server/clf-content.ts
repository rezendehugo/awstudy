import { certificationById } from "../shared/constants.ts";
import type { ContentSection } from "../shared/types.ts";

const certification = certificationById("clf-c02");
const focus: Record<number, string[]> = {
  1: ["Cloud value and economics", "Elasticity, scalability, availability, and agility", "Migration strategies and the AWS Cloud Adoption Framework"],
  2: ["AWS shared responsibility model", "IAM users, groups, roles, policies, and least privilege", "Encryption, compliance, governance, monitoring, and incident response"],
  3: ["Regions, Availability Zones, and edge locations", "Compute, containers, serverless, storage, databases, and networking", "Deployment, management, analytics, integration, and AI/ML services"],
  4: ["On-Demand, Savings Plans, Reserved Instances, and Spot", "AWS Pricing Calculator, Cost Explorer, Budgets, and Organizations", "AWS Support plans, Trusted Advisor, documentation, and partner resources"],
};

export const CLF_CONTENT: ContentSection[] = certification.domains.map((domain) => ({
  id: `clf-c02-domain-${domain.id}`,
  certificationId: "clf-c02",
  domainId: domain.id,
  title: domain.title,
  overview: domain.summary,
  topics: focus[domain.id] ?? [],
  theory: (focus[domain.id] ?? []).map((title, index) => ({
    id: `clf-c02-${domain.id}-${index + 1}`,
    title,
    objective: `${domain.id}.${index + 1}`,
    summary: `A structured outline for ${title.toLowerCase()}, derived from the current CLF-C02 domain map.`,
    paragraphs: [
      `Learn the business requirement first, then identify the AWS concept or service category that satisfies it. Focus on what the service does, who manages it, and how pricing or operational responsibility changes.`,
      `This is an upstream-maintained study outline, not independently verified lesson theory. Use the linked official exam guide as the authority when details conflict or change.`,
    ],
    keyPoints: ["Match requirements to service categories", "Distinguish customer duties from AWS duties", "Eliminate answers outside the question's scope"],
    examFocus: "Recognize the best-fit AWS concept from a short business scenario.",
  })),
  comparisons: [{ label: "Decision pattern", value: "Requirement → responsibility → service category → pricing and governance implications" }],
  traps: ["Choosing a technically possible service instead of the simplest best fit", "Confusing similarly named cost, security, and monitoring services"],
  recall: (focus[domain.id] ?? []).map((topic) => `Explain ${topic.toLowerCase()} without notes.`),
  sources: [certification.officialGuide, "https://github.com/nastaso/cloudcertprep"],
  verifiedAt: "Upstream maintained · imported 2026-08-03",
}));

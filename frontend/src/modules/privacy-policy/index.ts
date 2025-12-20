// Domain
export type { PrivacyPolicy, PrivacyPolicyHistoryItem, PrivacyPolicyStatus } from "@/domain/privacy-policy/entities/PrivacyPolicy";
export type { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";

// Application
export { GetCurrentPrivacyPolicy } from "@/application/privacy-policy/use-cases/GetCurrentPrivacyPolicy";
export { GetPrivacyPolicyHistory } from "@/application/privacy-policy/use-cases/GetPrivacyPolicyHistory";
export { PublishPrivacyPolicy } from "@/application/privacy-policy/use-cases/PublishPrivacyPolicy";
export { GetPrivacyPolicyStatus } from "@/application/privacy-policy/use-cases/GetPrivacyPolicyStatus";
export { AcknowledgePrivacyPolicy } from "@/application/privacy-policy/use-cases/AcknowledgePrivacyPolicy";

// Infrastructure
export { PrivacyPolicyApiRepository } from "@/infrastructure/privacy-policy/api/PrivacyPolicyApiRepository";
export { privacyPolicyContainer } from "@/infrastructure/privacy-policy/di/privacyPolicyContainer";

// Presentation
export { PrivacyPolicyPage } from "@/presentation/pages/privacy/PrivacyPolicyPage";
export { PrivacyPolicyAdminPage } from "@/presentation/pages/privacy/PrivacyPolicyAdminPage";
export { PrivacyPolicyNotice } from "@/presentation/components/privacy/PrivacyPolicyNotice";

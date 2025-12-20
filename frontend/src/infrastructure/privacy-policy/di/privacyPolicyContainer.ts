import { PrivacyPolicyApiRepository } from "@/infrastructure/privacy-policy/api/PrivacyPolicyApiRepository";
import { GetCurrentPrivacyPolicy } from "@/application/privacy-policy/use-cases/GetCurrentPrivacyPolicy";
import { GetPrivacyPolicyHistory } from "@/application/privacy-policy/use-cases/GetPrivacyPolicyHistory";
import { PublishPrivacyPolicy } from "@/application/privacy-policy/use-cases/PublishPrivacyPolicy";
import { GetPrivacyPolicyStatus } from "@/application/privacy-policy/use-cases/GetPrivacyPolicyStatus";
import { AcknowledgePrivacyPolicy } from "@/application/privacy-policy/use-cases/AcknowledgePrivacyPolicy";

const repo = new PrivacyPolicyApiRepository();

export const privacyPolicyContainer = {
  getCurrentUseCase: () => new GetCurrentPrivacyPolicy(repo),
  getHistoryUseCase: () => new GetPrivacyPolicyHistory(repo),
  publishUseCase: () => new PublishPrivacyPolicy(repo),
  getStatusUseCase: () => new GetPrivacyPolicyStatus(repo),
  acknowledgeUseCase: () => new AcknowledgePrivacyPolicy(repo),
};

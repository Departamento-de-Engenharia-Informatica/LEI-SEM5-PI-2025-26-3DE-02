import { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";
import { PrivacyPolicyHistoryItem } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export class GetPrivacyPolicyHistory {
  constructor(private readonly repo: IPrivacyPolicyRepository) {}

  async execute(): Promise<PrivacyPolicyHistoryItem[]> {
    return this.repo.getHistory();
  }
}

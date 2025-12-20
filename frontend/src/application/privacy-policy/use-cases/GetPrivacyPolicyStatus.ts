import { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";
import { PrivacyPolicyStatus } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export class GetPrivacyPolicyStatus {
  constructor(private readonly repo: IPrivacyPolicyRepository) {}

  async execute(): Promise<PrivacyPolicyStatus> {
    return this.repo.getStatus();
  }
}

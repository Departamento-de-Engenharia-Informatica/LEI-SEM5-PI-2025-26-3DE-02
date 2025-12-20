import { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";
import { PrivacyPolicy } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export class GetCurrentPrivacyPolicy {
  constructor(private readonly repo: IPrivacyPolicyRepository) {}

  async execute(): Promise<PrivacyPolicy> {
    return this.repo.getCurrent();
  }
}

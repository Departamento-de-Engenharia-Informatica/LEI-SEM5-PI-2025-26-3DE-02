import { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";
import { PrivacyPolicy } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export class PublishPrivacyPolicy {
  constructor(private readonly repo: IPrivacyPolicyRepository) {}

  async execute(content: string): Promise<PrivacyPolicy> {
    return this.repo.publish(content);
  }
}

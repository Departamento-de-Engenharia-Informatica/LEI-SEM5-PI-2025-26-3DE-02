import { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";

export class AcknowledgePrivacyPolicy {
  constructor(private readonly repo: IPrivacyPolicyRepository) {}

  async execute(version: number): Promise<void> {
    return this.repo.acknowledge(version);
  }
}

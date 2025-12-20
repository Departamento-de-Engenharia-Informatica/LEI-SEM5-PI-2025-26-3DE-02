import { PrivacyPolicy, PrivacyPolicyHistoryItem, PrivacyPolicyStatus } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export interface IPrivacyPolicyRepository {
  getCurrent(): Promise<PrivacyPolicy>;
  getHistory(): Promise<PrivacyPolicyHistoryItem[]>;
  publish(content: string): Promise<PrivacyPolicy>;
  getStatus(): Promise<PrivacyPolicyStatus>;
  acknowledge(version: number): Promise<void>;
}

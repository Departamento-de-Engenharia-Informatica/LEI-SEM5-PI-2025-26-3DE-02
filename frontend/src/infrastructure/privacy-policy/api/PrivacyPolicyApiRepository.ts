import api from "@/infrastructure/api";
import { IPrivacyPolicyRepository } from "@/domain/privacy-policy/repositories/IPrivacyPolicyRepository";
import { PrivacyPolicy, PrivacyPolicyHistoryItem, PrivacyPolicyStatus } from "@/domain/privacy-policy/entities/PrivacyPolicy";

export class PrivacyPolicyApiRepository implements IPrivacyPolicyRepository {
  async getCurrent(): Promise<PrivacyPolicy> {
    const response = await api.get<PrivacyPolicy>("/privacy-policy/current");
    return response.data;
  }

  async getHistory(): Promise<PrivacyPolicyHistoryItem[]> {
    const response = await api.get<PrivacyPolicyHistoryItem[]>("/privacy-policy/history");
    return response.data;
  }

  async publish(content: string): Promise<PrivacyPolicy> {
    const response = await api.post<PrivacyPolicy>("/privacy-policy", { content });
    return response.data;
  }

  async getStatus(): Promise<PrivacyPolicyStatus> {
    const response = await api.get<PrivacyPolicyStatus>("/privacy-policy/status");
    return response.data;
  }

  async acknowledge(version: number): Promise<void> {
    await api.post("/privacy-policy/acknowledge", { version });
  }
}

export interface PrivacyPolicy {
  version: number
  content: string
  publishedAt: string
  createdAt: string
}

export interface PrivacyPolicyHistoryItem {
  version: number
  publishedAt: string
  createdAt: string
}

export interface PrivacyPolicyStatus {
  currentVersion: number | null
  lastAcknowledgedVersion: number | null
  requiresAcknowledgement: boolean
  publishedAt: string | null
}

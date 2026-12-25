export type ComposioStatus = {
  apiKeyConfigured: boolean;
  liveFetchEnabled: false;
  trackedUsername: string;
};

export function getComposioStatus(): ComposioStatus {
  return {
    apiKeyConfigured: Boolean(process.env.COMPOSIO_API_KEY?.trim()),
    liveFetchEnabled: false,
    trackedUsername: "Careful-Assistant481",
  };
}

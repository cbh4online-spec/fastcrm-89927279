/** Register the authenticated receipt callback as well as connection/message callbacks. */
export async function configureConnectionWebhooks(
  call: (path: string, init: RequestInit) => Promise<Response>,
  webhookUrl: string,
): Promise<boolean> {
  let allOk = true;
  for (const type of ["received", "connected", "disconnected", "message-status"]) {
    try {
      const response = await call(`/update-webhook-${type}`, {
        method: "PUT", body: JSON.stringify({ value: webhookUrl }),
      });
      if (!response.ok) allOk = false;
    } catch { allOk = false; }
  }
  return allOk;
}
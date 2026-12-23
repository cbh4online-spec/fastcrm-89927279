import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const channel = { on: vi.fn(), subscribe: vi.fn() };
  channel.on.mockReturnValue(channel);
  channel.subscribe.mockReturnValue(channel);
  return { channel, open: vi.fn(() => channel), close: vi.fn() };
});
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { channel: mocks.open, removeChannel: mocks.close },
}));

import {
  CONVERSATIONS_REFRESH_MS,
  scheduleConversationsRefresh,
  subscribeToConversations,
} from "./conversationsRealtime";

describe("conversationsRealtime", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("abre uma só ligação por workspace e fecha-a com o último utilizador", () => {
    const client = new QueryClient();
    const first = subscribeToConversations("ws", client);
    const second = subscribeToConversations("ws", client);
    expect(mocks.open).toHaveBeenCalledTimes(1);

    first();
    first();
    expect(mocks.close).not.toHaveBeenCalled();
    second();
    expect(mocks.close).toHaveBeenCalledTimes(1);

    subscribeToConversations("ws", client)();
    expect(mocks.open).toHaveBeenCalledTimes(2);
  });

  it("junta vários avisos seguidos numa só leitura, sem perder os seguintes", () => {
    const client = new QueryClient();
    const invalidate = vi
      .spyOn(client, "invalidateQueries")
      .mockResolvedValue();
    scheduleConversationsRefresh(client);
    scheduleConversationsRefresh(client);
    expect(invalidate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(CONVERSATIONS_REFRESH_MS);
    expect(invalidate).toHaveBeenCalledTimes(1);

    scheduleConversationsRefresh(client);
    vi.advanceTimersByTime(CONVERSATIONS_REFRESH_MS);
    expect(invalidate).toHaveBeenCalledTimes(2);
  });
});

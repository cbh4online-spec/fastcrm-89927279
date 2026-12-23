import { act, renderHook, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import { SubscriptionProvider, useSubscription } from "@/contexts/SubscriptionContext";
const mocks = vi.hoisted(() => ({invoke: vi.fn(), workspace: "ajax", loading: false}));
vi.mock("@/contexts/WorkspaceContext", () => ({useWorkspace: () => ({currentWorkspace: {id: mocks.workspace}})}));
vi.mock("@/contexts/WorkspaceInstanceContext", () => ({useWorkspaceInstance: () => ({workspaceClient: {functions: {invoke: mocks.invoke}}, isLoading: mocks.loading})}));
vi.mock("@/contexts/AuthContext", () => ({useAuth: () => ({user: {id: "user"}, session: {access_token: "test"}})}));
beforeEach(() => {mocks.invoke.mockReset(); mocks.workspace = "ajax"; mocks.loading = false;});
afterEach(cleanup);
function setup() {
  const qc = new QueryClient({defaultOptions: {queries: {retry: false}}});
  return renderHook(() => useSubscription(), {wrapper: ({children}) => <QueryClientProvider client={qc}><SubscriptionProvider>{children}</SubscriptionProvider></QueryClientProvider>});
}
const paid = {data: {plan: "scale", subscribed: true, limits: {max_users: -1}}, error: null};
it("deduplicates simultaneous checks and unstable client references", async () => {
  let finish: Function;
  mocks.invoke.mockImplementation(() => new Promise(resolve => {finish = resolve;}));
  const {result, rerender} = setup();
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(1));
  rerender(); rerender();
  act(() => {void result.current.checkSubscription(); void result.current.checkSubscription();});
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
  await act(async () => {finish(paid);});
  await waitFor(() => expect(result.current.plan).toBe("scale"));
});
it("retains the verified plan during a refresh and on a temporary service error", async () => {
  mocks.invoke.mockResolvedValueOnce(paid);
  const {result} = setup();
  await waitFor(() => expect(result.current.subscribed).toBe(true));
  let finish: Function;
  mocks.invoke.mockImplementation(() => new Promise(resolve => {finish = resolve;}));
  act(() => {void result.current.checkSubscription();});
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(2));
  expect(result.current.isLoading).toBe(false);
  expect(result.current.plan).toBe("scale");
  await act(async () => {finish({data: {internal_error: true, plan: "starter"}, error: null});});
  await waitFor(() => expect(result.current.error).not.toBeNull());
  expect(result.current.plan).toBe("scale");
  expect(result.current.subscribed).toBe(true);
});
it("does not carry paid access into a different workspace", async () => {
  mocks.invoke.mockResolvedValueOnce(paid);
  const {result, rerender} = setup();
  await waitFor(() => expect(result.current.subscribed).toBe(true));
  mocks.invoke.mockImplementation(() => new Promise(() => {}));
  mocks.workspace = "other"; rerender();
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledTimes(2));
  expect(result.current.subscribed).toBe(false);
  expect(result.current.plan).toBe("starter");
});
it("waits for the workspace instance before checking", async () => {
  mocks.loading = true;
  const {result, rerender} = setup();
  expect(mocks.invoke).not.toHaveBeenCalled();
  expect(result.current.isLoading).toBe(true);
  mocks.loading = false; mocks.invoke.mockResolvedValue(paid); rerender();
  await waitFor(() => expect(result.current.subscribed).toBe(true));
  expect(mocks.invoke).toHaveBeenCalledTimes(1);
});

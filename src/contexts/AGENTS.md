# Context rules

- SubscriptionProvider uses a user/workspace-keyed TanStack Query after workspace-instance resolution, with deduplicated bounded checks and no automatic retries; background failures keep the verified plan only in that same key, so checks neither flood billing nor leak paid state across workspaces.

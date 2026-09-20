---
name: Contact form client pattern
description: Guidance for calling generated API clients from this standalone page.
---

For a simple form on a page without a React Query provider, use the generated request function with local pending, success, and error state rather than a generated React Query hook.

**Why:** The hook expects the page's React Query context and can fail at runtime when the app does not mount a `QueryClientProvider`; the request function keeps the API contract without adding that context requirement.

**How to apply:** Before using generated hooks in this artifact, confirm the app mounts the matching provider. Otherwise call the generated endpoint function directly.
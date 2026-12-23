/**
 * Test helper: a MemoryRouter with the react-router-dom shape, built on TanStack Router.
 * Renders its children under an in-memory router so components that use the
 * router-compat hooks (Link, useNavigate, useLocation, useSearchParams) can mount in tests.
 * The first render is asynchronous: wait for content with findBy* / waitFor.
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router";

const ChildrenContext = createContext<ReactNode>(null);

function RenderChildren() {
  return <>{useContext(ChildrenContext)}</>;
}

export function MemoryRouter({
  children,
  initialEntries = ["/"],
}: {
  children?: ReactNode;
  initialEntries?: string[] | undefined;
}) {
  const router = useMemo(
    () =>
      createRouter({
        routeTree: createRootRoute({ component: RenderChildren, notFoundComponent: RenderChildren }),
        history: createMemoryHistory({ initialEntries }),
      }),
    // The router is created once per mount, like react-router's MemoryRouter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <ChildrenContext.Provider value={children}>
      <RouterProvider router={router as never} />
    </ChildrenContext.Provider>
  );
}

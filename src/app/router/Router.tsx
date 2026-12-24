import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { WebRouter } from "./Route";
import { ScrollToTop } from "@/shared/components/ScrollToTop";

// A data router, because useBlocker (payment leave guard) does not work in BrowserRouter.
const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <>
        <ScrollToTop />
        <WebRouter />
      </>
    ),
  },
]);

export const Router = () => <RouterProvider router={router} />;

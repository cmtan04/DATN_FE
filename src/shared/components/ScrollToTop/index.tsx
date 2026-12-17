import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// eslint-disable-next-line react-refresh/only-export-components
export const scrollToTop = () => {
  window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
};

interface ScrollToTopProps {
  watch?: unknown;
}

export const ScrollToTop = ({ watch }: ScrollToTopProps): React.ReactNode => {
  const { pathname } = useLocation();

  useEffect(() => {
    scrollToTop();
  }, [pathname, watch]);

  return null;
};

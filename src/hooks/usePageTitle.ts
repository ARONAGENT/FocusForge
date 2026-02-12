import { useEffect } from "react";

const usePageTitle = (title: string) => {
  useEffect(() => {
    document.title = `${title} | Focus Forge`;
  }, [title]);
};

export default usePageTitle;

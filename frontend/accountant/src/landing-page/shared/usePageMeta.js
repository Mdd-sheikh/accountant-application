import { useEffect } from "react";
import { SITE } from "../../config/siteConfig";

/** Sets the document title, meta description and canonical URL for a page. */
const usePageMeta = ({ title, description, path = "/" }) => {
  useEffect(() => {
    document.title = title;

    let desc = document.querySelector('meta[name="description"]');
    if (!desc) {
      desc = document.createElement("meta");
      desc.name = "description";
      document.head.appendChild(desc);
    }
    if (description) desc.content = description;

    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = SITE.url + path;

    window.scrollTo(0, 0);
  }, [title, description, path]);
};

export default usePageMeta;

import { Link } from "react-router-dom";

const isExternalUrl = (href = "") => /^https?:\/\//i.test(href.trim());

const SmartLink = ({ to = "/products", children, openInNewTab = false, ...props }) => {
  const href = String(to || "/products").trim() || "/products";
  const external = isExternalUrl(href) || openInNewTab;

  if (external) {
    const path = href.startsWith("/") && !isExternalUrl(href) ? href : href;
    return (
      <a href={path} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  }

  return (
    <Link to={href.startsWith("/") ? href : `/${href}`} {...props}>
      {children}
    </Link>
  );
};

export default SmartLink;

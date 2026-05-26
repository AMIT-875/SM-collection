import { HelpCircle } from "lucide-react";

const ListingField = ({
  label,
  required,
  tip,
  error,
  children,
  className = ""
}) => (
  <label className={`admin-listing-field ${className}`.trim()}>
    {label && (
      <span className="admin-listing-field__label">
        {label}
        {required && <em>*</em>}
        {tip && <HelpCircle size={14} className="admin-listing-field__tip" title={tip} />}
      </span>
    )}
    {children}
    {error && <span className="admin-listing-error">{error}</span>}
  </label>
);

export default ListingField;

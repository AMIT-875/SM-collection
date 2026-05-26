import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

const PasswordInput = ({ className = "", inputClassName = "input", ...props }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <input {...props} type={visible ? "text" : "password"} className={`${inputClassName} w-full pr-12`} />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((value) => !value)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-mutedText transition hover:text-gold"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
};

export default PasswordInput;

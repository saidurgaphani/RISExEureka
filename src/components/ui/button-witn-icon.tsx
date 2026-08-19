import React from "react";
import { ArrowUpRight } from "lucide-react";
import "./button-with-icon.css";

interface ButtonWithIconProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text?: string;
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

export const ButtonWithIcon: React.FC<ButtonWithIconProps> = ({
  text = "Register Your Team",
  children,
  className = "",
  onClick,
  type = "button",
  ...props
}) => {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`btn-with-icon-wrapper ${className}`}
      {...props}
    >
      <span className="btn-with-icon-text">
        {children || text}
      </span>
      <div className="btn-with-icon-circle">
        <ArrowUpRight size={18} />
      </div>
    </button>
  );
};

export default ButtonWithIcon;

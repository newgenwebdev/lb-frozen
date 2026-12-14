import { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  fullWidth?: boolean;
}

export default function Button({ 
  children, 
  variant = 'primary', 
  fullWidth = true,
  disabled,
  className = '',
  ...props 
}: ButtonProps) {
  const baseClasses = 'py-3.5 px-4 font-medium transition-all shadow-sm';
  
  const variantClasses = {
    primary: disabled 
      ? 'bg-lb-red/50 text-white cursor-not-allowed'
      : 'bg-lb-red text-white hover:bg-lb-red-dark',
    secondary: 'bg-lb-paper text-lb-navy hover:bg-lb-line'
  };
  
  const widthClass = fullWidth ? 'w-full' : '';

  return (
    <button
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant]} ${widthClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

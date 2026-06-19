const variants = {
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  primary: 'badge-primary',
  default: 'badge bg-gray-100 text-gray-600',
};

export default function Badge({ children, variant = 'default', className = '' }) {
  return (
    <span className={`${variants[variant] ?? variants.default} ${className}`}>
      {children}
    </span>
  );
}

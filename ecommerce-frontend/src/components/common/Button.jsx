const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  block = false,
  type = 'button',
  className = '',
  icon: Icon,
  ...rest
}) => {
  const classes = [
    'ef-btn',
    `ef-btn-${variant}`,
    size !== 'md' ? `ef-btn-${size}` : '',
    block ? 'ef-btn-block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} disabled={disabled || loading} {...rest}>
      {loading ? <span className="ef-spinner" aria-hidden="true" /> : Icon ? <Icon size={16} /> : null}
      {children}
    </button>
  );
};

export default Button;

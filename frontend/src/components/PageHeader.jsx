export default function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-header d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
      <div><h1 className="page-title">{title}</h1>{subtitle && <p className="text-secondary mb-0">{subtitle}</p>}</div>
      <div className="d-flex gap-2">{children}</div>
    </div>
  );
}

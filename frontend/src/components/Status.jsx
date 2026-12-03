/** Shows loading and error states for a resource; renders children once it is ready. */
export default function Status({ resource, children }) {
  if (resource.status === 'loading') {
    return <div className="h-48 animate-pulse rounded-2xl bg-mist" role="status" aria-label="Loading data" />;
  }
  if (resource.status === 'error') {
    return (
      <div role="alert" className="rounded-2xl border border-amber bg-amber-wash px-6 py-5">
        <p className="font-semibold">This data could not be shown</p>
        <p className="mt-1 break-words text-slate">{resource.message}</p>
      </div>
    );
  }
  return children(resource.data);
}

export function SampleNote({ file }) {
  return (
    <p className="rounded-xl bg-amber-wash px-4 py-2.5 text-sm leading-relaxed">
      <strong className="font-semibold">Sample data.</strong> These rows are made up to show the layout. Add{' '}
      <code className="font-mono text-[0.8125rem] [overflow-wrap:anywhere]">dashboard/data/{file}</code> to see pipeline
      output.
    </p>
  );
}

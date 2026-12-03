import { Mark } from './Header.jsx';
import { REPO_URL } from '../lib/site.js';

export default function Footer() {
  return (
    <footer className="py-12">
      <div className="shell flex flex-col gap-5 text-sm text-slate sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2.5">
          <Mark />
          Built with Hadoop HDFS and Apache Spark on the KuaiRand dataset.
        </p>
        <a href={REPO_URL} className="font-medium text-ink underline underline-offset-4">
          Source on GitHub
        </a>
      </div>
    </footer>
  );
}

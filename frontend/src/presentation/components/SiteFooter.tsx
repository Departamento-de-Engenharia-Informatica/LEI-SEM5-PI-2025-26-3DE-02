import { Link } from "react-router-dom";

export const SiteFooter = () => (
  <footer className="border-t bg-white/70 px-6 py-4 text-sm text-muted-foreground">
    <div className="mx-auto flex max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <span className="font-medium text-gray-700">Port Management Platform</span>
      <div className="flex flex-wrap items-center gap-4">
        <Link className="hover:text-primary" to="/privacy-policy">
          Privacy Policy
        </Link>
        <span className="hidden sm:inline text-gray-300">|</span>
        <span>Stay informed about how we handle your data.</span>
      </div>
    </div>
  </footer>
);

export default SiteFooter;

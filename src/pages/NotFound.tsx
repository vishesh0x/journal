import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { SplitText } from "@/components/motion";
import { useDocumentMeta } from "@/lib/head";

export default function NotFound() {
  useDocumentMeta({ title: "Not found", noindex: true });
  return (
    <div className="container">
      <div className="page-head hero-fill">
        <div>
          <SplitText as="h1" className="display" text="Nothing here." />
        </div>
        <div className="flex flex-col gap-6">
          <p className="lead">The page you’re looking for doesn’t exist.</p>
          <Link to="/" className="btn self-start">
            <ArrowLeft size={16} aria-hidden="true" /> Back to writing
          </Link>
        </div>
      </div>
    </div>
  );
}

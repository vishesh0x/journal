import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { SplitText } from "@/components/motion";

export default function NotFound() {
  return (
    <div className="container">
      <div className="page-head hero-fill">
        <div>
          <span className="eyebrow">
            <Compass size={13} aria-hidden="true" /> Off the map
          </span>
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

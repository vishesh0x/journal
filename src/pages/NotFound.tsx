import { Link } from "react-router-dom";
import { Blot } from "@/components/blot";
import { useDocumentMeta } from "@/lib/head";
import { useAppearance } from "@/lib/appearance";

/** `what` names the thing that is missing: a page by default, or a post or topic. */
export default function NotFound({ what = "page" }: { what?: string }) {
  useDocumentMeta({ title: "Not found", noindex: true });
  const { appearance } = useAppearance();
  return (
    <>
    <div className="banner hue-mustard">
      <div className="container">
        <div style={{ containerType: "inline-size" }}>
          <p className="lost" aria-hidden="true">
            4<Blot whole mood="worry" />4
          </p>
        </div>
      </div>
    </div>
    <div className="container state state-short">
      <h1 className="display-s">Return to sender</h1>
      <p className="lead">There is no {what} at this address. It may have moved, or the link may have a typo.</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn">
          See all posts
        </Link>
        {appearance.show_search ? (
          <Link to="/search" className="btn-ghost">
            Search the journal
          </Link>
        ) : null}
      </div>
    </div>
    </>
  );
}

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, isMissing } from "@/lib/api";
import { useDocumentMeta } from "@/lib/head";
import { Banner } from "@/components/elastic";

export default function Unsubscribe() {
  useDocumentMeta({ title: "Email preferences", noindex: true });
  const [params] = useSearchParams();
  const token = params.get("token");
  const [message, setMessage] = useState("Removing you from the list…");

  useEffect(() => {
    if (!token) {
      setMessage("This link is missing its unsubscribe code. Open the link from your email again, or copy all of it.");
      return;
    }
    api
      .post<{ ok: boolean; message: string }>("/subscribers/unsubscribe", { token })
      .then((res) => setMessage(res.message))
      .catch((err) =>
        setMessage(
          isMissing(err) || err.status === 400
            ? "This unsubscribe link isn’t valid. Open the link from your email again, or copy all of it."
            : "You’re still on the list: the site couldn’t be reached. Check your connection, then reload this page.",
        ),
      );
  }, [token]);

  return (
    <>
    <Banner text="Email preferences" hue="cobalt" />
    <div className="container state state-short">
      <p className="lead" role="status">
        {message}
      </p>
      <a href="/" className="btn">
        See all posts
      </a>
    </div>
    </>
  );
}

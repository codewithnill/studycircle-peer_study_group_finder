// "use client" must be the very first line. this hook runs in the browser.
"use client";

// borrows useEffect (run code after drawing) and useState (remember a value).
import { useEffect, useState } from "react";
// borrows the shared API client, which also renews an old login by itself.
import { api } from "@/lib/api";

// downloads a private photo and gives back a local address that an <img> can show.
// it gives null while loading, and null when there is no photo.
// why not put the API address straight into <img>: an old login would not be renewed,
// and the browser may refuse a picture from another port.
export function usePhoto(url: string | null, version = 0): string | null {
  // the loaded picture, remembered together with the request it belongs to.
  const [loaded, setLoaded] = useState<{ key: string; src: string } | null>(null);
  // one text that changes when the address or the version changes.
  const key = url === null ? null : `${url}#${version}`;

  // useEffect runs after drawing, and again when the address or version changes.
  useEffect(() => {
    if (url === null) return;
    // becomes true when the answer is no longer wanted.
    let ignore = false;
    // the local address of the downloaded picture, kept so it can be freed.
    let objectUrl: string | null = null;

    api
      // the API client already starts with /api/v1, so that part is cut off.
      // "blob" means raw file data.
      .get<Blob>(url.replace(/^\/api\/v1/, ""), { responseType: "blob" })
      .then((response) => {
        if (ignore) return;
        // makes a short local address for the raw data.
        objectUrl = URL.createObjectURL(response.data);
        setLoaded({ key: `${url}#${version}`, src: objectUrl });
      })
      // no photo (404) or a failed download: the default picture stays.
      .catch(() => {});

    // runs before the next run and when the piece leaves the screen.
    return () => {
      ignore = true;
      // frees the memory of the old picture.
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, version]);

  // an old picture is never shown for a new address.
  return loaded !== null && loaded.key === key ? loaded.src : null;
}

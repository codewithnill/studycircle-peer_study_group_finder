// borrows the NextConfig type from next.js, so typescript can check the settings below.
import type { NextConfig } from "next";

// the settings of the next.js app.
const nextConfig: NextConfig = {
  // on the live site, the browser calls this frontend, and next.js passes the call on to the api.
  // the browser then sees one address only, so the login cookies keep working.
  // without BACKEND_URL (a developer computer) nothing is passed on.
  async rewrites() {
    // removes any slash at the end.
    const backend = process.env.BACKEND_URL?.replace(/\/+$/, "");
    if (!backend) return [];
    return [
      // every api route.
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      // the live chat. the api expects the slash at the end.
      { source: "/socket.io", destination: `${backend}/socket.io/` },
    ];
  },

  // the turbopack setting from the scaffold (turbopack is the tool that builds the app).
  // it sends every .css file through the tailwind css plugin, which turns the tailwind classes into real css.
  // without it, no tailwind class would work, so it must stay.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  images: {
    // the image qualities next.js is allowed to make (from 1 to 100; a higher number means sharper but larger files).
    // since next.js 16 only 75 is allowed by default. 90 is added for the large photos of the login and sign up screen,
    // because a big photo shows compression blur much more than a small card photo. every other photo keeps 75.
    // safety: a short fixed list stops strangers from asking the server to make many different copies of every photo.
    qualities: [75, 90],
  },
};

export default nextConfig;
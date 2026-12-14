import type { LinksFunction, LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLoaderData } from "@remix-run/react";

import tailwind from "~/tailwind.css?url";
import { Providers } from "~/components/Providers";
import { Toaster } from "~/components/Toaster";
import { fetchPublicBootstrap } from "~/lib/api.server";

export const links: LinksFunction = () => [
  { rel: "stylesheet", href: tailwind },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Manrope:wght@500;600;700;800&display=swap",
  },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export const meta: MetaFunction = () => [
  { title: "NEXORA" },
  {
    name: "description",
    content: "Nhắn tin realtime cho bạn bè, nhóm học tập và nhóm làm việc nhỏ.",
  },
];

export async function loader({ request }: LoaderFunctionArgs) {
  const bootstrap = await fetchPublicBootstrap(request);
  return json({ bootstrap });
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#F5F5F2" />
        <Meta />
        <Links />
        <script
          // Applies the saved theme before first paint so there is no flash.
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("nexora.theme")||"system";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");var m=localStorage.getItem("nexora.motion");if(m==="off")document.documentElement.setAttribute("data-motion","off");}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  const { bootstrap } = useLoaderData<typeof loader>();
  return (
    <Providers bootstrap={bootstrap}>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.ENV=${JSON.stringify({ reverb: bootstrap?.realtime ?? null })};`,
        }}
      />
      <Outlet />
      <Toaster />
    </Providers>
  );
}

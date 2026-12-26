import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * PREMIX, the open-world moped game, at /premix.
 *
 * `public/games/premix` is the game exactly as its own repo builds it (https://github.com/hone1er/premix),
 * so don't edit it here. This page is the game's index.html plus what only this site knows: where the files
 * are, the picture for shared links, the way back, and a note for phones, which have no keys to ride with.
 * The files are not in `public/premix` because their index.html could then be served here instead.
 *
 * To update the game, run this in its repo, then commit `public/games/premix` here:
 *   npm run build -- --outDir <this repo>/public/games/premix --emptyOutDir
 */
export const dynamic = "force-static";

const HEAD = `
    <link rel="canonical" href="https://pedalcodearmy.com/premix" />
    <meta property="og:url" content="https://pedalcodearmy.com/premix" />
    <meta property="og:site_name" content="Pedal Code Army" />
    <meta property="og:image" content="https://www.pedalcodearmy.com/images/premix.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <style>
      #keys {
        display: none;
      }
      @media (hover: none) and (pointer: coarse) {
        /* Tall enough to cover the title screen's menu, which nobody can tap. */
        #keys {
          display: grid;
          place-content: center;
          gap: 6px;
          position: fixed;
          inset: auto 0 0;
          box-sizing: border-box;
          min-height: 25%;
          margin: 0;
          padding: 14px 20px calc(14px + env(safe-area-inset-bottom));
          background: #1a1322;
          color: #f6ead0;
          font: 15px/1.5 ui-monospace, Menlo, monospace;
          text-align: center;
        }
        #keys a {
          color: #f0b323;
          white-space: nowrap;
        }
      }
    </style>
    <script>
      // The title screen offers "quit" as soon as the page says where that goes.
      window.premixQuit = () => location.assign("/");
    </script>
  </head>`;

const NOTE = `
    <p id="keys">
      You need a keyboard or a gamepad to ride. On a phone? Open this page on a computer.
      <a href="/">Back to the site</a>
    </p>
    <script>
      for (const e of ["keydown", "gamepadconnected"])
        addEventListener(e, () => document.getElementById("keys")?.remove(), { once: true });
    </script>
  </body>`;

export function GET() {
  const game = readFileSync(
    join(process.cwd(), "public/games/premix/index.html"),
    "utf8",
  );
  const page = game
    .replace("<head>", '<head>\n    <base href="/games/premix/" />')
    .replace("</head>", HEAD)
    .replace("</body>", NOTE);
  return new Response(page, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

# Forma

An illustrated, single-author journal built with React, Express, SQLite and Vite. Seven editable sample essays and their illustrations are included. See [ARTWORK.md](ARTWORK.md) for the illustration prompts.

![Forma’s illustrated homepage](docs/preview.jpg)

## Host with Docker Compose

Install Docker with Compose. In the project folder, copy `.env.example` to `.env` and set `ADMIN_PASSWORD` to a unique, long password. Keep the file private. The container requires this password on first launch because it listens on a container network. The public navigation has no admin link.

```sh
docker compose up -d --build --wait
docker compose ps
```

Open [the journal](http://127.0.0.1:8080) or go directly to [admin](http://127.0.0.1:8080/admin). Use `docker compose logs -f journal` to see startup errors. To upgrade, pull the new files and run the same Compose command again.

- The default port is 8080 on the host’s loopback interface. To host on a domain, set `PUBLIC_ORIGIN` to the HTTPS origin, for example `https://blog.example.com`. Proxy that domain to `127.0.0.1:8080` with the original Host header intact. `FORMA_PORT` changes the host port. Only change `BIND_ADDRESS` if you intend to expose the service on another interface.
- The process runs as the non-root Node user with a read-only root filesystem. SQLite and uploads persist together in the named `journal-data` volume mounted at `/data`. This is independent of the development database. Use one replica.
- `docker compose down` keeps your volume. Adding `--volumes` deletes the database and all uploads. Back up the volume before changing hosts. Stop the service and copy the data out with `docker compose stop journal`, `docker compose cp journal:/data ./forma-backup`, then `docker compose start journal`. Keep the backup private.
- To import a previous installation into an empty volume, first stop the source server and copy its entire data directory, including uploads. Run `docker compose build` then `docker compose run --rm --no-deps -v "$PWD/data:/import:ro" journal cp -R /import/. /data/` before starting. The container user needs read access to that source directory. Use this only on an empty destination. The environment password takes precedence.

## Start locally

Use Node.js 22.18 or newer. This project was tested with Node 26 on Linux.

```sh
npm ci
npm run dev
```

Open [the journal](http://127.0.0.1:5173) and [admin](http://127.0.0.1:5173/admin) on the same host. The first local visit to admin lets you choose a password. Setup is available to anyone with access to that local server until a password is set. Sessions expire after 12 hours or on server restart. Set the server environment variable `ADMIN_PASSWORD` to override the stored password, including for recovery.

## Write and publish

Select **New essay**. Write Markdown, choose a topic and artwork, then select **Preview**. Preview uses the same server renderer as publication. A draft can contain incomplete equations. Resolve rendering errors before publishing. **Feature on journal homepage** replaces the previous featured essay when you publish. The URL stays stable after the first save.

- Use GitHub-flavored Markdown for tables, lists and code. Raw HTML is disabled.
- Use `$x^2$` for inline LaTeX math. Put `$$` on separate lines around display math, or use a `latex` or `tex` code fence. KaTeX supports math expressions, not whole LaTeX documents.
- Use a fenced `typst` or `typ` block for Typst markup, equations and drawings. Each block compiles independently in an empty workspace. Rendered SVGs are stored with the article. The compiler runs only for initial samples and signed-in author actions. Use self-contained input from a trusted author. Each render has an 8-second Typst timeout and an 8 MiB Typst output limit.
- Upload JPEG, PNG or WebP images up to 10 MB and 40 megapixels. The server re-encodes them to WebP. Uploaded media has public URLs even for drafts. Deleting a post keeps images that other posts may reference.

````markdown
## A small sum

The first $n$ positive integers add up to

$$
\sum_{k=1}^n k = \frac{n(n+1)}{2}.
$$

```typst
= Pairing the ends
Each of the $n$ pairs has sum $n + 1$.
$ sum_(k=1)^n k = (n(n + 1))/2 $
```
````

## Run the built site

```sh
npm run build
npm start
```

Use a persistent Node server and writable disk. Set `ADMIN_PASSWORD` before exposing the service publicly. Set `PUBLIC_ORIGIN` to the public HTTPS origin without a trailing slash for RSS and article metadata. The server defaults to `HOST=127.0.0.1` and `PORT=5173`. When using a reverse proxy, terminate HTTPS there and preserve the original Host header. Keep the development server local.

The SQLite database and uploads live in `data/` by default. Change the directory with `DATA_DIR`. Back up this directory with the server stopped. Samples are seeded only once per database. The RSS feed at `/feed.xml` lists up to 50 published essays.

## Verify

```sh
npm test
npx playwright install chromium --only-shell
npm run e2e
```

The browser tests build the production bundle and start a server on port 5318 with temporary data.

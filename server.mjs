import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import sharp from 'sharp'
import { render } from './render.mjs'
import { samples } from './samples.mjs'

const app = express()
const dev = process.argv.includes('--dev')
const host = process.env.HOST || '127.0.0.1'
const root = resolve(process.env.DATA_DIR || 'data')
const uploads = resolve(root, 'uploads')
mkdirSync(uploads, { recursive: true })
const db = new DatabaseSync(resolve(root, 'journal.sqlite'))
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY, slug TEXT UNIQUE, title TEXT, excerpt TEXT, category TEXT,
    cover TEXT, markdown TEXT, html TEXT, published INTEGER, featured INTEGER,
    date TEXT, updated TEXT, minutes INTEGER
  );
  CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value TEXT);
`)
const getConfig = (key) => db.prepare('SELECT value FROM config WHERE key=?').get(key)?.value
const setConfig = (key, value) =>
  db.prepare('INSERT OR REPLACE INTO config VALUES (?,?)').run(key, value)
const readPost = (id) => db.prepare('SELECT * FROM posts WHERE id=?').get(id)
const jsonPost = (p) => ({ ...p, published: Boolean(p.published), featured: Boolean(p.featured) })
const fail = (status, message) => {
  throw Object.assign(new Error(message), { status })
}
function field(value, max) {
  if (typeof value !== 'string' || value.length > max)
    fail(400, 'Check the post fields and their lengths.')
  return value.trim()
}
async function save(input, id = randomUUID(), previous) {
  const title = field(input.title, 180)
  const excerpt = field(input.excerpt, 500)
  const category = field(input.category, 40) || 'Notes'
  const markdown = field(input.markdown, 200000)
  const cover = field(input.cover, 500)
  if (cover && !/^\/(art|uploads)\/[a-z0-9-]+\.webp$/.test(cover)) fail(400, 'Choose an uploaded image.')
  const published = input.published === true
  const featured = input.featured === true
  if (!title || (published && !markdown)) fail(400, 'Add a title and content before publishing.')
  const { html, warnings } = await render(markdown)
  if (published && warnings.length) fail(400, warnings[0])
  if (previous && readPost(id)?.updated !== input.updated)
    fail(409, 'This post changed elsewhere. Copy your edits before reloading.')
  const now = new Date().toISOString()
  const date = previous?.date || (published ? now : null)
  const minutes = Math.max(1, Math.ceil(markdown.split(/\s+/).length / 200))
  const base =
    title
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'essay'
  db.exec('BEGIN IMMEDIATE')
  try {
    // Resolve the slug inside the transaction so two saves cannot pick the same one.
    let slug = previous?.slug
    if (!slug) {
      slug = base
      for (let i = 2; db.prepare('SELECT id FROM posts WHERE slug=?').get(slug); i++)
        slug = base + '-' + i
    }
    if (published && featured)
      db.exec(
        "UPDATE posts SET featured=0, updated=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE published=1 AND featured=1",
      )
    db.prepare('INSERT OR REPLACE INTO posts VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
      id,
      slug,
      title,
      excerpt,
      category,
      cover,
      markdown,
      html,
      +published,
      +featured,
      date,
      now,
      minutes,
    )
    db.exec('COMMIT')
  } catch (e) {
    db.exec('ROLLBACK')
    throw e
  }
  return jsonPost(readPost(id))
}

if (!getConfig('initialized')) {
  for (const sample of samples) {
    if (readPost(sample.id)) continue
    await save({ ...sample, published: true, cover: '/art/' + sample.id + '.webp' }, sample.id)
    db.prepare('UPDATE posts SET date=?,updated=? WHERE id=?').run(sample.date, sample.date, sample.id)
  }
  setConfig('initialized', 'yes')
}

app.disable('x-powered-by')
app.use((req, res, next) => {
  res.set('X-Content-Type-Options', 'nosniff')
  res.set('X-Frame-Options', 'DENY')
  res.set('Referrer-Policy', 'same-origin')
  next()
})
app.use(
  '/uploads',
  express.static(uploads, { immutable: true, maxAge: '1y', index: false, fallthrough: false }),
)
app.use(
  '/api',
  (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (
      req.method !== 'GET' &&
      (!req.get('X-Forma') || (req.get('origin') && !sameHost(req.get('origin'), req.get('host'))))
    )
      fail(403, 'Request origin rejected.')
    next()
  },
  express.json({ limit: '1mb' }),
)
// Use the configured public origin behind a reverse proxy.
const origin = (req) => process.env.PUBLIC_ORIGIN || req.protocol + '://' + req.get('host')
const sameHost = (url, host) => {
  try {
    return new URL(url).host === host
  } catch {
    return false
  }
}
const escapeText = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
app.get('/feed.xml', (req, res) => {
  const base = escapeText(origin(req))
  const items = db
    .prepare(
      'SELECT id,slug,title,excerpt,date FROM posts WHERE published=1 ORDER BY date DESC LIMIT 50',
    )
    .all()
  res.type('application/rss+xml').send(`<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0"><channel>
    <title>Forma</title><link>${base}/</link><description>Essays on mathematics, design, and code.</description>
    ${items
      .map(
        (p) => `<item>
      <title>${escapeText(p.title)}</title>
      <link>${base}/essay/${p.slug}</link>
      <guid isPermaLink="false">forma-${p.id}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <description>${escapeText(p.excerpt)}</description>
    </item>`,
      )
      .join('')}
  </channel></rss>`)
})
const summary = 'id,slug,title,excerpt,category,cover,published,featured,date,updated,minutes'
app.get('/api/posts', (req, res) => {
  res.json(
    db
      .prepare('SELECT ' + summary + ' FROM posts WHERE published=1 ORDER BY date DESC')
      .all()
      .map(jsonPost),
  )
})
app.get('/api/posts/:slug', (req, res) => {
  const post = db
    .prepare('SELECT ' + summary + ',html FROM posts WHERE published=1 AND slug=?')
    .get(req.params.slug)
  if (!post) fail(404, 'Essay not found.')
  res.json(jsonPost(post))
})

const sessions = new Map()
const attempts = new Map()
const token = (req) => req.headers.cookie?.match(/(?:^|; *)forma=([a-f0-9]+)/)?.[1]
const signedIn = (req) => sessions.get(token(req)) > Date.now()
const configured = () => !!(process.env.ADMIN_PASSWORD || getConfig('password'))
function localSetup(req) {
  return (
    ['localhost', '127.0.0.1', '::1'].includes(host) &&
    ['localhost', '127.0.0.1', '[::1]'].includes(req.hostname) &&
    !req.get('x-forwarded-for')
  )
}
app.get('/api/session', (req, res) =>
  res.json({ signedIn: signedIn(req), configured: configured(), canSetup: localSetup(req) }),
)
app.post('/api/session', (req, res) => {
  const { password, setup } = req.body
  if (typeof password !== 'string' || password.length > 256) fail(400, 'Invalid password.')
  const now = Date.now()
  for (const [ip, times] of attempts) {
    const kept = times.filter((t) => t > now - 60000)
    if (kept.length) attempts.set(ip, kept)
    else attempts.delete(ip)
  }
  const recent = attempts.get(req.ip) || []
  if (recent.length >= 8) fail(429, 'Too many attempts. Try again in a minute.')
  attempts.set(req.ip, [...recent, now])
  if (!configured()) {
    if (!setup || !localSetup(req)) fail(403, 'Set ADMIN_PASSWORD on the server first.')
    if (password.length < 12) fail(400, 'Choose at least 12 characters.')
    const salt = randomBytes(16).toString('hex')
    setConfig('password', salt + ':' + scryptSync(password, salt, 64).toString('hex'))
  } else {
    const [salt, hash] = (getConfig('password') || 'forma:').split(':')
    const expected = process.env.ADMIN_PASSWORD
      ? scryptSync(process.env.ADMIN_PASSWORD, salt, 64)
      : Buffer.from(hash, 'hex')
    if (!timingSafeEqual(scryptSync(password, salt, 64), expected)) fail(401, 'Incorrect password.')
  }
  attempts.delete(req.ip)
  for (const [key, expiry] of sessions) if (expiry <= now) sessions.delete(key)
  const key = randomBytes(32).toString('hex')
  const maxAge = 12 * 3600 * 1000
  sessions.set(key, now + maxAge)
  res
    .cookie('forma', key, {
      httpOnly: true,
      sameSite: 'strict',
      secure: req.secure || req.get('origin')?.startsWith('https://'),
      maxAge,
    })
    .json({ ok: true })
})
app.delete('/api/session', (req, res) => {
  sessions.delete(token(req))
  res.clearCookie('forma').json({ ok: true })
})
app.use('/api/admin', (req, res, next) => {
  if (!signedIn(req)) fail(401, 'Please sign in again in a new tab, then retry.')
  next()
})
app.get('/api/admin/posts', (req, res) =>
  res.json(
    db
      .prepare('SELECT ' + summary + ' FROM posts ORDER BY updated DESC')
      .all()
      .map(jsonPost),
  ),
)
app.get('/api/admin/posts/:id', (req, res) => {
  const post = readPost(req.params.id)
  if (!post) fail(404, 'Post not found.')
  res.json(jsonPost(post))
})
app.post('/api/admin/posts', async (req, res) => res.json(await save(req.body)))
app.put('/api/admin/posts/:id', async (req, res) => {
  const post = readPost(req.params.id)
  if (!post) fail(404, 'Post not found.')
  res.json(await save(req.body, post.id, post))
})
app.delete('/api/admin/posts/:id', (req, res) => {
  db.prepare('DELETE FROM posts WHERE id=?').run(req.params.id)
  res.json({ ok: true })
})
app.post('/api/admin/preview', async (req, res) =>
  res.json(await render(field(req.body.markdown, 200000))),
)
app.post(
  '/api/admin/upload',
  express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: '10mb' }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body)) fail(400, 'Use PNG, JPEG or WebP.')
    const name = randomUUID() + '.webp'
    try {
      await sharp(req.body, { limitInputPixels: 40000000 })
        .rotate()
        .resize({ width: 2000, withoutEnlargement: true })
        .webp({ quality: 87 })
        .toFile(resolve(uploads, name))
    } catch {
      fail(400, 'Could not read this image. Try a smaller JPEG, PNG or WebP.')
    }
    res.json({ url: '/uploads/' + name })
  },
)
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))
if (dev) {
  const { createServer } = await import('vite')
  const vite = await createServer({ server: { middlewareMode: true, ws: { host } }, appType: 'spa' })
  app.use(vite.middlewares)
} else {
  const index = readFileSync('dist/index.html', 'utf8')
  app.get('/essay/:slug', (req, res) => {
    const post = db
      .prepare('SELECT title,excerpt,cover,html FROM posts WHERE published=1 AND slug=?')
      .get(req.params.slug)
    if (!post) return res.status(404).send(index)
    const title = escapeText(post.title)
    const description = escapeText(post.excerpt || post.title)
    const meta = `<title>${title} — Forma</title>
      <meta property="og:type" content="article"/>
      <meta property="og:title" content="${title}"/>
      <meta property="og:description" content="${description}"/>
      <meta property="og:image" content="${escapeText(origin(req) + post.cover)}"/>`
    res.send(
      index
        .replace(/<title>.*?<\/title>/, () => meta)
        .replace(
          /<meta\s+name="description"[^>]+>/,
          () => `<meta name="description" content="${description}"/>`,
        )
        .replace(
          '</body>',
          () =>
            `<noscript><article class="prose"><a href="/feed.xml">Forma RSS</a><h1>${title}</h1>${post.html}</article></noscript></body>`,
        ),
    )
  })
  app.use(express.static('dist'))
  app.get('/{*path}', (req, res) => res.sendFile(resolve('dist/index.html')))
}
app.use((error, req, res, next) => {
  if (!error.status) console.error(error)
  res.status(error.status || 500).json({
    error:
      error.status === 413
        ? 'File too large.'
        : error.status
          ? error.message
          : 'Unable to process request.',
  })
})
const portIndex = process.argv.indexOf('--port')
const port = Number(process.env.PORT || (portIndex > 0 ? process.argv[portIndex + 1] : 5173))
app.listen(port, host, () => console.log('Forma at http://' + host + ':' + port))

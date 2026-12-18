import { useEffect, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  Search,
  Moon,
  Sun,
  Menu,
  X,
  Link2,
  Check,
  ArrowUp,
  Rss,
} from 'lucide-react'
import '@fontsource-variable/newsreader/standard.css'
import '@fontsource-variable/newsreader/standard-italic.css'
import '@fontsource-variable/dm-sans'
import '@fontsource/ibm-plex-mono/500.css'
import 'katex/dist/katex.min.css'
import './style.css'
import './journal.css'
import {
  Article,
  Meta,
  Modal,
  Star,
  api,
  formatDate,
  categories,
  link,
  type Post,
  type Document,
} from './shared'
const Admin = lazy(() => import('./Admin'))
const path = location.pathname.replace(/\/+$/, '') || '/'
const admin = path === '/admin' || path.startsWith('/admin/')
const nav = [
  ['/', 'Journal'],
  ['/archive', 'Archive'],
  ['/about', 'About'],
]
function Brand() {
  return (
    <a className="brand" href="/" aria-label="Forma home">
      <img src="/mark.svg" alt="" />
      <span>Forma</span>
    </a>
  )
}
function Header({ onSearch }: { onSearch: () => void }) {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  const [menu, setMenu] = useState(false)
  const toggle = () => {
    document.documentElement.dataset.theme = dark ? 'light' : 'dark'
    localStorage.setItem('theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }
  return (
    <header className="top">
      <div className="wrap bar">
        <Brand />
        <span className="strap">
          A journal of mathematics, <br />
          design &amp; code
        </span>
        <nav className={menu ? 'open' : ''}>
          {nav.map(([url, label]) => (
            <a
              key={url}
              href={url}
              aria-current={
                path === url || (url === '/' && path.startsWith('/essay/')) ? 'page' : undefined
              }
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="tools">
          <span className="separator" />
          <button
            className="icon"
            aria-label="Search essays"
            title="Search (Ctrl or ⌘ K)"
            onClick={() => {
              setMenu(false)
              onSearch()
            }}
          >
            <Search />
          </button>
          <button
            className="icon"
            onClick={toggle}
            aria-label={dark ? 'Use light theme' : 'Use dark theme'}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="icon menu"
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
function CoverTitle({ title }: { title: string }) {
  const words = title.split(/\s+/)
  if (words.length < 2) return <>{title}</>
  const last = words.length > 2 && words.at(-2)!.length < 4 ? -2 : -1
  return (
    <>
      {words.slice(0, last).join(' ')} <em>{words.slice(last).join(' ')}</em>
    </>
  )
}

function Featured({ post: p }: { post: Post }) {
  const panorama = p.cover === '/art/silence.webp'
  return (
    <section className={'cover' + (panorama ? ' landscape' : ' inset')}>
      <a className="coverArt" href={link(p)} aria-label={'Read ' + p.title} tabIndex={-1}>
        <img
          src={panorama ? '/art/panorama.webp' : p.cover || '/art/studio.webp'}
          fetchPriority="high"
          alt=""
        />
      </a>
      <div className="wrap">
        <div className="coverCopy">
          <div className="coverInfo">
            <span className="label">Featured essay</span>
            <Meta post={p} />
          </div>
          <h1 className={p.title.length > 36 ? 'long' : ''}>
            <a href={link(p)}>
              <CoverTitle title={p.title} />
            </a>
          </h1>
          {p.excerpt && <p className="lead">{p.excerpt}</p>}
          <a className="read" href={link(p)}>
            Read essay{' '}
            <svg viewBox="0 0 42 16" width="42" height="16" aria-hidden="true">
              <path d="M1 8H40M33 1L40 8L33 15" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  )
}
function thumbnail(p: Post) {
  return (p.cover || '/art/studio.webp').replace('/art/', '/thumbs/')
}
function Card({ post: p, number }: { post: Post; number: number }) {
  return (
    <a className="card" href={link(p)}>
      <span className="plate">{String(number).padStart(2, '0')}</span>
      <div className="art">
        <img loading="lazy" src={thumbnail(p)} alt="" />
      </div>
      <div className="details">
        <div className="eyebrow">{p.category}</div>
        <h3>{p.title}</h3>
        <Meta post={p} />
      </div>
      <ArrowUpRight size={27} strokeWidth={1.4} />
    </a>
  )
}
function Journal({ posts }: { posts: Post[] }) {
  const [category, setCategory] = useState('')
  const featured = posts.find((p) => p.featured)
  const latest = posts.filter((p) => p !== featured)
  const topics = [...new Set(latest.map((p) => p.category))].sort(
    (a, b) => (categories.indexOf(a) + 1 || 99) - (categories.indexOf(b) + 1 || 99),
  )
  const visible = latest.filter((p) => !category || p.category === category)
  return (
    <>
      {featured && <Featured post={featured} />}
      {latest.length > 0 && (
        <section className="wrap latest">
          <div className="between latestTop">
            <h2>Essay index</h2>
            <div className="filters">
              {['', ...topics].map((c) => (
                <button
                  key={c}
                  className="topic"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                >
                  {c || 'All'}
                </button>
              ))}
            </div>
          </div>
          <div className="ledger">
            {visible.slice(0, 6).map((p) => (
              <Card key={p.id} post={p} number={posts.length - posts.indexOf(p)} />
            ))}
          </div>
          <div className="center">
            <a
              className="read"
              href={'/archive' + (category ? '?topic=' + encodeURIComponent(category) : '')}
            >
              View archive <ArrowRight size={17} />
            </a>
          </div>
        </section>
      )}
      {!posts.length && <h1 className="empty">No published essays yet.</h1>}
    </>
  )
}
function Rows({ posts }: { posts: Post[] }) {
  return (
    <div className="rows">
      {posts.map((p) => (
        <a href={link(p)} key={p.id}>
          <img src={thumbnail(p)} alt="" />
          <div>
            <h3>{p.title}</h3>
            <small>
              {p.category} &nbsp; · &nbsp; {formatDate(p.date!)}
            </small>
          </div>
          <ArrowUpRight size={21} />
        </a>
      ))}
      {!posts.length && <p className="empty">No matching essays.</p>}
    </div>
  )
}
function Browse({ posts, search = false }: { posts: Post[]; search?: boolean }) {
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState(
    search ? '' : new URLSearchParams(location.search).get('topic') || '',
  )
  const matches = posts.filter(
    (p) =>
      (!topic || p.category === topic) &&
      [p.title, p.excerpt, p.category].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  )
  return (
    <div className={search ? 'searchBody' : 'page archive'}>
      {!search && <h1>Archive</h1>}
      <div className="searchRow">
        <label className="searchField">
          <Search size={20} />
          <input
            aria-label="Search essays"
            placeholder="Search essays by title, topic, or summary…"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {!search && (
          <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">All topics</option>
            {[...new Set(posts.map((p) => p.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
      </div>
      <Rows posts={matches} />
    </div>
  )
}
function Essay({ posts }: { posts: Post[] }) {
  const [post, setPost] = useState<Document>()
  const [error, setError] = useState('')
  useEffect(() => {
    api<Document>('posts/' + path.split('/')[2])
      .then((p) => {
        setPost(p)
        document.title = p.title + ' — Forma'
      })
      .catch((e) => setError(e.message))
  }, [])
  if (error)
    return (
      <p className="empty">
        {error} <a href="/">Return to journal</a>
      </p>
    )
  if (!post) return <p className="empty">Loading essay…</p>
  const next = posts[(posts.findIndex((p) => p.id === post.id) + 1) % posts.length]
  return (
    <div className="page reader">
      <div className="between">
        <a className="back" href="/">
          <ArrowLeft size={17} />
          Journal
        </a>
        <Share />
      </div>
      <Article post={post} />
      {next && next.id !== post.id && (
        <div className="next">
          <div className="eyebrow">Next essay</div>
          <Rows posts={[next]} />
        </div>
      )}
    </div>
  )
}
function Share() {
  const [copied, set] = useState(false)
  return (
    <button
      className="back"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(location.href)
          set(true)
          setTimeout(() => set(false), 2000)
        } catch {
          window.prompt('Copy essay link', location.href)
        }
      }}
    >
      {copied ? <Check size={17} /> : <Link2 size={17} />}
      {copied ? 'Copied' : 'Copy link'}
    </button>
  )
}
function About() {
  return (
    <div className="page about">
      <div>
        <div className="eyebrow">
          <Star />
          About the journal
        </div>
        <h1>Forma</h1>
        <p>
          Forma is an independent journal about mathematics, design, and code. Sometimes a walk makes its
          way in, too.
        </p>
        <p>
          Each essay starts with something small enough to sketch on a single page. A shadow moving
          across a wall. The curve of a letter. A question about the space between two things.
        </p>
        <a className="primary" href="/archive">
          Explore the archive <ArrowRight size={18} />
        </a>
      </div>
      <img src="/art/studio.webp" alt="A notebook and cup of coffee in afternoon light" />
    </div>
  )
}
function App() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(false)
  useEffect(() => {
    document.title = 'Forma — ' + (admin ? 'Admin' : nav.find(([url]) => url === path)?.[1] || 'Journal')
    api<Post[]>('posts')
      .then(setPosts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
    function key(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'k' &&
        !document.querySelector('dialog[open]')
      ) {
        e.preventDefault()
        setSearch(true)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  return (
    <>
      <Header onSearch={() => setSearch(true)} />
      <main className={path === '/' ? 'journal' : 'wrap'}>
        {admin ? (
          <Suspense>
            <Admin />
          </Suspense>
        ) : error ? (
          <p className="empty">{error}</p>
        ) : loading ? null : path === '/' ? (
          <Journal posts={posts} />
        ) : path === '/archive' ? (
          <Browse posts={posts} />
        ) : path === '/about' ? (
          <About />
        ) : path.startsWith('/essay/') ? (
          <Essay posts={posts} />
        ) : (
          <p className="empty">
            Page not found. <a href="/">Return to journal</a>
          </p>
        )}
      </main>
      {!admin && (
        <footer className="wrap between">
          <Brand />
          <div className="tools">
            <a className="back" href="/feed.xml">
              <Rss size={15} />
              RSS
            </a>
            <span className="separator" />
            <button className="back" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              Back to top <ArrowUp size={16} />
            </button>
          </div>
        </footer>
      )}
      {search && (
        <Modal title="Search essays" onClose={() => setSearch(false)}>
          <Browse posts={posts} search />
        </Modal>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)

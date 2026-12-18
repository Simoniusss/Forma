import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  LogOut,
  Search,
  Trash2,
  PenLine,
  ExternalLink,
  Upload,
  Eye,
  Bold,
  Italic,
  Heading2,
  Link2,
  Code,
  ImagePlus,
  Check,
  X,
} from 'lucide-react'
import {
  api,
  Article,
  Modal,
  Star,
  formatDate,
  categories,
  words,
  link,
  art,
  type Document,
  type Post,
} from './shared'
import './admin.css'

type Session = { configured: boolean; signedIn: boolean; canSetup: boolean }
type Preview = { html: string; warnings: string[] }
const route = location.pathname.split('/')[2]
const blank: Document = {
  id: '',
  slug: '',
  title: '',
  excerpt: '',
  category: 'Notes',
  cover: '/art/studio.webp',
  markdown: '',
  html: '',
  featured: false,
  published: false,
  date: null,
  updated: '',
  minutes: 1,
}

export default function Admin() {
  const [session, setSession] = useState<Session>()
  const [error, setError] = useState('')
  useEffect(() => {
    api<Session>('session')
      .then(setSession)
      .catch((e) => setError(e.message))
  }, [])
  if (error) return <p className="empty">{error}</p>
  if (!session) return null
  if (!session.signedIn)
    return (
      <Login
        session={session}
        onSuccess={() => setSession({ ...session, signedIn: true, configured: true })}
      />
    )
  return route ? <Editor id={route} /> : <Dashboard />
}

function Login({ session, onSuccess }: { session: Session; onSuccess: () => void }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const setup = !session.configured
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const password = form.get('password')
    if (setup && form.get('confirm') !== password) {
      setError('The passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await api('session', 'POST', { setup, password })
      onSuccess()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="login page">
      <img className="loginArt" src="/art/studio.webp" alt="" />
      <div>
        <div className="eyebrow">
          <Star />
          Forma admin
        </div>
        <h1>{setup ? 'Set up admin' : 'Welcome back'}</h1>
        {setup && !session.canSetup ? (
          <p>To enable remote sign-in, set ADMIN_PASSWORD on the server or finish setup on localhost.</p>
        ) : (
          <form className="stack" onSubmit={submit}>
            <p>
              {setup
                ? 'Create a password for this journal. You’ll use it to manage and publish essays.'
                : 'Sign in to manage your journal.'}
            </p>
            <label>
              {setup ? 'New password' : 'Password'}
              <input
                name="password"
                type="password"
                required
                minLength={setup ? 12 : 1}
                maxLength={256}
                placeholder={setup ? 'At least 12 characters' : 'Enter password'}
                autoComplete={setup ? 'new-password' : 'current-password'}
              />
            </label>
            {setup && (
              <label>
                Confirm password
                <input name="confirm" type="password" required autoComplete="new-password" />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <button disabled={busy} className="primary">
              {setup ? 'Create password' : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>
        )}
      </div>
    </section>
  )
}

function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([])
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [remove, setRemove] = useState<Post>()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    api<Post[]>('admin/posts')
      .then(setPosts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])
  const matches = posts.filter(
    (p) =>
      (filter === 'All' || p.published === (filter === 'Published')) &&
      (p.title + ' ' + p.category).toLowerCase().includes(query.trim().toLowerCase()),
  )
  async function destroy(post: Post) {
    try {
      await api('admin/posts/' + post.id, 'DELETE')
      setPosts(posts.filter((p) => p.id !== post.id))
    } catch (e) {
      setError((e as Error).message)
    }
    setRemove(undefined)
  }
  return (
    <section className="page dashboard">
      <div className="between">
        <div className="eyebrow">
          <Star />
          Forma admin
        </div>
        <button
          className="back"
          onClick={() =>
            api('session', 'DELETE')
              .then(() => location.replace('/admin'))
              .catch((e) => setError(e.message))
          }
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>
      <div className="between dashTitle">
        <h1>Essays</h1>
        <a className="primary" href="/admin/new">
          <Plus size={19} />
          New essay
        </a>
      </div>
      <div className="between dashControls">
        <div className="filters">
          {['All', 'Published', 'Drafts'].map((f) => (
            <button className="pill" aria-pressed={filter === f} onClick={() => setFilter(f)} key={f}>
              {f}
            </button>
          ))}
        </div>
        <label className="searchField">
          <Search size={18} />
          <input
            aria-label="Search posts"
            type="search"
            placeholder="Search essays…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {matches.map((p) => (
        <div key={p.id} className="postRow">
          <a href={'/admin/' + p.id}>
            <img src={p.cover.replace('/art/', '/thumbs/')} alt="" />
            <div>
              <h3>{p.title}</h3>
              <small>
                {p.category} · Edited {formatDate(p.updated)}
              </small>
              <div className="status">
                {p.published ? 'Published' : 'Draft'}
                {p.published && p.featured && <span> · Featured</span>}
              </div>
            </div>
          </a>
          {p.published && (
            <a href={link(p)} className="icon" title="View essay" aria-label={'View ' + p.title}>
              <ExternalLink size={17} />
            </a>
          )}
          <a href={'/admin/' + p.id} className="icon" title="Edit essay" aria-label={'Edit ' + p.title}>
            <PenLine />
          </a>
          <button
            className="icon danger"
            title="Delete essay"
            aria-label={'Delete ' + p.title}
            onClick={() => setRemove(p)}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {!loading && !matches.length && <p className="empty">No essays found.</p>}
      {remove && (
        <Modal title="Delete essay?" onClose={() => setRemove(undefined)}>
          <p className="confirmText">“{remove.title}” will be permanently deleted.</p>
          <div className="actions">
            <button className="pill" onClick={() => setRemove(undefined)}>
              Cancel
            </button>
            <button className="primary destructive" onClick={() => destroy(remove)}>
              Delete essay
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

function Editor({ id }: { id: string }) {
  const [post, setPost] = useState<Document>(blank)
  const [loading, setLoading] = useState(id !== 'new')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dirty, setDirty] = useState(false)
  const [notice, setNotice] = useState('')
  const [preview, setPreview] = useState<Preview>()
  const [unpublish, setUnpublish] = useState(false)
  const [uploading, setUploading] = useState(false)
  const text = useRef<HTMLTextAreaElement>(null)
  const coverInput = useRef<HTMLInputElement>(null)
  const inlineInput = useRef<HTMLInputElement>(null)
  const count = words(post.markdown)
  useEffect(() => {
    if (id !== 'new')
      api<Document>('admin/posts/' + id)
        .then(setPost)
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false))
  }, [id])
  useEffect(() => {
    if (!dirty) return
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function edit(update: Partial<Document>) {
    setPost((p) => ({ ...p, ...update }))
    setDirty(true)
    setError('')
    setNotice('')
  }
  function insert(before: string, placeholder = '', after = '') {
    const el = text.current!
    const { value, selectionStart: start, selectionEnd: end } = el
    const content = value.slice(start, end) || placeholder
    edit({ markdown: value.slice(0, start) + before + content + after + value.slice(end) })
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(start + before.length, start + before.length + content.length)
    })
  }
  async function upload(file?: File, inline = false) {
    if (!file) return
    setUploading(true)
    try {
      const { url } = await api<{ url: string }>('admin/upload', 'POST', file)
      if (inline) insert('![', 'Image description', '](' + url + ')')
      else edit({ cover: url })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setUploading(false)
    }
  }
  async function showPreview() {
    if (preview) {
      setPreview(undefined)
      return
    }
    setBusy(true)
    setError('')
    try {
      setPreview(await api<Preview>('admin/preview', 'POST', { markdown: post.markdown }))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  async function save(published: boolean) {
    setUnpublish(false)
    setError('')
    setNotice('')
    if (!post.title.trim() || (published && !post.markdown.trim())) {
      setError(!post.title.trim() ? 'Enter a title.' : 'Add content before publishing.')
      return
    }
    setBusy(true)
    try {
      const result = await api<Document>(
        'admin/posts' + (post.id ? '/' + post.id : ''),
        post.id ? 'PUT' : 'POST',
        { ...post, published },
      )
      setPost(result)
      setDirty(false)
      setNotice(published ? 'Published' : 'Draft saved')
      if (!post.id) history.replaceState(null, '', '/admin/' + result.id)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  if (loading) return null
  if (!post.id && id !== 'new')
    return (
      <p className="empty">
        {error} <a href="/admin">Back to essays</a>
      </p>
    )
  const disable = busy || uploading
  const accept = 'image/jpeg,image/png,image/webp'
  return (
    <section className="editor page">
      <div className="between editorBar">
        <a className="back" href="/admin">
          <ArrowLeft size={17} />
          All essays
        </a>
        <div className="actions">
          {post.published && (
            <a
              className="icon"
              target="_blank"
              rel="noreferrer"
              href={link(post)}
              aria-label="View published essay"
              title="View published essay"
            >
              <ExternalLink />
            </a>
          )}
          <button className="pill" onClick={showPreview} disabled={disable}>
            {preview ? <PenLine size={16} /> : <Eye size={16} />}
            {preview ? 'Edit' : 'Preview'}
          </button>
          <button
            className="pill"
            disabled={disable}
            onClick={() => (post.published ? setUnpublish(true) : save(false))}
          >
            {post.published ? 'Unpublish' : 'Save draft'}
          </button>
          <button className="primary" disabled={disable} onClick={() => save(true)}>
            {post.published ? 'Save changes' : 'Publish'}
          </button>
        </div>
      </div>
      <div className="between editorStatus">
        <small role="status">
          {uploading
            ? 'Uploading…'
            : busy
              ? 'Working…'
              : dirty
                ? 'Unsaved changes'
                : notice || (post.published ? 'Published' : post.id ? 'Draft' : 'New essay')}
        </small>
        <small>
          {count} words · {Math.max(1, Math.ceil(count / 200))} min read
        </small>
      </div>
      {error && <p role="alert">{error}</p>}
      {preview ? (
        <div>
          {preview.warnings.map((w, i) => (
            <p role="alert" key={i}>
              {w}
            </p>
          ))}
          <Article
            post={{ ...post, minutes: Math.max(1, Math.ceil(count / 200)), html: preview.html }}
          />
        </div>
      ) : (
        <fieldset className="editGrid" disabled={busy}>
          <div className="writing stack">
            <input
              aria-label="Essay title"
              className="titleField"
              value={post.title}
              onChange={(e) => edit({ title: e.target.value })}
              placeholder="Essay title"
              maxLength={180}
            />
            <div className="writingBox">
              <div className="toolbar">
                <button
                  title="Heading"
                  aria-label="Heading"
                  onClick={() => insert('\n## ', 'Heading', '\n')}
                >
                  <Heading2 />
                </button>
                <button title="Bold" aria-label="Bold" onClick={() => insert('**', 'Bold text', '**')}>
                  <Bold />
                </button>
                <button
                  title="Italic"
                  aria-label="Italic"
                  onClick={() => insert('*', 'Italic text', '*')}
                >
                  <Italic />
                </button>
                <button
                  title="Link"
                  aria-label="Link"
                  onClick={() => insert('[', 'Link text', '](https://)')}
                >
                  <Link2 />
                </button>
                <button
                  title="Code"
                  aria-label="Code"
                  onClick={() => insert('\n~~~\n', 'code', '\n~~~\n')}
                >
                  <Code />
                </button>
                <button
                  title="Upload inline image"
                  aria-label="Upload inline image"
                  disabled={uploading}
                  onClick={() => inlineInput.current?.click()}
                >
                  <ImagePlus />
                </button>
                <input
                  ref={inlineInput}
                  type="file"
                  accept={accept}
                  hidden
                  onChange={(e) => {
                    upload(e.target.files?.[0], true)
                    e.target.value = ''
                  }}
                />
                <button title="Insert inline LaTeX" onClick={() => insert('$', 'E = mc^2', '$')}>
                  LaTeX
                </button>
                <button
                  title="Insert Typst block"
                  onClick={() =>
                    insert(
                      '\n\n```typst\n',
                      '#align(center)[$ sum_(k=1)^n k = (n(n + 1))/2 $]',
                      '\n```\n\n',
                    )
                  }
                >
                  Typst
                </button>
              </div>
              <textarea
                aria-label="Markdown"
                ref={text}
                value={post.markdown}
                onChange={(e) => edit({ markdown: e.target.value })}
                placeholder="Write your essay in Markdown…"
                maxLength={200000}
              />
            </div>
            <details>
              <summary>Formatting guide</summary>
              <p>
                Use <code>## Heading</code>, <code>**bold**</code>, <code>*italics*</code>, and{' '}
                <code>[label](url)</code>. Tables and task lists are supported.
              </p>
              <p>
                Write LaTeX math inline as <code>$x^2$</code> or put <code>$$</code> on the lines above
                and below an equation.
              </p>
              <p>For Typst text, math, or drawings, use a fenced block.</p>
              <pre>{'```typst\n= A small proof\n$ a^2 + b^2 = c^2 $\n```'}</pre>
            </details>
          </div>
          <aside className="stack">
            <label>
              Summary
              <textarea
                rows={4}
                maxLength={500}
                placeholder="A short introduction…"
                value={post.excerpt}
                onChange={(e) => edit({ excerpt: e.target.value })}
              />
            </label>
            <label>
              Topic
              <input
                list="topics"
                maxLength={40}
                value={post.category}
                onChange={(e) => edit({ category: e.target.value })}
              />
            </label>
            <datalist id="topics">
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </datalist>
            <div className="covers">
              <h4>Cover artwork</h4>
              <img src={post.cover} alt="Selected cover" />
              <div>
                {art.map((key) => (
                  <button
                    key={key}
                    aria-label={'Choose ' + key + ' cover'}
                    aria-pressed={post.cover === '/art/' + key + '.webp'}
                    onClick={() => edit({ cover: '/art/' + key + '.webp' })}
                  >
                    <img src={'/thumbs/' + key + '.webp'} alt="" />
                    {post.cover === '/art/' + key + '.webp' && <Check size={18} />}
                  </button>
                ))}
              </div>
              <input
                type="file"
                accept={accept}
                hidden
                ref={coverInput}
                onChange={(e) => {
                  upload(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
              <button className="back" disabled={uploading} onClick={() => coverInput.current?.click()}>
                <Upload size={15} />
                Upload cover
              </button>
            </div>
            <label className="featureCheck">
              <input
                type="checkbox"
                checked={post.featured}
                onChange={(e) => edit({ featured: e.target.checked })}
              />
              Feature on journal homepage
            </label>
          </aside>
        </fieldset>
      )}
      {unpublish && (
        <Modal title="Move to drafts?" onClose={() => setUnpublish(false)}>
          <p className="confirmText">This saves your changes and removes the essay from public view.</p>
          <div className="actions">
            <button className="pill" onClick={() => setUnpublish(false)}>
              <X size={15} />
              Cancel
            </button>
            <button className="primary" onClick={() => save(false)}>
              Move to drafts
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

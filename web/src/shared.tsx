import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export type Post = {
  id: string
  slug: string
  title: string
  excerpt: string
  category: string
  cover: string
  featured: boolean
  published: boolean
  updated: string
  date: string | null
  minutes: number
}
export type Document = Post & { markdown: string; html: string }
export const art = ['silence', 'wave', 'type', 'pine', 'orbit', 'studio', 'shell']
export const categories = ['Mathematics', 'Design', 'Code', 'Notes']
export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
export const link = (p: Post) => '/essay/' + p.slug

export async function api<T>(
  path: string,
  method = 'GET',
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const file = data instanceof File
  const response = await fetch('/api/' + path, {
    method,
    signal,
    headers: { 'X-Forma': '1', 'Content-Type': file ? data.type : 'application/json' },
    body: file ? data : JSON.stringify(data),
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Unable to load. Please try again.')
  return result
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector('input')?.focus()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <div className="dialogBody">
        <div className="between">
          <h2>{title}</h2>
          <button className="icon" onClick={onClose} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="21" height="21">
      {Array.from({ length: 6 }, (_, i) => (
        <path
          key={i}
          d="M12 0V24"
          transform={'rotate(' + i * 30 + ' 12 12)'}
          stroke="currentColor"
          strokeWidth="2.4"
        />
      ))}
    </svg>
  )
}
export function Meta({ post }: { post: Post }) {
  return (
    <div className="metadata">
      <time>{post.date ? formatDate(post.date) : 'Draft'}</time>
      <i />
      {post.minutes} min read
    </div>
  )
}
export function Article({ post }: { post: Omit<Document, 'markdown'> }) {
  return (
    <article className="article">
      <div className="articleHead">
        <div className="eyebrow">{post.category}</div>
        <h1>{post.title || 'Untitled essay'}</h1>
        {post.excerpt && <p className="lead">{post.excerpt}</p>}
        <Meta post={post} />
      </div>
      {post.cover && <img className="articleCover" src={post.cover} alt="" />}
      <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
    </article>
  )
}

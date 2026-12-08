import { useEffect, useRef, useState } from 'react'
import { friendlyError, useApp } from '../app-context.js'
import Icon from '../components/Icon.jsx'
import { Button, Empty, HomeSkeleton } from '../components/ui.jsx'
import { Grid } from '../components/VideoCard.jsx'
import { getHistory } from '../lib/device.js'
import { CATEGORIES, formatDuration, plural, search, trending } from '../lib/video.js'

const STEP = 12

/** Loads the newest videos page by page. */
function useFeed(category) {
  const { api } = useApp()
  const [state, setState] = useState({ items: [], cursor: null, loading: true, error: null })
  const busy = useRef(false)

  const load = async (cursor, previous) => {
    busy.current = true
    setState({ items: previous, cursor: null, loading: true, error: null })
    try {
      const page = await api.listVideos({ category, cursor })
      setState({ items: [...previous, ...page.items], cursor: page.cursor, loading: false, error: null })
    } catch (error) {
      setState({ items: previous, cursor, loading: false, error })
    }
    busy.current = false
  }
  useEffect(() => {
    load(null, [])
  }, [category]) // eslint-disable-line react-hooks/exhaustive-deps

  return { ...state, more: () => !busy.current && state.cursor && load(state.cursor, state.items), retry: () => load(state.cursor, state.items) }
}

function Hero({ video }) {
  return (
    <section className="hero" style={video.poster ? { '--poster': `url("${video.poster}")` } : undefined} aria-label="Featured video">
      <div className="hero-copy">
        <p className="eyebrow">Trending now</p>
        <h1>{video.title}</h1>
        <p>{video.ownerName} · {plural(video.views, 'view')} · {formatDuration(video.duration)}</p>
        <a className="btn btn-primary" href={`#/watch/${video.id}`}>▶ Watch now</a>
      </div>
      <a className="hero-frame" href={`#/watch/${video.id}`} tabIndex={-1} aria-hidden="true">
        {video.poster && <img src={video.poster} alt="" width="640" height="360" fetchPriority="high" />}
      </a>
    </section>
  )
}

function Welcome() {
  return (
    <section className="hero welcome">
      <div className="hero-copy">
        <p className="eyebrow">A stage for your videos</p>
        <h1>Press play on <em>something of your own</em></h1>
        <p>Upload a video and watch its colours light up the room. Share it, collect likes and comments, and build an audience.</p>
        <a className="btn btn-primary" href="#/upload"><Icon name="upload" /> Upload the first video</a>
      </div>
    </section>
  )
}

export default function Home({ route }) {
  const query = route.query.get('q') ?? ''
  const category = route.query.get('category') ?? ''
  const feed = useFeed(category)
  const [shown, setShown] = useState(STEP)
  const sentinel = useRef(null)

  const results = query ? search(feed.items, query) : feed.items
  const history = getHistory()
  const progress = Object.fromEntries(history.map((h) => [h.id, h.progress]))
  const resumeIds = history.filter((h) => h.position > 5 && h.progress < 0.95).map((h) => h.id)
  const resume = resumeIds.map((id) => feed.items.find((v) => v.id === id)).filter(Boolean).slice(0, 3)
  const hot = trending(feed.items)
  const browsing = !query && !category

  // Infinite scrolling, with the button below as the keyboard-friendly way to do the same.
  const grow = useRef(() => {})
  grow.current = () => (shown < results.length ? setShown(shown + STEP) : feed.more())
  useEffect(() => {
    const el = sentinel.current
    if (!el) return undefined
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && grow.current(), { rootMargin: '300px' })
    observer.observe(el)
    return () => observer.disconnect()
  }, [shown, results.length])
  useEffect(() => setShown(STEP), [query, category])

  const hasMore = shown < results.length || Boolean(feed.cursor)

  return (
    <>
      <nav className="chips" aria-label="Categories">
        <a href="#/" aria-current={!category ? 'true' : undefined}>All</a>
        {CATEGORIES.map((c) => <a key={c} href={`#/?category=${c}`} aria-current={category === c ? 'true' : undefined}>{c}</a>)}
      </nav>

      {feed.loading && !feed.items.length && <HomeSkeleton />}
      {feed.error && <Empty title="The videos did not load" action={<Button onClick={feed.retry}>Try again</Button>}>{friendlyError(feed.error)}</Empty>}

      {!feed.loading && !feed.error && !feed.items.length && (
        category ? <Empty title={`No ${category} videos yet`} action={<a className="btn btn-primary" href="#/upload">Upload one</a>}>Be the first in this category.</Empty> : <Welcome />
      )}

      {feed.items.length > 0 && (
        <>
          {browsing && <Hero video={hot[0]} />}
          {browsing && resume.length > 0 && (
            <section>
              <h2>Continue watching</h2>
              <Grid videos={resume} progress={progress} />
            </section>
          )}
          {browsing && hot.length > 3 && (
            <section>
              <h2>Trending</h2>
              <Grid videos={hot.slice(1, 4)} progress={progress} />
            </section>
          )}
          <section>
            <h2>{query ? `Results for “${query}”` : category || 'Latest uploads'}</h2>
            {results.length ? <Grid videos={results.slice(0, shown)} progress={progress} /> : <Empty title="Nothing matched" action={<a className="btn btn-secondary" href="#/">Clear search</a>}>Try fewer words, a creator’s name or a category.</Empty>}
            {hasMore && (
              <div className="more" ref={sentinel}>
                <Button variant="secondary" busy={feed.loading} onClick={() => grow.current()}>{query ? 'Search older videos' : 'Show more'}</Button>
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}

import { formatDuration, plural, timeAgo } from '../lib/video.js'

export default function VideoCard({ video, progress = 0, eager = false }) {
  return (
    <article className="card" style={video.poster ? { '--poster': `url("${video.poster}")` } : undefined}>
      <div className="thumb">
        {video.poster && <img src={video.poster} alt="" width="640" height="360" loading={eager ? 'eager' : 'lazy'} decoding="async" />}
        <span className="duration">{formatDuration(video.duration)}</span>
        {progress > 0 && <span className="progress" style={{ '--p': progress }} />}
      </div>
      <div className="card-body">
        <h3><a href={`#/watch/${video.id}`}>{video.title}</a></h3>
        <p><a className="creator" href={`#/channel/${video.ownerId}`}>{video.ownerName}</a></p>
        <p>{plural(video.views, 'view')} · {timeAgo(video.createdAt)}</p>
      </div>
    </article>
  )
}

export function Grid({ videos, progress = {} }) {
  return (
    <div className="grid">
      {videos.map((v, i) => <VideoCard key={v.id} video={v} progress={progress[v.id]} eager={i < 3} />)}
    </div>
  )
}

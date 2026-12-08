import { CATEGORIES, MAX_CAPTIONS } from '../lib/video.js'
import { Field } from './ui.jsx'

/** The details form shared by upload and edit. */
export default function VideoFields({ value, errors, onChange }) {
  const set = (key) => (e) => onChange({ ...value, [key]: e.target.value })
  const captions = async (e) => {
    const file = e.target.files[0]
    // Oversized files are not read; the placeholder text makes validation explain why.
    const text = !file ? '' : file.size > MAX_CAPTIONS * 4 ? `WEBVTT${' '.repeat(MAX_CAPTIONS)}` : await file.text()
    onChange({ ...value, captions: text.replace(/^\uFEFF/, '') })
  }
  return (
    <>
      <Field label="Title" value={value.title} onChange={set('title')} error={errors.title} maxLength={100} />
      <Field label="Description" as="textarea" rows={4} value={value.description} onChange={set('description')} error={errors.description} maxLength={2000} />
      <Field label="Category" as="select" value={value.category} onChange={set('category')} error={errors.category}>
        <option value="">Choose one</option>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </Field>
      <Field label="Subtitles (optional)" type="file" accept=".vtt,text/vtt" onChange={captions} error={errors.captions} hint={value.captions ? 'Subtitles attached.' : 'A .vtt subtitle file.'} />
      <label className="check">
        <input type="checkbox" checked={value.allowDownload} onChange={(e) => onChange({ ...value, allowDownload: e.target.checked })} />
        Let viewers download this video
      </label>
    </>
  )
}

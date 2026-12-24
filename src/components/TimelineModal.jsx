import { useState, useEffect } from 'react'
import { X, Download, ArrowLeftRight } from 'lucide-react'
import { formatDate } from '../utils/dateUtils'

function TimelineModal({ piece, onClose }) {
  const images = (piece.images || []).filter((img) => img.url)
  const [mode, setMode] = useState('slider') // 'slider' | 'side-by-side'
  const [leftIndex, setLeftIndex] = useState(0)
  const [rightIndex, setRightIndex] = useState(Math.max(0, images.length - 1))
  const [sliderPos, setSliderPos] = useState(50)

  useEffect(() => {
    if (images.length >= 2) {
      setLeftIndex(0)
      setRightIndex(images.length - 1)
    }
  }, [images.length])

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [onClose])

  if (images.length < 2) {
    return (
      <div className="modal-overlay" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className="modal">
          <header className="modal-header">
            <h2 className="modal-title">Progress timeline</h2>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </header>
          <p className="confirm-dialog__message">
            Add at least two progress photos to compare stages side by side or with the before-and-after slider.
          </p>
          <div className="form-actions">
            <button type="button" className="btn btn-primary" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    )
  }

  const leftImage = images[leftIndex] || images[0]
  const rightImage = images[rightIndex] || images[images.length - 1]

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="timeline-modal-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="modal modal-full">
        <header className="modal-header">
          <div>
            <h2 className="modal-title" id="timeline-modal-title">{piece.title}</h2>
            <p className="modal-subtitle">Compare progress photos across {images.length} stages</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <div className="tabs" style={{ borderBottom: 'none' }}>
              <button
                type="button"
                className={`tab ${mode === 'slider' ? 'active' : ''}`}
                onClick={() => setMode('slider')}
              >
                Slider
              </button>
              <button
                type="button"
                className={`tab ${mode === 'side-by-side' ? 'active' : ''}`}
                onClick={() => setMode('side-by-side')}
              >
                Side by side
              </button>
            </div>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </header>

        {mode === 'slider' ? (
          <div className="compare-slider">
            <img
              src={rightImage.url}
              alt="Later progress stage"
              className="compare-slider__img"
            />
            <div
              className="compare-slider__overlay"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <img
                src={leftImage.url}
                alt="Earlier progress stage"
                className="compare-slider__img"
              />
            </div>
            <div className="compare-slider__divider" style={{ left: `${sliderPos}%` }} />
            <div className="compare-slider__handle" style={{ left: `${sliderPos}%` }}>
              <ArrowLeftRight size={16} />
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="compare-slider__range"
              aria-label="Compare earlier and later progress"
            />
            <span className="compare-slider__label left">
              Earlier: {formatDate(leftImage.createdAt)}
            </span>
            <span className="compare-slider__label right">
              Later: {formatDate(rightImage.createdAt)}
            </span>
          </div>
        ) : (
          <div className="timeline-grid">
            <div className="timeline-panel">
              <div className="timeline-panel__header">
                <strong>Earlier — {formatDate(leftImage.createdAt)}</strong>
                <a
                  href={leftImage.url}
                  download={`${piece.title}-earlier.jpg`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  <Download size={13} />
                  Download
                </a>
              </div>
              <div className="timeline-panel__img-wrap">
                <img src={leftImage.url} alt="Earlier progress stage" />
              </div>
            </div>
            <div className="timeline-panel">
              <div className="timeline-panel__header">
                <strong>Later — {formatDate(rightImage.createdAt)}</strong>
                <a
                  href={rightImage.url}
                  download={`${piece.title}-later.jpg`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-sm"
                >
                  <Download size={13} />
                  Download
                </a>
              </div>
              <div className="timeline-panel__img-wrap">
                <img src={rightImage.url} alt="Later progress stage" />
              </div>
            </div>
          </div>
        )}

        <div className="timeline-strip">
          {images.map((img, index) => {
            const isEarlier = index === leftIndex
            const isLater = index === rightIndex
            return (
              <button
                key={img.id}
                type="button"
                className={`timeline-strip__item ${isEarlier ? 'is-earlier' : ''} ${isLater ? 'is-later' : ''}`}
                title={`${formatDate(img.createdAt)}${isEarlier ? ' (Earlier)' : isLater ? ' (Later)' : ''}`}
                onClick={() => {
                  if (index < rightIndex) setLeftIndex(index)
                  else if (index > leftIndex) setRightIndex(index)
                }}
              >
                <img src={img.url} alt={`Stage ${index + 1}`} />
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default TimelineModal

import { X } from 'lucide-react'
import { useStrings } from '../shared/i18n'
import { common } from '../shared/strings'
import { Button, Checkbox } from '../shared/ui'
import { useUi } from '../state/ui'

/** Text size (3 steps), line spacing (2 steps), high contrast, reduce motion. Persisted by useUi. */
export function ReadingOptions({ onClose }: { onClose: () => void }) {
  const t = useStrings(common)
  const ui = useUi()
  const sizes = [t.reading.size0, t.reading.size1, t.reading.size2] as const
  const spacings = [t.reading.spacing0, t.reading.spacing1] as const

  return (
    <div className="stack">
      <h2>{t.reading.title}</h2>
      <div className="header-panel__inner">
        <fieldset>
          <legend className="field__label">{t.reading.textSize}</legend>
          {sizes.map((label, i) => (
            <Checkbox
              key={label}
              type="radio"
              name="text-size"
              label={label}
              checked={ui.textSize === i}
              onChange={() => ui.setReading({ textSize: i as 0 | 1 | 2 })}
            />
          ))}
        </fieldset>
        <fieldset>
          <legend className="field__label">{t.reading.lineSpacing}</legend>
          {spacings.map((label, i) => (
            <Checkbox
              key={label}
              type="radio"
              name="line-spacing"
              label={label}
              checked={ui.lineSpacing === i}
              onChange={() => ui.setReading({ lineSpacing: i as 0 | 1 })}
            />
          ))}
        </fieldset>
        <div>
          <Checkbox
            label={t.reading.highContrast}
            checked={ui.highContrast}
            onChange={(e) => ui.setReading({ highContrast: e.target.checked })}
          />
          <Checkbox
            label={t.reading.reduceMotion}
            checked={ui.reduceMotion}
            onChange={(e) => ui.setReading({ reduceMotion: e.target.checked })}
          />
        </div>
      </div>
      <p className="text-small text-muted">{t.reading.saved}</p>
      <div className="header-panel__actions">
        <Button variant="text" onClick={ui.resetReading}>
          {t.reading.reset}
        </Button>
        <Button onClick={onClose}>
          <X aria-hidden size={20} />
          {t.actions.close}
        </Button>
      </div>
    </div>
  )
}

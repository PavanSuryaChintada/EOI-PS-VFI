import { BellRing, ListChecks, LockKeyhole, Users } from 'lucide-react'
import { useStrings } from '../../shared/i18n'
import { strings } from './strings'

/** Why sign in, and the privacy promise. Shown beside the sign-in and sign-up forms. */
export function AuthAside() {
  const t = useStrings(strings)
  const items = [
    { icon: <ListChecks size={24} />, title: t.benefitChecklist, text: t.benefitChecklistText },
    { icon: <BellRing size={24} />, title: t.benefitEvents, text: t.benefitEventsText },
    { icon: <Users size={24} />, title: t.benefitGroups, text: t.benefitGroupsText },
  ]
  return (
    <aside className="auth-aside" aria-labelledby="auth-aside-title">
      <h2 id="auth-aside-title">{t.asideTitle}</h2>
      <ul className="benefit-list">
        {items.map((i) => (
          <li key={i.title}>
            <span aria-hidden>{i.icon}</span>
            <span>
              <strong>{i.title}</strong>
              {i.text}
            </span>
          </li>
        ))}
      </ul>
      <p className="privacy-note">
        <LockKeyhole aria-hidden size={22} />
        <span>{t.privacyNote}</span>
      </p>
    </aside>
  )
}

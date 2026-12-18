import { useParams } from 'react-router';
import { Page } from '../../shared/ui/Page';
import { FormError } from '../../shared/ui/FormError';
import { useProfessionProfile } from './api';
import { ProfessionIcon } from './ProfessionIcon';
import { plural, PROFESSION_SECTIONS, RankLadder } from './ProfessionsPage';
import './professions.css';

/** Another player's professional profile (request #51): ranks and statistics. */
export function InspectPage() {
  const { name } = useParams();
  const profile = useProfessionProfile(name);
  const p = profile.data;
  return (
    <Page
      back="/professions"
      title={`${p?.character.name ?? name} · Professions`}
      lead="Their Mastery in every profession, and what they have made."
      testId="profession-profile"
    >
      <FormError error={profile.error} />
      {p && (
        <div className="prof-cols">
          {PROFESSION_SECTIONS.map((s) => (
            <section key={s.category} className="panel stack prof-profile">
              <div className="panel-title">{s.title}</div>
              {p.professions
                .filter((x) => x.category === s.category)
                .map((x) => (
                  <article key={x.id} className="prof-card" data-testid={`profile-${x.id}`}>
                    <div className="row">
                      <ProfessionIcon id={x.id} category={x.category} />
                      <strong>{x.name}</strong>
                      <span className="spacer" />
                      <span className="prof-level">{x.rankName}</span>
                    </div>
                    <RankLadder rank={x.rank} compact />
                    <div className="prof-bar">
                      <i style={{ width: `${Math.round(x.progress * 100)}%` }} />
                    </div>
                    <span className="muted small">
                      {plural(x.stats.attempts, 'attempt')} · {x.stats.successes}{' '}
                      {x.stats.successes === 1 ? 'success' : 'successes'} · {x.stats.itemsMade} made
                    </span>
                  </article>
                ))}
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}

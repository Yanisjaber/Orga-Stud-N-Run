// Le site public de la course (pages écoles, parcours, inscriptions…), intégré au site d'orga :
// ses fichiers sont copiés dans public/site/ (scripts/copier-site-public.sh) et servis avec le reste.
import { EnTete } from '../components/Bloc'
import Icone from '../components/Icone'

// En ligne, le site public est hébergé sur son propre domaine (variable VITE_URL_SITE_PUBLIC) ; sinon, copie locale dans public/site/.
const URL_SITE_PUBLIC = import.meta.env.VITE_URL_SITE_PUBLIC || 'site/index.html'

export default function SiteWeb() {
  return (
    <div className="page-site-web">
      <EnTete titre="Site public" sous="Le site public de la course, tel que le voient les coureurs et les partenaires."
        actions={<a className="btn clair" href={URL_SITE_PUBLIC} target="_blank" rel="noreferrer"><Icone n="lien" t={16} />Plein écran</a>} />
      <iframe className="cadre-site" src={URL_SITE_PUBLIC} title="Site public Stud'N Run" />
    </div>
  )
}

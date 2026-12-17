// Règlement et procédures : documents rédigés directement dans le site (Markdown simple).
import { lienSur } from '../lib/lien'
import { useEffect, useState } from 'react'
import { useD } from '../lib/donnees'
import { aCompleter } from '../lib/calculs'
import { MODULES, tonStatut } from '../lib/modules'
import { ilya } from '../lib/format'
import { EnTete } from '../components/Bloc'
import Icone from '../components/Icone'
import Markdown from '../components/Markdown'
import { Pastille } from '../components/Pastille'
import { useToast } from '../components/Toast'

const AIDE = '## Titre de partie\n\nUn paragraphe. **Gras**, *italique*.\n\n- une puce\n- une autre\n\n1. étape un\n2. étape deux\n\n[à compléter] est surligné.'

export default function Documents({ categorie }: { categorie: 'règlement' | 'procédure' }) {
  const { d, ouvrir, maj, ajout, evt, nomMembre } = useD()
  const toast = useToast()
  const docs = d.documents.filter(x => x.categorie === categorie)
  const [choix, setChoix] = useState<number | null>(docs[0]?.id ?? null)
  const doc = docs.find(x => x.id === choix) ?? docs[0]
  const [edition, setEdition] = useState(false)
  const [texte, setTexte] = useState('')
  useEffect(() => { setEdition(false) }, [doc?.id])
  const cfg = MODULES.documents
  const titre = categorie === 'règlement' ? 'Règlement' : 'Procédures'

  async function creer() {
    const r = await ajout('documents', { evenement_id: evt?.id, categorie, titre: categorie === 'règlement' ? 'Règlement de la course' : 'Nouvelle procédure', contenu: '', ordre: docs.length + 1 })
    if (r) { setChoix(r.id); setTexte(''); setEdition(true) }
  }
  async function enregistrer() {
    if (!doc) return
    if (await maj('documents', doc.id, { contenu: texte })) { toast('Enregistré'); setEdition(false) }
  }

  return (
    <div className="page">
      <EnTete titre={titre}
        sous={categorie === 'règlement' ? 'Le règlement officiel, rédigé et relu ici par toute l’équipe.' : 'Les procédures internes : jour J, sécurité, accueil, incidents… qui fait quoi, et comment.'}
        actions={<button className="btn" onClick={creer}><Icone n="plus" t={16} /> {categorie === 'règlement' ? 'Nouveau document' : 'Nouvelle procédure'}</button>} />

      {docs.length === 0 ? (
        <div className="vide">
          <p>{categorie === 'règlement' ? 'Pas encore de règlement.' : 'Aucune procédure pour l’instant.'}</p>
          {categorie === 'procédure' && <p className="petit muted">Idées : déroulé du jour J, plan d'urgence et évacuation, accueil des bénévoles, retrait des dossards, gestion des objets perdus, montage et démontage.</p>}
        </div>
      ) : (
        <div className="docs">
          {docs.length > 1 && (
            <nav className="docs-liste">
              {docs.map(x => (
                <button key={x.id} className={x.id === doc?.id ? 'on' : ''} onClick={() => setChoix(x.id)}>
                  <span>{x.titre}</span><Pastille ton={tonStatut(cfg, x.statut)} petite>{x.statut}</Pastille>
                </button>
              ))}
            </nav>
          )}
          {doc && (
            <article className="doc">
              <header className="doc-tete">
                <div>
                  <h2>{doc.titre}</h2>
                  <div className="doc-meta">
                    <Pastille ton={tonStatut(cfg, doc.statut)}>{doc.statut}</Pastille>
                    {aCompleter(doc.contenu) > 0 && <span className="a-completer"><mark>{aCompleter(doc.contenu)}</mark> point(s) à compléter</span>}
                    <span className="muted petit">Modifié {ilya(doc.modifie_le)}{doc.modifie_par ? ' par ' + nomMembre(doc.modifie_par) : ''}</span>
                    {lienSur(doc.lien) && <a className="petit" href={lienSur(doc.lien)} target="_blank" rel="noopener noreferrer"><Icone n="lien" t={14} /> Fichier lié</a>}
                  </div>
                </div>
                <div className="rangee">
                  <button className="btn clair" onClick={() => ouvrir('documents', doc.id)}>Propriétés</button>
                  {edition
                    ? <><button className="btn clair" onClick={() => setEdition(false)}>Annuler</button><button className="btn" onClick={enregistrer}>Enregistrer</button></>
                    : <button className="btn" onClick={() => { setTexte(doc.contenu ?? ''); setEdition(true) }}><Icone n="crayon" t={16} /> Modifier</button>}
                </div>
              </header>
              {edition ? (
                <div className="editeur">
                  <textarea className="mono" value={texte} onChange={e => setTexte(e.target.value)} placeholder={AIDE} spellCheck />
                  <div className="apercu"><span className="surtitre">Aperçu</span><Markdown texte={texte || '*Vide*'} /></div>
                </div>
              ) : doc.contenu ? <Markdown texte={doc.contenu} /> : <p className="vide">Document vide. Clique sur « Modifier » pour l'écrire.</p>}
            </article>
          )}
        </div>
      )}
    </div>
  )
}

import { useMemo } from 'react'
import { useD } from '../lib/donnees'
import { aCompleter, avancement, benevolesParRole, budget, echeances, sponsoring } from '../lib/calculs'
import { MODULES } from '../lib/modules'
import { champDe } from '../lib/modules'
import { dateLongue, euros, ilya, initiales, joursAvant, pct, somme } from '../lib/format'
import { Carton } from '../components/Bloc'
import Icone from '../components/Icone'
import ListeEcheances from '../components/ListeEcheances'
import { Avatar, Jauge } from '../components/Pastille'
import { affiche } from '../components/Champ'
import type { Ton } from '../lib/types'
import { aTraiter, enAttente } from '../lib/mails'

export default function Accueil() {
  const { d, evt, moi, journal, nomMembre, ouvrir, mails } = useD()
  const mailsAction = mails.filter(aTraiter)
  const nbSugg = mails.reduce((s, m) => s + enAttente(m).length, 0)
  const ech = useMemo(() => echeances(d), [d])
  const aVenir = ech.filter(e => !e.fait).slice(0, 8)
  const retard = ech.filter(e => !e.fait && (joursAvant(e.date) ?? 0) < 0).length
  const b = budget(d, evt)
  const sp = sponsoring(d)
  const fo = avancement('demarches', d.demarches)
  const ta = avancement('taches', d.taches)
  const roles = benevolesParRole(d)
  const besoin = somme(roles, r => r.besoin), inscrits = d.benevoles.filter(x => x.statut !== 'désisté').length
  const im = avancement('implantation', d.implantation)
  const reg = d.documents.find(x => x.categorie === 'règlement')
  const proc = d.documents.filter(x => x.categorie === 'procédure').length
  const total = fo.total + ta.total, faits = fo.faits + ta.faits
  const jj = joursAvant(evt?.date_debut ?? null)
  const mesTaches = [...d.taches, ...d.demarches].filter(l => l.responsable === moi.id && !['fait', 'envoyé'].includes(l.statut))

  // Activité récente : seulement les lignes de cet événement.
  const ids = useMemo(() => {
    const s = new Set<string>()
    for (const [t, ls] of Object.entries(d)) for (const l of ls) s.add(t + ':' + l.id)
    return s
  }, [d])
  const activite = journal.filter(j => ids.has(j.table_nom + ':' + j.ligne_id)).slice(0, 10)

  const tuiles: { p: string; titre: string; valeur: string; detail: string; v: number; t: number; ton: Ton }[] = [
    { p: 'formalites', titre: 'Démarches', valeur: `${fo.faits}/${fo.total}`, detail: 'envoyées ou faites', v: fo.faits, t: fo.total, ton: 'bleu' },
    { p: 'organisation', titre: 'Rétroplanning', valeur: `${ta.faits}/${ta.total}`, detail: 'tâches terminées', v: ta.faits, t: ta.total, ton: 'violet' },
    { p: 'budget', titre: 'Budget', valeur: (b.resultat >= 0 ? '+' : '') + euros(b.resultat), detail: `résultat prévu · ${b.avecDevis}/${b.nbDepenses} devis`, v: b.avecDevis, t: b.nbDepenses, ton: b.resultat >= 0 ? 'vert' : 'rouge' },
    { p: 'sponsors', titre: 'Sponsors', valeur: euros(sp.obtenu), detail: `${sp.acceptes} accepté(s) · ${sp.enCours} en cours · objectif ${euros(evt?.objectif_sponsoring)}`, v: sp.obtenu, t: Number(evt?.objectif_sponsoring) || 1, ton: 'ambre' },
    { p: 'subventions', titre: 'Subventions', valeur: euros(b.subvObtenu), detail: `obtenus sur ${euros(b.subvPrevu)} prévus`, v: b.subvObtenu, t: b.subvPrevu || 1, ton: 'vert' },
    { p: 'benevoles', titre: 'Bénévoles', valeur: `${inscrits}/${besoin}`, detail: 'inscrits sur le besoin', v: inscrits, t: besoin, ton: 'rose' },
    { p: 'site', titre: 'Lieu & programme', valeur: `${im.faits}/${im.total}`, detail: 'éléments confirmés', v: im.faits, t: im.total, ton: 'bleu' },
    { p: 'reglement', titre: 'Règlement', valeur: reg ? reg.statut : 'à écrire', detail: reg ? `${aCompleter(reg.contenu)} point(s) à compléter · ${proc} procédure(s)` : `${proc} procédure(s)`, v: reg?.statut === 'validé' ? 1 : 0, t: 1, ton: 'violet' },
  ]

  return (
    <div className="page accueil">
      <section className="heros">
        <div className="heros-txt">
          <span className="surtitre">{evt?.lieu}{evt?.ville ? ', ' + evt.ville : ''}</span>
          <h1>{evt?.nom}</h1>
          <p>{dateLongue(evt?.date_debut)}{evt?.horaires ? ' · ' + evt.horaires : ''}</p>
          {evt?.description && <p className="heros-desc">{evt.description}</p>}
        </div>
        <div className="heros-chiffres">
          <div className="gros-jj">{jj != null && jj >= 0 ? <><small>J-</small>{jj}</> : '—'}<span>{jj != null && jj >= 0 ? 'jours restants' : ''}</span></div>
          <div className="anneau" style={{ ['--p' as string]: pct(faits, total) }}>
            <span><b>{pct(faits, total)} %</b><small>préparé</small></span>
          </div>
        </div>
      </section>

      {retard > 0 && (
        <a className="alerte" href="#/echeances"><Icone n="alerte" t={18} /> <b>{retard} échéance{retard > 1 ? 's' : ''} en retard</b> <span>Voir les échéances</span></a>
      )}

      {(mailsAction.length > 0 || nbSugg > 0) && (
        <a className="alerte rose" href="#/mails"><Icone n="mails" t={18} /> <b>{mailsAction.length} mail{mailsAction.length > 1 ? 's' : ''} à traiter</b>{nbSugg > 0 && <> · {nbSugg} suggestion{nbSugg > 1 ? 's' : ''} à valider</>} <span>Ouvrir la boîte mail</span></a>
      )}

      <div className="tuiles">
        {tuiles.map(t => (
          <a key={t.p} className="tuile" href={'#/' + t.p}>
            <span className={'tuile-ico c-' + t.ton}><Icone n={t.p} t={20} /></span>
            <span className="tuile-titre">{t.titre}</span>
            <span className="tuile-valeur">{t.valeur}</span>
            <Jauge valeur={t.v} total={t.t} ton={t.ton} fine />
            <span className="tuile-detail">{t.detail}</span>
          </a>
        ))}
      </div>

      <div className="deux-col">
        <Carton titre="À venir" actions={<a className="lien" href="#/echeances">Tout voir</a>}>
          {aVenir.length ? <ListeEcheances items={aVenir} /> : <p className="vide">Rien de prévu.</p>}
        </Carton>
        <div className="pile">
          {mesTaches.length > 0 && (
            <Carton titre={<>Pour toi <span className="compte">{mesTaches.length}</span></>}>
              <ul className="liste-simple">
                {mesTaches.slice(0, 8).map(l => (
                  <li key={(l.titre ? 't' : 'd') + l.id} onClick={() => ouvrir(l.titre ? 'taches' : 'demarches', l.id)}>
                    <span>{l.titre ?? l.nom}</span><span className="muted petit">{l.statut}</span>
                  </li>))}
              </ul>
            </Carton>
          )}
          <Carton titre="Activité récente">
            {activite.length === 0 ? <p className="vide petit">Les modifications de l'équipe apparaîtront ici.</p> : (
              <ul className="activite">
                {activite.map(j => {
                  const t = j.table_nom as keyof typeof MODULES
                  const cfg = MODULES[t]
                  const l = d[t]?.find(x => x.id === j.ligne_id)
                  const c = cfg ? champDe(cfg, j.champ) : undefined
                  return (
                    <li key={j.id} onClick={() => cfg && ouvrir(t, j.ligne_id)}>
                      <Avatar nom={initiales(nomMembre(j.par))} />
                      <span>
                        <b>{nomMembre(j.par) || 'Quelqu’un'}</b> {j.champ === '(création)' ? 'a ajouté' : <>a changé <i>{(c?.label ?? j.champ).toLowerCase()}</i>{j.apres ? <> → <b>{affiche(c, j.apres, nomMembre)}</b></> : ''} sur</>} <span className="cible">{l ? l[cfg.champTitre] : '…'}</span>
                        <small>{ilya(j.le)} · {cfg?.titre}</small>
                      </span>
                    </li>)
                })}
              </ul>
            )}
          </Carton>
        </div>
      </div>
    </div>
  )
}

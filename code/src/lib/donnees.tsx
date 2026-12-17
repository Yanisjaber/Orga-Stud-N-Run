// Toutes les données de l'événement choisi, chargées une fois et tenues à jour en temps réel.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { TABLES, type NomTable } from './modules'
import type { Commentaire, Evenement, Journal, Ligne, Mail, Membre, Synchro } from './types'
import { useToast } from '../components/Toast'

export type Donnees = Record<NomTable, Ligne[]>
const vide = () => Object.fromEntries(TABLES.map(t => [t, []])) as unknown as Donnees

export type Ouvert = { table: NomTable; id: number | null; defauts?: Record<string, unknown> }

type Ctx = {
  moi: Membre
  membres: Membre[]
  evenements: Evenement[]
  evt: Evenement | null
  choisirEvt: (id: number) => void
  d: Donnees
  charge: boolean
  commentaires: Commentaire[]
  journal: Journal[]
  maj: (table: string, id: number | string, champs: Record<string, unknown>) => Promise<boolean>
  ajout: (table: string, valeurs: Record<string, unknown>) => Promise<Ligne | null>
  suppr: (table: string, id: number) => Promise<boolean>
  ouvrir: (table: NomTable, id: number | null, defauts?: Record<string, unknown>) => void
  ouvert: Ouvert | null
  fermer: () => void
  nomMembre: (id: string | null | undefined) => string
  mails: Mail[]
  synchro: Synchro | null
  majMail: (id: number, champs: Partial<Mail>) => Promise<boolean>
}

const C = createContext<Ctx | null>(null)
export const useD = () => useContext(C)!

const lireLS = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const ecrireLS = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* navigation privée */ } }

function patch<T extends { id: number | string }>(liste: T[], ligne: T, suppression: boolean): T[] {
  if (suppression) return liste.filter(x => x.id !== ligne.id)
  const i = liste.findIndex(x => x.id === ligne.id)
  if (i < 0) return [...liste, ligne]
  const c = [...liste]; c[i] = { ...c[i], ...ligne }; return c
}

export function messageErreur(e: PostgrestError | null): string {
  if (!e) return ''
  if (e.code === '42501' || /row-level security/i.test(e.message)) return "Action non autorisée pour ton compte."
  if (e.code === '23514') return 'Valeur refusée : vérifie les champs obligatoires.'
  if (e.code === '23502') return 'Un champ obligatoire est vide.'
  return e.message
}

export function DonneesProvider({ moi: moiInitial, children }: { moi: Membre; children: ReactNode }) {
  const toast = useToast()
  const [membres, setMembres] = useState<Membre[]>([moiInitial])
  const [evenements, setEvenements] = useState<Evenement[]>([])
  const [evtId, setEvtId] = useState<number | null>(() => Number(lireLS('evenement')) || null)
  const [d, setD] = useState<Donnees>(vide)
  const [charge, setCharge] = useState(true)
  const [commentaires, setCommentaires] = useState<Commentaire[]>([])
  const [journal, setJournal] = useState<Journal[]>([])
  const [ouvert, setOuvert] = useState<Ouvert | null>(null)
  const [mails, setMails] = useState<Mail[]>([])
  const [synchro, setSynchro] = useState<Synchro | null>(null)

  const evt = evenements.find(e => e.id === evtId) ?? evenements[0] ?? null
  const evtRef = useRef<number | null>(null)
  useEffect(() => { evtRef.current = evt?.id ?? null }, [evt?.id])

  useEffect(() => {
    supabase.from('membres').select('*').order('nom').then(({ data }) => data && setMembres(data as Membre[]))
    // Au tout premier chargement la session peut être en cours de rafraîchissement : on réessaie.
    let essais = 0
    const chargerEvts = () => supabase.from('evenements').select('*').order('date_debut').then(({ data, error }) => {
      if ((error || !data?.length) && essais++ < 4) { setTimeout(chargerEvts, 600 * essais); return }
      setEvenements((data ?? []) as Evenement[])
      if (!data?.length) setCharge(false)
    })
    chargerEvts()
    supabase.from('commentaires').select('*').order('cree_le').then(({ data }) => setCommentaires((data ?? []) as Commentaire[]))
    supabase.from('journal').select('*').order('le', { ascending: false }).limit(60).then(({ data }) => setJournal((data ?? []) as Journal[]))
    supabase.from('mails').select('*').order('recu_le', { ascending: false }).limit(500).then(({ data }) => setMails((data ?? []) as Mail[]))
    supabase.from('synchro_mails').select('*').maybeSingle().then(({ data }) => setSynchro((data ?? null) as Synchro | null))
  }, [])

  const idEvt = evt?.id
  useEffect(() => {
    if (!idEvt) return
    let annule = false
    setCharge(true)
    Promise.all(TABLES.map(t => supabase.from(t).select('*').eq('evenement_id', idEvt).order('ordre').order('id')))
      .then(rs => {
        if (annule) return
        const n = vide()
        rs.forEach((r, i) => { n[TABLES[i]] = (r.data ?? []) as Ligne[] })
        setD(n)
        setCharge(false)
        const e = rs.find(r => r.error)?.error
        if (e) toast(messageErreur(e), true)
      })
    return () => { annule = true }
  }, [idEvt, toast])

  const appliquer = useCallback((table: string, ligne: Ligne, suppression: boolean) => {
    if ((TABLES as readonly string[]).includes(table)) {
      if (!suppression && ligne.evenement_id !== evtRef.current) return
      setD(prev => ({ ...prev, [table]: patch(prev[table as NomTable], ligne, suppression) }))
    } else if (table === 'membres') setMembres(p => patch(p as unknown as Ligne[], ligne, suppression) as unknown as Membre[])
    else if (table === 'evenements') setEvenements(p => patch(p as unknown as Ligne[], ligne, suppression) as unknown as Evenement[])
    else if (table === 'commentaires') setCommentaires(p => patch(p as unknown as Ligne[], ligne, suppression) as unknown as Commentaire[])
    else if (table === 'mails') setMails(p => patch(p as unknown as Ligne[], ligne, suppression).sort((a, b) => String(b.recu_le).localeCompare(String(a.recu_le))) as unknown as Mail[])
    else if (table === 'synchro_mails' && !suppression) setSynchro(p => ({ ...(p ?? {}), ...ligne }) as unknown as Synchro)
    else if (table === 'journal' && !suppression) setJournal(p => [ligne as unknown as Journal, ...p.filter(x => x.id !== ligne.id)].slice(0, 60))
  }, [])

  useEffect(() => {
    const ch = supabase.channel('tout')
      .on('postgres_changes', { event: '*', schema: 'public' }, p => {
        const suppression = p.eventType === 'DELETE'
        const ligne = (suppression ? p.old : p.new) as Ligne
        if (ligne && ligne.id != null) appliquer(p.table, ligne, suppression)
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [appliquer])

  const maj = useCallback<Ctx['maj']>(async (table, id, champs) => {
    const { data, error } = await supabase.from(table).update(champs).eq('id', id).select().single()
    if (error) { toast(messageErreur(error), true); return false }
    appliquer(table, data as Ligne, false)
    return true
  }, [appliquer, toast])

  const ajout = useCallback<Ctx['ajout']>(async (table, valeurs) => {
    const { data, error } = await supabase.from(table).insert(valeurs).select().single()
    if (error) { toast(messageErreur(error), true); return null }
    appliquer(table, data as Ligne, false)
    return data as Ligne
  }, [appliquer, toast])

  const suppr = useCallback<Ctx['suppr']>(async (table, id) => {
    const { data, error } = await supabase.from(table).delete().eq('id', id).select()
    if (error) { toast(messageErreur(error), true); return false }
    if (!data?.length) { toast("Suppression refusée : seuls un admin ou la personne qui l'a créé peuvent supprimer.", true); return false }
    appliquer(table, { id }, true)
    return true
  }, [appliquer, toast])

  const majMail = useCallback<Ctx['majMail']>((id, champs) => maj('mails', id, champs), [maj])

  const choisirEvt = useCallback((id: number) => { setEvtId(id); ecrireLS('evenement', String(id)) }, [])
  const ouvrir = useCallback<Ctx['ouvrir']>((table, id, defauts) => setOuvert({ table, id, defauts }), [])
  const fermer = useCallback(() => setOuvert(null), [])

  const moi = membres.find(m => m.id === moiInitial.id) ?? moiInitial
  const nomMembre = useCallback((id: string | null | undefined) => {
    if (!id) return ''
    const m = membres.find(x => x.id === id)
    return m ? m.nom || m.email : '—'
  }, [membres])

  const valeur = useMemo<Ctx>(() => ({
    moi, membres, evenements, evt, choisirEvt, d, charge, commentaires, journal,
    maj, ajout, suppr, ouvrir, ouvert, fermer, nomMembre, mails, synchro, majMail,
  }), [moi, membres, evenements, evt, choisirEvt, d, charge, commentaires, journal, maj, ajout, suppr, ouvrir, ouvert, fermer, nomMembre, mails, synchro, majMail])

  return <C.Provider value={valeur}>{children}</C.Provider>
}

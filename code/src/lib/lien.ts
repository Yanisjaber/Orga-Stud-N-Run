// N'accepte que les adresses http(s) : évite qu'un lien « javascript:… » saisi dans une fiche s'exécute au clic.
export const lienSur = (u?: string | null): string | undefined => (u && /^https?:\/\//i.test(u.trim()) ? u.trim() : undefined)

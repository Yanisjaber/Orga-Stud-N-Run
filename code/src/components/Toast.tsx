import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

type Fn = (msg: string, erreur?: boolean) => void
const Ctx = createContext<Fn>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<{ msg: string; err: boolean } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const show = useCallback<Fn>((msg, err = false) => {
    setT({ msg, err })
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setT(null), err ? 7000 : 2500)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      {t && <div className={'toast' + (t.err ? ' err' : '')} role="status">{t.msg}</div>}
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)

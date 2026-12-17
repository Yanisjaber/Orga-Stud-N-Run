import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Chemins relatifs : le site peut être servi depuis un sous-dossier (GitHub Pages /Stud-N-Run/).
  base: './',
  plugins: [react()],
})

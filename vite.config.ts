import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base: './' → 상대 경로로 빌드해서 GitHub Pages의 레포 하위 경로(/repo-name/)에서도
// 그대로 동작한다. (레포 이름을 몰라도 됨)
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  worker: {
    format: 'es',
  },
})

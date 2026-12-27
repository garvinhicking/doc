import {defineConfig} from 'vite'

const buildNumber = process.env.BUILD_NUMBER?.trim() || 'dev'
const buildDate = process.env.BUILD_DATE?.trim() || new Date().toISOString().slice(0, 10)

export default defineConfig({
  // Keep the production bundle portable in subpaths and offline exports.
  base: './',
  define: {
    __BUILD_NUMBER__: JSON.stringify(buildNumber),
    __BUILD_DATE__: JSON.stringify(buildDate),
  },
})

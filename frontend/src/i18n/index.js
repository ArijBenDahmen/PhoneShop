import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import fr from './fr.json'
import ar from './ar.json'

const STORAGE_KEY = 'phoneshop.lang'

export function getStoredLanguage() {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'ar' || stored === 'fr' ? stored : 'fr'
}

export function applyDocumentLanguage(lng) {
  const language = lng === 'ar' ? 'ar' : 'fr'
  document.documentElement.lang = language
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  localStorage.setItem(STORAGE_KEY, language)
}

const initialLanguage = getStoredLanguage()
applyDocumentLanguage(initialLanguage)

i18n.use(initReactI18next).init({
  resources: {
    fr: { translation: fr },
    ar: { translation: ar },
  },
  lng: initialLanguage,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', applyDocumentLanguage)

export default i18n

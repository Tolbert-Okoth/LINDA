import en from './en.json' with { type: 'json' };
import sw from './sw.json' with { type: 'json' };

const dictionaries = {
  en,
  sw
};

let currentLanguage = 'en';

/**
 * Sets the current language for the application.
 * @param {'en' | 'sw'} lang 
 */
export function setLanguage(lang) {
  if (dictionaries[lang]) {
    currentLanguage = lang;
  } else {
    console.warn(`Language ${lang} not supported, falling back to English.`);
    currentLanguage = 'en';
  }
}

/**
 * Returns the current active language code.
 * @returns {string}
 */
export function getLanguage() {
  return currentLanguage;
}

/**
 * Translates a key using the current language dictionary.
 * Falls back to English if the key is missing in Swahili.
 * 
 * @param {string} key - The i18n key to translate
 * @param {object} [replacements] - Key-value pairs for string interpolation (e.g. { dose: 10 })
 * @returns {string} Translated string or the key itself if not found
 */
export function t(key, replacements = {}) {
  let str = dictionaries[currentLanguage]?.[key] || dictionaries['en']?.[key];
  
  if (!str) {
    console.error(`Missing translation key: ${key}`);
    return key;
  }

  // Handle replacements like {dose}
  for (const [rKey, rVal] of Object.entries(replacements)) {
    str = str.replace(new RegExp(`{${rKey}}`, 'g'), rVal);
  }

  return str;
}

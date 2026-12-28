import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const srcDir = path.join(root, 'src')
const localesDir = path.join(srcDir, 'i18n', 'locales')
const languages = ['en', 'es', 'fr', 'hi', 'zh']

function walk(dir, filter) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, filter))
    else if (filter(full)) out.push(full)
  }
  return out
}

function transpileLocales() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-i18n-'))
  const files = walk(localesDir, (f) => f.endsWith('.ts'))
  for (const file of files) {
    const rel = path.relative(localesDir, file)
    const source = fs.readFileSync(file, 'utf8')
    let output = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText
    output = output.replace(
      /(from\s+['"])(\.[^'"]+)(['"])/g,
      (_match, before, spec, after) => `${before}${spec}.mjs${after}`,
    )
    const dest = path.join(tmp, rel.replace(/\.ts$/, '.mjs'))
    fs.mkdirSync(path.dirname(dest), { recursive: true })
    fs.writeFileSync(dest, output)
  }
  return { tmp, load: async (lang) => (await import(pathToFileURL(path.join(tmp, `${lang}.mjs`)).href))[lang] }
}

function flatten(obj, prefix = '', out = new Map()) {
  if (obj === null || typeof obj !== 'object' || Array.isArray(obj)) {
    out.set(prefix, obj)
    return out
  }
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flatten(value, full, out)
    } else {
      out.set(full, value)
    }
  }
  return out
}

function placeholders(value) {
  if (typeof value !== 'string') return []
  return [...value.matchAll(/\{\{\s*([^{},\s]+)\s*\}\}/g)].map((m) => m[1]).sort()
}

function collectUsedKeys() {
  const files = walk(srcDir, (f) => (f.endsWith('.ts') || f.endsWith('.tsx')) && !f.startsWith(localesDir))
  const used = new Map()
  const patterns = [
    /\bi18n\.t\(\s*(['"`])([^'"`$]+)\1/g,
    /(?<![.\w])t\(\s*(['"`])([^'"`$]+)\1/g,
    /\bi18nKey=\s*(['"`])([^'"`$]+)\1/g,
  ]
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8')
    for (const pattern of patterns) {
      pattern.lastIndex = 0
      let match
      while ((match = pattern.exec(text))) {
        const key = match[2].trim()
        if (!key || /\s/.test(key)) continue
        if (!used.has(key)) used.set(key, path.relative(root, file))
      }
    }
  }
  return used
}

const errors = []
const { tmp, load } = transpileLocales()
let catalogs
try {
  catalogs = {}
  for (const lang of languages) {
    catalogs[lang] = flatten(await load(lang))
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true })
}

const en = catalogs.en
for (const lang of languages.slice(1)) {
  const current = catalogs[lang]
  for (const key of en.keys()) {
    if (!current.has(key)) {
      errors.push(`[${lang}] missing key: ${key}`)
      continue
    }
    const enValue = en.get(key)
    const value = current.get(key)
    if (typeof value !== 'string' || value.trim() === '') {
      errors.push(`[${lang}] empty translation: ${key}`)
      continue
    }
    const expected = new Set(placeholders(enValue))
    const actual = placeholders(value)
    for (const name of actual) {
      if (!expected.has(name)) {
        errors.push(`[${lang}] unknown placeholder "{{${name}}}" in ${key}`)
      }
    }
  }
  for (const key of current.keys()) {
    if (!en.has(key)) errors.push(`[${lang}] extra key not in en: ${key}`)
  }
}

const used = collectUsedKeys()
for (const [key, file] of used) {
  if (!en.has(key) && !key.endsWith('.')) {
    errors.push(`Missing translation key "${key}" used in ${file}`)
  }
}

// Dynamically built keys that cannot be found by scanning t() calls.
const bucketKeys = []
for (const bucket of ['expired', 'soon', 'mid', 'fresh', 'none']) {
  for (const field of ['label', 'shortLabel', 'description']) {
    bucketKeys.push(`expirationUi.buckets.${bucket}.${field}`)
  }
}
for (const key of bucketKeys) {
  if (!en.has(key)) errors.push(`Missing dynamic translation key "${key}"`)
}
const foodIconsSource = fs.readFileSync(path.join(srcDir, 'utils', 'foodIcons.ts'), 'utf8')
for (const match of foodIconsSource.matchAll(/^\s*\{ key: '([^']+)'/gm)) {
  const key = `iconPicker.foodIcons.${match[1]}`
  if (!en.has(key)) errors.push(`Missing dynamic translation key "${key}"`)
}

if (errors.length > 0) {
  console.error(`i18n check failed with ${errors.length} problem(s):`)
  for (const error of errors.slice(0, 100)) console.error(`  - ${error}`)
  if (errors.length > 100) console.error(`  ... and ${errors.length - 100} more`)
  process.exit(1)
}

console.log(`i18n check passed: ${en.size} keys across ${languages.length} languages, ${used.size} literal t() keys verified.`)

// Vercel API deploy — uploads pre-built dist/ as a static deployment.
// Usage: VERCEL_TOKEN=xxx node deploy.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join, relative, posix } from 'node:path'

const TOKEN = process.env.VERCEL_TOKEN
if (!TOKEN) {
  console.error('Missing VERCEL_TOKEN env var')
  process.exit(1)
}

const PROJECT_NAME = process.env.PROJECT_NAME || 'six-percent-club'
const DIST = new URL('./dist/', import.meta.url).pathname

// ─── Walk dist/ and collect files ───────────────────────────────────
function walk(dir, base = dir) {
  const out = []
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) {
      out.push(...walk(full, base))
    } else {
      const rel = relative(base, full).split(/[\\/]/).join('/')
      out.push({ full, rel, size: st.size })
    }
  }
  return out
}

// SPA rewrite — included as vercel.json at upload root
const vercelJson = JSON.stringify({
  rewrites: [{ source: '/(.*)', destination: '/index.html' }],
})

const files = walk(DIST).map(f => {
  const data = readFileSync(f.full)
  const sha = createHash('sha1').update(data).digest('hex')
  return { file: f.rel, data, sha, size: f.size }
})

// Inject vercel.json
{
  const data = Buffer.from(vercelJson)
  files.push({
    file: 'vercel.json',
    data,
    sha: createHash('sha1').update(data).digest('hex'),
    size: data.length,
  })
}

console.log(`Uploading ${files.length} files…`)
for (const f of files) {
  console.log(`  · ${f.file}  (${f.size} bytes, sha=${f.sha.slice(0, 8)})`)
}

// ─── Step 1: upload each file to /v2/files ──────────────────────────
async function uploadFile(f) {
  const res = await fetch('https://api.vercel.com/v2/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/octet-stream',
      'x-vercel-digest': f.sha,
    },
    body: f.data,
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`Upload failed for ${f.file}: ${res.status} ${text}`)
  }
}

await Promise.all(files.map(uploadFile))
console.log('All files uploaded.')

// ─── Step 2: create deployment ──────────────────────────────────────
const deployBody = {
  name: PROJECT_NAME,
  target: 'production',
  files: files.map(f => ({ file: f.file, sha: f.sha, size: f.size })),
  projectSettings: {
    framework: null,
    buildCommand: null,
    installCommand: null,
    outputDirectory: null,
    devCommand: null,
  },
}

const res = await fetch('https://api.vercel.com/v13/deployments', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(deployBody),
})

const json = await res.json()
if (!res.ok) {
  console.error('Deployment failed:')
  console.error(JSON.stringify(json, null, 2))
  process.exit(1)
}

const url = json.url ? `https://${json.url}` : '(no url returned)'
const alias = (json.alias || []).map(a => `https://${a}`).join('  ')
console.log('\n✓ Deployment created')
console.log(`  id:     ${json.id}`)
console.log(`  state:  ${json.readyState || json.status}`)
console.log(`  url:    ${url}`)
if (alias) console.log(`  alias:  ${alias}`)

// ─── Step 3: poll until READY (or fail) ─────────────────────────────
async function poll() {
  for (let i = 0; i < 60; i++) {
    await new Promise(r => setTimeout(r, 2000))
    const r = await fetch(`https://api.vercel.com/v13/deployments/${json.id}`, {
      headers: { Authorization: `Bearer ${TOKEN}` },
    })
    const data = await r.json()
    process.stdout.write(`  · ${data.readyState}…\r`)
    if (data.readyState === 'READY') {
      console.log(`\n✓ Live: https://${data.url}`)
      if (data.alias?.length) {
        console.log(`✓ Alias: https://${data.alias[0]}`)
      }
      return
    }
    if (data.readyState === 'ERROR' || data.readyState === 'CANCELED') {
      console.error(`\n✗ Deployment ended in ${data.readyState}`)
      process.exit(1)
    }
  }
  console.warn('\n⚠ Timed out waiting for READY — check Vercel dashboard.')
}

await poll()

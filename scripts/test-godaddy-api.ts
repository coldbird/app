/**
 * GoDaddy API Key Test Script
 *
 * Tests various GoDaddy API endpoints to verify API key/secret are working.
 * Uses both OTE (test) and Production environments.
 *
 * Usage: npx tsx scripts/test-godaddy-api.ts
 */

const API_KEY = 'h2pBV7Ye8va2_4VcPpgrvSB1SqqV2EqsjjJ'
const API_SECRET = '29NmHMpzfxPHkjW7hTjWfn'

const OTE_BASE = 'https://api.ote-godaddy.com'
const PROD_BASE = 'https://api.godaddy.com'

const AUTH_HEADER = `sso-key ${API_KEY}:${API_SECRET}`

interface TestResult {
  test: string
  env: string
  status: number
  ok: boolean
  body: unknown
}

async function apiCall(
  baseUrl: string,
  path: string,
  env: string,
): Promise<TestResult> {
  const url = `${baseUrl}${path}`
  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: AUTH_HEADER,
        Accept: 'application/json',
      },
    })

    let body: unknown
    const contentType = res.headers.get('content-type') ?? ''
    if (contentType.includes('application/json')) {
      body = await res.json()
    } else {
      body = await res.text()
    }

    return { test: path, env, status: res.status, ok: res.ok, body }
  } catch (err) {
    return {
      test: path,
      env,
      status: 0,
      ok: false,
      body: { error: err instanceof Error ? err.message : String(err) },
    }
  }
}

function printResult(result: TestResult) {
  const icon = result.ok ? '✅' : '❌'
  console.log(
    `\n${icon} [${result.env}] ${result.test} — HTTP ${result.status}`,
  )

  if (!result.ok) {
    console.log('   Response:', JSON.stringify(result.body, null, 2))
  } else {
    // Truncate large responses
    const str = JSON.stringify(result.body)
    if (str.length > 500) {
      console.log('   Response (truncated):', str.slice(0, 500) + '...')
    } else {
      console.log('   Response:', str)
    }
  }
}

async function runTests() {
  console.log('='.repeat(60))
  console.log('GoDaddy API Key Test')
  console.log('='.repeat(60))
  console.log(`Key:    ${API_KEY.slice(0, 8)}...${API_KEY.slice(-4)}`)
  console.log(`Secret: ${API_SECRET.slice(0, 4)}****`)
  console.log('='.repeat(60))

  // Test 1: Check domain availability (lightweight, no account needed)
  // Test 2: List domains (requires valid account)
  // Test 3: List TLDs (public-ish endpoint)

  const tests: Array<{ path: string; description: string }> = [
    {
      path: '/v1/domains/available?domain=example.guru',
      description: 'Check domain availability',
    },
    {
      path: '/v1/domains',
      description: 'List domains in account',
    },
    {
      path: '/v1/domains/tlds',
      description: 'List supported TLDs',
    },
    {
      path: '/v1/domains/suggest?query=coldbirds&limit=3',
      description: 'Domain suggestions',
    },
  ]

  // ----- Production Environment -----
  console.log('\n' + '─'.repeat(60))
  console.log('🌐  PRODUCTION (api.godaddy.com)')
  console.log('─'.repeat(60))

  for (const t of tests) {
    console.log(`\n🔄 ${t.description}...`)
    const result = await apiCall(PROD_BASE, t.path, 'PROD')
    printResult(result)
  }

  // ----- OTE (Test) Environment -----
  console.log('\n' + '─'.repeat(60))
  console.log('🧪  OTE / TEST (api.ote-godaddy.com)')
  console.log('─'.repeat(60))

  for (const t of tests) {
    console.log(`\n🔄 ${t.description}...`)
    const result = await apiCall(OTE_BASE, t.path, 'OTE')
    printResult(result)
  }

  // ----- Summary -----
  console.log('\n' + '='.repeat(60))
  console.log('SUMMARY')
  console.log('='.repeat(60))
  console.log(`
If you see HTTP 200 responses     → API keys are working ✅
If you see HTTP 401               → Invalid key/secret or wrong environment
If you see HTTP 403               → Key is valid but lacks permission
If you see HTTP 429               → Rate limited (key works but too many requests)

Note: The FIRST key you create on GoDaddy is an OTE (test) key.
      Production keys must be created separately.
      OTE  base URL: ${OTE_BASE}
      Prod base URL: ${PROD_BASE}
  `)
}

runTests().catch(console.error)

import fs from 'fs'
import path from 'path'
import assert from 'assert'

console.log('Running Phase 8 Scheme Recommendation UI checks...')

const cwd = process.cwd()

// 1. Check scheme-card.tsx
const schemeCardPath = path.join(cwd, 'components', 'scheme-card.tsx')
assert(fs.existsSync(schemeCardPath), 'components/scheme-card.tsx exists')
const schemeCardContent = fs.readFileSync(schemeCardPath, 'utf8')

// Check 1.1: Array category badge flattening & truncation
assert(
  schemeCardContent.includes('rawCategories') && schemeCardContent.includes('Array.isArray(scheme.category)'),
  'SchemeCard must properly flatten and normalize array categories rather than serializing arrays as a single string'
)
assert(
  schemeCardContent.includes('topBadges') && schemeCardContent.includes('.slice(0, 3)'),
  'SchemeCard must limit top badges to 3 items and avoid horizontal overflow'
)

// Check 1.2: Long titles wrap naturally
assert(
  schemeCardContent.includes('break-words') && schemeCardContent.includes('line-clamp-2'),
  'SchemeCard title must allow natural wrapping with line-clamp-2 and break-words'
)

// Check 1.3: Description contrast and line clamping
assert(
  schemeCardContent.includes('line-clamp-2') && schemeCardContent.includes('text-foreground/80'),
  'SchemeCard description must have line-clamping and improved contrast classes'
)

// Check 1.4: Badge wrapping and contrast
assert(
  schemeCardContent.includes('break-words') && schemeCardContent.includes('rounded-md') && schemeCardContent.includes('text-foreground/90'),
  'SchemeCard badges must support wrapping without horizontal clipping'
)

// Check 1.5: Action buttons visible and properly sized
assert(
  schemeCardContent.includes('min-w-[110px]') && schemeCardContent.includes('View Details') && schemeCardContent.includes('Compare'),
  'SchemeCard footer buttons must be visible, properly sized, and flexible'
)
console.log('✓ components/scheme-card.tsx passed all checks.')

// 2. Check scheme-recommendation-list.tsx
const listPath = path.join(cwd, 'components', 'scheme-recommendation-list.tsx')
assert(fs.existsSync(listPath), 'components/scheme-recommendation-list.tsx exists')
const listContent = fs.readFileSync(listPath, 'utf8')

// Check 2.1: Responsive grid layout (2 columns on desktop, 1 on mobile)
assert(
  listContent.includes('grid-cols-1 md:grid-cols-2'),
  'SchemeRecommendationList must use 1 column on mobile and 2 columns on desktop'
)
assert(
  listContent.includes('flex flex-col') && listContent.includes('h-full'),
  'SchemeRecommendationList must maintain consistent full-height card layout'
)
console.log('✓ components/scheme-recommendation-list.tsx passed all checks.')

// 3. Check app/chat/page.tsx
const chatPagePath = path.join(cwd, 'app', 'chat', 'page.tsx')
assert(fs.existsSync(chatPagePath), 'app/chat/page.tsx exists')
const chatPageContent = fs.readFileSync(chatPagePath, 'utf8')

// Check 3.1: Width expanded for comfortable 2-column cards
assert(
  chatPageContent.includes('max-w-4xl') || chatPageContent.includes('max-w-5xl'),
  'Chat page message container must have wider max-width (max-w-4xl or max-w-5xl) for comfortable 2-column layout'
)

// Check 3.2: Fixed chat composer overlap prevention
assert(
  chatPageContent.includes('pb-12') || chatPageContent.includes('pb-10'),
  'Chat page scroll area must have bottom padding (pb-12) to prevent fixed composer overlap'
)
assert(
  chatPageContent.includes('h-10') || chatPageContent.includes('h-8'),
  'Chat page scroll anchor must have height spacer (h-10) so conversation scrolls past final card'
)

// Check 3.3: Client-side interception removed for category queries
assert(
  !chatPageContent.includes("isExplicitRequest && !matchedScheme && !isCategoryQuery"),
  'Chat page must not block category queries with client-side scheme-not-found error'
)
console.log('✓ app/chat/page.tsx passed all checks.')

console.log('ALL FRONTEND UI STABILIZATION CHECKS PASSED SUCCESSFULLY!')


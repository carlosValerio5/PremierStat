/**
 * The API names clubs two ways: players/teams use a slug ("Manchester-United"),
 * fixtures use the short fixture name ("Manchester Utd"). This table joins them.
 */
export interface Club {
  slug: string
  name: string
  /** Name used in fixtures/results */
  short: string
  /** Headline name for tight columns, e.g. "Man Utd" */
  tiny: string
  code: string
}

export const CLUBS: readonly Club[] = [
  { slug: 'Arsenal', name: 'Arsenal', short: 'Arsenal', tiny: 'Arsenal', code: 'ARS' },
  { slug: 'Aston-Villa', name: 'Aston Villa', short: 'Aston Villa', tiny: 'Aston Villa', code: 'AVL' },
  { slug: 'Bournemouth', name: 'Bournemouth', short: 'Bournemouth', tiny: 'Bournemouth', code: 'BOU' },
  { slug: 'Brentford', name: 'Brentford', short: 'Brentford', tiny: 'Brentford', code: 'BRE' },
  { slug: 'Brighton-and-Hove-Albion', name: 'Brighton & Hove Albion', short: 'Brighton', tiny: 'Brighton', code: 'BHA' },
  { slug: 'Burnley', name: 'Burnley', short: 'Burnley', tiny: 'Burnley', code: 'BUR' },
  { slug: 'Chelsea', name: 'Chelsea', short: 'Chelsea', tiny: 'Chelsea', code: 'CHE' },
  { slug: 'Coventry-City', name: 'Coventry City', short: 'Coventry City', tiny: 'Coventry', code: 'COV' },
  { slug: 'Crystal-Palace', name: 'Crystal Palace', short: 'Crystal Palace', tiny: 'Palace', code: 'CRY' },
  { slug: 'Everton', name: 'Everton', short: 'Everton', tiny: 'Everton', code: 'EVE' },
  { slug: 'Fulham', name: 'Fulham', short: 'Fulham', tiny: 'Fulham', code: 'FUL' },
  { slug: 'Hull-City', name: 'Hull City', short: 'Hull City', tiny: 'Hull', code: 'HUL' },
  { slug: 'Ipswich-Town', name: 'Ipswich Town', short: 'Ipswich Town', tiny: 'Ipswich', code: 'IPS' },
  { slug: 'Leeds-United', name: 'Leeds United', short: 'Leeds United', tiny: 'Leeds', code: 'LEE' },
  { slug: 'Leicester-City', name: 'Leicester City', short: 'Leicester City', tiny: 'Leicester', code: 'LEI' },
  { slug: 'Liverpool', name: 'Liverpool', short: 'Liverpool', tiny: 'Liverpool', code: 'LIV' },
  { slug: 'Luton-Town', name: 'Luton Town', short: 'Luton Town', tiny: 'Luton', code: 'LUT' },
  { slug: 'Manchester-City', name: 'Manchester City', short: 'Manchester City', tiny: 'Man City', code: 'MCI' },
  { slug: 'Manchester-United', name: 'Manchester United', short: 'Manchester Utd', tiny: 'Man Utd', code: 'MUN' },
  { slug: 'Newcastle-United', name: 'Newcastle United', short: 'Newcastle Utd', tiny: 'Newcastle', code: 'NEW' },
  { slug: 'Nottingham-Forest', name: 'Nottingham Forest', short: "Nott'ham Forest", tiny: 'Forest', code: 'NFO' },
  { slug: 'Sheffield-United', name: 'Sheffield United', short: 'Sheffield Utd', tiny: 'Sheff Utd', code: 'SHU' },
  { slug: 'Southampton', name: 'Southampton', short: 'Southampton', tiny: 'Southampton', code: 'SOU' },
  { slug: 'Sunderland', name: 'Sunderland', short: 'Sunderland', tiny: 'Sunderland', code: 'SUN' },
  { slug: 'Tottenham-Hotspur', name: 'Tottenham Hotspur', short: 'Tottenham', tiny: 'Spurs', code: 'TOT' },
  { slug: 'West-Ham-United', name: 'West Ham United', short: 'West Ham', tiny: 'West Ham', code: 'WHU' },
  { slug: 'Wolverhampton-Wanderers', name: 'Wolverhampton Wanderers', short: 'Wolves', tiny: 'Wolves', code: 'WOL' },
]

const bySlug = new Map(CLUBS.map((club) => [club.slug, club]))
const byShort = new Map(CLUBS.map((club) => [club.short, club]))

/** Falls back to a readable club built from the raw value for unknown names. */
function fallback(raw: string): Club {
  const name = raw.replace(/-/g, ' ')
  return { slug: raw, name, short: name, tiny: name, code: name.slice(0, 3).toUpperCase() }
}

export const clubBySlug = (slug: string): Club => bySlug.get(slug) ?? fallback(slug)
export const clubByShort = (short: string): Club => byShort.get(short) ?? fallback(short)
export const isKnownClub = (slug: string): boolean => bySlug.has(slug)

/** The clubs a season's data names, alphabetically (each season has its own twenty). */
export const clubsIn = (slugs: Iterable<string>): Club[] =>
  [...new Set(slugs)].map(clubBySlug).sort((a, b) => a.name.localeCompare(b.name))

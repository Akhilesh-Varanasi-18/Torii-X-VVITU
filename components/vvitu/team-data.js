// VVITU Landing Page — built-in Team Members
//
// Same shape and exports as the NGI × ToriiMinds site's team-data.js, so the
// two Team modules stay identical — but VVITU's built-in list is deliberately
// EMPTY. The whole team is entered in Admin → Team, which stores it in MongoDB
// (see lib/team-store.js); the website reads /api/team.
//
// An entry added here is copied into the database the first time an admin
// opens Team (once ever), and from then on the database copy is the one shown
// and edited. Fields per member: id (unique slug), name, role, tagline, photo
// (/assets/images/vvitu/project-images/team/…), linkedin?, portfolio?
// (/portfolios/name.html), tags[], highlights[].

// Accent pairs cycle coral → orange → amber down the list, so reordering
// members never puts two of the same colour side by side.
export const ACCENTS = [
    { accentColor: 'var(--vvitu-primary)', accentBg: 'var(--vvitu-bg-coral-tint)' },
    { accentColor: 'var(--vvitu-secondary)', accentBg: 'var(--vvitu-bg-warm-tint)' },
    { accentColor: 'var(--vvitu-tertiary)', accentBg: 'var(--vvitu-bg-warm-offwhite)' },
];

const teamData = [];

/** Give each member the accent colours for their position in the list. */
export const withAccents = (list) => list.map((member, i) => ({ ...ACCENTS[i % ACCENTS.length], ...member }));

// The built-in list (no accents). Admin → Team copies it into the database once;
// from then on the database is the source and this list is only a fallback.
export const builtInTeam = teamData;

export default withAccents(teamData);

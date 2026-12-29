/** The ship's company of an ocean liner: they keep to their posts, give no errands and talk about their duty. */
export const CREW_ROLES = ['captain', 'officer', 'engineer', 'stoker', 'purser', 'steward'] as const
export type CrewRole = typeof CREW_ROLES[number]

export const isCrew = (role: string): role is CrewRole => (CREW_ROLES as readonly string[]).includes(role)

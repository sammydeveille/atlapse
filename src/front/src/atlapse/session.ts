// The stand-in session until real auth exists: one cookie, set by Sign in on
// the landing page and read by the route, which serves the app (and its map)
// only when it is there. /signout clears it.
export const SESSION_COOKIE = 'atlapse_session';

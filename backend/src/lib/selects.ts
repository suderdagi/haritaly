/**
 * What other people see of a user. Never `password`, and never `email`: people know each other by name and
 * username, and an email address is only for signing in.
 */
export const publicUserSelect = {
  id: true,
  username: true,
  firstName: true,
  lastName: true,
  profilePicture: true,
  bio: true,
  // Whether following them needs their approval
  isPublic: true,
} as const;

/** The signed-in user's own account: the public fields and the email address they sign in with. */
export const accountSelect = {
  ...publicUserSelect,
  email: true,
} as const;

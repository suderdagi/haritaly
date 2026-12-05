/** Public user fields. Never include `password` in API responses. */
export const publicUserSelect = {
  id: true,
  email: true,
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

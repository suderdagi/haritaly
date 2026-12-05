import { toUpper } from '@/src/i18n';

export interface User {
  id: number;
  /** How others find and see the person: "sudeerdagi" */
  username: string;
  /** Only on your own account: other people's email addresses are never sent */
  email?: string;
  firstName: string | null;
  lastName: string | null;
  profilePicture?: string | null;
  bio?: string | null;
  /** A public account can be followed without asking; a private one approves each follower */
  isPublic?: boolean;
  createdAt?: string;
  /** Shared places (all of them on your own profile), and approved followers and follows */
  _count?: { places: number; followers?: number; following?: number };
}

export interface Photo {
  id: number;
  placeId: number;
  url: string;
  uploadedAt: string;
}

export interface Place {
  id: number;
  userId: number;
  name: string;
  description?: string | null;
  category?: string | null;
  latitude: number;
  longitude: number;
  address?: string | null;
  /** The city the place is filed under ("İstanbul", "Paris"); places saved long ago may not have one yet */
  city?: string | null;
  notes?: string | null;
  favoriteFood?: string | null;
  favoriteDrink?: string | null;
  createdAt: string;
  updatedAt: string;
  photos?: Photo[];
  /** How often the owner went back after saving it ("Yine gittim"), and when last */
  revisits?: { count: number; lastAt: string | null };
  user?: User;
  /** Meters from the search center, only set by the nearby endpoint */
  distance?: number;
  isFavorite?: boolean;
  /** Only the owner can see a private place; followers never do. */
  isPrivate?: boolean;
}

/** One page of the feed: places of the people you follow, newest first. Pass `nextCursor` back for the next page. */
export interface FeedPage {
  places: Place[];
  /** Null on the last page */
  nextCursor: string | null;
}

export type PlaceSummary =
  | { status: 'NOT_ENOUGH_DATA'; mentionCount: number }
  | {
      status: 'OK';
      /** How many saved entries (yours and those of the people you follow) the summary is based on */
      mentionCount: number;
      cached: boolean;
      generatedAt: string;
      summary: string;
      highlights: string[];
      mustTry: string[];
    };

/** A place to save. When editing, null clears a detail and a missing one keeps what was saved. */
export type PlaceInput = {
  name: string;
  latitude: number;
  longitude: number;
  description?: string | null;
  category?: string | null;
  address?: string | null;
  city?: string;
  notes?: string | null;
  favoriteFood?: string | null;
  favoriteDrink?: string | null;
  isPrivate?: boolean;
};

/** How one person follows another: not at all, asked and waiting for approval, or following */
export type FollowState = 'NONE' | 'PENDING' | 'ACCEPTED';

/** How you and someone else follow each other */
export interface Relation {
  youFollow: FollowState;
  followsYou: FollowState;
}

/** Someone on your lists, with when they were approved or asked */
export interface FollowPerson extends User {
  since: string;
}

/** Everything the People tab shows, from GET /api/follows */
export interface FollowLists {
  /** People you follow: you see the places they share */
  following: FollowPerson[];
  /** People you asked to follow who haven't answered yet */
  sent: FollowPerson[];
  /** People who follow you: they see the places you share */
  followers: FollowPerson[];
  /** People waiting for you to approve them */
  requests: FollowPerson[];
}

/** Someone's profile as you see it, from GET /api/users/:id */
export interface Profile extends User {
  relation: Relation;
}

export interface BlockedUser extends User {
  blockedAt: string;
}

/** One of your city maps with a link: anyone who has it can open the map as a web page, without the app */
export interface SharedMap {
  slug: string;
  city: string;
  /** The language of its page and link preview: the app's language when it was shared */
  language: 'tr' | 'en';
  url: string;
}

/** Must match REPORT_REASONS in the backend validators */
/** A place the year in review mentions. Private ones are left out of the text you share. */
export interface RecapPlace {
  id: number;
  name: string;
  category: string | null;
  isPrivate: boolean;
}

/** Your year on Haritaly, counted in the phone's time zone (GET /api/recap) */
export interface Recap {
  year: number;
  /** Places saved during the year */
  places: number;
  /** Places saved each month, January first */
  months: number[];
  cities: { city: string; places: number }[];
  categories: { category: string; places: number }[];
  firstPlace: (RecapPlace & { savedAt: string }) | null;
  /** The place you said "Yine gittim" to most often */
  mostVisited: (RecapPlace & { visits: number }) | null;
  visits: number;
  photos: number;
  favorites: number;
  favoritedByOthers: number;
  newFollowers: number;
  newFollowing: number;
}

export type ReportReason = 'INAPPROPRIATE' | 'SPAM' | 'OTHER';

/** Optional server features, from GET /api/config */
export interface AppConfig {
  aiSummary: boolean;
}

export interface UserSearchResult extends User {
  relation: Relation;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/** "Sude Erdağı", or "@sudeerdagi" for someone who gave no name */
export const displayName = (user: Pick<User, 'firstName' | 'lastName' | 'username'>) =>
  [user.firstName, user.lastName].filter(Boolean).join(' ') || `@${user.username ?? ''}`;

// A profile saved on the phone before usernames existed has none until it is refreshed at launch
export const initials = (user: Pick<User, 'firstName' | 'lastName' | 'username'>) =>
  toUpper((user.firstName?.[0] ?? '') + (user.lastName?.[0] ?? '') || user.username?.[0] || '?');

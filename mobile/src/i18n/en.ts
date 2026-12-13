import type { Category } from '@/src/lib/categories';

/** "Mert's pick", "James' pick" */
const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

/** "1 place", "3 places" */
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "once", "twice", "3 times" */
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

// Keeps a number on the same line as the word it counts
const NBSP = '\u00A0';

/** "Ayşe", "Ayşe and Mert", "Ayşe, Mert and 2 others" */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} others`;
}

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Every piece of text the app shows, in English. `tr.ts` has the same keys in Turkish; the type
 * check fails if a key is missing there. Texts that need a name or a number are functions.
 */
export const en = {
  format: {
    dateLocale: 'en-GB',
    decimalSeparator: '.',
    thousandsSeparator: ',',
    joinNames,
    pickOf: (name: string) => `${possessive(name)} pick`,
    places: (n: number) => count(n, 'place'),
  },

  common: {
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    share: 'Share',
    close: 'Close',
    continue: 'Continue',
    notNow: 'Not now',
    openSettings: 'Open Settings',
    goBack: 'Go back',
    tryAgain: 'Try again',
    pleaseTryAgain: 'Please try again.',
    checkConnection: 'Check your connection and try again.',
    pullToRetry: 'Check your connection and pull down to try again.',
    error: 'Error',
    you: 'You',
    someone: 'Someone',
    following: 'Following',
    followers: 'Followers',
    onlyMe: 'Only me',
    email: 'Email',
    password: 'Password',
    firstName: 'First name',
    lastName: 'Last name',
    blockedPeople: 'Blocked people',
    privacyPolicy: 'Privacy Policy',
    termsOfUse: 'Terms of Use',
    deleteAccount: 'Delete Account',
    accountDeleted: 'Account deleted',
    accountDeletedMessage: 'Your account and everything in it have been deleted.',
    onlyYouCanSee: 'Only you can see this place',
    addToFavorites: 'Add to favorites',
    removeFromFavorites: 'Remove from favorites',
    couldNotUpdateFavorites: 'Could not update favorites',
    couldNotOpenPage: 'Could not open the page',
    away: (distance: string) => `${distance} away`,
    block: (name: string) => `Block ${name}`,
  },

  errors: {
    generic: 'Something went wrong',
    offline: 'Could not reach the server. Check your connection.',
  },

  categories: {
    place: 'Place',
    allPlural: 'places',
    labels: {
      Restaurant: 'Restaurant',
      Cafe: 'Café',
      Bar: 'Bar',
      Park: 'Park',
      Museum: 'Museum',
      Shop: 'Shop',
      Hotel: 'Hotel',
      Attraction: 'Attraction',
      Other: 'Other',
    } as Record<Category, string>,
    plurals: {
      Restaurant: 'restaurants',
      Cafe: 'cafés',
      Bar: 'bars',
      Park: 'parks',
      Museum: 'museums',
      Shop: 'shops',
      Hotel: 'hotels',
      Attraction: 'sights',
      Other: 'places',
    } as Record<Category, string>,
  },

  // How long ago something happened. After a week the date is shown instead.
  time: {
    justNow: 'Just now',
    minutesAgo: (n: number) => `${count(n, 'minute')} ago`,
    hoursAgo: (n: number) => `${count(n, 'hour')} ago`,
    yesterday: 'Yesterday',
    daysAgo: (n: number) => `${n} days ago`,
  },

  tabs: {
    map: 'Map',
    feed: 'Feed',
    people: 'People',
    favorites: 'Favorites',
    profile: 'Profile',
  },

  screens: {
    newPlace: 'New place',
    editPlace: 'Edit place',
    editProfile: 'Edit profile',
    blockedPeople: 'Blocked people',
    privacy: 'Privacy',
  },

  auth: {
    welcomeBack: 'Welcome back',
    loginSubtitle: 'The places your friends love, together on one calm map.',
    logIn: 'Log In',
    loginFailed: 'Login failed',
    newToHaritaly: 'New to Haritaly?',
    createAnAccount: 'Create an account',
    createYourAccount: 'Create your account',
    registerSubtitle: 'Save the places you love and see the ones your friends recommend.',
    createAccount: 'Create Account',
    registrationFailed: 'Registration failed',
    passwordHint: (min: number) => `At least ${min} characters`,
    passwordTooShort: (min: number) => `Your password needs at least ${min} characters.`,
    // "By creating an account you agree to the [Terms of Use] and the [Privacy Policy]."
    agreeBefore: 'By creating an account you agree to the ',
    agreeMiddle: ' and the ',
    agreeAfter: '.',
    haveAccount: 'Already have an account?',
    logInLink: 'Log in',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },

  map: {
    addPlace: 'Add a place',
    showMyLocation: 'Show my location',
    places: 'Places',
    aroundYou: 'Around you',
    inThisArea: 'In this area',
    noPlacesHere: 'No saved places here yet',
    areaSummary: (total: number, fromOthers: number) =>
      `${count(total, 'place')}${fromOthers ? ` · ${fromOthers} from people you follow` : ''}`,
    legendLabel: 'Green markers are yours, lavender are from people you follow',
    yours: 'Yours',
    emptyArea:
      'Move the map to explore, or touch and hold anywhere to save a place there. Places from people you follow show up here too.',
    droppedPin: 'Dropped pin',
    removePin: 'Remove pin',
    savePlaceHere: 'Save a place here',
    filterAll: 'All',
    allPlaces: 'All places',
    yourPlaces: 'Your places',
    followingPlaces: 'From people you follow',
    categories: 'Categories',
    // Sheet title when filters are on: "Your cafés", "Places from people you follow", "Parks"
    filterTitle: (owner: 'all' | 'mine' | 'friends', what: string) =>
      owner === 'mine' ? `Your ${what}` : owner === 'friends' ? `${capitalize(what)} from people you follow` : capitalize(what),
    yourPlace: 'Your place',
    savedByPeople: (n: number) => `Saved by ${n} people you follow`,
    clusterLabel: (total: number, mine: number, others: number) =>
      `${total} places here: ${mine} yours, ${others} from people you follow. Zoom in`,
  },

  search: {
    pillLabel: 'Search places',
    pillText: 'Search saved places',
    placeholder: 'Places, dishes, addresses',
    label: 'Search',
    hint: 'Search everything you and the people you follow saved: names, addresses, even a favorite dish.',
    savedPlaces: 'Saved places',
    noMatch: (query: string) => `No saved places match “${query}”.`,
    onTheMap: 'On the map',
    goTo: (query: string) => `Go to “${query}”`,
    findOnMap: 'Find this address or area on the map',
    addressNotFound: 'No address found. Try adding the city.',
  },

  location: {
    seeAround: 'See what’s around you',
    offTitle: 'Location is off',
    offCard: 'You can still explore by moving the map or searching. Turn location on in Settings to see what’s near you.',
    askCard:
      'Haritaly uses your location only while you use the app, to center the map and sort places by distance. Your followers never see it.',
    explainerLead: 'Haritaly can use your location while the app is open.',
    explainerCenter: 'Centers the map on you and shows how far places are.',
    explainerWhileUsing: 'Only while you use Haritaly, never in the background.',
    explainerNeverShown: 'Never shown to your followers. They only see the places you choose to share.',
    explainerNote: 'iOS asks next. You can change your answer any time in Settings.',
    turnedOffTitle: 'Location is turned off',
    turnedOffMessage:
      'To see places around you, allow Haritaly to use your location while you use the app. You can change this in Settings.',
  },

  placeSheet: {
    entryOf: (name: string | null) => (name ? `${name}’s entry` : 'This entry'),
    reportPlaceOrNote: 'Report Place or Note',
    savedThis: (names: string[]) => `${joinNames(names)} saved this`,
    reportOrBlockLabel: (name: string | null) => `Report or block, ${name ?? 'this entry'}`,
    placePhoto: 'Place photo',
    seeAllDetails: 'See all details',
    reportInside: 'Report or block inside',
  },

  placeRow: {
    yours: 'Yours',
    savedByPeople: (n: number) => `saved by ${n} people`,
  },

  recommendation: {
    yourPick: 'Your pick',
    opensProfile: 'Opens their profile',
    saved: (date: string) => `Saved ${date}`,
    recommended: (date: string) => `Recommended ${date}`,
  },

  placeActions: {
    directions: 'Directions',
    directionsLabel: (distance: string | null) => (distance ? `Directions, ${distance} away` : 'Directions'),
    opensMaps: 'Opens Apple Maps',
  },

  gallery: {
    photoLabel: (index: number, total: number) => `Photo ${index} of ${total}. Opens full screen`,
    counter: (index: number, total: number) => `${index} of ${total}`,
    close: 'Close photo',
  },

  placeDetails: {
    loadError: 'Could not load this place',
    deleteTitle: (name: string) => `Delete ${name}?`,
    deleteMessage: 'The place and its photos are removed for you and your followers. This cannot be undone.',
    deleteError: 'Could not delete',
    editPlace: 'Edit place',
    deletePlace: 'Delete place',
    unavailableTitle: 'This place isn’t available',
    unavailableMessage: 'It may have been deleted or made private.',
    ownerMenu: 'Edit or delete',
    othersMenu: 'Report or block',
    mapLabel: (name: string) => `Map of ${name}. Opens in Maps`,
    onlyYou: 'Only you',
    location: 'Location',
    pinnedOnMap: 'Pinned on the map',
    openInMaps: 'Open in Maps',
    reportOrBlock: (name: string | null) =>
      `Report this place or block ${name ?? 'the person who saved it'}`,
  },

  visits: {
    prompt: 'Been back?',
    mine: (times: number) => `You’ve been here ${times} times`,
    theirs: (times: number) => `Been here ${times} times`,
    last: (day: string) => `Last time: ${day}`,
    today: 'today',
    yesterday: 'yesterday',
    wentAgain: 'I Went Again',
    wentToday: 'Went Today',
    undoTitle: 'Take back today’s visit?',
    undo: 'Take Back',
    saveError: 'Couldn’t save the visit',
  },

  addPlace: {
    openError: 'Could not open this place',
    discardChanges: 'Discard your changes?',
    discardPlace: 'Discard this place?',
    keepEditing: 'Keep editing',
    discard: 'Discard',
    cameraOffTitle: 'Camera access is off',
    cameraOffMessage: 'Allow camera access in Settings to take photos of places.',
    photoLimitTitle: 'That’s the limit',
    photoLimitMessage: (max: number) => `You can add up to ${max} photos at a time.`,
    addPhotos: 'Add photos',
    takePhoto: 'Take Photo',
    chooseFromLibrary: 'Choose from Library',
    nameRequired: 'Give the place a name',
    whereIsIt: 'Where is it?',
    chooseLocationFirst: 'Choose the location of this place first.',
    chooseOnMap: 'Choose on Map',
    useMyLocation: 'Use My Location',
    saveError: 'Could not save',
    savedTitle: 'Place saved',
    photosFailed: (reason: string) =>
      `Some photos could not be uploaded (${reason}). You can add them again by editing the place.`,
    unknownError: 'unknown error',
    sectionLocation: 'Location',
    changeLocation: 'Change location',
    adjust: 'Adjust',
    addressOptional: 'Address (optional)',
    findingYou: 'Finding where you are…',
    whereHint: 'Search for an address or move a pin on the map. You can also use where you are now.',
    sectionAbout: 'About',
    namePlaceholder: 'Name of the place',
    nameLabel: 'Name',
    sectionOrder: 'What to order',
    favoriteDish: 'Favorite dish',
    favoriteDrink: 'Favorite drink',
    sectionNotes: 'Notes',
    notesPlaceholder: 'What should a friend know before going?',
    sectionPhotos: 'Photos',
    removePhoto: (n: number) => `Remove photo ${n}`,
    addPhotoShort: 'Add',
    sectionVisibility: 'Who can see it',
    visibilityLabel: 'Who can see this place',
    privateNote: 'Only you can see this place. It stays off your followers’ maps, searches and favorites.',
    followersNote: 'Your followers can see this place with your notes and photos. Your own location is never shared.',
    privacySettings: 'Privacy settings',
    saveChanges: 'Save changes',
    savePlace: 'Save place',
  },

  pickLocation: {
    searchPlaceholder: 'Search for an address',
    notFound: (query: string) => `No address found for “${query}”. Try adding the city.`,
    goToMyLocation: 'Go to my location',
    placeItHere: 'Place it here',
    findingAddress: 'Finding the address…',
    useThisLocation: 'Use This Location',
  },

  favorites: {
    title: 'Favorites',
    subtitle: (n: number) => `${count(n, 'place')} you love`,
    loadError: 'Couldn’t load favorites',
    emptyTitle: 'Nothing here yet',
    emptyMessage: 'Tap the heart on any place, yours or someone else’s, to keep it close.',
    exploreMap: 'Explore the map',
  },

  feed: {
    title: 'Feed',
    subtitle: 'The newest places from people you follow',
    savedPlaces: (n: number) => `saved ${count(n, 'place')}`,
    showMore: (n: number) => `Show ${count(n, 'more place', 'more places')}`,
    beenTimes: (times: number) => `been ${times} times`,
    photoCount: (n: number) => count(n, 'photo'),
    loadError: 'Couldn’t load your feed',
    loadMoreError: 'Couldn’t load more places',
    noFollowingTitle: 'Your feed fills up as you follow people',
    noFollowingMessage: 'Follow the people you know. Every place they share shows up here first.',
    findPeople: 'Find people',
    emptyTitle: 'No places yet',
    emptyMessage: 'When people you follow save a place, you’ll see it here first.',
  },

  people: {
    title: 'People',
    subtitle: (followers: number, following: number) => `${count(followers, 'follower')} · ${following} following`,
    loadError: 'Couldn’t load people',
    followError: 'Couldn’t follow',
    approveError: 'Couldn’t approve the request',
    declineError: 'Couldn’t decline the request',
    declineTitle: (name: string) => `Decline ${possessive(name)} request?`,
    decline: 'Decline',
    declineAndBlock: 'Decline and Block',
    searchPlaceholder: 'Find people by name or username',
    results: 'People',
    noResults: (query: string) => `No one found for “${query}”. Try their username or full email address.`,
    requests: 'Follow requests',
    wantsToFollow: 'Wants to follow you',
    approve: 'Approve',
    following: 'Following',
    followers: 'Followers',
    listLabel: 'People you follow or your followers',
    opensProfile: 'Opens their profile',
    footnote: 'You see the places shared by the people you follow, and your followers see the ones you share.',
    noFollowingTitle: 'You don’t follow anyone yet',
    noFollowingMessage: 'Search for people you know. Once you follow them, the places they love appear on your map.',
    noFollowersTitle: 'No followers yet',
    noFollowersMessage: 'Followers see the places you share. Unless your account is public, you approve each one.',
    requested: 'Requested',
    follow: 'Follow',
    followBack: 'Follow Back',
  },

  person: {
    follow: 'Follow',
    requested: 'Requested',
    following: 'Following',
    followsYou: 'Follows you',
    wantsToFollow: (name: string) => `${name} wants to follow you`,
    followError: 'Couldn’t follow',
    unfollowTitle: (name: string) => `Unfollow ${name}?`,
    unfollowMessage: 'You will no longer see the places they share.',
    unfollow: 'Unfollow',
    takeBackTitle: 'Take back your request?',
    takeBack: 'Take Back',
    removeFollower: 'Remove Follower',
    removeFollowerTitle: (name: string) => `Remove ${name} from your followers?`,
    removeFollowerMessage: 'They will no longer see the places you share. They aren’t told.',
    remove: 'Remove',
    actionError: 'Couldn’t update this',
    lockedTitle: 'Follow to see their places',
    lockedMessage: (name: string) => `Once you follow ${name}, the places they share show up here and on your map.`,
    requestedTitle: 'Request sent',
    requestedMessage: (name: string) => `You’ll see ${possessive(name)} places once they approve your request.`,
    unavailableTitle: 'Profile unavailable',
    missingMessage: 'This person can’t be found.',
    menuLabel: 'More options',
    stats: (places: number, followers: number, following: number) =>
      `${count(places, 'place')}, ${count(followers, 'follower')}, ${following} following`,
    // The words after each number in the profile's stats
    statWords: (places: number, followers: number): string[] => [
      places === 1 ? 'place' : 'places',
      followers === 1 ? 'follower' : 'followers',
      'following',
    ],
    theirPlaces: 'Their places',
    emptyTitle: 'No places yet',
    emptyMessage: (name: string | null) =>
      `When ${name ? `${name} saves` : 'they save'} a place, it shows up here and on your map.`,
  },

  cityMaps: {
    yours: 'Your maps',
    theirs: (name: string) => `${possessive(name)} maps`,
    yourMapTitle: (city: string) => `Your ${city} map`,
    mapTitle: (name: string, city: string) => `${possessive(name)} ${city} map`,
    cardLabel: (city: string, n: number) => `${city} map, ${count(n, 'place')}`,
    emptyTitle: 'Nothing here anymore',
    emptyMessage: 'The places in this city were deleted or made private.',
    loadError: 'Couldn’t open this map',
    share: 'Share Map',
    shareTitle: (city: string) => `Share your ${city} map?`,
    shareMessage:
      'Anyone with the link can open it, even without the app. They see your name, your bio and the places you saved in this city, with their notes and photos. Private places stay hidden. You can stop sharing anytime.',
    createLink: 'Create Link',
    sharedTitle: (city: string) => `Your ${city} map is shared`,
    sharedMessage: 'Anyone with the link can open it. Places you add in this city later show up there too, unless they’re private.',
    shareLink: 'Share Link',
    stopSharing: 'Stop Sharing',
    stopTitle: 'Stop sharing this map?',
    stopMessage: 'The link will stop working. If you share the map again, it gets a new link.',
    shareText: (city: string) => `My ${city} map on Haritaly`,
    shareError: 'Couldn’t share this map',
    stopError: 'Couldn’t stop sharing this map',
    sharedLabel: 'Shared by link',
  },

  profile: {
    title: 'Profile',
    logOutTitle: 'Log out of Haritaly?',
    logOut: 'Log Out',
    addBio: 'Add a short bio so people know it’s you',
    statPlaces: 'Places',
    statFollowers: 'Followers',
    statFollowing: 'Following',
    statFavorites: 'Favorites',
    statLabel: (value: number | null, label: string) => `${value ?? 'Unknown number of'} ${label}`,
    editProfile: 'Edit Profile',
    privacySafety: 'Privacy & safety',
    privacyVisibility: 'Privacy & visibility',
    privacySubtitle: (location: 'on' | 'off' | 'notSet') =>
      `Location ${location === 'on' ? 'on' : location === 'off' ? 'off' : 'not set'} · who sees your places`,
    helpLegal: 'Help & legal',
    helpSupport: 'Help & Support',
    deleteNote: 'Deleting your account removes your places, photos, favorites and follows for good.',
  },

  // The year in review, offered on the profile through December and January
  recap: {
    title: (year: number) => `Your ${year}`,
    card: (year: number) => `Your ${year} on Haritaly`,
    cardSubtitle: (places: number, cities: number) =>
      cities > 1 ? `${count(places, 'place')} in ${count(cities, 'city', 'cities')}` : count(places, 'place'),
    when: (year: number, currentYear: number) =>
      year === currentYear ? 'This year' : year === currentYear - 1 ? 'Last year' : `In ${year}`,
    // Numbers between ** are set in semibold
    saved: (when: string, places: number, cities: number, onlyCity: string | null) =>
      cities > 1
        ? `${when} you saved **${places}**${NBSP}places in **${cities}**${NBSP}cities.`
        : onlyCity
          ? `${when} you saved **${places}**${NBSP}${places === 1 ? 'place, in' : 'places, all in'} ${onlyCity}.`
          : `${when} you saved **${places}**${NBSP}${places === 1 ? 'place' : 'places'}.`,
    savedNothing: (when: string) => `${when} you didn’t save a new place.`,
    busiest: (month: string, places: number) =>
      `Your busiest month was ${month}: **${places}** ${places === 1 ? 'place' : 'places'}.`,
    months: [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ],
    monthInitials: ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'],
    perDot: (places: number) => `Each dot is ${places} places`,
    monthsLabel: (parts: string[]) => `Places by month: ${parts.join(', ')}`,
    cities: 'Your cities',
    categories: 'What you saved',
    places: 'Places of the year',
    mostVisited: (n: number) => `You went back ${times(n)}, more than anywhere else`,
    firstPlace: (day: string) => `Your first place of the year, ${day}`,
    overTheYear: 'Over the year',
    photos: (n: number) => `You added ${count(n, 'photo')}`,
    visits: (n: number) => `You went back to your places ${times(n)}`,
    favorites: (n: number) => `You added ${count(n, 'place')} to your favorites`,
    favoritedByOthers: (n: number) => `Others added your places to their favorites ${times(n)}`,
    newFollowers: (n: number) => `${count(n, 'person', 'people')} started following you`,
    newFollowing: (n: number) => `You started following ${count(n, 'person', 'people')}`,
    share: 'Share Your Year',
    // Private places are never named here
    shareText: (year: number, places: number, cities: number, onlyCity: string | null, mostVisited: string | null) =>
      (cities > 1
        ? `In ${year} I saved ${count(places, 'place')} on Haritaly, in ${cities} cities.`
        : onlyCity
          ? `In ${year} I saved ${count(places, 'place')} on Haritaly, ${places === 1 ? 'in' : 'all in'} ${onlyCity}.`
          : `In ${year} I saved ${count(places, 'place')} on Haritaly.`) +
      (mostVisited ? ` The place I went back to most: ${mostVisited}.` : ''),
    emptyTitle: 'Nothing saved this year yet',
    emptyMessage: 'Save a place you love, and your year starts adding up here.',
    addPlace: 'Add a Place',
    loadError: 'Couldn’t load your year',
  },

  editProfile: {
    saveError: 'Couldn’t save your profile',
    photoTitle: 'Profile photo',
    addPhoto: 'Add photo',
    changePhoto: 'Change photo',
    removePhoto: 'Remove Photo',
    photoA11y: (hasPhoto: boolean): string => (hasPhoto ? 'Change profile photo' : 'Add a profile photo'),
    photoError: 'Couldn’t use this photo',
    cameraOffMessage: 'Allow camera access in Settings to take a profile photo.',
    bio: 'Bio',
    bioPlaceholder: 'A line about you',
    emailFixed: 'Your email can’t be changed. Only you see it.',
    username: 'Username',
    usernameHint: 'People find you by it. Your email stays private.',
    usernameRules: '3–20 letters, numbers, dots or underscores',
  },

  blocked: {
    intro:
      'Blocked people can’t see your places, follow you or find you in search. They aren’t told that you blocked them.',
    unblockTitle: (name: string) => `Unblock ${name}?`,
    unblockMessage:
      'They will be able to find you and ask to follow you again. Earlier follows don’t come back.',
    unblock: 'Unblock',
    unblockError: 'Couldn’t unblock',
    loadError: 'Couldn’t load this list',
    emptyTitle: 'No one is blocked',
    emptyMessage: 'If someone bothers you, open their profile or one of their places and choose Block.',
    blockedOn: (date: string | null) => (date ? `Blocked ${date}` : 'Blocked'),
  },

  privacy: {
    lead: 'What Haritaly shares, and with whom. Nothing here is shared with advertisers, and Haritaly does not track you across other apps.',
    yourLocation: 'Your location',
    locationAccess: 'Location access',
    whileUsing: 'While using the app',
    off: 'Off',
    notAsked: 'Not asked yet',
    usedWhileOpen: 'Used only while the app is open: to center the map, show distances and save a place where you are.',
    exactPosition:
      'Your exact position stays on this phone. To load places from people you follow, Haritaly sends only the area you’re looking at, rounded to about 1 km, and doesn’t store it. Your followers see only the places you share.',
    neverBackground: 'Never used in the background.',
    yourPlaces: 'Your places',
    newPlacesVisibleTo: 'New places are visible to',
    whoSeesNewPlaces: 'Who sees new places',
    followersSee: 'Your followers see a shared place with your notes and photos.',
    privateStaysOff: 'A private place stays off your followers’ maps, searches and favorites.',
    sharedMapsSee: 'If you share a city map as a link, anyone with the link sees that city’s places, except the private ones.',
    changePerPlace: 'You can change this for each place when you save it.',
    privateCount: (privateCount: number, total: number) =>
      total === 0
        ? ''
        : privateCount === 0
          ? `None of your ${count(total, 'place')} are private right now.`
          : `${privateCount} of your ${count(total, 'place')} ${privateCount === 1 ? 'is' : 'are'} private.`,
    people: 'People',
    publicAccount: 'Public account',
    publicOn: 'Anyone can follow you and see the places you share',
    publicOff: 'You approve each new follower',
    publicConfirmTitle: 'Make your account public?',
    publicConfirmMessage:
      'Anyone will be able to follow you without asking and see the places you share. People waiting for your approval are let in too.',
    makePublic: 'Make Public',
    publicError: 'Couldn’t change your account',
    blockedSubtitle: 'They can’t see your places, find you or follow you',
    aiTitle: 'AI summaries',
    aiSubtitle: 'Lets OpenAI read saved notes and favorites to summarize a place. No names or emails.',
    peopleNote: 'Only your followers see the places you share. Report a place or a note from its ••• menu.',
    policies: 'Policies',
    yourAccount: 'Your account',
    deleteNote: 'Deletes your account and everything in it: places, photos, favorites and follows.',
  },

  deleteAccount: {
    title: 'Delete your account?',
    message:
      'This permanently deletes your account and everything in it: your places, photos, favorites and follows. It can’t be undone.',
    passwordPlaceholder: 'Enter your password to confirm',
    error: 'Could not delete your account',
  },

  ai: {
    title: 'What friends say',
    intro: 'A short summary of the notes and favorites you and the people you follow saved here, written by OpenAI.',
    summarize: 'Summarize with AI',
    error: 'Could not create a summary',
    notEnough: 'Not enough notes yet. Add yours, or wait for people you follow to save this place.',
    mustTry: (items: string) => `Must try: ${items}`,
    footnote: (n: number) => `AI summary of ${count(n, 'saved entry', 'saved entries')}`,
    consentTitle: 'Share with OpenAI?',
    consentMessage:
      'To write this summary, Haritaly sends the notes and favorite food and drinks that you and the people you follow saved for this place to OpenAI. Names, email addresses and photos are not sent.',
    allow: 'Allow',
  },

  safety: {
    blockTitle: (name: string) => `Block ${name}?`,
    blockMessage:
      "Neither of you will follow the other anymore, see each other's places or find each other in search. You can unblock them later in Profile.",
    block: 'Block',
    blockError: 'Could not block this user',
    reportPlace: 'Report this place',
    reportQuestion: 'Why are you reporting it?',
    reasonInappropriate: 'Offensive or inappropriate',
    reasonSpam: 'Spam or misleading',
    reasonOther: 'Something else',
    reportThanksTitle: 'Thanks for reporting',
    reportThanksMessage: 'We review reports within 24 hours and remove content that breaks our rules.',
    reportError: 'Could not send the report',
  },

  web: {
    // The website pages have an English and a Turkish section; English comes first
    section: '',
  },
};

export type Strings = typeof en;

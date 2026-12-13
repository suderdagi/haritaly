import type { Strings } from './en';
import { accusative, capitalizeTr, genitive, locative, pluralPossessive } from './turkish';

/** "Ayşe", "Ayşe ve Mert", "Ayşe, Mert ve 2 kişi daha" */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} ve ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]} ve ${names[2]}`;
  return `${names[0]}, ${names[1]} ve ${names.length - 2} kişi daha`;
}

/**
 * Turkish texts, written with "sen" like the App Store page. Turkish keeps nouns singular after a
 * number ("3 yer"), so counts need no plural forms.
 */
export const tr: Strings = {
  format: {
    dateLocale: 'tr-TR',
    decimalSeparator: ',',
    thousandsSeparator: '.',
    joinNames,
    pickOf: (name) => `${genitive(name)} önerisi`,
    places: (n) => `${n} yer`,
  },

  common: {
    cancel: 'Vazgeç',
    save: 'Kaydet',
    delete: 'Sil',
    share: 'Paylaş',
    close: 'Kapat',
    continue: 'Devam et',
    notNow: 'Şimdi değil',
    openSettings: 'Ayarları aç',
    goBack: 'Geri dön',
    tryAgain: 'Tekrar dene',
    pleaseTryAgain: 'Lütfen tekrar dene.',
    checkConnection: 'İnternet bağlantını kontrol edip tekrar dene.',
    pullToRetry: 'İnternet bağlantını kontrol et, tekrar denemek için ekranı aşağı çek.',
    error: 'Hata',
    you: 'Sen',
    someone: 'Biri',
    following: 'Takip ettiklerin',
    followers: 'Takipçiler',
    onlyMe: 'Sadece ben',
    email: 'E-posta',
    password: 'Şifre',
    firstName: 'Ad',
    lastName: 'Soyad',
    blockedPeople: 'Engellenen kişiler',
    privacyPolicy: 'Gizlilik Politikası',
    termsOfUse: 'Kullanım Koşulları',
    deleteAccount: 'Hesabı sil',
    accountDeleted: 'Hesabın silindi',
    accountDeletedMessage: 'Hesabın ve içindeki her şey silindi.',
    onlyYouCanSee: 'Bu yeri sadece sen görebilirsin',
    addToFavorites: 'Favorilere ekle',
    removeFromFavorites: 'Favorilerden çıkar',
    couldNotUpdateFavorites: 'Favoriler güncellenemedi',
    couldNotOpenPage: 'Sayfa açılamadı',
    away: (distance) => `${distance} uzakta`,
    block: (name) => `${accusative(name)} engelle`,
  },

  errors: {
    generic: 'Bir şeyler ters gitti',
    offline: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.',
  },

  categories: {
    place: 'Yer',
    allPlural: 'yerler',
    labels: {
      Restaurant: 'Restoran',
      Cafe: 'Kafe',
      Bar: 'Bar',
      Park: 'Park',
      Museum: 'Müze',
      Shop: 'Mağaza',
      Hotel: 'Otel',
      Attraction: 'Gezilecek yer',
      Other: 'Diğer',
    },
    plurals: {
      Restaurant: 'restoranlar',
      Cafe: 'kafeler',
      Bar: 'barlar',
      Park: 'parklar',
      Museum: 'müzeler',
      Shop: 'mağazalar',
      Hotel: 'oteller',
      Attraction: 'gezilecek yerler',
      Other: 'yerler',
    },
  },

  time: {
    justNow: 'Az önce',
    minutesAgo: (n) => `${n} dakika önce`,
    hoursAgo: (n) => `${n} saat önce`,
    yesterday: 'Dün',
    daysAgo: (n) => `${n} gün önce`,
  },

  tabs: {
    map: 'Harita',
    feed: 'Akış',
    people: 'Kişiler',
    favorites: 'Favoriler',
    profile: 'Profil',
  },

  screens: {
    newPlace: 'Yeni yer',
    editPlace: 'Yeri düzenle',
    editProfile: 'Profili düzenle',
    blockedPeople: 'Engellenen kişiler',
    privacy: 'Gizlilik',
  },

  auth: {
    welcomeBack: 'Tekrar hoş geldin',
    loginSubtitle: 'Arkadaşlarının sevdiği yerler, sakin tek bir haritada.',
    logIn: 'Giriş yap',
    loginFailed: 'Giriş yapılamadı',
    newToHaritaly: 'Hesabın yok mu?',
    createAnAccount: 'Hesap oluştur',
    createYourAccount: 'Hesabını oluştur',
    registerSubtitle: 'Sevdiğin yerleri kaydet, arkadaşlarının önerdiği yerleri gör.',
    createAccount: 'Hesap oluştur',
    registrationFailed: 'Kayıt olunamadı',
    passwordHint: (min) => `En az ${min} karakter`,
    passwordTooShort: (min) => `Şifren en az ${min} karakter olmalı.`,
    // "Hesap oluşturarak [Kullanım Koşulları]’nı ve [Gizlilik Politikası]’nı kabul etmiş olursun."
    agreeBefore: 'Hesap oluşturarak ',
    agreeMiddle: '’nı ve ',
    agreeAfter: '’nı kabul etmiş olursun.',
    haveAccount: 'Zaten hesabın var mı?',
    logInLink: 'Giriş yap',
    showPassword: 'Şifreyi göster',
    hidePassword: 'Şifreyi gizle',
  },

  map: {
    addPlace: 'Yer ekle',
    showMyLocation: 'Konumumu göster',
    places: 'Yerler',
    aroundYou: 'Çevrende',
    inThisArea: 'Bu bölgede',
    noPlacesHere: 'Burada henüz kayıtlı yer yok',
    areaSummary: (total, fromOthers) =>
      `${total} yer${fromOthers ? ` · ${fromOthers} tanesi takip ettiklerinden` : ''}`,
    legendLabel: 'Yeşil işaretler senin, lila olanlar takip ettiklerinin',
    yours: 'Seninkiler',
    emptyArea:
      'Keşfetmek için haritayı kaydır ya da bir noktaya basılı tutup orayı kaydet. Takip ettiklerinin kaydettiği yerler de burada görünür.',
    droppedPin: 'İşaretlenen nokta',
    removePin: 'İşareti kaldır',
    savePlaceHere: 'Buraya yer kaydet',
    filterAll: 'Tümü',
    allPlaces: 'Tüm yerler',
    yourPlaces: 'Senin yerlerin',
    followingPlaces: 'Takip ettiklerinin yerleri',
    categories: 'Kategoriler',
    // "Kafelerin", "Takip ettiklerinin yerleri", "Parklar"
    filterTitle: (owner, what) =>
      owner === 'mine'
        ? capitalizeTr(pluralPossessive(what, 'you'))
        : owner === 'friends'
          ? `Takip ettiklerinin ${pluralPossessive(what, 'they')}`
          : capitalizeTr(what),
    yourPlace: 'Senin yerin',
    savedByPeople: (n) => `Takip ettiğin ${n} kişi kaydetti`,
    clusterLabel: (total, mine, others) =>
      `Burada ${total} yer var: ${mine} tanesi senin, ${others} tanesi takip ettiklerinin. Yakınlaştır`,
  },

  search: {
    pillLabel: 'Yer ara',
    pillText: 'Kayıtlı yerlerde ara',
    placeholder: 'Yer, yemek, adres',
    label: 'Ara',
    hint: 'Senin ve takip ettiklerinin kaydettiği her şeyde ara: isimler, adresler, hatta favori bir yemek.',
    savedPlaces: 'Kayıtlı yerler',
    noMatch: (query) => `“${query}” ile eşleşen kayıtlı yer yok.`,
    onTheMap: 'Haritada',
    goTo: (query) => `“${query}” konumuna git`,
    findOnMap: 'Bu adresi ya da bölgeyi haritada bul',
    addressNotFound: 'Adres bulunamadı. Şehir adını eklemeyi dene.',
  },

  location: {
    seeAround: 'Çevrende neler olduğunu gör',
    offTitle: 'Konum kapalı',
    offCard:
      'Haritayı kaydırarak ya da arama yaparak keşfetmeye devam edebilirsin. Yakınındaki yerleri görmek için Ayarlar’dan konumu aç.',
    askCard:
      'Haritaly konumunu yalnızca uygulamayı kullanırken; haritayı sana göre ortalamak ve yerleri uzaklığa göre sıralamak için kullanır. Takipçilerin konumunu hiçbir zaman görmez.',
    explainerLead: 'Haritaly, uygulama açıkken konumunu kullanabilir.',
    explainerCenter: 'Haritayı sana göre ortalar ve yerlerin ne kadar uzakta olduğunu gösterir.',
    explainerWhileUsing: 'Yalnızca uygulamayı kullanırken, hiçbir zaman arka planda değil.',
    explainerNeverShown: 'Takipçilerine hiçbir zaman gösterilmez. Onlar yalnızca paylaşmayı seçtiğin yerleri görür.',
    explainerNote: 'Ardından iOS soracak. Cevabını istediğin zaman Ayarlar’dan değiştirebilirsin.',
    turnedOffTitle: 'Konum kapalı',
    turnedOffMessage:
      'Çevrendeki yerleri görmek için uygulamayı kullanırken konumuna erişim izni ver. Bunu Ayarlar’dan değiştirebilirsin.',
  },

  placeSheet: {
    entryOf: (name) => (name ? `${genitive(name)} kaydı` : 'Bu kayıt'),
    reportPlaceOrNote: 'Yeri veya notu şikâyet et',
    savedThis: (names) => `Kaydedenler: ${joinNames(names)}`,
    reportOrBlockLabel: (name) => `Şikâyet et veya engelle, ${name ?? 'bu kayıt'}`,
    placePhoto: 'Yer fotoğrafı',
    seeAllDetails: 'Tüm ayrıntıları gör',
    reportInside: 'Şikâyet etme ve engelleme ayrıntılarda',
  },

  placeRow: {
    yours: 'Senin yerin',
    savedByPeople: (n) => `${n} kişi kaydetti`,
  },

  recommendation: {
    yourPick: 'Senin önerin',
    opensProfile: 'Profilini açar',
    saved: (date) => `Kaydedildi: ${date}`,
    recommended: (date) => `Önerildi: ${date}`,
  },

  placeActions: {
    directions: 'Yol tarifi',
    directionsLabel: (distance) => (distance ? `Yol tarifi, ${distance} uzakta` : 'Yol tarifi'),
    opensMaps: 'Harita uygulamasını açar',
  },

  gallery: {
    photoLabel: (index, total) => `Fotoğraf ${index} / ${total}. Tam ekranda açılır`,
    counter: (index, total) => `${index} / ${total}`,
    close: 'Fotoğrafı kapat',
  },

  placeDetails: {
    loadError: 'Bu yer yüklenemedi',
    deleteTitle: (name) => `${name} silinsin mi?`,
    deleteMessage: 'Yer ve fotoğrafları hem senin hem de takipçilerinin haritasından kaldırılır. Bu işlem geri alınamaz.',
    deleteError: 'Silinemedi',
    editPlace: 'Yeri düzenle',
    deletePlace: 'Yeri sil',
    unavailableTitle: 'Bu yere ulaşılamıyor',
    unavailableMessage: 'Silinmiş ya da gizli yapılmış olabilir.',
    ownerMenu: 'Düzenle veya sil',
    othersMenu: 'Şikâyet et veya engelle',
    mapLabel: (name) => `${name} haritası. Harita uygulamasında açılır`,
    onlyYou: 'Sadece sen',
    location: 'Konum',
    pinnedOnMap: 'Haritada işaretli',
    openInMaps: 'Harita uygulamasında aç',
    reportOrBlock: (name) =>
      name ? `Bu yeri şikâyet et ya da ${accusative(name)} engelle` : 'Bu yeri şikâyet et ya da kaydeden kişiyi engelle',
  },

  visits: {
    prompt: 'Tekrar gittin mi?',
    mine: (times) => `Buraya ${times} kez gittin`,
    theirs: (times) => `Buraya ${times} kez gitti`,
    last: (day) => `Son gidiş: ${day}`,
    today: 'bugün',
    yesterday: 'dün',
    wentAgain: 'Yine gittim',
    wentToday: 'Bugün gittin',
    undoTitle: 'Bugünkü gidiş geri alınsın mı?',
    undo: 'Geri al',
    saveError: 'Gidiş kaydedilemedi',
  },

  addPlace: {
    openError: 'Bu yer açılamadı',
    discardChanges: 'Değişiklikleri kaydetmeden çıkılsın mı?',
    discardPlace: 'Bu yeri kaydetmeden çıkılsın mı?',
    keepEditing: 'Düzenlemeye devam et',
    discard: 'Kaydetmeden çık',
    cameraOffTitle: 'Kamera erişimi kapalı',
    cameraOffMessage: 'Yerlerin fotoğrafını çekebilmek için Ayarlar’dan kamera erişimine izin ver.',
    photoLimitTitle: 'Sınıra ulaştın',
    photoLimitMessage: (max) => `Tek seferde en fazla ${max} fotoğraf ekleyebilirsin.`,
    addPhotos: 'Fotoğraf ekle',
    takePhoto: 'Fotoğraf çek',
    chooseFromLibrary: 'Arşivden seç',
    nameRequired: 'Bu yere bir ad ver',
    whereIsIt: 'Burası nerede?',
    chooseLocationFirst: 'Önce bu yerin konumunu seç.',
    chooseOnMap: 'Haritada seç',
    useMyLocation: 'Konumumu kullan',
    saveError: 'Kaydedilemedi',
    savedTitle: 'Yer kaydedildi',
    photosFailed: (reason) =>
      `Bazı fotoğraflar yüklenemedi (${reason}). Yeri düzenleyerek onları tekrar ekleyebilirsin.`,
    unknownError: 'bilinmeyen hata',
    sectionLocation: 'Konum',
    changeLocation: 'Konumu değiştir',
    adjust: 'Ayarla',
    addressOptional: 'Adres (isteğe bağlı)',
    findingYou: 'Konumun bulunuyor…',
    whereHint: 'Bir adres ara ya da haritada iğneyi kaydır. Şu an bulunduğun yeri de kullanabilirsin.',
    sectionAbout: 'Hakkında',
    namePlaceholder: 'Yerin adı',
    nameLabel: 'Ad',
    sectionOrder: 'Ne yenir, ne içilir',
    favoriteDish: 'Favori yemek',
    favoriteDrink: 'Favori içecek',
    sectionNotes: 'Notlar',
    notesPlaceholder: 'Gitmeden önce bir arkadaşın neyi bilmeli?',
    sectionPhotos: 'Fotoğraflar',
    removePhoto: (n) => `${n}. fotoğrafı kaldır`,
    addPhotoShort: 'Ekle',
    sectionVisibility: 'Kimler görebilir',
    visibilityLabel: 'Bu yeri kimler görebilir',
    privateNote: 'Bu yeri sadece sen görebilirsin. Takipçilerinin haritalarında, aramalarında ve favorilerinde görünmez.',
    followersNote: 'Takipçilerin bu yeri notların ve fotoğraflarınla birlikte görebilir. Kendi konumun hiçbir zaman paylaşılmaz.',
    privacySettings: 'Gizlilik ayarları',
    saveChanges: 'Değişiklikleri kaydet',
    savePlace: 'Yeri kaydet',
  },

  pickLocation: {
    searchPlaceholder: 'Adres ara',
    notFound: (query) => `“${query}” için adres bulunamadı. Şehir adını eklemeyi dene.`,
    goToMyLocation: 'Konumuma git',
    placeItHere: 'Buraya yerleştir',
    findingAddress: 'Adres bulunuyor…',
    useThisLocation: 'Bu konumu kullan',
  },

  favorites: {
    title: 'Favoriler',
    subtitle: (n) => `Sevdiğin ${n} yer`,
    loadError: 'Favoriler yüklenemedi',
    emptyTitle: 'Burada henüz bir şey yok',
    emptyMessage: 'İster senin ister takip ettiğin birinin olsun, bir yeri el altında tutmak için kalbe dokun.',
    exploreMap: 'Haritayı keşfet',
  },

  feed: {
    title: 'Akış',
    subtitle: 'Takip ettiklerinin en yeni yerleri',
    savedPlaces: (n) => `${n} yer kaydetti`,
    showMore: (n) => `${n} yer daha göster`,
    beenTimes: (times) => `${times} kez gitti`,
    photoCount: (n) => `${n} fotoğraf`,
    loadError: 'Akış yüklenemedi',
    loadMoreError: 'Daha fazla yer yüklenemedi',
    noFollowingTitle: 'Akış, takip ettiklerinle dolar',
    noFollowingMessage: 'Tanıdığın kişileri takip et. Paylaştıkları her yer önce burada görünür.',
    findPeople: 'Kişi bul',
    emptyTitle: 'Henüz yer yok',
    emptyMessage: 'Takip ettiklerin bir yer kaydettiğinde ilk burada görürsün.',
  },

  people: {
    title: 'Kişiler',
    subtitle: (followers, following) => `${followers} takipçi · ${following} takip`,
    loadError: 'Kişiler yüklenemedi',
    followError: 'Takip edilemedi',
    approveError: 'İstek onaylanamadı',
    declineError: 'İstek silinemedi',
    declineTitle: (name) => `${genitive(name)} isteği silinsin mi?`,
    decline: 'Sil',
    declineAndBlock: 'Sil ve engelle',
    searchPlaceholder: 'Ad veya kullanıcı adıyla kişi bul',
    results: 'Kişiler',
    noResults: (query) => `“${query}” için kimse bulunamadı. Kullanıcı adını ya da tam e-posta adresini dene.`,
    requests: 'Takip istekleri',
    wantsToFollow: 'Seni takip etmek istiyor',
    approve: 'Onayla',
    following: 'Takip ettiklerin',
    followers: 'Takipçilerin',
    listLabel: 'Takip ettiklerin ya da takipçilerin',
    opensProfile: 'Profilini açar',
    footnote: 'Takip ettiğin kişilerin paylaştığı yerleri görürsün; takipçilerin de senin paylaştıklarını görür.',
    noFollowingTitle: 'Henüz kimseyi takip etmiyorsun',
    noFollowingMessage: 'Tanıdığın kişileri ara. Takip ettiğinde sevdikleri yerler haritanda görünür.',
    noFollowersTitle: 'Henüz takipçin yok',
    noFollowersMessage: 'Takipçilerin paylaştığın yerleri görür. Hesabın herkese açık değilse her birini sen onaylarsın.',
    requested: 'İstek gönderildi',
    follow: 'Takip et',
    followBack: 'Sen de takip et',
  },

  person: {
    follow: 'Takip et',
    requested: 'İstek gönderildi',
    following: 'Takip ediliyor',
    followsYou: 'Seni takip ediyor',
    wantsToFollow: (name) => `${name} seni takip etmek istiyor`,
    followError: 'Takip edilemedi',
    unfollowTitle: (name) => `${accusative(name)} takip etmeyi bırakmak istiyor musun?`,
    unfollowMessage: 'Paylaştığı yerleri artık görmezsin.',
    unfollow: 'Takibi bırak',
    takeBackTitle: 'Takip isteğin geri alınsın mı?',
    takeBack: 'Geri al',
    removeFollower: 'Takipçilerden çıkar',
    removeFollowerTitle: (name) => `${name} takipçilerinden çıkarılsın mı?`,
    removeFollowerMessage: 'Artık paylaştığın yerleri görmez. Kendisine bildirilmez.',
    remove: 'Çıkar',
    actionError: 'Bu işlem yapılamadı',
    lockedTitle: 'Yerlerini görmek için takip et',
    lockedMessage: (name) => `${accusative(name)} takip ettiğinde paylaştığı yerler burada ve haritanda görünür.`,
    requestedTitle: 'İstek gönderildi',
    requestedMessage: (name) => `${name} isteğini onayladığında yerlerini görürsün.`,
    unavailableTitle: 'Profil görüntülenemiyor',
    missingMessage: 'Bu kişi bulunamadı.',
    menuLabel: 'Diğer seçenekler',
    stats: (places, followers, following) => `${places} yer, ${followers} takipçi, ${following} takip`,
    statWords: () => ['yer', 'takipçi', 'takip'],
    theirPlaces: 'Yerleri',
    emptyTitle: 'Henüz yer yok',
    emptyMessage: (name) => `${name ? `${name} bir yer kaydettiğinde` : 'Bir yer kaydettiğinde'} burada ve haritanda görünür.`,
  },

  cityMaps: {
    yours: 'Haritaların',
    theirs: (name) => `${genitive(name)} haritaları`,
    yourMapTitle: (city) => `${city} haritan`,
    mapTitle: (name, city) => `${genitive(name)} ${city} haritası`,
    cardLabel: (city, n) => `${city} haritası, ${n} yer`,
    emptyTitle: 'Burada artık yer yok',
    emptyMessage: 'Bu şehirdeki yerler silinmiş ya da gizlenmiş.',
    loadError: 'Harita açılamadı',
    share: 'Haritayı paylaş',
    shareTitle: (city) => `${city} haritan paylaşılsın mı?`,
    shareMessage:
      'Bağlantıyı alan herkes haritayı uygulama olmadan da açabilir. Adını, biyografini ve bu şehirde kaydettiğin yerleri notları ve fotoğraflarıyla görür. Gizli yerler görünmez. Paylaşmayı istediğin zaman durdurabilirsin.',
    createLink: 'Bağlantı oluştur',
    sharedTitle: (city) => `${city} haritan paylaşılıyor`,
    sharedMessage: 'Bağlantıyı alan herkes açabilir. Bu şehre sonradan eklediğin yerler de orada görünür; gizli olanlar hariç.',
    shareLink: 'Bağlantıyı paylaş',
    stopSharing: 'Paylaşmayı durdur',
    stopTitle: 'Harita paylaşımı durdurulsun mu?',
    stopMessage: 'Bağlantı artık açılmaz. Haritayı yeniden paylaşırsan yeni bir bağlantı oluşur.',
    shareText: (city) => `Haritaly’deki ${city} haritam`,
    shareError: 'Harita paylaşılamadı',
    stopError: 'Paylaşım durdurulamadı',
    sharedLabel: 'Bağlantıyla paylaşılıyor',
  },

  profile: {
    title: 'Profil',
    logOutTitle: 'Çıkış yapılsın mı?',
    logOut: 'Çıkış yap',
    addBio: 'İnsanlar seni tanısın diye kısa bir biyografi ekle',
    statPlaces: 'Yer',
    statFollowers: 'Takipçi',
    statFollowing: 'Takip',
    statFavorites: 'Favori',
    statLabel: (value, label) => (value === null ? `${label} sayısı bilinmiyor` : `${value} ${label}`),
    editProfile: 'Profili düzenle',
    privacySafety: 'Gizlilik ve güvenlik',
    privacyVisibility: 'Gizlilik ve görünürlük',
    privacySubtitle: (location) =>
      `Konum ${location === 'on' ? 'açık' : location === 'off' ? 'kapalı' : 'ayarlanmadı'} · yerlerini kimler görür`,
    helpLegal: 'Yardım ve yasal',
    helpSupport: 'Yardım ve destek',
    deleteNote: 'Hesabını silmek yerlerini, fotoğraflarını, favorilerini ve takiplerini kalıcı olarak kaldırır.',
  },

  recap: {
    title: (year) => `${year} özetin`,
    card: (year) => `${year} özetin hazır`,
    cardSubtitle: (places, cities) => (cities > 1 ? `${cities} şehirde ${places} yer` : `${places} yer`),
    when: (year, currentYear) => (year === currentYear ? 'Bu yıl' : year === currentYear - 1 ? 'Geçen yıl' : `${year} yılında`),
    saved: (when, places, cities, onlyCity) =>
      cities > 1
        ? `${when} **${places}**\u00A0yer kaydettin, **${cities}**\u00A0şehirde.`
        : onlyCity
          ? `${when} **${places}**\u00A0yer kaydettin, ${places === 1 ? '' : 'hepsi '}${locative(onlyCity)}.`
          : `${when} **${places}**\u00A0yer kaydettin.`,
    savedNothing: (when) => `${when} yeni bir yer kaydetmedin.`,
    busiest: (month, places) => `En hareketli ayın ${month} oldu: **${places}** yer.`,
    months: ['ocak', 'şubat', 'mart', 'nisan', 'mayıs', 'haziran', 'temmuz', 'ağustos', 'eylül', 'ekim', 'kasım', 'aralık'],
    monthInitials: ['O', 'Ş', 'M', 'N', 'M', 'H', 'T', 'A', 'E', 'E', 'K', 'A'],
    perDot: (places) => `Her nokta ${places} yer`,
    monthsLabel: (parts) => `Aylara göre yerler: ${parts.join(', ')}`,
    cities: 'Şehirlerin',
    categories: 'En çok kaydettiklerin',
    places: 'Yılın yerleri',
    mostVisited: (times) => `En çok buraya döndün: ${times} kez`,
    firstPlace: (day) => `Yılın ilk yeri, ${day}`,
    overTheYear: 'Yıl boyunca',
    photos: (n) => `${n} fotoğraf ekledin`,
    visits: (n) => `Yerlerine ${n} kez yine gittin`,
    favorites: (n) => `${n} yeri favorilerine ekledin`,
    favoritedByOthers: (n) => `Yerlerin ${n} kez başkalarının favorilerine girdi`,
    newFollowers: (n) => `${n} kişi seni takip etmeye başladı`,
    newFollowing: (n) => `${n} kişiyi takip etmeye başladın`,
    share: 'Özetini paylaş',
    shareText: (year, places, cities, onlyCity, mostVisited) =>
      (cities > 1
        ? `${year} yılında Haritaly’de ${places} yer kaydettim, ${cities} şehirde.`
        : onlyCity
          ? `${year} yılında Haritaly’de ${places} yer kaydettim, ${places === 1 ? '' : 'hepsi '}${locative(onlyCity)}.`
          : `${year} yılında Haritaly’de ${places} yer kaydettim.`) +
      (mostVisited ? ` En çok geri döndüğüm yer: ${mostVisited}.` : ''),
    emptyTitle: 'Bu yıl henüz yer kaydetmedin',
    emptyMessage: 'Sevdiğin bir yeri kaydet, yılın burada birikmeye başlasın.',
    addPlace: 'Yer ekle',
    loadError: 'Özetin yüklenemedi',
  },

  editProfile: {
    saveError: 'Profilin kaydedilemedi',
    photoTitle: 'Profil fotoğrafı',
    addPhoto: 'Fotoğraf ekle',
    changePhoto: 'Fotoğrafı değiştir',
    removePhoto: 'Fotoğrafı kaldır',
    photoA11y: (hasPhoto) => (hasPhoto ? 'Profil fotoğrafını değiştir' : 'Profil fotoğrafı ekle'),
    photoError: 'Bu fotoğraf kullanılamadı',
    cameraOffMessage: 'Profil fotoğrafı çekebilmek için Ayarlar’dan kamera erişimine izin ver.',
    bio: 'Biyografi',
    bioPlaceholder: 'Kendini anlatan bir cümle',
    emailFixed: 'E-posta adresin değiştirilemez. Onu yalnızca sen görürsün.',
    username: 'Kullanıcı adı',
    usernameHint: 'Seni bununla bulurlar. E-posta adresin gizli kalır.',
    usernameRules: '3–20 harf, rakam, nokta ya da alt çizgi',
  },

  blocked: {
    intro:
      'Engellediğin kişiler yerlerini göremez, seni takip edemez ve aramada bulamaz. Onları engellediğin kendilerine bildirilmez.',
    unblockTitle: (name) => `${genitive(name)} engeli kaldırılsın mı?`,
    unblockMessage: 'Seni yeniden bulabilir ve takip isteği gönderebilir. Önceki takipler geri gelmez.',
    unblock: 'Engeli kaldır',
    unblockError: 'Engel kaldırılamadı',
    loadError: 'Bu liste yüklenemedi',
    emptyTitle: 'Engellediğin kimse yok',
    emptyMessage: 'Biri seni rahatsız ederse profilini ya da yerlerinden birini açıp Engelle’yi seç.',
    blockedOn: (date) => (date ? `Engellenme tarihi: ${date}` : 'Engellendi'),
  },

  privacy: {
    lead: 'Haritaly neyi, kiminle paylaşıyor? Buradaki hiçbir şey reklamcılarla paylaşılmaz ve Haritaly seni başka uygulamalarda takip etmez.',
    yourLocation: 'Konumun',
    locationAccess: 'Konum erişimi',
    whileUsing: 'Uygulamayı kullanırken',
    off: 'Kapalı',
    notAsked: 'Henüz sorulmadı',
    usedWhileOpen: 'Yalnızca uygulama açıkken kullanılır: haritayı ortalamak, uzaklıkları göstermek ve bulunduğun yeri kaydetmek için.',
    exactPosition:
      'Tam konumun bu telefonda kalır. Takip ettiklerinin yerlerini yüklemek için Haritaly yalnızca baktığın bölgeyi, yaklaşık 1 km’ye yuvarlayarak gönderir ve bunu saklamaz. Takipçilerin yalnızca paylaştığın yerleri görür.',
    neverBackground: 'Hiçbir zaman arka planda kullanılmaz.',
    yourPlaces: 'Yerlerin',
    newPlacesVisibleTo: 'Yeni yerlerini kimler görsün',
    whoSeesNewPlaces: 'Yeni yerleri kimler görür',
    followersSee: 'Takipçilerin paylaştığın bir yeri notların ve fotoğraflarınla birlikte görür.',
    privateStaysOff: 'Gizli bir yer takipçilerinin haritalarında, aramalarında ve favorilerinde görünmez.',
    sharedMapsSee: 'Bir şehir haritanı bağlantıyla paylaşırsan, bağlantıyı alan herkes o şehirdeki yerlerini görür; gizli olanlar hariç.',
    changePerPlace: 'Bunu her yeri kaydederken ayrıca değiştirebilirsin.',
    privateCount: (privateCount, total) =>
      total === 0
        ? ''
        : privateCount === 0
          ? `Şu an ${total} yerinden hiçbiri gizli değil.`
          : `${total} yerinden ${privateCount} tanesi gizli.`,
    people: 'Kişiler',
    publicAccount: 'Herkese açık hesap',
    publicOn: 'Herkes seni takip edip paylaştığın yerleri görebilir',
    publicOff: 'Her yeni takipçiyi sen onaylarsın',
    publicConfirmTitle: 'Hesabın herkese açık olsun mu?',
    publicConfirmMessage:
      'Herkes sana sormadan seni takip edip paylaştığın yerleri görebilecek. Onay bekleyen istekler de kabul edilir.',
    makePublic: 'Herkese aç',
    publicError: 'Hesap ayarı değiştirilemedi',
    blockedSubtitle: 'Yerlerini göremez, seni bulamaz ve takip edemezler',
    aiTitle: 'Yapay zekâ özetleri',
    aiSubtitle: 'Bir yeri özetlemek için kayıtlı notları ve favorileri OpenAI ile paylaşır. İsim ve e-posta paylaşılmaz.',
    peopleNote: 'Paylaştığın yerleri yalnızca takipçilerin görür. Bir yeri ya da notu ••• menüsünden şikâyet edebilirsin.',
    policies: 'Politikalar',
    yourAccount: 'Hesabın',
    deleteNote: 'Hesabını ve içindeki her şeyi siler: yerler, fotoğraflar, favoriler ve takipler.',
  },

  deleteAccount: {
    title: 'Hesabın silinsin mi?',
    message:
      'Bu işlem hesabını ve içindeki her şeyi kalıcı olarak siler: yerlerini, fotoğraflarını, favorilerini ve takiplerini. Geri alınamaz.',
    passwordPlaceholder: 'Onaylamak için şifreni gir',
    error: 'Hesabın silinemedi',
  },

  ai: {
    title: 'Arkadaşlar ne diyor',
    intro: 'Senin ve takip ettiklerinin burada kaydettiği notların ve favorilerin, OpenAI tarafından yazılan kısa bir özeti.',
    summarize: 'Yapay zekâyla özetle',
    error: 'Özet oluşturulamadı',
    notEnough: 'Henüz yeterince not yok. Kendi notunu ekle ya da takip ettiklerinin bu yeri kaydetmesini bekle.',
    mustTry: (items) => `Mutlaka dene: ${items}`,
    footnote: (n) => `${n} kayıttan yapay zekâ özeti`,
    consentTitle: 'OpenAI ile paylaşılsın mı?',
    consentMessage:
      'Bu özeti yazmak için Haritaly, senin ve takip ettiklerinin bu yer için kaydettiği notları, favori yemek ve içecekleri OpenAI ile paylaşır. İsimler, e-posta adresleri ve fotoğraflar paylaşılmaz.',
    allow: 'İzin ver',
  },

  safety: {
    blockTitle: (name) => `${name} engellensin mi?`,
    blockMessage:
      'Birbirinizi takip etmeyi bırakırsınız; artık birbirinizin yerlerini göremez ve birbirinizi aramada bulamazsınız. Engeli daha sonra Profil’den kaldırabilirsin.',
    block: 'Engelle',
    blockError: 'Bu kişi engellenemedi',
    reportPlace: 'Bu yeri şikâyet et',
    reportQuestion: 'Neden şikâyet ediyorsun?',
    reasonInappropriate: 'Saldırgan veya uygunsuz',
    reasonSpam: 'Spam veya yanıltıcı',
    reasonOther: 'Başka bir sebep',
    reportThanksTitle: 'Bildirdiğin için teşekkürler',
    reportThanksMessage: 'Şikâyetleri 24 saat içinde inceliyor ve kurallarımıza uymayan içerikleri kaldırıyoruz.',
    reportError: 'Şikâyet gönderilemedi',
  },

  web: {
    section: '#tr',
  },
};

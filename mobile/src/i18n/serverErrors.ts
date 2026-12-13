import { language } from './language';

/**
 * The server answers errors in English (`{ success: false, error: "..." }`). In Turkish the app shows
 * these translations instead; a message that is not listed here falls back to the screen's own
 * Turkish error text, so an English sentence never appears in the Turkish interface.
 * Keep this list in sync with the messages thrown in backend/src.
 */
const TURKISH: Record<string, string> = {
  // Sign in, sign up, account
  'Invalid email or password': 'E-posta ya da şifre hatalı.',
  'This email is already registered': 'Bu e-posta adresiyle zaten bir hesap var.',
  'Invalid email address': 'Geçerli bir e-posta adresi gir.',
  'Password must be at least 8 characters': 'Şifren en az 8 karakter olmalı.',
  'Password is required': 'Şifreni gir.',
  'Incorrect password': 'Şifre yanlış.',
  'Authentication required': 'Oturumun sona erdi. Lütfen tekrar giriş yap.',
  'Invalid or expired token': 'Oturumun sona erdi. Lütfen tekrar giriş yap.',

  // Places and photos
  'Place not found': 'Bu yer bulunamadı.',
  'Place name is required': 'Yerin adını yaz.',
  'You can only change your own places': 'Yalnızca kendi yerlerini değiştirebilirsin.',
  'You can only view places saved by you or people you follow':
    'Yalnızca senin ya da takip ettiklerinin kaydettiği yerleri görebilirsin.',
  'You cannot report your own place': 'Kendi yerini şikâyet edemezsin.',
  'No photos provided': 'Fotoğraf seçilmedi.',
  'No photo provided': 'Fotoğraf seçilmedi.',
  'Only JPEG, PNG, WEBP or HEIC images are allowed': 'Yalnızca JPEG, PNG, WEBP veya HEIC fotoğraf yükleyebilirsin.',
  'Each photo must be smaller than 5 MB': 'Her fotoğraf 5 MB’tan küçük olmalı.',
  'Search query must be at least 2 characters': 'Aramak için en az 2 karakter yaz.',

  // Following and blocking
  'User not found': 'Bu kişi bulunamadı.',
  'You cannot follow yourself': 'Kendini takip edemezsin.',
  'You cannot follow this user': 'Bu kişiyi takip edemezsin.',
  'Follow request not found': 'Bu takip isteği bulunamadı.',
  'Follow this person to see their places': 'Yerlerini görmek için bu kişiyi takip et.',
  'You cannot block yourself': 'Kendini engelleyemezsin.',

  // Shared city maps
  'City is required': 'Şehri yaz.',
  'You have no shared places in this city': 'Bu şehirdeki yerlerinin hepsi gizli; paylaşılacak bir yer yok.',
  'Shared map not found': 'Bu harita zaten paylaşılmıyor.',

  // AI summaries
  'AI features are not configured on this server': 'Yapay zekâ özetleri şu anda kullanılamıyor.',
  'Could not generate an AI response right now, please try again': 'Özet şu anda oluşturulamadı, lütfen tekrar dene.',

  // General
  'Access denied': 'Bunu yapmaya iznin yok.',
  'Resource not found': 'Aradığın şey bulunamadı.',
  'This already exists': 'Bu zaten var.',
  'This visit is already counted': 'Bu gidiş zaten sayıldı.',
  'No visit to take back': 'Geri alınacak bir gidiş yok.',
  'This username is taken': 'Bu kullanıcı adı alınmış.',
  'Usernames are 3–20 letters, numbers, dots or underscores': 'Kullanıcı adı 3–20 harf, rakam, nokta ya da alt çizgiden oluşur.',
  'Too many sign-in attempts. Try again in 15 minutes.': 'Çok fazla hatalı deneme oldu. 15 dakika sonra tekrar dene.',
  'Internal server error': 'Sunucuda bir sorun oluştu. Biraz sonra tekrar dene.',
};

// Messages with a number in them
const TURKISH_PATTERNS: [RegExp, (match: RegExpMatchArray) => string][] = [
  [/^You can upload up to (\d+) photos at once$/, (m) => `Tek seferde en fazla ${m[1]} fotoğraf yükleyebilirsin.`],
];

/** The server's error message in the app's language, or null when there is no translation for it. */
export function localizeServerError(message: string): string | null {
  if (language !== 'tr') return message;
  if (TURKISH[message]) return TURKISH[message];
  for (const [pattern, translate] of TURKISH_PATTERNS) {
    const match = message.match(pattern);
    if (match) return translate(match);
  }
  return null;
}

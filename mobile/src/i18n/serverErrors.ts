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
  'You can only view places saved by you or your friends': 'Yalnızca senin ya da arkadaşlarının kaydettiği yerleri görebilirsin.',
  'You cannot report your own place': 'Kendi yerini şikâyet edemezsin.',
  'No photos provided': 'Fotoğraf seçilmedi.',
  'Only JPEG, PNG, WEBP or HEIC images are allowed': 'Yalnızca JPEG, PNG, WEBP veya HEIC fotoğraf yükleyebilirsin.',
  'Each photo must be smaller than 5 MB': 'Her fotoğraf 5 MB’tan küçük olmalı.',
  'Search query must be at least 2 characters': 'Aramak için en az 2 karakter yaz.',

  // Friends and blocking
  'User not found': 'Bu kişi bulunamadı.',
  'You cannot add yourself as a friend': 'Kendini arkadaş olarak ekleyemezsin.',
  'You cannot send a friend request to this user': 'Bu kişiye arkadaşlık isteği gönderemezsin.',
  'Friend request already sent': 'Arkadaşlık isteği zaten gönderildi.',
  'You are already friends': 'Zaten arkadaşsınız.',
  'Friend request not found': 'Bu arkadaşlık isteği bulunamadı.',
  'This request has already been answered': 'Bu isteğe zaten yanıt verilmiş.',
  'Only the receiver can respond to this request': 'Bu isteğe yalnızca isteği alan kişi yanıt verebilir.',
  'Friendship not found': 'Bu arkadaşlık bulunamadı.',
  'You can only see the places of your friends': 'Yalnızca arkadaşlarının yerlerini görebilirsin.',
  'You cannot block yourself': 'Kendini engelleyemezsin.',

  // AI summaries
  'AI features are not configured on this server': 'Yapay zekâ özetleri şu anda kullanılamıyor.',
  'Could not generate an AI response right now, please try again': 'Özet şu anda oluşturulamadı, lütfen tekrar dene.',

  // General
  'Access denied': 'Bunu yapmaya iznin yok.',
  'Resource not found': 'Aradığın şey bulunamadı.',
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

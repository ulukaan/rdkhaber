/**
 * Auth.js başarısız girişte `pages.signIn` adresine `?error=<kod>` ekleyerek
 * yönlendiriyor. Giriş sayfası bu parametreyi okumazsa kullanıcı bomboş forma
 * düşüyor ve hatanın ne olduğu ne kullanıcıya ne de loglara yansıyor.
 */
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: "E-posta veya şifre hatalı.",
  AccessDenied: "Bu hesapla giriş yetkiniz yok.",
  Verification: "Doğrulama bağlantısı geçersiz veya süresi dolmuş.",
  OAuthAccountNotLinked:
    "Bu e-posta başka bir giriş yöntemiyle kayıtlı. Önce o yöntemle giriş yapın.",
  OAuthSignin: "Sağlayıcıya bağlanılamadı. Lütfen tekrar deneyin.",
  OAuthCallback: "Sağlayıcı yanıtı doğrulanamadı. Lütfen tekrar deneyin.",
  SessionRequired: "Devam etmek için giriş yapmalısınız.",
  Configuration:
    "Giriş yapılandırmasında bir sorun var. Lütfen yöneticiyle iletişime geçin.",
};

/** Bilinmeyen kodlar da kullanıcıya kod olarak gösterilir; sessiz kalmaktan iyidir. */
export function authErrorMessage(code: string | undefined | null): string | null {
  const key = code?.trim();
  if (!key) return null;
  return AUTH_ERROR_MESSAGES[key] ?? `Giriş tamamlanamadı (${key}).`;
}

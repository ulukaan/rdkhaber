import { describe, expect, it } from "vitest";
import { authErrorMessage } from "@/lib/auth-error";

describe("authErrorMessage", () => {
  it("hata yoksa null döner", () => {
    expect(authErrorMessage(undefined)).toBeNull();
    expect(authErrorMessage(null)).toBeNull();
    expect(authErrorMessage("")).toBeNull();
    expect(authErrorMessage("   ")).toBeNull();
  });

  it("bilinen kodları Türkçe mesaja çevirir", () => {
    expect(authErrorMessage("CredentialsSignin")).toBe("E-posta veya şifre hatalı.");
    expect(authErrorMessage("AccessDenied")).toBe("Bu hesapla giriş yetkiniz yok.");
    expect(authErrorMessage("Configuration")).toContain("yapılandırmasında");
  });

  it("bilinmeyen kodu sessizce yutmaz, kodu gösterir", () => {
    expect(authErrorMessage("SomethingNew")).toBe("Giriş tamamlanamadı (SomethingNew).");
  });

  it("baştaki/sondaki boşlukları yok sayar", () => {
    expect(authErrorMessage("  CredentialsSignin  ")).toBe("E-posta veya şifre hatalı.");
  });
});

/**
 * Politique de mot de passe — la même que le backend applique à l'inscription,
 * à la réinitialisation et au changement (8 caractères, une lettre, un chiffre).
 * Le backend reste juge ; ce contrôle évite un aller-retour pour rien.
 */
export const PASSWORD_MIN_LENGTH = 8;

/** Clé de `auth.passwordPolicy` (`tooShort` prend `{ min: PASSWORD_MIN_LENGTH }`). */
export type PasswordPolicyKey = "tooShort" | "needsLetter" | "needsDigit";

export function passwordPolicyError(password: string): PasswordPolicyKey | null {
  if (password.length < PASSWORD_MIN_LENGTH) return "tooShort";
  if (!/\p{L}/u.test(password)) return "needsLetter";
  if (!/\p{N}/u.test(password)) return "needsDigit";
  return null;
}

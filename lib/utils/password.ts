/**
 * Passwort-Regeln: mindestens 8 Zeichen, mindestens ein Buchstabe und eine Ziffer
 */
export function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[a-zA-Z]/.test(password) &&
    /\d/.test(password)
  );
}

export const PASSWORD_HINT = "Mindestens 8 Zeichen, Buchstaben und Ziffern";

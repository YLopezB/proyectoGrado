// Política de contraseñas (la misma que muestra el formulario del frontend)
export function validatePassword(pw, { current, document, username }) {
  if (pw.length < 12) return 'La nueva contraseña debe tener al menos 12 caracteres';
  if (pw.length > 72) return 'La nueva contraseña no puede superar 72 caracteres';
  if (!/[a-z]/.test(pw) || !/[A-Z]/.test(pw)) return 'Debe incluir una mayúscula y una minúscula';
  if (!/\d/.test(pw) || !/[^A-Za-z0-9]/.test(pw)) return 'Debe incluir un número y un símbolo';
  if (pw === current) return 'La nueva contraseña debe ser distinta de la actual';
  if (document && pw === document) return 'La contraseña no puede ser tu número de documento';
  if (username && pw.toLowerCase() === username.toLowerCase()) return 'La contraseña no puede ser tu nombre de usuario';
  return null;
}

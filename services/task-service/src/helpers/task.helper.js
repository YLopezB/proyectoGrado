export const KINDS = ['asignada', 'autoasignada', 'solicitud', 'delegada'];

export const SUPERVISOR_LEVELS = ['lider', 'responsable', 'administrador'];

// scope=mine (por defecto) | assigned
export const scopeOf = (value) => (value === 'assigned' ? 'assigned' : 'mine');

export const isIsoDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export const isIsoMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);

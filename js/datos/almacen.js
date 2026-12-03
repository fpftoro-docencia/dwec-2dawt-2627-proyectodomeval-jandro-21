/**
 * Módulo de almacenamiento genérico resistente a fallos.
 * Cumple con el requisito de que las lecturas no fallan si lo guardado está estropeado.
 *
 * @module datos/almacen
 */

/**
 * Lee y deserializa un valor de un almacenamiento tipo Storage.
 * Si la clave no existe o los datos están corruptos (JSON inválido), devuelve el valor por defecto.
 *
 * @param {Storage|object} almacen - Almacenamiento (`localStorage`, `sessionStorage` o `AlmacenFalso`).
 * @param {string} clave - Clave de almacenamiento a leer.
 * @param {unknown} valorPorDefecto - Valor de respaldo si no existe o está corrupto.
 * @returns {unknown} Valor deserializado o `valorPorDefecto`.
 * @example
 * const usuarios = leer(localStorage, 'usuarios', []);
 */
export function leer(almacen, clave, valorPorDefecto) {
  try {
    const raw = almacen.getItem(clave);
    if (raw === null || raw === undefined) {
      return valorPorDefecto;
    }
    return JSON.parse(raw);
  } catch {
    return valorPorDefecto;
  }
}

/**
 * Serializa y guarda un valor en el almacenamiento.
 *
 * @param {Storage|object} almacen
 * @param {string} clave
 * @param {unknown} valor
 */
export function guardar(almacen, clave, valor) {
  almacen.setItem(clave, JSON.stringify(valor));
}

/**
 * Elimina una clave del almacenamiento.
 *
 * @param {Storage|object} almacen
 * @param {string} clave
 */
export function eliminar(almacen, clave) {
  almacen.removeItem(clave);
}

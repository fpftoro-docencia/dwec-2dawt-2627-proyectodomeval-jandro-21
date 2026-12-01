/**
 * Componente de cabecera compartida para páginas privadas.
 * Actualiza el usuario activo, muestra la opción de 'Promotores' (`usuarios.html`) solo a administradores
 * y gestiona el cierre de sesión seguro.
 *
 * HTML necesario en la página:
 * - `#cabecera-usuario`: Elemento donde se muestra el nombre del usuario autenticado.
 * - `#cabecera-rol`: Etiqueta `badge` donde se muestra el rol (`ADMINISTRADOR` / `PROMOTOR`).
 * - `#enlace-nav-usuarios`: Enlace de navegación a `usuarios.html` (ocultado con `hidden` si no es admin).
 * - `#btn-cerrar-sesion`: Botón para finalizar la sesión activa.
 *
 * @module componentes/cabecera
 */
import { obtenerSesion, cerrarSesion } from '../datos/sesion.js';
import { guardarAvisoParaSiguientePagina } from './avisos.js';
import { iniciarTema } from './tema.js';

/**
 * Inicializa y sincroniza la cabecera con la sesión activa.
 *
 * @param {Document} [documento=document]
 * @param {object} [opciones={}]
 * @param {Storage} [opciones.almacenSesion=sessionStorage]
 * @param {Function} [opciones.navegar]
 * @listens click - En `#btn-cerrar-sesion` para cerrar la sesión y redirigir a `index.html`.
 */
export function iniciarCabecera(
  documento = document,
  { almacenSesion = sessionStorage, navegar = (url) => location.replace(url) } = {},
) {
  iniciarTema(documento);

  const sesion = obtenerSesion(almacenSesion);
  if (!sesion) {
    return;
  }

  // Nombre de usuario
  const elUsuario = documento.querySelector('#cabecera-usuario');
  if (elUsuario) {
    elUsuario.textContent = sesion.nombre;
  }

  // Rol del usuario
  const elRol = documento.querySelector('#cabecera-rol');
  if (elRol) {
    const esAdmin = sesion.rol === 'administrador';
    elRol.textContent = esAdmin ? 'ADMINISTRADOR' : 'PROMOTOR';
    elRol.className = esAdmin ? 'badge badge-admin' : 'badge badge-usuario';
  }

  // Enlace a "Usuarios" (solo visible para administradores)
  const navUsuarios = documento.querySelector('#enlace-nav-usuarios');
  if (navUsuarios) {
    if (sesion.rol === 'administrador') {
      navUsuarios.removeAttribute('hidden');
    } else {
      navUsuarios.setAttribute('hidden', '');
    }
  }

  // Botón de cerrar sesión
  const btnCerrar = documento.querySelector('#btn-cerrar-sesion');
  if (btnCerrar) {
    btnCerrar.addEventListener('click', () => {
      cerrarSesion(almacenSesion);
      guardarAvisoParaSiguientePagina('Has cerrado la sesión correctamente', 'info', almacenSesion);
      navegar('index.html');
    });
  }
}

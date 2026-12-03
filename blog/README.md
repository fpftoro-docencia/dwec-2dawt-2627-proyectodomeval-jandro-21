# Blog del proyecto

## 05/11/2026 · Sprint 1 · Autenticación, Roles, Avisos y Flujo de Calidad

### Dificultades y cómo las resolví

1. **La fase de captura en la validación al salir de los campos (`blur`):**  
   Al implementar la validación de formularios al perder el foco, descubrí que el evento nativo `blur` no sube por burbuja (*bubbling*) a través del árbol del DOM hacia el elemento `<form>`, a diferencia de otros eventos como `input` o `change`. Al principio consideré asociar un oyente independiente a cada campo del formulario, pero esto duplicaba código y dificultaba la gestión de campos creados dinámicamente. La solución elegante fue aprovechar la fase de captura de los eventos del DOM registrando el oyente en el propio formulario pasando `true` como tercer argumento en `formulario.addEventListener('blur', callback, true)`. De este modo, el evento es interceptado cuando desciende desde `window` y `document` hacia el campo en la fase de captura, permitiendo centralizar toda la validación en un único oyente.

2. **Prevención de doble envío durante el cálculo asíncrono del resumen hash:**  
   La función criptográfica `resumirClave` de la Web Crypto API devuelve una `Promise` que resuelve de forma asíncrona. Si el usuario hacía doble clic rápido en el botón de envío o pulsaba `Intro` repetidamente mientras se calculaba el hash SHA-256, se desencadenaban múltiples procesos de registro o inicio de sesión en paralelo. Para resolverlo, implementé un estado de envío (`enviando = true`) combinado con el atributo `disabled` en el botón de submit dentro de un bloque `try...finally`. De esta manera, cualquier pulsación posterior queda inmediatamente descartada hasta que la operación asíncrona termina de completarse.

3. **Tolerancia a fallos frente a datos corruptos en el almacenamiento:**  
   Si en `localStorage` o `sessionStorage` se guardaba un valor dañado o si alguien alteraba manualmente el contenido desde las DevTools dejando un JSON incompleto o inválido, la llamada a `JSON.parse` arrojaba una excepción `SyntaxError` no capturada que provocaba un fallo total en la carga de la página. Lo solucioné abstrayendo el acceso al almacenamiento en una función pura `leer(almacen, clave, valorPorDefecto)` en `js/datos/almacen.js`, la cual envuelve el parseo en un bloque `try/catch` y devuelve un valor seguro (como `[]` o `null`) en caso de error, asegurando que la aplicación sea completamente resiliente.

---

### Problemas conceptuales

1. **Diferencia entre pruebas unitarias y pruebas de integración:**  
   Antes de este sprint tendía a confundir ambos niveles de prueba. Ahora entiendo con total claridad su separación en la pirámide de testing:
   - Un **test unitario** comprueba una función pura y aislada de toda dependencia externa (sin DOM, sin navegador y sin almacenamiento real). Por ejemplo, en `tests/unitarios/validadores.test.js` se prueba que `validarNombreUsuario('abc')` devuelva `{ valido: true }` evaluando únicamente su lógica interna.
   - Un **test de integración** comprueba la interacción conjunta entre varias piezas de la arquitectura en un entorno de navegador simulado (`happy-dom`). En `tests/integracion/auth.test.js`, cargamos el HTML real de `index.html` con `cargarPagina`, disparamos eventos reales del DOM con `escribir` y `requestSubmit`, y comprobamos que el módulo de página, los validadores y `AlmacenFalso` colaboren correctamente para navegar a `listado.html`.

2. **Por qué la sesión va en `sessionStorage` y los usuarios en `localStorage`:**  
   En `localStorage` los datos persisten sin fecha de caducidad entre pestañas, ventanas y reinicios del navegador. Es el lugar idóneo para conservar los usuarios registrados y los registros del CRUD. Por el contrario, `sessionStorage` tiene un ciclo de vida estrictamente acotado a la pestaña activa: si el usuario cierra la pestaña o abre una ventana nueva, la sesión no existe y debe autenticarse de nuevo. Esto aísla las sesiones y simula el comportamiento natural de una sesión web sin backend.

3. **Qué hace `needs` en GitHub Actions:**  
   En el archivo de workflow `.github/workflows/ci.yml`, cada trabajo (*job*) se ejecuta por defecto en paralelo en máquinas virtuales independientes de Ubuntu. Al añadir `needs: calidad` al trabajo `Tests`, GitHub Actions impone un orden estricto de ejecución: `Tests` no arranca hasta que `Calidad` haya finalizado exitosamente en verde. Esto ahorra tiempo y consumo de recursos, ya que si el código tiene fallos de sintaxis o formato no tiene sentido malgastar minutos ejecutando las pruebas.

---

## 17/11/2026 · Sprint 2 · CRUD, Zona de Administración, Paginación y CI Completo con E2E

### Dificultades y cómo las resolví

1. **Delegación de eventos frente a elementos creados dinámicamente (`closest`):**  
   Al renderizar las jornadas del catálogo desde un `<template>` o al generar nuevos campos de patrocinadores en tiempo real, vincular oyentes independientes a cada botón de borrar o eliminar multiplicaría los oyentes en memoria y obligaría a reconectarlos tras cada filtrado o paginación. La solución fue registrar un único oyente en los contenedores padres (`#contenedor-jornadas`, `#contenedor-patrocinadores`, `#contenedor-usuarios`) aprovechando la fase de burbujeo (*bubbling*). Con `evento.target.closest('.btn-borrar')`, interceptamos la pulsación tanto si el usuario hace clic en el propio botón como si pulsa un icono SVG interno.

2. **Sincronización reactiva de la URL con la paginación sin recargar la página:**  
   El requisito 16 exige que el número de página activa viaje en la barra de direcciones (`?pagina=2`) para que al recargar el navegador sigamos en la misma página. Cambiar directamente `window.location.search` provocaría una recarga innecesaria de la página. Lo solucioné utilizando la API del historial con `history.replaceState({}, '', url.toString())` y `URLSearchParams`. De este modo, los parámetros se actualizan silenciosamente en la URL sin recargar y sin romper la experiencia de usuario.

3. **Inmunidad contra inyección de código (XSS) al rellenar plantillas `<template>`:**  
   Para pintar los datos de la jornada y de los usuarios creados dinámicamente, evitamos tajantemente el uso de `innerHTML` concatenando cadenas de texto. Todos los datos introducidos por el usuario (nombres, fechas, licencias, CIF) se inyectan estrictamente mediante `element.textContent` y `element.setAttribute('data-id', ...)`. Esto garantiza protección total contra ataques XSS sin necesidad de recurrir a librerías externas de saneamiento.

---

### Problemas conceptuales

1. **Buscador con debounce y temporizadores falsos (`vi.useFakeTimers`):**  
   El patrón *debounce* pospone la ejecución del filtrado (300 ms) mientras el usuario sigue tecleando, evitando cálculos y repintados en cada pulsación. En las pruebas de integración, esperar 300 ms reales por cada caso haría los tests lentos. Gracias a `vi.useFakeTimers()`, sustituimos el reloj del sistema por uno controlado por software y adelantamos el tiempo al instante con `vi.advanceTimersByTime(300)` de forma determinista y ultrarrápida.

2. **Expresión regular vs Validación algorítmica de control:**  
   Una expresión regular comprueba la estructura sintáctica de un dato (por ejemplo, que el código de licencia coincida con `^FEST-\d{4}-[A-Z0-9]{4}$`). Sin embargo, una expresión regular es incapaz de validar reglas aritméticas como el dígito de control de un CIF o la letra de un DNI/NIE. Para cumplir con el requisito 13, combinamos la expresión regular con el algoritmo oficial de control: módulo 23 para personas físicas y algoritmo ponderado de sumas pares e impares para personas jurídicas (CIF).

3. **Por qué Playwright y las pruebas E2E van en la cúspide de la pirámide de testing:**  
   Las pruebas unitarias y de integración son muy rápidas y corren en memoria en Node.js con `happy-dom`. En cambio, las pruebas E2E ejecutan un navegador Chromium real, renderizan estilos y miden la interacción real del usuario de punta a punta. En el workflow de GitHub Actions, el trabajo `E2E` espera con `needs: tests` a que pasen la calidad y los tests unitarios con cobertura: si algo falla antes, no se gastan minutos de máquina virtual en instalar y ejecutar el navegador.

---

## 01/12/2026 · Sprint 3 · Despliegue Continuo, Vistas Previas, Prueba de Humo y Release

### Dificultades y cómo las resolví

1. **Diferencia entre probar en local (`serve`) y probar el artefacto construido en `dist/` desplegado en Vercel:**  
   Durante el Sprint 2 todas las pruebas E2E se ejecutaban sobre la carpeta raíz servida con `serve`. Sin embargo, en producción Vercel solo sirve lo que `scripts/construir.js` copia a `dist/` (por ejemplo, `node_modules/bootstrap/dist/css/bootstrap.min.css`, `css/`, `js/` y los HTML). Si faltaba un fichero en la lista `CARPETAS` o fallaba una ruta relativa, el entorno local no lo detectaría. La solución fue parametrizar `playwright.config.js` con la variable `BASE_URL` y crear `.github/workflows/despliegue.yml`, que lanza la batería E2E directamente contra la URL real generada por Vercel (`github.event.deployment_status.environment_url`) en cada vista previa y despliegue de producción.

2. **Protección de vistas previas (*Vercel Authentication*) bloqueando a Playwright:**  
   Por defecto, Vercel protege las URLs de vista previa exigiendo iniciar sesión en Vercel. Cuando Playwright intentaba abrir esa URL desde GitHub Actions, recibía una pantalla de autenticación en lugar de `index.html`. Para solucionarlo, se desactivó la protección de despliegues en los ajustes del proyecto en Vercel manteniendo el repositorio público, permitiendo que `E2E desplegado` navegue libremente por las vistas previas.

3. **Documentación JSDoc compatible con JSDoc 4 sin anotaciones de TypeScript:**  
   Al enriquecer todos los módulos con `@typedef`, `@example`, `@listens` y `@fires`, era fácil introducir sintaxis propia de TypeScript que el analizador clásico de JSDoc 4 rechaza. Estandarizando las definiciones con etiquetas `@typedef` nativas y enlazando los eventos personalizados como `module:componentes/avisos~aviso`, `npm run docs` genera toda la documentación HTML en `docs/` sin errores.

---

### Problemas conceptuales

1. **Qué es el evento `deployment_status` y cómo colabora con los *Deployment Checks* de Vercel:**  
   En un pipeline tradicional de CI, GitHub Actions solo reacciona a `push` o `pull_request`. Pero para probar una web ya desplegada, GitHub Actions necesita esperar a que Vercel termine el build. Cuando Vercel concluye una construcción, envía a GitHub el evento `deployment_status` con el estado (`success`) y la dirección (`environment_url`). Nuestro *workflow* `despliegue.yml` escucha ese evento y ejecuta el trabajo `E2E desplegado`. A su vez, en Vercel configuramos los *Deployment Checks* exigiendo `Calidad`, `Tests` y `E2E` antes de promocionar a producción (evitando el interbloqueo mutuo en `main` si se exigiera `E2E desplegado` antes de que Vercel emita `deployment_status: success`), protegiendo a los usuarios frente a versiones defectuosas.

2. **Diferencia entre la batería E2E completa y la prueba de humo (`e2e/humo.spec.js`):**  
   Las pruebas E2E (`sesion.spec.js` y `crud.spec.js`) simulan flujos completos creando usuarios y registros para verificar la lógica de negocio. En cambio, una **prueba de humo** (*smoke test*) ejecutada en `release.yml` tras publicar un tag verifica únicamente que el servicio en producción responde (`HTTP 2xx`), carga el título esperado y muestra los elementos clave del formulario `#form-login` sin errores de ejecución (`pageerror`). Es rápida, no ensucia ni depende de flujos largos y confirma que la publicación sigue viva antes de generar la Release oficial.

3. **Automatización de Releases con etiquetas Git y `GH_TOKEN`:**  
   Al ejecutar `git tag v1.0 && git push origin v1.0`, el *workflow* `release.yml` se activa con permisos `contents: write`. Tras validar linters, tests unitarios y la prueba de humo en producción, empaqueta `dist/` en un archivo `.zip` con el nombre de la etiqueta (`github.ref_name`) y utiliza `gh release create` autenticado con el token efímero `${{ github.token }}`, evitando almacenar secretos manuales en el repositorio.

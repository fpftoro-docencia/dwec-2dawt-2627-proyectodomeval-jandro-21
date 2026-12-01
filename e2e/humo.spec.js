import { test, expect } from '@playwright/test';

test.describe('Prueba de humo: BeatFest Manager en producción', () => {
  test('la página de inicio responde, carga sus recursos y muestra el formulario de acceso', async ({
    page,
  }) => {
    const erroresPagina = [];
    page.on('pageerror', (error) => {
      erroresPagina.push(error.message);
    });

    const respuesta = await page.goto('/index.html');
    expect(respuesta).not.toBeNull();
    expect(respuesta.ok()).toBe(true);

    await expect(page).toHaveTitle(/BeatFest ROTO INTENCIONALMENTE/i);
    await expect(page.getByRole('heading', { name: /acceso promotor/i })).toBeVisible();

    const formulario = page.locator('#form-login');
    await expect(formulario).toBeVisible();
    await expect(page.getByLabel('Nombre de usuario')).toBeVisible();
    await expect(page.getByLabel('Contraseña')).toBeVisible();
    await expect(page.getByRole('button', { name: /entrar al festival/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /regístrate aquí/i })).toBeVisible();

    expect(erroresPagina).toEqual([]);
  });
});

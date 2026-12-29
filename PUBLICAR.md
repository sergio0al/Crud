# Publicar Trazenda (con plan Pro)

Guía para poner Trazenda en internet con registro abierto y el plan **Pro** (2,99 €/mes o 29,99 €/año) cobrado con **Stripe**.

- **Web:** Vercel (gratis), que publica la carpeta `dist` cada vez que subes cambios a GitHub.
- **Datos, usuarios y funciones:** Supabase.
- **Pagos:** Stripe. Empieza en **modo de prueba** (no cobra nada) y se pasa a real cuando todo funcione.

---

## 1. Supabase

### 1.1 Base de datos

En **Supabase → SQL Editor**, ejecuta los scripts de `supabase/` en este orden (todos se pueden repetir sin problema):

1. `schema.sql`
2. `compartidos.sql`
3. `asignatura.sql`, `documento.sql`, `asignado.sql`, `actividad.sql`
4. `moodle.sql`, `classroom-privado.sql`, `github.sql`, `correo.sql`
5. `fotos.sql`, `chat.sql`
6. `seguridad.sql`
7. **`publicar.sql`**: abre el registro (debe ir después de `seguridad.sql`)
8. **`pro.sql`**: plan Pro y sus límites
9. **`invitaciones.sql`**: las invitaciones a las tablas hay que aceptarlas (debe ir después de `pro.sql`)
10. **`chat-pro.sql`**: el chat, solo para quien tenga Pro (debe ir después de `chat.sql` y `pro.sql`)

Si tu base de datos ya está en marcha, basta con ejecutar `publicar.sql`, `pro.sql`, `invitaciones.sql` y `chat-pro.sql`.

### 1.2 Registro y correos

**Authentication → Sign In / Providers → Email**

- Activa **Allow new users to sign up**.
- Activa **Confirm email**, para que nadie se registre con un correo que no es suyo.
- **Minimum password length:** 10.

**Authentication → URL Configuration**

- **Site URL:** la URL publicada, por ejemplo `https://sarflow.vercel.app`.
- **Redirect URLs:** añade esa misma URL y `http://localhost:5173` para probar en local.

**Authentication → Emails → SMTP Settings**

El correo que trae Supabase de serie solo envía unos pocos mensajes por hora y es solo para pruebas. Para publicar, configura un SMTP propio (por ejemplo Resend, Brevo o el de tu dominio). Si quieres, traduce también las plantillas de **Confirm signup** y **Reset password** al español.

**Authentication → Attack Protection**

Activa la protección con CAPTCHA (Turnstile o hCaptcha) si empiezan a crearse cuentas falsas.

### 1.3 Edge Functions

Despliega las funciones nuevas con la CLI de Supabase (o pegándolas en **Edge Functions → Deploy a new function**):

```powershell
npx supabase functions deploy stripe-checkout
```

```powershell
npx supabase functions deploy stripe-webhook --no-verify-jwt
```

`stripe-webhook` va **sin** "Verify JWT" porque quien la llama es Stripe; la función comprueba la firma de Stripe. `stripe-checkout` va **con** "Verify JWT" (solo usuarios con sesión).

---

## 2. Stripe

1. Crea una cuenta en <https://dashboard.stripe.com> y deja activado **Modo de prueba**.
2. **Catálogo de productos → Añadir producto:** «Trazenda Pro», con dos precios recurrentes:
   - 2,99 EUR **mensual**
   - 29,99 EUR **anual**

   Marca **Incluye impuestos** si quieres que el IVA vaya dentro del precio. Copia el **ID de cada precio** (`price_...`).
3. **Configuración → Facturación → Portal de clientes:** actívalo y permite cancelar la suscripción, cambiar el método de pago y ver facturas.
4. **Desarrolladores → Webhooks → Añadir destino:**
   - URL: `https://TU-PROYECTO.supabase.co/functions/v1/stripe-webhook`
   - Eventos: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`
   - Copia el **secreto de firma** (`whsec_...`).
5. **Desarrolladores → Claves de API:** copia la **clave secreta** (`sk_test_...`).

### Secretos de las Edge Functions

En **Supabase → Edge Functions → Secrets**, añade:

| Secreto | Valor |
|---|---|
| `STRIPE_SECRET_KEY` | `sk_test_...` (luego `sk_live_...`) |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` |
| `STRIPE_PRECIO_MENSUAL` | `price_...` del precio mensual |
| `STRIPE_PRECIO_ANUAL` | `price_...` del precio anual |
| `APP_URL` | la URL publicada, sin `/` al final |

`APP_URL` ya lo usa la función `correo`; si lo tienes, no lo dupliques.

### Probar el pago sin cobrar

1. En la app: **Configuración → Plan → Ver Pro → Hazte Pro**.
2. En la página de Stripe, paga con la tarjeta `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
3. Al volver, la app dice «¡Ya eres Pro!» y desaparecen los límites. En Supabase, la tabla `suscripciones` tiene una fila con `estado = active`.
4. **Gestionar suscripción → Cancelar** comprueba la cancelación: sigues siendo Pro hasta el final del periodo.

### Pasar a cobrar de verdad

- Completa la activación de la cuenta de Stripe (datos fiscales y cuenta bancaria).
- Repite los pasos 2 a 5 **en modo real** (los productos, el webhook y las claves son distintos) y cambia los cinco secretos por los de modo real.

---

## 3. Vercel

1. <https://vercel.com> → **Add New → Project** → importa el repositorio de GitHub.
2. Framework: **Vite** (lo detecta solo; `vercel.json` ya lo indica).
3. **Environment Variables:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (ver `.env.example`).
4. **Deploy.** `vercel.json` ya incluye:
   - que `/privacidad`, `/terminos` y el resto de rutas abran la app en vez de dar 404;
   - cabeceras de seguridad (sin iframes, HTTPS obligatorio…);
   - caché larga para los archivos de `assets/`.
5. Si tienes dominio propio, añádelo en **Settings → Domains** y actualiza la Site URL de Supabase y el secreto `APP_URL`.

---

## 4. Antes de abrirlo al público

- [ ] **Páginas legales:** completa tus datos (NIF, dirección, correo de contacto) en `src/legal.js`. Mientras falten, las páginas muestran un aviso. Haz que alguien que sepa de derecho revise los textos, que son una plantilla.
- [ ] **Hacienda:** para cobrar necesitas darte de alta como autónomo (o tener una empresa) y declarar el IVA de las ventas. Stripe puede calcular el IVA de cada país con **Stripe Tax**.
- [ ] **SMTP propio** configurado (punto 1.2).
- [ ] Probar en una ventana de incógnito: registrarse, confirmar el correo, recuperar la contraseña, crear una tabla, llegar al límite y pagar con la tarjeta de prueba.
- [ ] Revisar el informe de seguridad del chat (`Informe-Seguridad-Chat-Sarflow.pdf`, fuera del repositorio): con el registro abierto cobran importancia el límite de mensajes y la suplantación por nombre (esta última ya la mitiga `publicar.sql`).

---

## Cómo funciona el plan Pro

| | Gratis | Pro |
|---|---|---|
| Tablero personal, comentarios, integraciones, avisos | ✓ | ✓ |
| Tablas compartidas propias | 1 | Sin límite |
| Miembros por tabla | 3 | Sin límite |
| Chat de las tablas (cada persona necesita su suscripción) | — | ✓ |
| Foto de las tablas | — | ✓ |
| Color principal y esquinas | — | ✓ |

- Los límites los comprueba la **base de datos** (`pro.sql`, `invitaciones.sql` y `chat-pro.sql`): aunque alguien manipule la app, no puede saltárselos. La app solo los enseña antes y abre la ventana «Hazte Pro».
- Las tablas que ya existían antes de activar Pro no se borran: si un usuario gratis tiene más, puede seguir usándolas, pero no crear otras nuevas.
- Si alguien deja de pagar, Stripe reintenta el cobro unos días (sigue siendo Pro) y después cancela la suscripción. Pierde las ventajas, pero no sus datos.
- El owner de la app siempre es Pro.
- La tabla `suscripciones` solo la escribe la función `stripe-webhook` con avisos firmados por Stripe. Cada usuario solo puede leer la suya.
- Para cambiar el precio, crea un precio nuevo en Stripe y cambia el secreto `STRIPE_PRECIO_...`, y actualiza el texto en `src/plan.js` (`PRECIOS`). Los suscriptores actuales mantienen su precio.

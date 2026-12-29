# Conectar Google Classroom

La app crea un proyecto en **Por hacer** por cada correo de Classroom de **"Nueva tarea"** que te llegue a Gmail.
Para leer tu Gmail se usa un pequeño script de Google (gratis, se ejecuta en tu cuenta de Google).

> **Lo más fácil:** en Trazenda, **Integraciones → Classroom → Copiar código**. El código ya lleva una clave tuya y, al pegar la URL, la app se la añade sola: puedes saltarte el paso 4 de abajo y el de añadir `?token=` a la URL.

## 1. Crear el script

1. Entra en <https://script.google.com> con la cuenta de Gmail donde recibes los correos de Classroom.
2. Pulsa **Nuevo proyecto** y ponle un nombre, por ejemplo `Classroom → Proyectos`.
3. Borra lo que haya y pega todo el contenido de [`google-apps-script/Classroom.gs`](google-apps-script/Classroom.gs).
4. Cambia esta línea por una clave tuya (al menos 16 letras y números; con la de ejemplo o una más corta el script no responde):
   ```js
   const TOKEN = 'cambia-esta-clave';
   ```
5. Guarda (Ctrl + S).

## 2. Dar permisos y probar

1. Arriba, en el desplegable de funciones, elige **probar** y pulsa **Ejecutar**.
2. Google pedirá permisos para leer tu Gmail: **Revisar permisos → tu cuenta → Configuración avanzada → Ir a … → Permitir**.
3. Abajo, en el **Registro de ejecución**, verás las tareas encontradas en JSON. Si sale `[]` es que no hay correos de "Nueva tarea" en los últimos 60 días.

## 3. Publicarlo como aplicación web

1. **Implementar → Nueva implementación**.
2. En el engranaje, elige **Aplicación web**.
3. **Ejecutar como:** Yo. **Quién tiene acceso:** Cualquier persona.
4. Pulsa **Implementar** y copia la URL (termina en `/exec`).
5. Añade tu clave al final:
   ```
   https://script.google.com/macros/s/XXXXXXXX/exec?token=TU_CLAVE
   ```

## 4. Conectarlo en la app

Entra en la app con tu cuenta y ve a **Integraciones → Classroom** (en móvil: **Cuenta → Google Classroom**),
pega la URL completa (con `?token=`) y pulsa **Conectar**.

La URL se envía al servidor de Supabase y se guarda en una tabla privada (`classroom_privado`) a la que la web
no tiene acceso. A partir de ahí, la Edge Function `classroom` es la única que la usa para pedir las tareas:
**el navegador nunca vuelve a recibir la URL ni el token**. Cada usuario conecta su propio Classroom.

## Cómo funciona

- La app comprueba los correos **al abrirse y cada 5 minutos**, y con el botón **Comprobar ahora**.
- Cada tarea nueva se crea con: título del correo, curso, fecha de entrega (si viene en el correo; si no, la fecha del correo),
  texto del correo como descripción y un botón **Abrir en Classroom**.
- Si la entrega es en 2 días o menos, la prioridad es **Alta**; si no, **Media**.
- Una tarea ya importada no se vuelve a crear, aunque la borres del tablero.
- Puedes seguir creando proyectos a mano con **Nuevo proyecto**.

## Documentos de Google por tarea

Con Classroom conectado, cada tarea tiene un botón **Crear documento** (debajo del título, en el panel de la tarea).
La primera vez crea un Google Doc en tu Drive, dentro de la carpeta **Proyectos**, con el título, la asignatura y la
fecha de entrega. Desde ese momento el botón pasa a **Abrir documento** y abre siempre ese mismo documento.

Para activarlo hace falta:

1. Ejecutar `supabase/documento.sql` en Supabase → SQL Editor.
2. Actualizar la Edge Function `classroom` con el contenido de `supabase/functions/classroom/index.ts`.
3. Pegar la versión nueva de `Classroom.gs` (conservando tu `TOKEN`), ejecutar **probarDocumento** para aceptar
   los permisos de Docs y Drive, y publicar una versión nueva (ver abajo).

## Tareas entregadas → Hecho

En cada sincronización el script también mira en Classroom qué tareas has **entregado** (o te ha devuelto el
profesor). Si alguna está en Trazenda sin terminar, pasa sola a **Hecho**. Se reconocen por el enlace de la tarea
y, si no, por el título y el curso. Solo afecta a las tareas de tu tablero personal.

Para activarlo:

1. En el editor de Apps Script, en el menú de la izquierda, **Servicios → + → Google Classroom API → Añadir**.
2. Pega la versión nueva de `Classroom.gs` (conservando tu `TOKEN`). En **Configuración del proyecto** marca
   «Mostrar el archivo de manifiesto appsscript.json» y pega el contenido de `google-apps-script/appsscript.json`:
   fija el permiso de Classroom de **alumno** (si no, Google puede dar el de profesor y fallar con
   «The caller does not have permission»).
3. Ejecuta **probarEntregadas** y acepta el permiso de Classroom. En el registro verás tus tareas entregadas.
4. Publica una versión nueva (ver abajo).

Si el servicio de Classroom no está activado, el script sigue funcionando igual, solo que no detecta las entregas.

## Si cambias el script

Después de editar `Classroom.gs` hay que publicar otra vez: **Implementar → Gestionar implementaciones → editar (lápiz) →
Versión: Nueva versión → Implementar**. La URL no cambia.

## Seguridad

- La URL con el token **solo está en el servidor** (Supabase). No aparece en el código de la web, ni en Vercel,
  ni en el navegador, ni en la base de datos accesible desde la app.
- El token sigue protegiendo el script de Google: sin él, el script no devuelve nada.
- Si crees que el token se ha filtrado, cambia el `TOKEN` en el script, publica una versión nueva y vuelve a
  conectar la URL nueva desde la app.

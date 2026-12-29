// Historial de actualizaciones de la app (lo más nuevo primero).
// Para añadir una novedad: ponla arriba del todo con la fecha del día y un id nuevo.
// tipo: 'nuevo' | 'mejora' | 'cambio' | 'quitado'

export const NOVEDADES = [
  {
    id: 34,
    fecha: '2026-12-29',
    tipo: 'cambio',
    titulo: 'Sarflow ahora se llama Trazenda',
    texto: 'Nuevo nombre, de «trazar» y «agenda», y nuevo logo. Tu cuenta, tus tareas y tus tablas siguen igual.',
  },
  {
    id: 33,
    fecha: '2026-12-29',
    tipo: 'nuevo',
    titulo: 'Te presentamos a Pósit',
    texto:
      'Trazenda ya tiene personaje: una nota adhesiva que te saluda al entrar, se sienta en el menú, encima de tu nombre, busca contigo si no aparece una tarea y lo celebra cuando terminas todo lo pendiente.',
  },
  {
    id: 32,
    fecha: '2026-12-22',
    tipo: 'nuevo',
    titulo: 'Cinco formas de ver cada tablero',
    texto:
      'En el tablero, pulsa “Vista” y elige entre columnas, lista, tabla, tarjetas o fechas. Cada tablero recuerda la suya: puedes tener el personal en lista y una tabla compartida en columnas. Solo cambia lo que ves tú, no lo que ven los demás miembros.',
  },
  {
    id: 31,
    fecha: '2026-12-22',
    tipo: 'cambio',
    titulo: 'El chat pasa a ser del plan Pro',
    texto:
      'Para leer y escribir en el chat de las tablas compartidas ahora hace falta Trazenda Pro. Los mensajes anteriores no se borran: los volverás a ver al hacerte Pro. Los comentarios de las tareas siguen siendo gratis.',
  },
  {
    id: 30,
    fecha: '2026-12-22',
    tipo: 'nuevo',
    titulo: 'Calendario con todas tus tareas',
    texto:
      'En el menú tienes un nuevo apartado Calendario con las tareas de tu tablero personal y de tus tablas compartidas, cada una en su fecha. Arriba puedes elegir ver todas, solo las personales o solo las compartidas, por mes o por semana. Arrastra una tarea a otro día para cambiar su fecha o pulsa + en un día para crear una nueva.',
  },
  {
    id: 29,
    fecha: '2026-11-30',
    tipo: 'nuevo',
    titulo: 'Trazenda Pro',
    texto:
      'Ya puedes crear tu cuenta tú mismo y hay un plan Pro de 2,99 € al mes (o 29,99 € al año): tablas compartidas y miembros sin límite, foto en las tablas y temas a tu gusto. Todo lo demás sigue gratis. Lo encontrarás en Configuración → Plan.',
  },
  {
    id: 28,
    fecha: '2026-11-29',
    tipo: 'mejora',
    titulo: 'Avisos de mensajes del chat con sonido',
    texto:
      'Cuando alguien escribe en el chat de una de tus tablas, te llega un aviso con un sonidito estés en el apartado que estés; al pulsarlo se abre ese chat. En Configuración → Notificaciones puedes quitar el sonido o activar también los avisos del sistema.',
  },
  {
    id: 27,
    fecha: '2026-11-29',
    tipo: 'nuevo',
    titulo: 'Chat en cada tabla compartida',
    texto:
      'Cada tabla compartida tiene ahora su propio chat: pulsa “Chat” encima del tablero para hablar con los miembros. Los mensajes llegan al momento y el botón muestra cuántos tienes sin leer.',
  },
  {
    id: 26,
    fecha: '2026-11-29',
    tipo: 'nuevo',
    titulo: 'Fotos de perfil y de las tablas compartidas',
    texto:
      'Sube tu foto en Configuración → Perfil: se verá en el menú, en tus comentarios, en las tareas que te asignan y en los miembros de las tablas. El propietario de una tabla compartida también puede ponerle foto desde Compartir.',
  },
  {
    id: 25,
    fecha: '2026-11-28',
    tipo: 'mejora',
    titulo: 'Las tareas de Classroom ya entregadas llegan en Hecho',
    texto: 'Al importar tareas de Classroom, las que ya has entregado entran directamente en Hecho y el resto en Por hacer.',
  },
  {
    id: 24,
    fecha: '2026-11-28',
    tipo: 'nuevo',
    titulo: 'Notificaciones por correo',
    texto:
      'En Configuración → Notificaciones, cada tipo de aviso tiene ahora un interruptor “Correo”. Lo que actives te llega también a tu correo, agrupado en un solo mensaje cada pocos minutos. Hay un botón para enviarte un correo de prueba.',
  },
  {
    id: 23,
    fecha: '2026-11-28',
    tipo: 'mejora',
    titulo: 'Elige qué notificaciones ver',
    texto:
      'En Configuración → Notificaciones puedes activar o desactivar cada tipo de aviso (Classroom, Moodle, tablas compartidas, asignaciones, cambios de estado, comentarios y entregas) y decidir si ver también lo que haces tú.',
  },
  {
    id: 22,
    fecha: '2026-11-28',
    tipo: 'nuevo',
    titulo: 'Novedades',
    texto: 'Esta misma sección: aquí verás todo lo que va cambiando en Trazenda. Un punto en el menú te avisa cuando hay algo nuevo.',
  },
  {
    id: 21,
    fecha: '2026-11-28',
    tipo: 'nuevo',
    titulo: 'Panel de Desarrollo en cada tarea',
    texto:
      'Las tareas con repositorio de GitHub muestran sus ramas, últimos commits y pull requests (con su estado: MERGED, OPEN…). Puedes crear una rama desde la tarea y copiar los comandos de git listos para usar.',
  },
  {
    id: 20,
    fecha: '2026-11-28',
    tipo: 'mejora',
    titulo: 'Vincular un repositorio que ya existe',
    texto: 'Además de crear un repositorio nuevo, ahora puedes pegar el enlace de uno que ya tengas en GitHub.',
  },
  {
    id: 19,
    fecha: '2026-11-28',
    tipo: 'nuevo',
    titulo: 'Asignar tareas a una persona del equipo',
    texto:
      'En las tablas compartidas cada tarea tiene un campo “Asignado a”. La tarjeta muestra las iniciales de quién la tiene y te llega una notificación cuando te asignan algo.',
  },
  {
    id: 18,
    fecha: '2026-11-28',
    tipo: 'nuevo',
    titulo: 'Notificaciones en el resumen',
    texto:
      'Tareas nuevas de Classroom, Moodle y tus tablas compartidas, cambios de estado, comentarios de otras personas y entregas para hoy o mañana. Con contador de nuevas y “Marcar leídas”.',
  },
  {
    id: 17,
    fecha: '2026-11-28',
    tipo: 'mejora',
    titulo: 'Resumen a pantalla completa',
    texto: 'El resumen aprovecha todo el ancho y el alto de la pantalla en ordenador.',
  },
  {
    id: 16,
    fecha: '2026-11-28',
    tipo: 'mejora',
    titulo: 'Empezar una tarea al crear su documento o repositorio',
    texto: 'Si una tarea está en Por hacer y le creas un documento, una hoja, una presentación o un repositorio, pasa sola a En curso.',
  },
  {
    id: 15,
    fecha: '2026-11-27',
    tipo: 'mejora',
    titulo: 'Las entregas de Classroom pasan solas a Hecho',
    texto: 'Cuando entregas una tarea en Google Classroom, en Trazenda se mueve sola a Hecho.',
  },
  {
    id: 14,
    fecha: '2026-11-27',
    tipo: 'nuevo',
    titulo: 'Documento, hoja de cálculo o presentación',
    texto: 'Al crear el archivo de Google de una tarea puedes elegir el tipo. Se guarda en tu Drive, en la carpeta Proyectos.',
  },
  {
    id: 13,
    fecha: '2026-11-27',
    tipo: 'nuevo',
    titulo: 'Repositorio de GitHub por entrega',
    texto: 'Conecta tu cuenta de GitHub y crea con un clic un repositorio privado para cada tarea, con un README con sus datos.',
  },
  {
    id: 12,
    fecha: '2026-11-27',
    tipo: 'quitado',
    titulo: 'Documentos de Word (Office 365)',
    texto: 'Se probó crear documentos de Word en OneDrive para cada tarea, pero se retiró para quedarnos con Google.',
  },
  {
    id: 11,
    fecha: '2026-11-27',
    tipo: 'nuevo',
    titulo: 'Tablas compartidas',
    texto: 'Crea tablas para trabajar en grupo, invita a otras personas y ved los cambios de los demás al momento.',
  },
  {
    id: 10,
    fecha: '2026-11-27',
    tipo: 'cambio',
    titulo: 'Nuevo nombre y logo: Sarflow',
    texto: 'La app estrena nombre e imagen.',
  },
  {
    id: 9,
    fecha: '2026-11-27',
    tipo: 'mejora',
    titulo: 'Enlaces de la tarea a mano',
    texto: 'El documento de Google y el enlace a Classroom o Moodle aparecen como tarjetas en cada tarea.',
  },
  {
    id: 8,
    fecha: '2026-11-27',
    tipo: 'nuevo',
    titulo: 'Asignaturas',
    texto: 'Cada tarea puede tener su asignatura, con un color propio, y el tablero se puede filtrar por ella.',
  },
  {
    id: 7,
    fecha: '2026-11-27',
    tipo: 'nuevo',
    titulo: 'Integración con Moodle',
    texto: 'Conecta el calendario de Moodle y cada entrega se convierte en una tarea. Si el profesor cambia la fecha, se actualiza sola.',
  },
  {
    id: 6,
    fecha: '2026-11-26',
    tipo: 'mejora',
    titulo: 'Arrastrar tareas en cualquier dispositivo',
    texto: 'Mueve las tarjetas entre columnas con el ratón, el dedo o el trackpad. En el móvil también puedes moverlas desde su menú.',
  },
  {
    id: 5,
    fecha: '2026-11-26',
    tipo: 'nuevo',
    titulo: 'Cuentas de usuario',
    texto: 'Cada persona tiene su cuenta y su tablero privado, guardado en la nube para verlo desde cualquier dispositivo.',
  },
  {
    id: 4,
    fecha: '2026-11-26',
    tipo: 'nuevo',
    titulo: 'Configuración y temas',
    texto: 'Personaliza los colores de la app desde Configuración.',
  },
  {
    id: 3,
    fecha: '2026-11-26',
    tipo: 'nuevo',
    titulo: 'Comentarios en las tareas',
    texto: 'Añade notas y comentarios a cada tarea.',
  },
  {
    id: 2,
    fecha: '2026-11-26',
    tipo: 'nuevo',
    titulo: 'Tareas de Google Classroom',
    texto: 'Las tareas que publican tus profesores en Classroom llegan solas al tablero.',
  },
  {
    id: 1,
    fecha: '2026-11-26',
    tipo: 'nuevo',
    titulo: 'Primera versión',
    texto: 'Tablero de proyectos por columnas (Por hacer, En curso, En revisión, Pruebas y Hecho), con prioridades y fechas de entrega.',
  },
]

export const ULTIMA_NOVEDAD = NOVEDADES[0].id

// Última novedad que ha visto cada usuario (para el punto del menú)
const claveVista = (usuarioId) => `novedades_vista_${usuarioId}`
export const leerNovedadVista = (usuarioId) => Number(localStorage.getItem(claveVista(usuarioId)) || 0)
export const marcarNovedadesVistas = (usuarioId) => localStorage.setItem(claveVista(usuarioId), String(ULTIMA_NOVEDAD))

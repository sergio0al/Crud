// Páginas legales: /aviso-legal, /privacidad, /terminos y /cookies (se ven sin iniciar sesión).
// Los datos del titular están en src/legal.js (plantilla: complétalos antes de publicar).
import { IconoLogo, NombreMarca } from './Iconos'
import { PRECIOS } from '../plan'
import { DATOS, DATOS_PENDIENTES, RUTAS_LEGALES } from '../legal'

const CONTENIDOS = { '/aviso-legal': AvisoLegal, '/privacidad': Privacidad, '/terminos': Terminos, '/cookies': Cookies }

export default function Legal({ ruta }) {
  const { titulo } = RUTAS_LEGALES[ruta]
  const Contenido = CONTENIDOS[ruta]
  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="max-w-3xl mx-auto flex items-center gap-3 px-4 h-14">
          <a href="/" className="flex items-center gap-2 font-semibold"><IconoLogo className="size-7" /> <NombreMarca className="h-3.5" /></a>
          <nav className="ml-auto flex flex-wrap gap-x-4 text-sm text-base-content/60">
            {Object.entries(RUTAS_LEGALES).map(([r, p]) => (
              <a key={r} href={r} className={`link link-hover ${r === ruta ? 'text-base-content font-medium' : ''}`}>{p.corto}</a>
            ))}
          </nav>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-4 py-8">
        {DATOS_PENDIENTES && (
          <div role="alert" className="alert alert-warning alert-soft mb-6 text-sm">
            Plantilla sin completar: faltan datos del titular (NIF, dirección, correo). Complétalos en src/legal.js antes de publicar.
          </div>
        )}
        <article className="legal rounded-xl border border-base-300 bg-base-100 p-6 md:p-10">
          <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
          <p className="text-sm text-base-content/60 mt-1">Última actualización: {DATOS.actualizado}</p>
          <Contenido />
        </article>
      </main>
    </div>
  )
}

const H = ({ children }) => <h2 className="text-base font-semibold mt-7 mb-2">{children}</h2>
const P = ({ children }) => <p className="text-sm leading-relaxed text-base-content/80 mb-3">{children}</p>
const L = ({ children }) => <ul className="list-disc pl-5 text-sm leading-relaxed text-base-content/80 mb-3 space-y-1">{children}</ul>

function Titular() {
  return (
    <L>
      <li>Titular: {DATOS.titular}</li>
      <li>NIF: {DATOS.nif}</li>
      <li>Domicilio: {DATOS.domicilio}</li>
      <li>Correo electrónico: {DATOS.correo}</li>
    </L>
  )
}

function AvisoLegal() {
  return (
    <>
      <H>Datos del titular</H>
      <P>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico (LSSI-CE), se informa de los datos del titular de {DATOS.web} («Trazenda»):</P>
      <Titular />
      <H>Objeto</H>
      <P>Trazenda es una aplicación web para organizar tareas y proyectos, individualmente o en tablas compartidas con otras personas. Ofrece un plan gratuito y un plan de pago («Pro»), regulados en los Términos de uso y contratación.</P>
      <H>Propiedad intelectual</H>
      <P>El diseño, el código y la marca Trazenda pertenecen a su titular. Los contenidos que cada usuario crea (tareas, comentarios, mensajes, fotos) son suyos; nos da permiso solo para guardarlos y mostrarlos dentro del servicio.</P>
      <H>Responsabilidad</H>
      <P>Se procura que el servicio funcione sin interrupciones y sin errores, pero no se puede garantizar. El titular no responde del contenido que publiquen los usuarios ni de los servicios de terceros enlazados o conectados (Google Classroom, Moodle, GitHub…).</P>
      <H>Legislación aplicable</H>
      <P>Este aviso se rige por la legislación española. Si eres consumidor, puedes acudir a los tribunales de tu domicilio.</P>
    </>
  )
}

function Privacidad() {
  return (
    <>
      <H>Responsable del tratamiento</H>
      <Titular />
      <H>Qué datos tratamos y para qué</H>
      <L>
        <li><strong>Cuenta:</strong> nombre, correo electrónico y contraseña (cifrada). Para darte acceso y prestar el servicio.</li>
        <li><strong>Contenido:</strong> tareas, comentarios, mensajes del chat, fotos y preferencias. Para mostrártelos a ti y, en las tablas compartidas, a sus miembros.</li>
        <li><strong>Integraciones (opcionales):</strong> si conectas Google Classroom, Moodle o GitHub, los datos necesarios para importar tus tareas o crear repositorios. Las claves se guardan cifradas.</li>
        <li><strong>Pagos (plan Pro):</strong> los gestiona Stripe. Nosotros solo guardamos el identificador de cliente, el estado de la suscripción y su fecha de renovación; nunca los datos de tu tarjeta.</li>
        <li><strong>Correos:</strong> los avisos que actives en Configuración y los necesarios para la cuenta (confirmación, recuperar contraseña).</li>
      </L>
      <H>Base legal</H>
      <P>La ejecución del contrato (prestarte el servicio que pides, gratis o de pago), tu consentimiento para lo opcional (integraciones y avisos por correo, que puedes retirar en cualquier momento) y el cumplimiento de obligaciones legales (facturación).</P>
      <H>Con quién se comparten</H>
      <P>Con los proveedores que hacen funcionar el servicio, que actúan como encargados del tratamiento:</P>
      <L>
        <li>Supabase (base de datos, autenticación y almacenamiento).</li>
        <li>Vercel (alojamiento de la web).</li>
        <li>Stripe (pagos del plan Pro).</li>
        <li>Google (envío de correos y, si lo conectas, Classroom).</li>
      </L>
      <P>Algunos pueden tratar datos fuera del Espacio Económico Europeo; lo hacen con las garantías que exige el RGPD (cláusulas contractuales tipo o el Marco de Privacidad de Datos UE-EE. UU.). No vendemos tus datos ni los usamos para publicidad.</P>
      <H>Cuánto tiempo</H>
      <P>Mientras tengas la cuenta. Si la borras, se eliminan tus datos, salvo los que haya que conservar por ley (por ejemplo, los de facturación, durante los plazos fiscales). El contenido de tablas compartidas que pertenezca a otras personas se mantiene para ellas.</P>
      <H>Tus derechos</H>
      <P>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a {DATOS.correo}. Si crees que no se han respetado, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</P>
      <H>Menores</H>
      <P>Para usar Trazenda hay que tener al menos 14 años. Si eres menor de esa edad, necesitas el consentimiento de tu madre, padre o tutor.</P>
    </>
  )
}

function Terminos() {
  return (
    <>
      <H>El servicio</H>
      <P>Trazenda permite organizar tareas en un tablero personal y en tablas compartidas, con chat, comentarios e integraciones. Para usarlo hay que crear una cuenta y aceptar estos términos.</P>
      <H>Planes</H>
      <L>
        <li><strong>Gratis:</strong> tablero personal sin límite, 1 tabla compartida propia con hasta 3 miembros, comentarios, integraciones y avisos.</li>
        <li><strong>Pro:</strong> tablas compartidas y miembros sin límite, chat en las tablas compartidas, foto en las tablas y temas personalizados. Cuesta {PRECIOS.mensual} al mes o {PRECIOS.anual} al año, IVA incluido.</li>
      </L>
      <H>Pago, renovación y cancelación</H>
      <P>El plan Pro se paga por adelantado con Stripe y se renueva automáticamente al final de cada periodo, hasta que lo canceles. Puedes cancelarlo cuando quieras desde Configuración → Plan → Gestionar suscripción: seguirás siendo Pro hasta el final del periodo ya pagado y no se te volverá a cobrar. Si cambia el precio, te avisaremos antes de la siguiente renovación.</P>
      <H>Derecho de desistimiento</H>
      <P>Como consumidor, tienes 14 días naturales desde la contratación para desistir. Al contratar Pro pides que el servicio empiece en ese momento; si desistes dentro del plazo, se te devolverá la parte proporcional al tiempo que quede, escribiendo a {DATOS.correo}.</P>
      <H>Uso aceptable</H>
      <P>No se permite usar Trazenda para actividades ilegales, para acosar o suplantar a otras personas, para enviar spam ni para intentar acceder a datos de otros usuarios o saturar el servicio. Se podrá suspender la cuenta de quien lo haga.</P>
      <H>Tu contenido</H>
      <P>Lo que creas es tuyo y eres responsable de ello. En las tablas compartidas, sus miembros pueden verlo y editarlo, y el propietario puede quitar miembros y borrar mensajes.</P>
      <H>Disponibilidad y responsabilidad</H>
      <P>El servicio se ofrece tal cual y puede tener interrupciones o cambios. Haz copia de lo que sea importante. La responsabilidad del titular se limita, salvo dolo o culpa grave, a lo pagado en los últimos 12 meses.</P>
      <H>Baja</H>
      <P>Puedes dejar de usar Trazenda cuando quieras y pedir que se borre tu cuenta escribiendo a {DATOS.correo}.</P>
      <H>Ley y tribunales</H>
      <P>Se aplica la ley española. Si eres consumidor, puedes acudir a los tribunales de tu domicilio y a la plataforma europea de resolución de litigios en línea.</P>
    </>
  )
}

function Cookies() {
  return (
    <>
      <H>Qué usamos</H>
      <P>Trazenda no usa cookies de publicidad ni de analítica. Solo guarda en tu navegador (almacenamiento local) lo imprescindible para funcionar:</P>
      <L>
        <li>Tu sesión iniciada (Supabase), para no pedirte la contraseña en cada visita.</li>
        <li>Tus preferencias: tema, filtros del tablero, qué notificaciones y mensajes has visto.</li>
      </L>
      <P>Son técnicas y necesarias para el servicio que pides, así que no requieren consentimiento (artículo 22.2 de la LSSI-CE). Puedes borrarlas desde los ajustes de tu navegador; tendrás que volver a iniciar sesión.</P>
      <H>Terceros</H>
      <P>Al pagar el plan Pro vas a la página de Stripe, que usa sus propias cookies para procesar el pago y prevenir el fraude, según su política de cookies.</P>
    </>
  )
}

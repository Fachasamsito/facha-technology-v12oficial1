# Facha Technology ULTRA v11.0 — ChatGPT Edition

Edición independiente de Facha Technology basada en el proyecto completo v10.2. Conserva los módulos de operación del taller y sustituye el diagnóstico de doble IA por un único motor OpenAI GPT.

## Módulos conservados

- Diagnóstico técnico con OpenAI GPT y búsqueda web integrada.
- Tickets, cobro, clientes, equipos, estados y anticipos.
- Recepción fotográfica y herramientas QR.
- Comprobantes administrativos internos (no son CFDI).
- Tarjetas de lealtad mediante Netlify Blobs.
- Impresiones y copias.
- Panel Pilas / Excel.
- Centro de datos, exportación CSV y respaldos/restauración locales.
- Diseño adaptable para computadora y teléfono.

## Requisitos de Netlify

Repositorio: `facha-technology-v11-chatgpt` (o el nombre que el administrador elija).

- Base directory: vacío.
- Build command: vacío.
- Publish directory: `public`.
- Functions directory: `netlify/functions`.
- Branch: `main`.

El archivo `netlify.toml` ya define la carpeta `public` y `netlify/functions`. No se necesita un build command porque la página es estática y las funciones se despliegan directamente.

## Variables de entorno obligatorias

Configura estas variables en Netlify, con ámbito **Functions** (o disponible para Functions):

- `OPENAI_API_KEY`: clave secreta de OpenAI API.
- `FTX_AI_ACCESS_CODE`: código privado del personal autorizado.

Opcional:

- `OPENAI_MODEL`: modelo disponible para el proyecto. Por defecto `gpt-6.2-sol`. También puede usarse `gpt-6.3-astra` si el proyecto tiene acceso.

No se requiere `GEMINI_API_KEY` en esta edición. Si se conserva en el mismo sitio Netlify para volver temporalmente a la edición Gemini v10.2, esta versión v11 simplemente la ignora.

## Publicación

1. Extrae el ZIP.
2. Sube el contenido de esta carpeta a la raíz del repositorio GitHub. No subas el ZIP como un archivo único.
3. Conecta ese repositorio a un sitio Netlify existente o a un sitio nuevo.
4. Revisa los valores de Publish directory y Functions directory anteriores.
5. Configura `OPENAI_API_KEY` y `FTX_AI_ACCESS_CODE`.
6. Publica y espera a `Published`.

## Prueba de funcionamiento

Abre `/.netlify/functions/gpt-diagnostic` en el navegador. GET devuelve un diagnóstico de disponibilidad que indica si están presentes las variables (sin revelar valores). Luego utiliza el formulario de Diagnóstico IA para enviar una solicitud POST real. Una respuesta GET correcta no comprueba que la clave API tenga crédito ni que el proveedor complete la consulta.

## Costos y límites

Esta aplicación usa OpenAI API, no la sesión de ChatGPT del navegador. El uso de API se factura por separado de una suscripción ChatGPT. La búsqueda web también puede generar cargos de herramientas. Revisa el panel de uso y facturación antes de uso frecuente.

## Privacidad y seguridad

- Las claves nunca se exponen en JavaScript público ni se guardan en GitHub.
- `store: false` se envía a Responses API; consulta las políticas vigentes del proveedor para conocer la retención aplicable.
- No incluyas nombre, teléfono, IMEI, número de serie, contraseñas, códigos de desbloqueo ni datos personales del cliente.
- `FTX_AI_ACCESS_CODE` es una barrera de acceso compartida, no una cuenta individual de usuario.
- El limitador de solicitudes en memoria es una protección básica por instancia y no un límite global distribuido.
- El diagnóstico es documental; no sustituye inspección física ni mediciones de banco.

## Edición Gemini anterior

La edición Gemini + GPT v10.2 se conserva separada en su repositorio anterior. Este ZIP v11.0 elimina las funciones y la interfaz Gemini de esta edición. Para volver a la v10.2, conserva el repositorio anterior y vuelve a vincularlo al sitio Netlify cuando lo decidas.

## Respaldo del taller en la nube (nuevo)
La función `netlify/functions/cloud-backup.mjs` guarda una copia completa del almacenamiento local en Netlify Blobs. En el Centro de Datos usa **Subir respaldo a la nube** después de capturar cambios y **Restaurar desde la nube** en otro equipo. La restauración reemplaza los datos locales incluidos; descarga primero una copia JSON por seguridad. La sincronización es manual, no en tiempo real ni multiusuario.

La función reutiliza `FTX_AI_ACCESS_CODE`, que debe estar configurada como variable privada disponible para Functions. El mismo código autoriza el diagnóstico GPT, las tarjetas de lealtad y los respaldos. No pongas la clave API de OpenAI ni el código privado en el HTML o en GitHub.

## Colores y QR
El color del ticket se cambia en el módulo Tickets y queda guardado en el navegador. El lector de cámara requiere HTTPS, permiso de cámara y que el navegador pueda cargar la biblioteca QR; se añadió entrada manual del contenido QR como alternativa. El QR de reparación puede identificar el registro incluido en el código; no consulta por sí mismo una base central.

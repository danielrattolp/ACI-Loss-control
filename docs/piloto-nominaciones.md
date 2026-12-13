# Piloto de nominaciones en Operaciones

Este corte no reemplaza la aplicación ni las referencias existentes. Se valida
sobre la interfaz y los módulos actuales con datos ficticios. No autoriza
envíos, crea acceso a clientes ni está listo para uso contractual.

## Prueba local, sin credenciales

Desde la raíz de la rama, servir sólo el frontend:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory app
```

Abrir `http://127.0.0.1:8000/?piloto=1`. Usar **Nueva Operación** →
**Precargar desde nominación** → **Cargar ejemplo ficticio** → **Precargar datos**.
Confirmar tipo de los dos productos y dejar el viaje vacío si no consta.
En el segundo paso, elegir módulos y crear la operación. El registro es local,
con claves de almacenamiento independientes y prefijo DEMO. No se debe pegar
correo real, clientes reales ni información sensible en este modo.

El origen recibe inventario de documentos, no bytes ni OCR. El certificado
de prueba refleja las cifras de los productos en el ullage existente,
sin aplicar VEF otra vez ni deducir NSV faltante. No es emitible. El preinforme
combina referencias de origen y el cuestionario de auditoría. El VAR y el
Time Log reutilizan sus pantallas actuales; el Rate/Pumping Log es opcional.

## Antes de pasar a producción

1. Autorización del buzón y alcance de lectura; revisar borrador de acuse y
   aceptación antes de habilitar cualquier envío. No confundir acuse con
   confirmación de capacidad, ni importar remitentes o destinatarios de texto no
   confiable.
2. Reserva de números en servidor, transaccional y compartida entre el flujo
   manual y por correo. Conservar números existentes; acordar rollover.
   Dedupe por ID del mensaje y enmiendas del mismo hilo bajo revisión.
3. Archivos bajo acceso privado por expediente, con extracción OCR trazable
   y validación por campo y página. No versionar PDF de clientes en Git.
4. Comparar cálculo por tanque contra el Excel y tablas aprobadas, separar
   cantidades observadas/estándar y brutas/netas, y validar prueba de arribo,
   STS, tierra y remanentes antes de emitir documentos.

Regresión rápida: `node --test tests/piloto-nominaciones.test.cjs`.

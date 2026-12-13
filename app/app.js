// ===== CONSTANTS =====
const COUNTRY_PREFIXES = {
  CL: { code: 'ACICH',  label: 'Chile' },
  AR: { code: 'ACIAR',  label: 'Argentina' },
  CO: { code: 'ACICO',  label: 'Colombia' },
  EC: { code: 'ACIEC',  label: 'Ecuador' },
  PE: { code: 'ACIPE',  label: 'Perú' },
  CB: { code: 'ACICA',  label: 'Caribe' },
  US: { code: 'ACIUSA', label: 'Estados Unidos' },
};

// Tipos de operación activos (nuevos)
const OP_TYPES = {
  'vef-arribo': {
    label: 'Buque con VEF al Arribo',
    icon: '🛢️',
    desc: 'Medición al arribo con VEF. Concilia origen vs destino con comparativa de VEF.',
    modules: ['resumen-ejec', 'datos-origen', 'key-meeting', 'ullage-arribo', 'vef-comparativo', 'discharge-record', 'termometros', 'checklist', 'var-175', 'vsrr-175', 'hechos-campo', 'reglas', 'incertidumbre', 'auditoria-doc', 'reporte-evolutivo'],
  },
  'completa': {
    label: 'Operación Completa',
    icon: '⚓',
    desc: 'Desde origen hasta destino: BL → descarga → alijes → alijadores a tierra.',
    modules: ['resumen-ejec', 'datos-origen', 'key-meeting', 'ullage-ini-madre', 'ullage-fin-madre', 'ullage-ini-alijador', 'ullage-fin-alijador', 'vef-comparativo', 'discharge-record', 'termometros', 'checklist', 'var-175', 'vsrr-175', 'hechos-campo', 'reglas', 'incertidumbre', 'auditoria-doc', 'reporte-evolutivo'],
  },
  // Legacy — compatibilidad con operaciones existentes
  'vef':      { label: 'Buque con VEF (legacy)', icon: '🛢️', desc: '', modules: ['origen','key-meeting','ullage-inicial','vef','time-log','checklist-inspeccion','summary'] },
  'alije':    { label: 'Alije STS (legacy)',      icon: '⚓', desc: '', modules: ['origen','key-meeting','ullage-inicial','ullage-final','time-log','vef','discharge-record','slops','checklist-madre','checklist-alijador','summary'] },
  'terminal': { label: 'Terminal (legacy)',        icon: '🏭', desc: '', modules: ['origen','key-meeting','ullage-inicial','ullage-final','time-log','vef','discharge-record','slops','checklist-buque','checklist-terminal','summary'] },
};

// Hitos de seguimiento en vivo (tracking del cliente). Orden fijo.
const HITOS = [
  { id: 'nom_recibida',        label: 'Nominación recibida' },
  { id: 'nom_aceptada',        label: 'Nominación aceptada' },
  { id: 'nom_entendimientos',  label: 'Entendimientos de la nominación' },
  { id: 'eta_buque',           label: 'ETA del buque' },
  { id: 'buque_arribado',      label: 'Buque arribado' },
  { id: 'medicion_arribo',     label: 'Medición al arribo' },
  { id: 'buque_atracado',      label: 'Buque recibido / atracado' },
  { id: 'fecha_estimada_op',   label: 'Fecha estimada de operación' },
  { id: 'a_bordo',             label: 'A bordo' },
  { id: 'inicio_op',           label: 'Inicio de operación' },
  { id: 'med_muestreo_calc',   label: 'Medición, Muestreo y cálculo finalizado' },
  { id: 'atestiguamiento',     label: 'Atestiguamiento de análisis' },
  { id: 'lc_finalizado',       label: 'Loss control finalizado' },
];

// Catálogo ampliado de eventos para los hitos por lista desplegable.
const HITO_EXTRA = [
  'End of sea passage', 'Drop anchor Concepción Bay', 'Pilot off', 'Notice of Readiness Tendered',
  'Authorities on board', 'Free pratique granted', 'Surveyor on board', 'Key Meeting', 'H2S measurements',
  'Sampling on board', 'Surveyor off', 'Vessel waiting of Terminal request',
  'Key meeting and UTI equipment inspection', 'Measurement on board', 'Mooring operations to MT CABO TAMAR',
  'Calculation on board', 'NOR accepted for Terminal representative', 'Cargo hoses connected (2x 10")',
  'Vessel awaiting Green Light from maritime authorities', 'Green light for maritime authorities',
  'Alignment ship to ship', 'Discharge operation commenced Iracema Crude Oil', 'Completed discharge Iracema Crude Oil',
  'Discharge operation commenced Sapinhoa Crude Oil', 'Completed discharge Sapinhoa Crude Oil',
  'Final measurements on board', 'Drained', 'Final calculations on board', 'Cargo hoses disconnected',
  'Signed Final documents', 'Vessel dispatched for terminal',
];
function _slug(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
const HITO_CATALOG = (() => {
  const seen = new Set(); const out = [];
  HITOS.forEach(h => { if (!seen.has(h.label)) { seen.add(h.label); out.push({ id: h.id, label: h.label }); } });
  HITO_EXTRA.forEach(l => { if (!seen.has(l)) { seen.add(l); out.push({ id: 'x_' + _slug(l), label: l }); } });
  return out;
})();
const HITO_LABEL = Object.fromEntries(HITO_CATALOG.map(h => [h.id, h.label]));
const SLOT_COUNT = 20;

const MODULE_META = {
  'certificado-piloto': { label: 'Certificado (borrador)', icon: '📄' },
  'auditoria-piloto': { label: 'Auditoría ACI', icon: '✅' },
  'preinforme-piloto': { label: 'Preinforme', icon: '📋' },
  // Nuevos módulos
  'datos-origen':        { label: 'Datos de Origen',      icon: '📦' },
  'ullage-arribo':       { label: 'Ullage Arribo',        icon: '📐' },
  'vef-comparativo':     { label: 'VEF al Arribo',         icon: '⚖️' },
  'discharge-record':    { label: 'Discharge Record',     icon: '📋' },
  'termometros':         { label: 'Termómetros',          icon: '🌡️' },
  'resumen-ejec':        { label: 'Resumen Ejecutivo',    icon: '📋' },
  'var-175':             { label: 'Análisis de Viaje (VAR)', icon: '🧭' },
  'vsrr-175':            { label: 'Reconciliación (VSRR)', icon: '⚖️' },
  'hechos-campo':        { label: 'Hechos de Campo',      icon: '📋' },
  'reglas':              { label: 'Validación Normativa', icon: '🛡️' },
  'incertidumbre':       { label: 'Incertidumbre',        icon: '📊' },
  'auditoria-doc':       { label: 'Auditoría Documental', icon: '🔎' },
  'draft-survey':        { label: 'Draft Survey',         icon: '⚓' },
  'muestreo':            { label: 'Muestreo',             icon: '🧪' },
  'lop-noad':            { label: 'Cartas de Protesta',   icon: '📝' },
  'reporte-evolutivo':   { label: 'Reporte Evolutivo',    icon: '📊' },
  // Legacy
  'origen':               { label: 'Datos Origen',        icon: '📦' },
  'key-meeting':          { label: 'Key Meeting',         icon: '🤝' },
  'ullage-inicial':       { label: 'Ullage Inicial',      icon: '📐' },
  'ullage-final':         { label: 'Ullage Final',        icon: '📏' },
  'vef':                  { label: 'VEF',                 icon: '⚖️' },
  'time-log':             { label: 'Time Log',            icon: '⏱️' },
  'slops':                { label: 'Slops',               icon: '🪣' },
  'checklist-inspeccion': { label: 'Checklist Inspector', icon: '✅' },
  'checklist-madre':      { label: 'Checklist B. Madre',  icon: '✅' },
  'checklist-alijador':   { label: 'Checklist Alijador',  icon: '✅' },
  'checklist-buque':      { label: 'Checklist Buque',     icon: '✅' },
  'checklist-terminal':   { label: 'Checklist Terminal',  icon: '✅' },
  'summary':              { label: 'Summary',             icon: '📊' },
};

// Biblioteca de módulos disponibles para el builder modular
const MODULE_LIBRARY = [
  { type: 'origen',           label: 'Datos de Origen',    icon: '📦', multi: false, desc: 'B/L, GOV, GSV, API en puerto de carga' },
  { type: 'ullage-inicial',   label: 'Ullage Inicial',     icon: '📐', multi: true,  desc: 'Medición antes de la transferencia (Before)' },
  { type: 'ullage-final',     label: 'Ullage Final',       icon: '📏', multi: true,  desc: 'Medición post-transferencia — calcula Δ entregado/recibido' },
  { type: 'vef',              label: 'VEF',                icon: '⚖️', multi: false, desc: 'Vessel Experience Factor (MPMS 17.9)' },
  { type: 'key-meeting',      label: 'Key Meeting',        icon: '🤝', multi: false, desc: 'Acta de reunión pre-inspección' },
  { type: 'time-log',         label: 'Time Log / SOF',     icon: '⏱️', multi: false, desc: 'Cronograma y Statement of Facts' },
  { type: 'discharge-record', label: 'Discharge Record',   icon: '📋', multi: false, desc: 'Registro de descarga / carga' },
  { type: 'slops',            label: 'Slops',              icon: '🪣', multi: false, desc: 'Control de slops' },
  { type: 'checklist',        label: 'Checklist',          icon: '✅', multi: true,  desc: 'Lista de verificación de auditoría' },
  { type: 'resumen-ejec',     label: 'Resumen Ejecutivo',  icon: '📋', multi: false, desc: 'Vista consolidada de toda la operación' },
  { type: 'var-175',          label: 'Análisis de Viaje (VAR)', icon: '🧭', multi: false, desc: 'Conciliación de cantidades — API MPMS 17.5' },
  { type: 'vsrr-175',         label: 'Reconciliación (VSRR)', icon: '⚖️', multi: false, desc: 'Descomposición de pérdida por causa — API MPMS 17.5' },
  { type: 'hechos-campo',     label: 'Hechos de Campo',    icon: '📋', multi: false, desc: 'Métodos y equipos usados — API MPMS 17.5' },
  { type: 'reglas',           label: 'Validación Normativa', icon: '🛡️', multi: false, desc: 'Motor de reglas — tolerancias y LOP/NOAD automáticos' },
  { type: 'incertidumbre',    label: 'Incertidumbre',      icon: '📊', multi: false, desc: 'Bandas de confianza — ISO GUM / MPMS 13' },
  { type: 'auditoria-doc',    label: 'Auditoría Documental', icon: '🔎', multi: false, desc: 'Coherencia interna de cantidades — errores de transcripción' },
  { type: 'draft-survey',     label: 'Draft Survey',       icon: '⚓', multi: false, desc: 'Medición por calado/desplazamiento — API MPMS 17.14 (graneles)' },
  { type: 'muestreo',         label: 'Muestreo',           icon: '🧪', multi: false, desc: 'Toma, sellado y custodia de muestras — API MPMS Cap. 8' },
  { type: 'lop-noad',         label: 'Cartas de Protesta', icon: '📝', multi: false, desc: 'Letters of Protest y NOAD — redacción asistida por IA' },
  { type: 'summary',          label: 'Summary',            icon: '📊', multi: false, desc: 'Resumen y balances de la operación' },
];

const TANK_NAMES = ['1P','1S','2P','2S','3P','3S','4P','4S','5P','5S','6P','6S','SLP','SLS'];

const PRODUCTS = [
  { id: 'crude', label: 'Crudo (Crude Oil)', hasCrudeName: true },
  { id: 'fuel-oil', label: 'Fuel Oil' },
  { id: 'diesel', label: 'Diesel / Gas Oil' },
  { id: 'nafta', label: 'Nafta / Gasolina' },
  { id: 'jet', label: 'Jet / Queroseno' },
  { id: 'lpg', label: 'GLP / LPG' },
  { id: 'lubricants', label: 'Lubricantes' },
  { id: 'other', label: 'Otro' },
];

// ===== CHECKLISTS DATA =====
// Full audit checklist — API MPMS Loss Control Inspector Evaluation
// Format: { section, norm, intro, items: [{q, pq}] }
const CHECKLIST_VESSEL = [
  { section:'1 — Pre-embarco y Documentación Previa', norm:'API MPMS Cap. 17.1 / 17.2',
    intro:'Antes de subir al buque, el inspector debe reunir y revisar toda la documentación de calibración y antecedentes del cargamento. Esta etapa define la calidad de toda la medición posterior.',
    items:[
      {q:'¿Verificó y revisó las tablas de calibración del buque (ullage/innage tables) antes de iniciar mediciones?', pq:'Las tablas de capacidad del buque son la base de todo cálculo de volumen a bordo. Si el inspector usa tablas desactualizadas o incorrectas, cada volumen calculado será erróneo. Cap. 2.8A exige tablas emitidas por organismo reconocido y vigentes. Un error en la tabla es un <b>ERROR SISTEMÁTICO</b>: sesga la ship\'s figure en la misma dirección en todos los tanques.'},
      {q:'¿Solicitó el ullage report del viaje anterior para controlar el historial VEF del buque?', pq:'El VEF (Cap. 17.09) se construye con ≥6 viajes. Revisar el historial permite anticipar si el buque tiene <b>sesgo sistemático documentado</b> y si debe aplicarse VEF para corregirlo. Sin este contexto, el inspector no puede evaluar si la diferencia actual es normal o anómala.'},
      {q:'¿Confirmó la identidad y certificación del Ship\'s Officer responsable de las mediciones?', pq:'Cap. 17.1 exige que las mediciones sean realizadas o supervisadas por personal competente. Una firma de persona no autorizada puede invalidar el documento legalmente en una disputa arbitral.'},
      {q:'¿Verificó la vigencia y calibración de los instrumentos de medición del buque (cintas, termómetros)?', pq:'Instrumentos no calibrados son fuente de <b>ERROR SISTEMÁTICO</b>. Una cinta con desgaste en el gancho introduce un error constante en cada lectura de ullage. API MPMS Cap. 3.1 exige que las cintas cumplan estándares de precisión verificables.'},
      {q:'¿Portaba sus propios instrumentos calibrados y vigentes (cinta, termómetro, densímetro, pasta detectora)?', pq:'El inspector independiente debe realizar mediciones propias para comparar. Si solo acepta las lecturas del buque sin verificación independiente, su función pierde valor. La diferencia entre la cinta del buque y la del inspector es la primera alerta de error sistemático instrumental.'},
      {q:'¿Registró las condiciones ambientales al inicio (viento, estado del mar, lista del buque)?', pq:'Condiciones de mal tiempo y oleaje generan <b>ERRORES NO SISTEMÁTICOS (aleatorios)</b>: la superficie del líquido oscila dificultando lecturas estables. Si las condiciones superan límites de Cap. 3.1, las mediciones son menos confiables y deben documentarse.'},
    ]},
  { section:'2 — Seguridad y Acceso a Bordo', norm:'API MPMS Cap. 17.1 / ISGOTT 6ª Ed.',
    intro:'La seguridad no es solo un requisito regulatorio: un incidente a bordo puede interrumpir la operación, crear responsabilidades legales y afectar la validez de la documentación.',
    items:[
      {q:'¿Utilizó EPP completo al embarcar y durante toda la operación (casco, chaleco, zapatos, guantes, lentes)?', pq:'ISGOTT y las políticas de terminal exigen EPP específico. El incumplimiento puede resultar en retiro del buque, interrumpiendo la operación.'},
      {q:'¿Firmó el registro de ingreso al buque siguiendo el procedimiento ISPS/SMS?', pq:'El código ISPS exige registro de toda persona que ingresa. Este registro también protege al inspector: documenta su presencia y el período exacto de servicio.'},
      {q:'¿Verificó condiciones gas-free antes de abrir manholes o hatches de medición?', pq:'La apertura de tanques puede liberar vapores inflamables o tóxicos (H₂S en crudos amargos). ISGOTT Cap. 7 y API RP 500 exigen verificación con detector de gases antes de abrir.'},
      {q:'¿Usó detector de gases personal al acceder a cubierta de carga durante la operación?', pq:'Un detector personal (4-gas: O₂, LEL, CO, H₂S) es equipo mínimo. Sin él, el inspector no puede detectar atmósfera peligrosa.'},
      {q:'¿Coordinó con el oficial de guardia cada acceso a cubierta de carga y tanques?', pq:'El oficial controla válvulas, purgas y movimiento de carga. Un inspector que actúa sin coordinación puede interferir con maniobras activas.'},
    ]},
  { section:'3 — Medición Ullage Antes de Descarga (OBQ)', norm:'API MPMS Cap. 3.1 / 3.2 / 17.6',
    intro:'La medición inicial establece el volumen On Board Quantity. Es la base del cálculo de cantidad descargada. Errores aquí se propagan directamente a la ship\'s figure final.',
    items:[
      {q:'¿Midió todos los tanques del plan de descarga sin excepción, incluyendo los declarados vacíos?', pq:'Omitir un tanque deja su contenido sin contabilizar. Cap. 17.6 exige medición completa de todos los tanques, incluyendo los declarados vacíos, para confirmar OBQ residual.'},
      {q:'¿Aplicó corrección por trim y escora a cada tanque usando las tablas de corrección del buque?', pq:'<b>ERROR SISTEMÁTICO CLÁSICO</b>: si no se aplica trim correction, tanques de popa quedan sobreestimados y los de proa subestimados, sesgando el total en una dirección consistente. Cap. 3.2 detalla el procedimiento obligatorio.'},
      {q:'¿Realizó mínimo 2 mediciones por tanque, reconciliando diferencias > 3 mm?', pq:'Una sola medición puede estar afectada por oleaje o parallax (<b>ERROR NO SISTEMÁTICO</b>). La repetición reduce incertidumbre aleatoria. Cap. 3.1 recomienda dos lecturas coincidentes dentro de 3 mm.'},
      {q:'¿Verificó que la cinta se posicionó en el datum plate o punto de referencia correcto para cada tanque?', pq:'Medir desde un punto diferente al datum introduce un <b>ERROR SISTEMÁTICO</b> por diferencia de altura. El inspector debe confirmar que usa el mismo punto que figura en las tablas de calibración del tanque.'},
      {q:'¿Midió agua libre con pasta detectora en cada tanque (free water measurement)?', pq:'El agua libre no es parte del producto entregado. Cap. 10.4 exige su medición y sustracción del GOV.'},
      {q:'¿Obtuvo la firma del Ship\'s Officer en cada lectura de ullage al momento de la medición?', pq:'La firma simultánea tiene valor legal diferente a una firma posterior. Cap. 17.1 establece que las mediciones deben ser witnessed por todas las partes.'},
      {q:'¿Verificó que trim y escora del buque se encontraban dentro de los límites de las tablas de corrección?', pq:'Las tablas de corrección tienen rangos de validez. Si el buque está fuera del rango, las correcciones pierden precisión.'},
    ]},
  { section:'4 — Toma de Muestras', norm:'API MPMS Cap. 8.1 / 8.2 / 8.3',
    intro:'La muestra determina la calidad que define el valor del cargamento. Una muestra no representativa puede llevar a disputas de millones de dólares.',
    items:[
      {q:'¿Seleccionó y aplicó el método de muestreo correcto según el tipo de producto y operación?', pq:'Cap. 8.1 establece métodos distintos: running sample para crudos en movimiento, spot para tanques estáticos. Usar el método incorrecto genera muestra sesgada — <b>ERROR SISTEMÁTICO en la calidad</b>.'},
      {q:'¿Tomó la muestra del nivel o zona correcta (superior, media, inferior o all-levels según el producto)?', pq:'Los crudos tienen estratificación: el API puede variar 2–3 grados entre el fondo y la superficie.'},
      {q:'¿Usó frascos limpios, secos, etiquetados correctamente antes de la toma?', pq:'Contaminación del envase o etiqueta errónea puede hacer que la muestra de un buque sea analizada como la de otro.'},
      {q:'¿Documentó número de muestra, tanque, hora, método y responsable en el formulario oficial?', pq:'La trazabilidad es la cadena de custodia de la muestra. Sin documentación completa, la muestra no puede defenderse como representativa ante un arbitraje.'},
      {q:'¿Selló y custodió correctamente las muestras hasta su entrega al laboratorio?', pq:'Una muestra sin sello puede haber sido adulterada. Temperatura de almacenamiento incorrecta puede alterar la composición.'},
      {q:'¿Retuvo una muestra dirimente (referee sample) identificada y sellada por todas las partes?', pq:'La muestra dirimente es el árbitro en caso de resultado disputado. Cap. 8.1 exige retenerla por el tiempo mínimo contractual (usualmente 90 días).'},
    ]},
  { section:'5 — Temperatura y Gravedad API', norm:'API MPMS Cap. 7.1 / 9.1',
    intro:'Temperatura y API determinan el VCF. Un error de 1°F o 0.1 en API puede cambiar el VCF en 0.0001–0.0003, equivalente a cientos de barriles en un cargamento grande.',
    items:[
      {q:'¿Midió temperatura en cada tanque con termómetro calibrado en tres zonas (superior, media, inferior)?', pq:'Cap. 7.1 exige medición por zonas para temperatura representativa. Tomar solo la temperatura superficial sobrestima el promedio en crudos recién cargados — <b>ERROR SISTEMÁTICO</b>.'},
      {q:'¿Registró la temperatura observada en las unidades correctas (°F o °C según el formato del ullage report)?', pq:'La confusión de unidades entre °F y °C produce un VCF completamente erróneo.'},
      {q:'¿Determinó la gravedad API a 60°F con densímetro calibrado sobre muestra representativa?', pq:'Un API incorrecto de solo 0.5 grados puede cambiar el VCF en 0.0005, equivalente a ~100 Bbl en un cargamento de 200,000 Bbl.'},
      {q:'¿Aplicó corrección de temperatura al densímetro según ASTM Tables 1 y 3?', pq:'Si el densímetro se sumerge en muestra a 80°F, la lectura debe corregirse a 60°F. No aplicar esta corrección introduce un <b>ERROR SISTEMÁTICO</b>.'},
      {q:'¿Verificó coherencia entre el API determinado en campo y el certificado de calidad del cargamento cargado?', pq:'Si el API difiere más de 0.3 grados del certificado de origen, debe investigarse antes de usar los valores.'},
    ]},
  { section:'6 — Cálculo VCF / CTL', norm:'API MPMS Cap. 11.1 — Tablas 6A/6B/6C/6D',
    intro:'El VCF convierte el GOV al GSV estándar a 60°F. Es el cálculo más crítico: un VCF erróneo afecta directamente el volumen facturado en todo el cargamento.',
    items:[
      {q:'¿Seleccionó la tabla CTL correcta según el producto (6A crudo, 6B refinados, 6C MTBE, 6D lubricantes)?', pq:'Cada tabla usa una función de expansión térmica diferente. Usar 6B para un crudo puede generar diferencias de VCF de 0.0005–0.001 — <b>ERROR SISTEMÁTICO</b> que afecta todo el cargamento.'},
      {q:'¿Ingresó correctamente el API@60°F y la temperatura observada como entradas a la tabla?', pq:'El VCF es función de dos variables: API y temperatura. Cualquier error en las entradas produce VCF incorrecto.'},
      {q:'¿Verificó el VCF calculado contra el valor del Ship\'s Officer, documentando diferencias > 0.0001?', pq:'Diferencia de 0.0001 en VCF sobre 200,000 GOV Bbl = 20 Bbl. Si supera 0.0002, debe identificarse la causa.'},
      {q:'¿Registró GOV, VCF y GSV correctamente en el ullage report (GOV × VCF = GSV)?', pq:'Errores de transcripción son errores sistemáticos evitables. El auditor debe poder verificar cada GSV independientemente.'},
      {q:'¿Recalculó al menos un tanque completo de forma independiente antes de firmar el ullage report?', pq:'El Ship\'s Officer puede usar software con tablas mal programadas. El inspector debe tener su propio cálculo para detectar discrepancias.'},
    ]},
  { section:'7 — Sellado de Líneas y Válvulas', norm:'API MPMS Cap. 17.6 / 17.1',
    intro:'El sellado garantiza la integridad del cargamento entre medición inicial y final. Válvulas no selladas permiten transferencias no autorizadas.',
    items:[
      {q:'¿Selló válvulas de interconexión entre tanques y líneas no activas antes del inicio de la descarga?', pq:'Las válvulas de interconexión permiten transferir producto entre tanques sin que el inspector lo detecte. Los sellos son la barrera física que previene esta manipulación.'},
      {q:'¿Registró los números de cada sello colocado y verificó el estado de sellos preexistentes?', pq:'El registro de números crea un rastro auditable. Si un sello aparece roto al finalizar, hay evidencia de apertura no autorizada.'},
      {q:'¿Verificó que slop tanks y tanques no declarados estuvieran sellados o aislados?', pq:'Los slop tanks contienen residuos de lavado. Si quedan conectados al sistema de descarga, pueden mezclar slops con el producto.'},
      {q:'¿Inspeccionó el estado de la línea de carga y manifold antes de conectar el brazo de descarga?', pq:'El volumen en la línea de carga entre los tanques y el manifold (line fill) debe cuantificarse.'},
      {q:'¿Cuantificó y documentó correctamente el volumen de line displacement o drenaje de línea?', pq:'El line displacement es la cantidad de producto en las líneas del buque. Sin documentación aparece como diferencia inexplicable.'},
    ]},
  { section:'8 — Monitoreo Durante la Descarga', norm:'API MPMS Cap. 17.6 / Cap. 5',
    intro:'La presencia continua del inspector garantiza que la operación transcurrió conforme al plan. Ausencias no documentadas debilitan la validez de todo el ullage report.',
    items:[
      {q:'¿Permaneció a bordo o en zona de muelle durante toda la operación sin abandonar sin relevo?', pq:'Si el inspector se ausenta sin documentarlo, no puede certificar lo ocurrido en ese período. Cap. 17.1 es explícito: el inspector debe estar presente durante la operación.'},
      {q:'¿Registró hora exacta de inicio, todas las pausas y hora de término de la descarga?', pq:'En disputas de demurrage, el tiempo de descarga documentado tiene valor económico directo.'},
      {q:'¿Monitoreó periódicamente los niveles en los tanques activos para detectar cambios inesperados?', pq:'Una caída repentina de ullage en un tanque no activo indica transferencia no declarada. El monitoreo periódico (cada 30–60 min) es la herramienta para detectar anomalías.'},
      {q:'¿Registró presión en manifold y tasa de flujo durante la operación si había instrumentos disponibles?', pq:'La presión y flujo en el manifold permiten calcular el volumen transferido de forma independiente.'},
      {q:'¿Verificó que no se bombearon slops, agua de lastre o residuos hacia el sistema durante la descarga?', pq:'En operaciones fraudulentas se ha documentado la inyección de agua o slops a la línea de carga para inflar el volumen aparentemente entregado.'},
      {q:'¿Confirmó que solo se descargaron los tanques incluidos en el plan de descarga acordado?', pq:'Descargar tanques adicionales puede incluir producto de otro consignatario o slops.'},
    ]},
  { section:'9 — Medición Ullage Después de Descarga (ROB)', norm:'API MPMS Cap. 3.1 / 3.2 / 17.6',
    intro:'La medición final determina el Remain On Board y por diferencia con la medición inicial la cantidad descargada. Debe ejecutarse con igual rigurosidad.',
    items:[
      {q:'¿Midió todos los tanques después de la descarga, incluyendo los declarados como vacíos?', pq:'Los tanques "vacíos" pueden contener residuos (ROB) que deben documentarse.'},
      {q:'¿Aplicó la misma metodología (mismo punto de referencia, corrección de trim) que en la medición inicial?', pq:'La consistencia metodológica es fundamental: los errores sistemáticos se cancelan al calcular la diferencia SOLO SI ambas mediciones usan el mismo método.'},
      {q:'¿Midió el agua libre final con pasta detectora y la comparó con la medición inicial?', pq:'El agua libre final menos la inicial da la variación durante la descarga. Un aumento significativo puede indicar que se descargó agua junto con el producto.'},
      {q:'¿Aplicó corrección de trim y escora final, verificando que esté dentro del rango de tablas?', pq:'El trim cambia significativamente durante la descarga (de cargado a en lastre). Ignorar este cambio es un <b>ERROR SISTEMÁTICO</b> clásico.'},
      {q:'¿Obtuvo la firma del Ship\'s Officer en el ullage report final antes de desembarcar?', pq:'Sin la firma del Ship\'s Officer, el documento no tiene validez bilateral.'},
      {q:'¿Calculó la ship\'s figure y la comparó con la shore figure antes de firmar?', pq:'La comparación debe hacerse mientras el inspector está a bordo. Una vez que el buque zarpa, la posibilidad de investigación se cierra.'},
    ]},
  { section:'10 — Análisis de Diferencia y Tolerancia', norm:'API MPMS Cap. 17.9 (VEF) / Cap. 12.1 / Cap. 13',
    intro:'El análisis de diferencia es la conclusión técnica de toda la operación. Determina si la discrepancia entre shore y ship es dentro de lo esperable, o si indica un problema real.',
    items:[
      {q:'¿Calculó la diferencia porcentual correctamente: (Shore − Ship) / Ship × 100?', pq:'La fórmula puede variar según el contrato (shore o ship como base). Una inversión del denominador cambia el signo y magnitud.'},
      {q:'¿Aplicó el VEF documentado del buque si estaba disponible y era estadísticamente válido (≥ 6 viajes)?', pq:'El VEF corrige el <b>ERROR SISTEMÁTICO</b> del buque. Cap. 17.09 exige mínimo 6 viajes para que sea estadísticamente representativo.'},
      {q:'¿Verificó si la diferencia cae dentro del rango de tolerancia aplicable a la operación?', pq:'Tolerancias: Shore-Ship en terminal ≤ 0.20% (con VEF) o ≤ 0.50% (sin VEF); STS ≤ 0.30%.'},
      {q:'¿Documentó la metodología completa para llegar a la figura acordada (VEF, tablas, ajustes aplicados)?', pq:'En arbitrajes bajo FOSFA, GAFTA o ICSID, la ausencia de metodología documentada es usualmente fatal.'},
      {q:'¿Identificó y documentó posibles causas técnicas si la diferencia supera la tolerancia aceptable?', pq:'Una diferencia excesiva puede tener causas legítimas o indicar manipulación. El inspector debe documentar su análisis causal.'},
    ]},
  { section:'11 — Errores: Sistemáticos vs. No Sistemáticos', norm:'API MPMS Cap. 13.1 / 13.2',
    intro:'API MPMS Cap. 13 es el marco estadístico de toda la medición de petróleo. Distinguir entre error sistemático y aleatorio es fundamental para saber si una diferencia es real o variación normal.',
    items:[
      {q:'¿Analizó si las diferencias históricas del buque muestran patrón consistente en la misma dirección (error sistemático)?', pq:'<b>ERROR SISTEMÁTICO (Bias)</b>: ocurre siempre en la misma dirección y magnitud similar. El VEF es el mecanismo para cuantificar y corregir este sesgo. <b>Un error sistemático no desaparece promediando más mediciones.</b>'},
      {q:'¿Identificó fuentes de error aleatorio (no sistemático) que pudieron influir en esta operación?', pq:'<b>ERROR NO SISTEMÁTICO (Aleatorio)</b>: varía aleatoriamente alrededor de cero, sin dirección fija. Causas: oleaje, parallax, variación en posición del termómetro. <b>A diferencia del sistemático, el error aleatorio SE REDUCE promediando múltiples mediciones.</b>'},
      {q:'¿Verificó precisión vs. exactitud del instrumental, distinguiendo sesgo (exactitud) de imprecisión (repetibilidad)?', pq:'<b>PRECISIÓN</b> = consistencia de mediciones repetidas (error aleatorio). <b>EXACTITUD</b> = qué tan cerca está el promedio del valor verdadero (error sistemático). Ambos tipos deben evaluarse.'},
      {q:'¿Evaluó si las tablas de calibración del buque son fuente de error sistemático (edad, deformaciones)?', pq:'Con el tiempo, los tanques se deforman por presión y corrosión. Sin recalibración, toda medición acumula un ERROR SISTEMÁTICO. Buques con más de 10–15 años sin recalibración son sospechosos.'},
      {q:'¿Documentó si la diferencia observada es consistente con la incertidumbre de medición esperada?', pq:'Cap. 12.2 y 13.2: <b>Incertidumbre total = √(sesgo² + aleatoria²)</b>. En condiciones normales, la incertidumbre de medición de buque es ±0.15–0.30%.'},
      {q:'¿Distinguió si la diferencia tiene características de error aleatorio (varía sin dirección fija) o sistemático (constante)?', pq:'Si es ALEATORIA → mejorar condiciones, repetir, promediar. Si es SISTEMÁTICA → investigar causa raíz y aplicar VEF o solicitar recalibración.'},
    ]},
  { section:'12 — Documentación y Certificados', norm:'API MPMS Cap. 17.1 / 17.2',
    intro:'Los documentos que emite el inspector son el producto final de su trabajo. Su calidad, completitud y oportunidad determinan si la operación quedó bien documentada para cualquier reclamación futura.',
    items:[
      {q:'¿Emitió el Certificate of Quantity (COQ) con todos los datos requeridos (GOV, VCF, GSV, método, fecha, firmas)?', pq:'El COQ es el documento primario de custody transfer. Campos vacíos o ilegibles invalidan el documento como evidencia.'},
      {q:'¿Emitió el Certificate of Quality (CQL) con resultados de laboratorio o referencia al certificado de origen?', pq:'En la mayoría de los contratos el precio se ajusta por calidad. Sin CQL no hay base documentada para reclamar desvíos.'},
      {q:'¿El ullage report final fue firmado por todas las partes presentes?', pq:'Un ullage report con una sola firma tiene valor unilateral. La firma multilateral convierte el documento en un acuerdo sobre los hechos medidos.'},
      {q:'¿Emitió Letter of Protest cuando correspondía (diferencia excesiva, negativa a firmar, irregularidades)?', pq:'El LoP reserva el derecho a reclamar. Si el inspector omite emitirlo cuando corresponde, puede interpretarse como aceptación.'},
      {q:'¿Entregó copia de todos los documentos al Ship\'s Officer y representantes antes de desembarcar?', pq:'La entrega in-situ crea un registro reconocido por todas las partes.'},
      {q:'¿Reportó a Loss Control/cliente dentro del plazo establecido con informe completo y preciso?', pq:'Muchos contratos tienen plazos de reclamación de 30–60 días. Un reporte tardío puede hacer que el cliente pierda el derecho contractual.'},
      {q:'¿Archivó correctamente toda la documentación original con número de operación?', pq:'Los documentos de custody transfer deben conservarse por el tiempo contractual (usualmente 3–5 años).'},
    ]},
  { section:'13 — Conducta Profesional', norm:'API Código de Ética / Política ACI LATAM',
    intro:'La imparcialidad del inspector es el fundamento de su valor. Un inspector percibido como parcial invalida toda su documentación.',
    items:[
      {q:'¿Actuó con imparcialidad e independencia frente a las presiones del buque y de la terminal?', pq:'Un inspector que reporta solo lo favorable al cliente pierde credibilidad ante la contraparte. La objetividad incluye reportar hechos adversos al cliente.'},
      {q:'¿Comunicó en tiempo real a Loss Control cualquier irregularidad o hallazgo adverso?', pq:'Algunas situaciones requieren decisión inmediata del cliente. Un reporte solo al finalizar puede llegar demasiado tarde.'},
      {q:'¿Registró todas las acciones relevantes en el diario de operaciones con hora exacta?', pq:'El log de campo es la memoria objetiva. Entradas vagas, sin hora o incompletas no sirven como evidencia.'},
      {q:'¿Se negó a aceptar instrucciones del buque o terminal que contravenían los procedimientos API MPMS?', pq:'La negativa a proceder incorrectamente debe documentarse indicando quién solicitó la desviación.'},
      {q:'¿El informe final es internamente coherente (valores del cuerpo del informe coinciden con los certificados emitidos)?', pq:'Inconsistencias internas sugieren errores de transcripción o, en casos graves, alteración de documentos.'},
    ]},
];

const CHECKLIST_TERMINAL = [
  { section: 'Documentación de Tierra', items: [
    'Tablas de calibración de tanques de tierra disponibles y vigentes',
    'Certificados de medidores de flujo actualizados',
    'Certificado de calibración de equipos de medición',
    'Procedimiento de recepción de la terminal disponible',
    'Autorización de recepción de producto emitida',
  ]},
  { section: 'Medición de Tanques en Tierra', items: [
    'Medición antes de inicio (opening gauge) documentada',
    'Temperatura del producto en tanques registrada',
    'Free water en tanques de recepción verificada',
    'Nivel de tanques dentro de capacidad de recepción',
    'Calibración de referencia verificada (reference gauge)',
    'Techo flotante en posición correcta (si aplica)',
  ]},
  { section: 'Equipos y Sistemas de Tierra', items: [
    'Brazos de carga / mangueras inspeccionadas sin daños',
    'Medidores de flujo en línea calibrados',
    'Sistema de válvulas de tierra verificado',
    'Bombas de recepción operativas',
    'Sistema anti-mezcla verificado (si aplica)',
    'Drenaje y bunding en área de manifold inspeccionado',
  ]},
  { section: 'Seguridad', items: [
    'Permiso de trabajo en caliente (si aplica)',
    'Puesta a tierra del buque verificada',
    'Extintores disponibles en área de operación',
    'Sistema contra incendio de terminal operativo',
    'Salidas de emergencia despejadas',
    'Canal de comunicación con sala de control establecido',
  ]},
];

const CHECKLIST_LIGHTER = [
  { section: 'Documentación del Alijador', items: [
    'Certificados del buque alijador vigentes',
    'Manual de calibración de tanques del alijador disponible',
    'Equipos de medición calibrados a bordo del alijador',
    'Plan de estiba del alijador actualizado',
    'ISPS Code — acceso controlado verificado',
  ]},
  { section: 'Compatibilidad de Operación STS', items: [
    'Distancia mínima de seguridad entre buques acordada',
    'Fenders (defensas) en número y condición adecuados',
    'Amarras de STS correctamente colocadas',
    'Conexión de manguera STS inspeccionada y sin fugas',
    'Comunicación entre buques establecida (VHF)',
    'Checklists ISGOTT de amarre STS completadas por ambas partes',
  ]},
  { section: 'Tanques del Alijador', items: [
    'Medición de ullage en tanques vacíos antes del inicio',
    'Free water verificada en tanques del alijador',
    'Trim y escora del alijador dentro de parámetros',
    'Capacidad disponible verificada vs. carga a transferir',
  ]},
  { section: 'Seguridad STS', items: [
    'Guardias en ambos manifolds durante la operación',
    'Sistema de parada de emergencia coordinado entre buques',
    'Luces de posición y señales nocturnas verificadas (si noche)',
    'Condiciones meteorológicas evaluadas (viento, swell)',
    'Capitán de guardia en puente del buque madre',
  ]},
];

// ===== STATE =====
const ACI_NOM_PILOT = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('piloto') === '1';
const ACI_OPS_KEY = ACI_NOM_PILOT ? 'aci_pilot_ops_v1' : 'aci_ops';
const ACI_COUNTERS_KEY = ACI_NOM_PILOT ? 'aci_pilot_counters_v1' : 'aci_counters';
function aciFetch(...args) {
  return ACI_NOM_PILOT ? Promise.resolve(new Response(null, { status: 503 })) : fetch(...args);
}
let state = {
  view: 'home',
  currentOpId: null,
  currentModule: null,
  currentAlijoIdx: 0,
  modal: null,
  modalStep: 1,
  modalData: {},
  filterClient: '',
};

// ===== STORAGE =====
function loadOps() {
  try { return JSON.parse(localStorage.getItem(ACI_OPS_KEY) || '[]'); } catch { return []; }
}
function saveOps(ops) {
  try { localStorage.setItem(ACI_OPS_KEY, JSON.stringify(ops)); } catch(e) {
    if (e.name === 'QuotaExceededError' || e.code === 22) alert('Almacenamiento local lleno. Las fotos se guardan en el servidor pero pueden perderse al recargar. Elimina imágenes antiguas o exporta la operación.');
  }
  if (ACI_NOM_PILOT) return;
  aciFetch('/api/ops', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': _aciSessionToken() }, body: JSON.stringify(ops) }).catch(() => {});
}
function loadCounters() {
  try { return JSON.parse(localStorage.getItem(ACI_COUNTERS_KEY) || '{}'); } catch { return {}; }
}
function saveCounters(c) {
  localStorage.setItem(ACI_COUNTERS_KEY, JSON.stringify(c));
  if (ACI_NOM_PILOT) return;
  aciFetch('/api/counters', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) }).catch(() => {});
}

// Al iniciar: carga desde servidor y sincroniza localStorage
async function syncFromServer() {
  if (ACI_NOM_PILOT) return;
  try {
    const [opsRes, cntRes] = await Promise.all([
      aciFetch('/api/ops', { headers: { 'X-ACI-Session': _aciSessionToken() } }),
      aciFetch('/api/counters')
    ]);
    if (opsRes.ok) {
      const ops = await opsRes.json();
      if (Array.isArray(ops) && ops.length > 0) {
        localStorage.setItem(ACI_OPS_KEY, JSON.stringify(ops));
      }
    }
    if (cntRes.ok) {
      const cnt = await cntRes.json();
      if (cnt && Object.keys(cnt).length > 0) {
        localStorage.setItem(ACI_COUNTERS_KEY, JSON.stringify(cnt));
      }
    }
  } catch (_) {}
}
function nextCode(countryKey) {
  const yy = String(new Date().getFullYear()).slice(-2);
  const counters = loadCounters();
  const prefix = COUNTRY_PREFIXES[countryKey].code;
  // Global sequential (never resets)
  counters[countryKey] = (counters[countryKey] || 0) + 1;
  // Per-year counter (for stats)
  const yearKey = `${countryKey}_${yy}`;
  counters[yearKey] = (counters[yearKey] || 0) + 1;
  saveCounters(counters);
  return `${prefix}-${yy}-${String(counters[countryKey]).padStart(3, '0')}`;
}
function getOp(id) { return loadOps().find(o => o.id === id); }

// ===== GUARDADO POR OPERACIÓN (PUT + bloqueo optimista) =====
// Cola por operación: agrupa ediciones rápidas, un PUT en vuelo a la vez,
// y maneja el 409 (otro usuario guardó primero) recargando la versión fresca.
const _pendingSaves = {};   // id -> op más reciente por guardar
const _savingNow    = {};   // id -> hay un PUT en vuelo
const _saveTimers   = {};   // id -> timer de debounce
let _conflictShown  = false;

function _writeLocal(op) {
  const ops = loadOps();
  const idx = ops.findIndex(o => o.id === op.id);
  if (idx >= 0) ops[idx] = op; else ops.unshift(op);
  try { localStorage.setItem(ACI_OPS_KEY, JSON.stringify(ops)); }
  catch(e) { if (e.name === 'QuotaExceededError' || e.code === 22)
    alert('Almacenamiento local lleno. Elimina imágenes antiguas o exporta la operación.'); }
}
function _bumpLocalVersion(id, v) {
  const ops = loadOps();
  const o = ops.find(x => x.id === id);
  if (o) { o._v = v; try { localStorage.setItem(ACI_OPS_KEY, JSON.stringify(ops)); } catch(_){} }
}
function _applyServerOp(fresh) {
  if (!fresh || !fresh.id) return;
  const ops = loadOps();
  const idx = ops.findIndex(o => o.id === fresh.id);
  if (idx >= 0) ops[idx] = fresh; else ops.unshift(fresh);
  try { localStorage.setItem(ACI_OPS_KEY, JSON.stringify(ops)); } catch(_){}
  if (state.currentOpId === fresh.id) render();
}
function _flushSave(id) {
  if (_savingNow[id]) return;
  const op = _pendingSaves[id];
  if (!op) return;
  delete _pendingSaves[id];
  _savingNow[id] = true;
  // usar la versión más fresca conocida localmente
  const stored = loadOps().find(o => o.id === id);
  if (stored && stored._v != null) op._v = stored._v;
  aciFetch('/api/ops', { method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-ACI-Session': _aciSessionToken() },
    body: JSON.stringify(op) })
    .then(async res => {
      if (res.status === 409) {
        const data = await res.json().catch(() => ({}));
        _applyServerOp(data.op);
        delete _pendingSaves[id];  // descartar edición en conflicto
        if (!_conflictShown) {
          _conflictShown = true;
          alert('Esta operación fue actualizada por otro usuario. Se recargó la versión más reciente — revisa tu último cambio.');
          setTimeout(() => { _conflictShown = false; }, 3000);
        }
      } else if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data._v) _bumpLocalVersion(id, data._v);
      }
    })
    .catch(() => {})
    .finally(() => { _savingNow[id] = false; if (_pendingSaves[id]) _flushSave(id); });
}
function saveOp(op) {
  _writeLocal(op);                 // inmediato: UI y localStorage
  if (ACI_NOM_PILOT) return;
  _pendingSaves[op.id] = op;       // encolar para el servidor
  clearTimeout(_saveTimers[op.id]);
  _saveTimers[op.id] = setTimeout(() => _flushSave(op.id), 350);  // debounce
}
function newOpId() { return 'op_' + Date.now() + '_' + Math.random().toString(36).slice(2,7); }

// ===== MODULAR BUILDER HELPERS =====

// Extrae el tipo base de una clave de módulo: 'ullage-0' → 'ullage', 'origen' → 'origen'
function moduleType(key) { return key.replace(/-\d+$/, ''); }

// Label visible de un módulo (custom o default)
function moduleLabel(op, key) {
  const customLabel = (op.modules || {})[key]?._label;
  if (customLabel) return customLabel;
  // Claves legacy
  if (MODULE_META[key]) return MODULE_META[key].label;
  // Nuevas claves tipo 'ullage-0', 'checklist-0', etc.
  const t = moduleType(key);
  const lib = MODULE_LIBRARY.find(m => m.type === t);
  const n = parseInt(key.split('-').pop(), 10);
  if (lib?.multi) return `${lib.label} ${n + 1}`;
  return lib?.label || key;
}

// Devuelve el moduleOrder efectivo (nuevo o derivado de la operación legacy)
function resolveModuleOrder(op) {
  if (op.moduleOrder && op.moduleOrder.length) return op.moduleOrder;
  // Compatibilidad: derivar desde OP_TYPES
  if (op.type && OP_TYPES[op.type]) return OP_TYPES[op.type].modules;
  return ['summary'];
}

// Siguiente clave disponible para un tipo multi: 'ullage' → 'ullage-0', 'ullage-1', ...
function nextModuleKey(op, type) {
  const order = resolveModuleOrder(op);
  const existing = order.filter(k => moduleType(k) === type).map(k => parseInt(k.split('-').pop(), 10) || 0);
  let n = 0;
  while (existing.includes(n)) n++;
  return `${type}-${n}`;
}

// Data inicial para una instancia nueva de módulo
function initModuleInstance(type) {
  const tanks = TANK_NAMES.map(n => ({ name: n, ullage: '', tcf: '', tov: '', temp: '', api: '', bsw: '', fw: '', gov: '', gsv: '' }));
  const ullTanks = () => TANK_NAMES.map(n => ({ name: n, refHeight: '', measured: '', api: '', temp: '', vcf: '', gsv: '', tcv: '' }));
  const emptyQty = () => ({ gsv:'', tcv:'', fw:'', api:'', bsw:'', densityAt15:'', densityAt60:'', m3At15:'', longTons:'', metricTons:'' });

  if (type === 'datos-origen') return {
    blNumber:'', blDate:'', loadPort:'', loadTerminal:'', loadBerth:'',
    bl: emptyQty(),
    vefOrigen: { voyages: [], notes: '' },
    ullageOrigen: { tanks: ullTanks(), notes:'' },
    notes:'',
  };
  if (type === 'ullage-arribo') return {
    header: { vessel:'', voyage:'', terminal:'', date:'', port:'', product:'', ourRef:'', yourRef:'' },
    tanks: TANK_NAMES.map(n => ({ name:n, measured:'', ullageInn:'', tov:'', fwInn:'', fw:'', gov:'', api:'', temp:'', vcf:'', gsv:'' })),
    summary: {},
    totals: emptyQty(),
    docs: { vessel:[], surveyor:[], aci:[] },
    media: [],
    notes:'',
  };
  if (type === 'vef-comparativo') return {
    voyages: [], notes: '',
  };
  if (type === 'var-175') return {
    // B/L (tierra carga) y VEF se auto-cargan en vivo desde otros módulos.
    // Aquí solo se guardan los datos manuales + estados + análisis.
    meta: { tripType: 'importacion', unit: 'BBL' },
    outturn:   { tcv:'', fw:'', gsv:'', bsw:'', nsv:'', api:'' }, // tierra descarga (línea 2)
    vesselDep: { gsv:'' },  // A — buque al zarpe
    obqLoad:   { gsv:'' },  // B — OBQ total en carga
    vesselArr: { gsv:'' },  // K — buque al arribo
    robDisch:  { gsv:'' },  // L — ROB total en descarga
    // estado por bloque: 'cargado' | 'na' | 'pendiente'
    states: { outturn:'pendiente', vesselDep:'pendiente', obqLoad:'na', vesselArr:'pendiente', robDisch:'na' },
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'vsrr-175') return {
    // Reconciliación: total (Outturn NSV − B/L NSV) del VAR se descompone en causas.
    otherDiff: '',
    causes: { evaporation:'', onboard:'', contraction:'', robUndetected:'', lineFill:'', measurement:'' },
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'hechos-campo') return {
    items: {},   // { [itemId]: { load, disch, obs } }
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'reglas') return { notes:'', iaAnalysis:'', iaDate:'' };  // solo cálculo
  if (type === 'auditoria-doc') return { notes:'', iaAnalysis:'', iaDate:'' };  // solo cálculo
  if (type === 'resumen-ejec') return { notes:'', iaAnalysis:'', iaDate:'' };  // solo agregación
  if (type === 'lop-noad') return {
    letters: [],   // { type, date, by, to, subject, body, status }
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'muestreo') return {
    method:'', point:'',
    samples: [
      { type:'Primaria',            taken:true,  seal:'', custodian:'', obs:'' },
      { type:'Retención Buque',     taken:true,  seal:'', custodian:'', obs:'' },
      { type:'Retención Tierra',    taken:true,  seal:'', custodian:'', obs:'' },
      { type:'Arbitraje (Referee)', taken:false, seal:'', custodian:'', obs:'' },
    ],
    retentionDays:'90', densityMethod:'', swMethod:'',
    firstFoot:false, lineSample:false,
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'draft-survey') return {
    opType: 'descarga',
    initial: { fwd:'', aft:'', mid:'', displacement:'', density:'1.025', deduct:{ ballast:'', freshWater:'', fuelOil:'', dieselOil:'', lubeOil:'', others:'' } },
    final:   { fwd:'', aft:'', mid:'', displacement:'', density:'1.025', deduct:{ ballast:'', freshWater:'', fuelOil:'', dieselOil:'', lubeOil:'', others:'' } },
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'incertidumbre') return {
    // Incertidumbres estándar relativas (%) por fuente — valores típicos editables.
    components: { gauging:'0.10', temperature:'0.03', density:'0.05', vcf:'0.02', water:'0.02', tables:'0.15' },
    coverageFactor: '2',   // k=2 ≈ 95% confianza
    notes:'', iaAnalysis:'', iaDate:'',
  };
  if (type === 'discharge-record') return {
    enabled: true,
    startDate:'', startTime:'',
    records: [],   // [{ time:'', volPumped:'', pressure:'', observations:'' }]
    notes:'',
  };
  if (type === 'termometros') return {
    enabled: true,
    date:'', startTime:'', endTime:'',
    vessel:   { id:'', calibDate:'', tempF:'' },
    surveyor: { id:'', calibDate:'', tempF:'' },
    aci:      { id:'', calibDate:'', tempF:'' },
    generalRemarks:'', sigInspector:'', sigVesselRep:'',
    photos:[],
  };
  if (type === 'reporte-evolutivo') return { notes:'' };
  if (type === 'key-meeting')      return { date:'', time:'', location:'', attendees:[], answers:{}, acta:'', notes:'' };
  if (type === 'time-log')         return { events:[], notes:'' };
  if (type === 'ullage' || type === 'ullage-inicial')
    return { tanks: JSON.parse(JSON.stringify(tanks)), trim:'', list:'', notes:'', avgTemp:'', avgApi:'', avgBsw:'', vcfTabla:'6A', tempUnit:'C' };
  if (type === 'ullage-final')
    return { tanks: JSON.parse(JSON.stringify(tanks)), trim:'', list:'', notes:'', avgTemp:'', avgApi:'', avgBsw:'', vcfTabla:'6A', pairedWith:'', tempUnit:'C' };
  if (type === 'vef')              return { shoreGSV:'', vesselGSV:'', vef:'', notes:'', voyages:[] };
  if (type === 'slops')            return { before:{ tanks:[] }, after:{ tanks:[] }, notes:'' };
  if (type === 'checklist')        return { items: makeChecklistData(CHECKLIST_VESSEL), inspector:'', date:'', signature:'' };
  if (type === 'summary')          return { notes:'' };
  return {};
}

// Agrega un módulo al op y retorna el nuevo op
function addModuleToOp(op, type) {
  const lib = MODULE_LIBRARY.find(m => m.type === type);
  if (!lib) return op;
  const order = [...resolveModuleOrder(op)];
  // Singleton: no duplicar
  if (!lib.multi && order.some(k => moduleType(k) === type)) return op;
  const key = lib.multi ? nextModuleKey(op, type) : type;
  // Insertar antes de 'summary' si existe
  const summaryIdx = order.lastIndexOf('summary');
  if (summaryIdx >= 0) order.splice(summaryIdx, 0, key);
  else order.push(key);
  const modules = { ...(op.modules || {}), [key]: initModuleInstance(type) };
  return { ...op, moduleOrder: order, modules };
}

// Elimina un módulo del op
function removeModuleFromOp(op, key) {
  const order = resolveModuleOrder(op).filter(k => k !== key);
  const modules = { ...(op.modules || {}) };
  delete modules[key];
  return { ...op, moduleOrder: order, modules };
}

function initModuleData(type) {
  const tanks = TANK_NAMES.map(n => ({ name: n, ullage: '', tcf: '', tov: '', temp: '', api: '', bsw: '', fw: '', gov: '', gsv: '' }));
  const emptyQty = () => ({ tov:'', gov:'', gsv60F:'', m3_15:'', m3_20:'', bbl:'', tmVac:'', tmAir:'', longTons:'', shortTons:'', gallons:'', api:'', bsw:'', temp:'', vcf:'' });
  return {
    'origen': {
      loadPort: '', loadTerminal: '', loadBerth: '', loadDate: '',
      blNumber: '', blDate: '', blRef: '',
      bl: emptyQty(),
      shore: { ...emptyQty(), vef: '', tankDetails: '', notes: '' },
      shipFigureOrigin: { ...emptyQty(), vef: '', notes: '' },
      notes: '',
    },
    'key-meeting':    { date: '', time: '', location: '', attendees: [], topics: [], notes: '', decisions: '' },
    'ullage-inicial': { tanks: JSON.parse(JSON.stringify(tanks)), trim: '', list: '', notes: '', avgTemp:'', avgApi:'', avgBsw:'', vcfTabla:'6A' },
    'ullage-final':   { tanks: JSON.parse(JSON.stringify(tanks)), trim: '', list: '', notes: '', avgTemp:'', avgApi:'', avgBsw:'', vcfTabla:'6A' },
    'vef':            { shoreGSV: '', vesselGSV: '', vef: '', notes: '', voyages: [] },
    'time-log':       { events: [], pumpRate: '', startTime: '', hoses: 1, notes: '' },
    'discharge-record': { bl: { qty: '', api: '', bsw: '', temp: '' }, pumpLog: [], notes: '' },
    'slops': { before: { tanks: [] }, after: { tanks: [] }, notes: '' },
    'checklist-inspeccion': { items: makeChecklistData(CHECKLIST_VESSEL), inspector: '', date: '', signature: '' },
    'checklist-madre':      { items: makeChecklistData(CHECKLIST_VESSEL), inspector: '', date: '', signature: '' },
    'checklist-alijador':   { items: makeChecklistData(CHECKLIST_LIGHTER), inspector: '', date: '', signature: '' },
    'checklist-buque':      { items: makeChecklistData(CHECKLIST_VESSEL), inspector: '', date: '', signature: '' },
    'checklist-terminal':   { items: makeChecklistData(CHECKLIST_TERMINAL), inspector: '', date: '', signature: '' },
    'summary': { notes: '' },
  };
}

function makeChecklistData(template) {
  return template.map(sec => ({
    section: sec.section,
    norm: sec.norm || '',
    intro: sec.intro || '',
    items: sec.items.map(item => {
      const isObj = typeof item === 'object';
      return { text: isObj ? item.q : item, pq: isObj ? item.pq : '', val: '', comment: '' };
    }),
  }));
}

function initAlijo() {
  return {
    id: newOpId(),
    vessel: { name: '', imo: '' },
    modules: initModuleData('alije'),
  };
}

// ===== CALCULATIONS =====

// ─── API MPMS Chapter 11.1 (2004) — VCF ────────────────────────────────────
// Temperatura de entrada en °F; referencia siempre 60 °F.
// Tablas: 6A crudos, 6B productos refinados, 6C MTBE, 6D lubricantes.

const _REF_F   = 60.0068749;       // temperatura de referencia (MPMS 11.1)
const _DELTA   = 0.01374979547;    // constante corrección cuadrática
const _WATER60 = 999.016;          // densidad agua a 60 °F kg/m³

// Corrección de temperatura de equilibrio (polinomio Horner grado 9)
function _equilF(tF) {
  const tC = (tF - 32) / 1.8;
  const x  = tC / 630;
  const b  = ((-0.148759 + (-0.267408 + (1.08076 + (1.269056 + (-4.089591 +
              (-1.871251 + (7.438081 + (-3.536296*x)*x)*x)*x)*x)*x)*x)*x)*x);
  return (tC - b) * 1.8 + 32;
}

// Densidad a 60 °F (kg/m³) desde API gravity
function _rho60(api) { return 141.5 / (api + 131.5) * _WATER60; }

// Núcleo de cálculo
function _vcfCore(api, tObsF, alpha60, alphaFn, denomFactor) {
  const rho0 = _rho60(api);
  const fpm  = (_DELTA / 2) * alpha60;
  const rhoT = rho0 * (1 + (Math.exp(fpm*(1+0.8*fpm))-1) /
                           (1 + fpm*(1+1.6*fpm)*denomFactor));
  const aT   = alphaFn(rhoT);
  const dT   = _equilF(tObsF) - _REF_F;
  return Math.round(Math.exp(-aT * dT * (1 + 0.8*aT*(dT+_DELTA))) * 1e5) / 1e5;
}

// Tabla 6A — Crudos generalizados
function vcfTable6A(api, tempF) {
  const r = _rho60(api);
  return _vcfCore(api, tempF, 341.0957/(r*r), r2 => 341.0957/(r2*r2), 2);
}

// Tabla 6B — Productos refinados (sub-rangos por densidad)
function vcfTable6B(api, tempF) {
  const rho = _rho60(api);
  let K0, K1, K2, den;
  if      (rho >= 838.3127)                 { K0=103.872;  K1=0.2701;   K2=0; }
  else if (rho >= 787.5195)                 { K0=330.301;  K1=0;        K2=0; }
  else if (rho >= 770.352)                  { K0=1489.067; K1=0;        K2=-0.0018684; }
  else if (rho >= 610.6)                    { K0=192.4571; K1=0.2438;   K2=0; }
  else return null;
  const aFn = r => K0/(r*r) + K1/r + K2;
  den = (2*K0 + K1*rho) / (K0 + (K1 + K2*rho)*rho);
  return _vcfCore(api, tempF, aFn(rho), aFn, den);
}

// Tabla 6C — MTBE (factor térmico fijo 0.000789)
function vcfTable6C(api, tempF) {
  return _vcfCore(api, tempF, 0.000789, () => 0.000789, 1);
}

// Tabla 6D — Lubricantes
function vcfTable6D(api, tempF) {
  const r = _rho60(api);
  return _vcfCore(api, tempF, 0.34878/r, r2 => 0.34878/r2, 1);
}

// vcfCalc(api, tempF, tabla) — tabla: '6A'|'6B'|'6C'|'6D' (default 6A)
// Temperature is rounded to 1 decimal per MPMS 11.1 (precision of field measurements)
function vcfCalc(api, tempF, tabla = '6A') {
  if (!api || tempF == null) return null;
  const t = Math.round(tempF * 10) / 10;  // ROUND(T, 1) per MPMS convention
  switch (tabla) {
    case '6B': return vcfTable6B(api, t);
    case '6C': return vcfTable6C(api, t);
    case '6D': return vcfTable6D(api, t);
    default:   return vcfTable6A(api, t);
  }
}

// Density at 15°C from API gravity (kg/m³)
function apiToDensity15(api) {
  if (!api) return 0;
  return 141.5 / (api + 131.5) * 999.016;
}

// Full quantity summary from GOV, avg temp (°F), API, BS&W
function calcAllQuantities(govM3, avgTempF, api60, bswPct, tabla = '6A') {
  if (!govM3 || govM3 <= 0 || !api60 || avgTempF == null) return null;

  const vcf60F  = vcfCalc(api60, avgTempF, tabla);        // to 60°F (tabla seleccionada)
  // Para 15°C y 20°C: mismo algoritmo con referencia ajustada en °F
  const _vcfRef = (refF) => {
    const r   = _rho60(api60);
    const a60 = 341.0957 / (r*r);
    const fpm = (_DELTA/2)*a60;
    const rT  = r*(1+(Math.exp(fpm*(1+0.8*fpm))-1)/(1+fpm*(1+1.6*fpm)*2));
    const aT  = 341.0957/(rT*rT);
    const dT  = _equilF(avgTempF) - refF;
    return Math.round(Math.exp(-aT*dT*(1+0.8*aT*(dT+_DELTA)))*1e5)/1e5;
  };
  const vcf15C  = _vcfRef(59.0);   // 15°C ≈ 59°F
  const vcf20C  = _vcfRef(68.0);   // 20°C = 68°F

  const gsv60F  = govM3 * vcf60F;   // m³ @ 60°F (15.556°C)
  const gsv15C  = govM3 * vcf15C;   // m³ @ 15°C
  const gsv20C  = govM3 * vcf20C;   // m³ @ 20°C

  const bswFrac = (bswPct || 0) / 100;
  const nsv60F  = gsv60F * (1 - bswFrac);
  const nsv15C  = gsv15C * (1 - bswFrac);

  const bbl60F  = gsv60F * 6.289811;  // 1 m³ = 6.289811 BBL
  const gallons = bbl60F * 42;         // 42 gal/bbl

  const rho15   = apiToDensity15(api60);  // kg/m³
  const tmVac   = nsv15C * rho15 / 1000;  // MT vacuum
  const tmAir   = tmVac - 0.0011 * nsv15C;  // buoyancy correction
  const longTons = tmAir / 1.016047;
  const shortTons = tmAir / 0.90718474;

  const vcf60F_val = vcf60F.toFixed(7);
  const ctpl       = vcf60F_val;  // simplified: CPL ≈ 1 for gas-free crude

  return { gsv60F, gsv15C, gsv20C, nsv60F, nsv15C, bbl60F, gallons,
           rho15, tmVac, tmAir, longTons, shortTons,
           vcf60F, vcf15C, vcf20C, ctpl };
}

function calcGSV(tov, api, tempF, bsw) {
  if (!tov || !api || !tempF) return '';
  const vcf = vcfCalc(parseFloat(api), parseFloat(tempF));
  const gov = parseFloat(tov) * (1 - parseFloat(bsw || 0) / 100);
  return (gov * vcf).toFixed(3);
}
function calcVEF(shore, vessel) {
  if (!shore || !vessel || parseFloat(vessel) === 0) return '';
  return (parseFloat(shore) / parseFloat(vessel)).toFixed(4);
}
function ullageTotal(tanks, field) {
  return tanks.reduce((s, t) => s + (parseFloat(t[field]) || 0), 0);
}
function fmt(n, dec = 3) { return n != null && !isNaN(n) ? n.toLocaleString('es', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : '—'; }
function fmt6(n) { return fmt(n, 6); }

// ===== RENDER ENGINE =====
function render() {
  const app = document.getElementById('app');
  app.innerHTML = buildLayout();
}

function buildLayout() {
  const ops = loadOps();
  const op = state.currentOpId ? getOp(state.currentOpId) : null;
  return `
    <div class="topbar">
      <span class="topbar-logo" style="cursor:pointer" data-action="go-home">ACI<span> Loss Control</span></span>
      <span class="topbar-tagline">Sistema Operacional${ACI_NOM_PILOT ? " · PILOTO AISLADO" : ""}</span>
      <div class="topbar-spacer"></div>
      <button class="topbar-btn" data-action="open-new-op">+ Nueva Operación</button>
    </div>
    <div class="layout">
      ${buildSidebar(ops, op)}
      <div class="main">
        ${state.view === 'consultor' ? buildConsultorView() : state.view === 'clientes' ? buildClientesView() : state.view === 'alertas' ? buildAlertasView(ops) : state.view === 'kb' ? buildKnowledgeBase() : state.view === 'fleet' ? buildFleetIntelligence(ops) : state.view === 'home' ? buildHome(ops) : op ? buildOpDetail(op) : buildHome(ops)}
      </div>
    </div>
    ${state.modal ? buildModal() : ''}
  `;
}

function buildSidebar(ops, currentOp) {
  return `
    <div class="sidebar">
      <div style="padding:12px 10px 4px">
        ${ACI_NOM_PILOT ? '<div class="sidebar-item" data-action="go-home">Operaciones de prueba</div>' : `<div class="sidebar-item ${state.view==='consultor'?'active':''}" data-action="open-consultor">
          <span class="icon">🤖</span> Consultor IA
        </div>
        <div class="sidebar-item ${state.view==='home'&&!currentOp?'active':''}" data-action="go-home">
          <span class="icon">🏠</span> Operaciones
        </div>
        <div class="sidebar-item ${state.view==='clientes'?'active':''}" data-action="open-clientes">
          <span class="icon">👥</span> Acceso Clientes
        </div>
        <div class="sidebar-item ${state.view==='alertas'?'active':''}" data-action="open-alertas">
          <span class="icon">📲</span> Alertas Teléfono
        </div>
        <div class="sidebar-item ${state.view==='kb'?'active':''}" data-action="open-kb">
          <span class="icon">📚</span> Base de Conocimiento
        </div>
        <div class="sidebar-item ${state.view==='fleet'?'active':''}" data-action="open-fleet">
          <span class="icon">📈</span> Inteligencia de Flota
        </div>`}
      </div>
      <div class="sidebar-section" style="margin-top:8px">Operaciones</div>
      <div style="padding:0 12px 8px">
        <input id="sidebar-search" class="field-input" style="width:100%;padding:7px 10px;font-size:12px" placeholder="🔍 Buscar código, buque, cliente…"
          value="${(state.opSearch||'').replace(/"/g,'&quot;')}" oninput="state.opSearch=this.value;renderSidebarOps()">
      </div>
      <div class="sidebar-ops" id="sidebar-ops">
        ${sidebarOpsHTML(ops, currentOp)}
      </div>
    </div>`;
}

// Lista de operaciones del sidebar (filtrable) — separada para refrescar sin re-render completo.
function sidebarOpsHTML(ops, currentOp) {
  const q = (state.opSearch || '').toLowerCase().trim();
  const list = q ? ops.filter(op => {
    const hay = [op.code, op.vessel && op.vessel.name, op.vessel && op.vessel.imo, getClient(op)].join(' ').toLowerCase();
    return hay.includes(q);
  }) : ops;
  if (!ops.length) return '<div style="padding:16px;font-size:12px;color:var(--muted);text-align:center">Sin operaciones</div>';
  if (!list.length) return '<div style="padding:16px;font-size:12px;color:var(--muted);text-align:center">Sin coincidencias</div>';
  return list.map(op => `
    <div class="sidebar-op-item ${currentOp && currentOp.id === op.id ? 'active' : ''}" data-action="open-op" data-id="${op.id}">
      <div class="sidebar-op-code">${op.code}</div>
      <div class="sidebar-op-vessel">${op.vessel.name || '—'}</div>
      <div class="sidebar-op-type">${(getClient(op) || (OP_TYPES[op.type] && OP_TYPES[op.type].label) || '')}</div>
    </div>`).join('');
}
function renderSidebarOps() {
  const el = document.getElementById('sidebar-ops');
  if (el) el.innerHTML = sidebarOpsHTML(loadOps(), getOp(state.currentOpId));
}

// ===== BASE DE CONOCIMIENTO NORMATIVA =====
// Índice curado de normas (título + alcance, sin texto con copyright).
// Fundamenta las citas del Consultor y sirve de referencia al inspector.
// Ediciones = las que posee ACI en su biblioteca licenciada (verificado).
const KNOWLEDGE_BASE = [
  { org:'API MPMS — Marina (Cap. 17)', color:'#1a2f5a', items:[
    { ref:'17.1',   title:'Guidelines for Marine Inspection', ed:'7ª Ed., Feb 2022', scope:'Buenas prácticas de inspección marina; pre-transfer conference; roles.' },
    { ref:'17.2',   title:'Measurement of Cargoes On Board Tank Vessels', ed:'Ene 2023', scope:'Ullage/innage; correcciones por trim y escora; medición a bordo.' },
    { ref:'17.3',   title:'Identification of Free Waters', ed:'Reaf. Jul 2021', scope:'Origen del agua libre asociada a movimientos de cargo.' },
    { ref:'17.4',   title:'Quantification of Small Volumes (OBQ/ROB)', ed:'Sep 2016', scope:'OBQ/ROB; fórmula de cuña (wedge) para tanques parcialmente llenos.' },
    { ref:'17.5',   title:'Voyage Analysis & Reconciliation (VAR/VSRR)', ed:'5ª Ed., Jul 2025', scope:'Conciliación de cantidades del viaje; comparaciones tierra/buque; reconciliación de pérdida por causa.' },
    { ref:'17.6',   title:'Fullness of Pipelines', ed:'Sep 2022', scope:'Verificación de líneas llenas entre buque y tierra.' },
    { ref:'17.9',   title:'Vessel Experience Factor (VEF)', ed:'Jul 2019', scope:'Cálculo del VEF; viajes calificantes; bandas de aceptación.' },
    { ref:'17.11',  title:'Closed & Restricted Equipment (EI HM 52)', ed:'3ª Ed., Ene 2024', scope:'Medición y muestreo con equipos cerrados; STS.' },
    { ref:'17.14.1',title:'Bulk Cargoes by Draft Survey (Ocean)', ed:'Oct 2019', scope:'Medición por calado en graneleros — base del futuro módulo Draft Survey.' },
  ]},
  { org:'API MPMS — Cálculo, VCF e incertidumbre', color:'#2e7d32', items:[
    { ref:'11.1',   title:'Temperature & Pressure VCF', ed:'Addendum 2, May 2019', scope:'Corrección de volumen; tablas 6A/6B/6C/6D; conversión GOV→GSV→NSV — base del motor termodinámico.' },
    { ref:'11.2.4', title:'Temperature Correction NGL/LPG', ed:'2ª Ed., Jun 2019', scope:'Tablas 23E/24E/53E/54E para NGL y LPG.' },
    { ref:'12.1.1', title:'Static Petroleum Quantities (Tanks & Vessels)', ed:'Feb 2019', scope:'Procedimientos y secuencia de cálculo de cantidades estáticas; redondeo.' },
    { ref:'13.1',   title:'Statistical Aspects of Measuring & Sampling', ed:'Jun 1985', scope:'Base estadística de medición y muestreo.' },
    { ref:'13.3',   title:'Measurement Uncertainty', ed:'Reaf. Dic 2022', scope:'Incertidumbre de medición; alineado con ISO GUM — base del motor de incertidumbre.' },
  ]},
  { org:'API MPMS — Temperatura, muestreo y calidad', color:'#b8901f', items:[
    { ref:'7',      title:'Temperature Determination', ed:'Feb 2012', scope:'Métodos de temperatura; tolerancia de verificación entre equipos.' },
    { ref:'7.2',    title:'Portable Electronic Thermometers', ed:'Reaf. Oct 2023', scope:'Termómetros electrónicos portátiles.' },
    { ref:'8.1',    title:'Manual Sampling', ed:'Sep 2022', scope:'Muestreo manual de petróleo y productos.' },
    { ref:'8.2',    title:'Automatic Sampling', ed:'Sep 2022', scope:'Muestreo automático en línea.' },
    { ref:'9.1',    title:'Density / API Gravity (Hydrometer)', ed:'4ª Ed., May 2025', scope:'Densidad y gravedad API por hidrómetro.' },
    { ref:'10.3',   title:'Water & Sediment by Centrifuge', ed:'Dic 2022', scope:'Determinación de agua y sedimento (S&W) por centrifugación.' },
    { ref:'10.9',   title:'Water by Coulometric Karl Fischer', ed:'Jun 2018', scope:'Agua en crudos por Karl Fischer coulométrico.' },
  ]},
  { org:'API MPMS — Aforo, custodia y pérdidas', color:'#7a4fb5', items:[
    { ref:'2.8A',   title:'Calibration of Tanks on Ships/Barges', ed:'Reaf. Nov 2023', scope:'Calibración de tanques de buques y barcazas.' },
    { ref:'3.1A',   title:'Manual Gauging', ed:'Errata Ene 2021', scope:'Aforo manual de petróleo y productos.' },
    { ref:'18.1',   title:'Custody Transfer from Lease Tanks (Truck)', ed:'Reaf. Sep 2023', scope:'Transferencia de custodia desde tanques.' },
    { ref:'19.5',   title:'Atmospheric Emissions — Marine/Land Transfer', ed:'2ª Ed., Jul 2023', scope:'Pérdidas evaporativas en operaciones de transferencia.' },
    { ref:'23.1',   title:'Reconciliation of Pipeline Quantities', ed:'Jun 2016', scope:'Reconciliación de cantidades en ductos.' },
  ]},
];

// Conceptos clave por capítulo — redactados con nuestras palabras (hechos y
// procedimientos técnicos, no son texto con copyright). Alimentan al Consultor IA.
const KB_CONCEPTS = [
  { ref:'17.5', title:'Análisis y Reconciliación de Viaje (VAR)', points:[
    'Objetivo: conciliar lo cargado (B/L) contra lo desembarcado (outturn) y explicar la diferencia aparente del viaje.',
    'Comparaciones: tierra-tierra (B/L vs outturn), buque/tierra en carga, buque/tierra en descarga, y buque en tránsito (zarpe vs arribo).',
    'Tierra teórica = figura del buque ÷ VEF (estima lo esperado en tierra).',
    'Convención de signo: ganancia positiva, pérdida negativa (recibido − cargado).',
    'Tolerancia de pérdida de transporte: ±0.5% suele usarse como referencia, pero es contractual — la norma prioriza el análisis, no un aprobado/reprobado fijo.',
  ]},
  { ref:'17.5 · VSRR', title:'Reconciliación de pérdida por causa', points:[
    'Cuando el VAR no explica la diferencia, se descompone en causas: evaporación, pérdida a bordo (clingage/líneas), contracción volumétrica, ROB no detectado, error de llenado de línea y error de medición.',
    'La cantidad ajustada resulta de restar las causas explicadas; el residual debe tender a cero.',
  ]},
  { ref:'11.1', title:'Factores de Corrección de Volumen (VCF)', points:[
    'Corrige el volumen observado a temperatura estándar (60°F / 15°C) según densidad y expansión térmica del fluido.',
    'Tablas: 6A crudos · 6B productos refinados · 6C especiales · 6D lubricantes.',
    'Secuencia: GOV × VCF = GSV; GSV × (1 − S&W) = NSV. El agua libre (FW) se excluye del GSV; TCV = GSV + FW.',
    'La gravedad API se convierte a densidad; la temperatura se redondea según la convención de la norma.',
  ]},
  { ref:'17.9', title:'Vessel Experience Factor (VEF)', points:[
    'Ratio histórico que compara la figura del buque contra tierra en múltiples viajes; corrige el sesgo consistente del casco.',
    'Mínimo 5 viajes calificantes. Se rechazan: descargas contra figura de buque, post-dique, cambio de tablas de aforo, y gross error >2%.',
    'Banda de aceptación ±0.3% alrededor del ratio medio.',
    'Se aplica a la figura del buque para estimar la cantidad esperada en tierra.',
  ]},
  { ref:'13.3', title:'Incertidumbre de Medición', points:[
    'Combina las incertidumbres estándar de fuentes independientes por raíz de la suma de cuadrados (RSS).',
    'Incertidumbre expandida U = k · uc; k=2 ≈ 95% de confianza.',
    'Fuentes típicas: aforo, temperatura, densidad, VCF, agua, tablas de aforo.',
    'Una diferencia es significativa solo si supera la incertidumbre combinada de la comparación; si no, es ruido de medición.',
  ]},
  { ref:'7', title:'Determinación de Temperatura', points:[
    'Equipos: termómetro electrónico portátil (PET), termómetro de copa, sensores ATG.',
    'Verificación entre equipos con tolerancia usual ≤0.5°F.',
    'Medir cada tanque individualmente y a varios niveles (superior/medio/inferior).',
  ]},
  { ref:'17.4', title:'OBQ / ROB', points:[
    'OBQ: cantidad a bordo antes de cargar. ROB: remanente a bordo tras descargar.',
    'Fórmula de cuña (wedge) para volúmenes pequeños en tanques con trim, bajo el punto de contacto.',
    'Distinguir líquido de no líquido; descontar del TCV según corresponda.',
  ]},
  { ref:'17.1 · 17.2', title:'Medición marina', points:[
    'Pre-transfer conference (key meeting) antes de la operación: acuerda métodos, equipos y responsabilidades.',
    'Ullage/innage con correcciones por trim y escora por tanque, usando tablas de aforo certificadas.',
  ]},
  { ref:'8', title:'Muestreo', points:[
    'Muestreo manual (thief/beaker) y automático (in-line sampler); punto y niveles acordados.',
    'Sets: muestra primaria, retención de buque, retención de tierra y arbitraje (referee).',
    'Etiquetado, sellado numerado, almacenamiento y período de retención definidos.',
  ]},
  { ref:'9.1', title:'Densidad / Gravedad API', points:[
    'Hidrómetro o termohidrómetro; se mide a temperatura conocida y se corrige a 15°C / 60°F.',
    'Relación: API = (141.5 / densidad relativa @60°F) − 131.5.',
  ]},
  { ref:'10.3 · 10.9', title:'Agua y Sedimento (S&W)', points:[
    'Métodos: centrífuga (10.3/10.4), destilación, y Karl Fischer coulométrico (10.9) para agua.',
    'El S&W se descuenta del GSV para obtener el NSV (cantidad neta vendible).',
  ]},
  { ref:'17.11', title:'Ship-to-Ship (STS) — EI HM 52', points:[
    'Alije buque-buque con equipos cerrados/restringidos (UTI/ATG) con certificado vigente.',
    'Registrar la diferencia en tránsito (in-transit difference) entre buque madre y receptor.',
    'Definir buque de control de la tasa; STS plan firmado por ambos Masters.',
  ]},
  { ref:'17.14', title:'Medición por Calado (Draft Survey)', points:[
    'Cantidad por desplazamiento del buque: lecturas de calado antes y después de la operación.',
    'Correcciones por trim, escora y densidad del agua; deducibles (constante, lastre, combustible, aguas).',
    'Aplica a graneles — base del futuro módulo Draft Survey.',
  ]},
  { ref:'12.1.1', title:'Cálculo de Cantidades Estáticas', points:[
    'Secuencia y redondeo para tanques y buques: TOV → GOV → GSV → NSV.',
    'Descontar OBQ/ROB y agua libre según corresponda.',
  ]},
  { ref:'2.8 · 3.1', title:'Aforo y Calibración', points:[
    'Tablas de aforo (capacity tables) certificadas del buque/tanque; verificar alturas de referencia.',
    'Aforo manual con cinta certificada; corrección por temperatura de la cinta y del líquido.',
  ]},
];

function buildKnowledgeBase() {
  return `
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="font-size:18px;margin-bottom:4px">📚 Base de Conocimiento Normativa</div>
      <div style="font-size:13px;color:var(--muted)">Índice y conceptos clave de las normas que aplica la plataforma. El Consultor IA razona desde estos conceptos y cita capítulo y sección.</div>
      <div class="info-box" style="margin-top:12px">Contiene el <strong>alcance</strong> y los <strong>conceptos técnicos</strong> (definiciones, procedimientos, umbrales) redactados por ACI — no el texto literal de las normas. Para el texto oficial, consulta tu edición licenciada.</div>
    </div>

    <div class="card">
      <div class="card-title">🎯 Conceptos clave por capítulo</div>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${KB_CONCEPTS.map(c => `
          <div style="border:1px solid var(--line);border-radius:10px;padding:12px 14px">
            <div style="font-size:13px;font-weight:700;color:var(--ink)"><span style="color:var(--sea)">${c.ref}</span> — ${c.title}</div>
            <ul style="margin:8px 0 0;padding-left:18px;font-size:12.5px;color:var(--ink);line-height:1.55">
              ${c.points.map(p => `<li style="margin:3px 0">${p}</li>`).join('')}
            </ul>
          </div>`).join('')}
      </div>
    </div>
    ${KNOWLEDGE_BASE.map(grp => `
      <div class="card">
        <div class="card-title" style="color:${grp.color}">${grp.org}</div>
        <div style="overflow-x:auto"><table class="data-table" style="min-width:640px">
          <thead><tr><th style="width:110px">Referencia</th><th style="width:230px">Título</th><th>Alcance</th></tr></thead>
          <tbody>
            ${grp.items.map(it => `<tr>
              <td style="font-weight:700;color:${grp.color};font-size:12px;white-space:nowrap">${it.ref}</td>
              <td style="font-size:12px;font-weight:600">${it.title}</td>
              <td style="font-size:12px;color:var(--muted)">${it.scope}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>`).join('')}
    <div class="card" style="background:linear-gradient(135deg,var(--paper),var(--line2))">
      <div style="font-size:12px;color:var(--muted)">El Consultor IA está instruido para <strong>citar el capítulo/sección específico</strong>, distinguir norma de interpretación, y no inventar cifras ni citas.</div>
    </div>`;
}

// ===== INTELIGENCIA DE FLOTA =====
// Analiza todas las operaciones juntas: tendencias de pérdida por buque,
// crudo y terminal, más detección de outliers. La data acumulada como activo.
function fleetMetrics(ops) {
  const rows = [];
  for (const op of ops) {
    const bl  = (op.modules && op.modules['datos-origen'] && op.modules['datos-origen'].bl) || {};
    const arr = (op.modules && op.modules['ullage-arribo'] && op.modules['ullage-arribo'].totals) || {};
    const dor = (op.modules && op.modules['datos-origen']) || {};
    const blG = parseFloat(bl.gsv), arrG = parseFloat(arr.gsv);
    const delta = (!isNaN(blG) && !isNaN(arrG) && blG) ? (arrG - blG) / blG * 100 : null;
    rows.push({
      code: op.code || '—',
      vessel: (op.vessel && op.vessel.name) || '—',
      client: getClient(op) || '—',
      crude: (op.product && (op.product.crudeName || op.product.type)) || '—',
      port: (dor.destination && dor.destination.portName) || op.port || '—',
      date: dor.inspectionDate || op.createdAt || '',
      blG: isNaN(blG) ? null : blG,
      delta,
    });
  }
  return rows;
}
function _fleetGroup(rows, keyFn) {
  const m = {};
  for (const r of rows) { if (r.delta == null) continue; const k = keyFn(r) || '—'; (m[k] = m[k] || []).push(r.delta); }
  return Object.entries(m)
    .map(([k, arr]) => ({ k, avg: arr.reduce((a, b) => a + b, 0) / arr.length, n: arr.length }))
    .sort((a, b) => a.avg - b.avg);
}

function buildFleetIntelligence(allOps) {
  // Filtro por cliente (segregación)
  const clients = [...new Set(allOps.map(getClient).filter(Boolean))].sort();
  const filter = state.fleetClient || '';
  const ops = filter ? allOps.filter(o => {
    const c = getClient(o).toLowerCase(), f = filter.toLowerCase();
    return c && (c.includes(f) || f.includes(c));
  }) : allOps;

  const rows = fleetMetrics(ops);
  const withData = rows.filter(r => r.delta != null);
  const n = withData.length;
  const fmtP = v => v == null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(3) + '%';
  const dColor = v => v == null ? 'var(--muted)' : (v < -0.5 ? '#c62828' : v > 0.1 ? '#1565c0' : '#2e7d32');

  const controls = `<div class="card" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
    <label class="field-label" style="margin:0">Cliente</label>
    <select class="field-input" style="width:auto;min-width:180px" data-action="fleet-filter">
      <option value="">— Toda la flota —</option>
      ${clients.map(c => `<option value="${c}" ${filter===c?'selected':''}>${c}</option>`).join('')}
    </select>
    ${filter ? `<button class="btn btn-ghost btn-sm" data-action="fleet-filter-clear">✕ Limpiar</button>` : ''}
    <span style="flex:1"></span>
    <button class="btn btn-secondary btn-sm" data-action="fleet-pdf">⬇ Descargar PDF</button>
  </div>`;

  if (!n) {
    return `<div class="card"><div class="card-title" style="font-size:18px">📈 Inteligencia de Flota</div></div>
      ${controls}
      <div class="card"><div class="info-box" style="margin:0">${filter ? 'Este cliente no tiene operaciones con datos de custodia cargados.' : 'Aún no hay operaciones con B/L y arribo cargados para analizar.'}</div></div>`;
  }

  const avg = withData.reduce((s, r) => s + r.delta, 0) / n;
  const worst = withData.reduce((w, r) => (w == null || r.delta < w.delta) ? r : w, null);
  const totalGsv = withData.reduce((s, r) => s + (r.blG || 0), 0);
  const outliers = withData.filter(r => Math.abs(r.delta) > 0.5).sort((a, b) => a.delta - b.delta);

  const maxMag = Math.max(0.001, ...withData.map(r => Math.abs(r.delta)));

  // Alertas proactivas — motor de reglas sobre cada operación
  const alerts = [];
  for (const op of ops) {
    let f = [];
    try { f = computeRules(op); } catch (_) {}
    f.forEach(x => { if (x.status === 'fail' || (x.status === 'warn' && x.action)) alerts.push({ code: op.code || '—', status: x.status, label: x.label, detail: x.detail, action: x.action }); });
  }
  alerts.sort((a, b) => (a.status === 'fail' ? 0 : 1) - (b.status === 'fail' ? 0 : 1));
  const chrono = [...withData].sort((a, b) => String(a.date).localeCompare(String(b.date)));

  // Valor entregado
  const price = parseFloat(state.fleetPrice) || 0;
  const totalDiscBbl = withData.reduce((s, r) => s + Math.abs((r.blG || 0) * (r.delta || 0) / 100), 0);
  const valueUsd = totalDiscBbl * price;
  let lopsCount = 0;
  ops.forEach(o => { lopsCount += ((o.modules && o.modules['lop-noad'] && o.modules['lop-noad'].letters) || []).length; });
  const nfi = v => Math.round(v).toLocaleString('en-US');

  const groupCard = (title, groups) => {
    const gmax = Math.max(0.001, ...groups.map(g => Math.abs(g.avg)));
    return `<div class="card">
      <div class="card-title">${title}</div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${groups.map(g => `
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:150px;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${g.k}">${g.k} <span style="color:var(--muted)">(${g.n})</span></div>
            <div style="flex:1;height:16px;background:var(--line2);border-radius:4px;position:relative;overflow:hidden">
              <div style="position:absolute;left:0;top:0;height:100%;width:${Math.abs(g.avg)/gmax*100}%;background:${dColor(g.avg)};border-radius:4px"></div>
            </div>
            <div style="width:80px;text-align:right;font-family:monospace;font-size:12px;color:${dColor(g.avg)};font-weight:600">${fmtP(g.avg)}</div>
          </div>`).join('')}
      </div>
    </div>`;
  };

  const kpi = (val, label, color) => `<div style="flex:1;min-width:130px;text-align:center;background:var(--white);border:1px solid var(--line);border-radius:10px;padding:14px">
    <div style="font-size:22px;font-weight:800;color:${color||'var(--ink)'}">${val}</div>
    <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.4px;margin-top:2px">${label}</div></div>`;

  return `
    <div class="card" style="margin-bottom:16px">
      <div class="card-title" style="font-size:18px;margin-bottom:4px">📈 Inteligencia de Flota${filter ? ' · <span style="color:var(--amber)">'+filter+'</span>' : ''}</div>
      <div style="font-size:13px;color:var(--muted)">Análisis de las ${n} operaciones con datos de custodia. Tendencias de pérdida/ganancia por buque, crudo y terminal — la data acumulada de ACI como activo estratégico.</div>
    </div>
    ${controls}

    <div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap">
      ${kpi(n, 'Operaciones analizadas')}
      ${kpi(fmtP(avg), 'Δ GSV promedio', dColor(avg))}
      ${kpi(worst ? worst.code : '—', 'Peor operación', '#e46a63')}
      ${kpi(Math.round(totalGsv).toLocaleString('en-US'), 'GSV total (BBL)')}
    </div></div>

    <div class="card" style="background:linear-gradient(135deg,var(--panel2),var(--white))">
      <div class="card-title">💰 Valor entregado por ACI</div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap">
        <label class="field-label" style="margin:0">Precio del crudo (USD/BBL)</label>
        <input class="field-input" style="width:130px" type="number" step="0.01" value="${state.fleetPrice||''}" placeholder="Ej: 70" data-action="fleet-price">
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        ${kpi(nfi(totalDiscBbl)+' BBL', 'Discrepancias cuantificadas')}
        ${kpi(price ? '$'+nfi(valueUsd) : '—', 'Valor en riesgo gestionado', '#4fbf7a')}
        ${kpi(outliers.length, 'Casos fuera de rango', '#e46a63')}
        ${kpi(lopsCount, 'Cartas de protesta', '#d4a54a')}
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:10px">La diferencia volumétrica que la inspección de ACI <strong>cuantificó y documentó</strong> × precio del crudo — el valor que tu control protege para el cliente. ${!price?'Ingresa un precio para estimarlo en USD.':''}</div>
    </div>

    <div class="card">
      <div class="card-title">⚠️ Alertas — requieren atención</div>
      ${alerts.length ? `<div style="display:flex;flex-direction:column;gap:8px">
        ${alerts.slice(0,14).map(a => `<div style="display:flex;align-items:center;gap:10px;padding:8px 11px;border-radius:8px;background:${a.status==='fail'?'rgba(228,106,99,.1)':'rgba(212,165,74,.1)'};border:1px solid ${a.status==='fail'?'rgba(228,106,99,.3)':'rgba(212,165,74,.3)'}">
          <span style="font-family:monospace;font-size:11px;color:var(--amber);min-width:118px">${a.code}</span>
          <span style="font-size:12px;flex:1">${a.label} — <span style="color:var(--muted)">${a.detail}</span></span>
          <span style="font-size:11px;font-weight:600;color:${a.status==='fail'?'var(--red)':'var(--amber)'};white-space:nowrap">${a.action||''}</span>
        </div>`).join('')}
      </div>` : '<div style="color:#4fbf7a;padding:6px 0;font-size:13px">✓ Sin alertas — toda la flota dentro de parámetros.</div>'}
    </div>

    ${groupCard('Δ promedio por buque', _fleetGroup(rows, r => r.vessel))}
    ${groupCard('Δ promedio por crudo', _fleetGroup(rows, r => r.crude))}
    ${groupCard('Δ promedio por terminal / puerto', _fleetGroup(rows, r => r.port))}

    <div class="card">
      <div class="card-title">Tendencia del Δ GSV (cronológica)</div>
      <div style="display:flex;align-items:flex-end;gap:6px;height:120px;padding-top:8px;border-bottom:1px solid var(--line2)">
        ${chrono.map(r => { const h = Math.min(100, Math.abs(r.delta)/maxMag*100); return `<div style="flex:1;display:flex;align-items:flex-end;justify-content:center;height:100%" title="${r.code}: ${fmtP(r.delta)}">
          <div style="width:100%;max-width:28px;height:${h}%;min-height:2px;background:${dColor(r.delta)};border-radius:3px 3px 0 0"></div>
        </div>`; }).join('')}
      </div>
      <div style="display:flex;gap:6px;margin-top:5px">${chrono.map(r => `<div style="flex:1;text-align:center;font-family:monospace;font-size:9px;color:var(--dim);overflow:hidden">${r.code ? r.code.slice(-3) : ''}</div>`).join('')}</div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">Altura = magnitud del Δ. <span style="color:var(--red)">Rojo</span> pérdida · <span style="color:var(--sea)">teal</span> en tolerancia · <span style="color:#5b8fd6">azul</span> ganancia.</div>
    </div>

    <div class="card">
      <div class="card-title">⚠️ Operaciones fuera de rango (|Δ| > 0.5%)</div>
      ${outliers.length ? `<div style="overflow-x:auto"><table class="data-table" style="min-width:560px">
        <thead><tr><th>Código</th><th>Buque</th><th>Crudo</th><th>Terminal</th><th style="text-align:right">Δ GSV</th></tr></thead>
        <tbody>${outliers.map(r => `<tr>
          <td style="font-weight:600;color:var(--sea)">${r.code}</td>
          <td style="font-size:12px">${r.vessel}</td>
          <td style="font-size:12px">${r.crude}</td>
          <td style="font-size:12px">${r.port}</td>
          <td style="text-align:right;font-weight:700;color:${dColor(r.delta)}">${fmtP(r.delta)}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : '<div style="font-size:13px;color:#2e7d32;padding:8px 0">✓ Ninguna operación supera ±0.5%. Flota dentro de tolerancia.</div>'}
    </div>

    <div class="card">
      <div class="card-title">Detalle por operación (cronológico)</div>
      <div style="overflow-x:auto"><table class="data-table" style="min-width:600px">
        <thead><tr><th>Fecha</th><th>Código</th><th>Buque</th><th>Cliente</th><th style="text-align:right">Δ GSV</th></tr></thead>
        <tbody>${[...withData].sort((a,b)=>String(a.date).localeCompare(String(b.date))).map(r => `<tr>
          <td style="font-size:11px;color:var(--muted)">${r.date ? new Date(r.date).toLocaleDateString('es-CL') : '—'}</td>
          <td style="font-weight:600;color:var(--sea)">${r.code}</td>
          <td style="font-size:12px">${r.vessel}</td>
          <td style="font-size:12px">${r.client}</td>
          <td style="text-align:right;font-weight:600;color:${dColor(r.delta)}">${fmtP(r.delta)}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;
}

// PDF de Inteligencia de Flota (respeta el filtro por cliente activo)
function printFleetIntel() {
  const all = loadOps();
  const filter = state.fleetClient || '';
  const ops = filter ? all.filter(o => { const c = getClient(o).toLowerCase(), f = filter.toLowerCase(); return c && (c.includes(f) || f.includes(c)); }) : all;
  const rows = fleetMetrics(ops).filter(r => r.delta != null);
  if (!rows.length) { alert('No hay operaciones con datos de custodia para el reporte.'); return; }
  const n = rows.length;
  const avg = rows.reduce((s, r) => s + r.delta, 0) / n;
  const totalGsv = rows.reduce((s, r) => s + (r.blG || 0), 0);
  const worst = rows.reduce((w, r) => (w == null || r.delta < w.delta) ? r : w, null);
  const outliers = rows.filter(r => Math.abs(r.delta) > 0.5).sort((a, b) => a.delta - b.delta);
  const price = parseFloat(state.fleetPrice) || 0;
  const totalDiscBbl = rows.reduce((s, r) => s + Math.abs((r.blG || 0) * (r.delta || 0) / 100), 0);
  const valueUsd = totalDiscBbl * price;
  let lopsCount = 0; ops.forEach(o => { lopsCount += ((o.modules && o.modules['lop-noad'] && o.modules['lop-noad'].letters) || []).length; });
  const grp = keyFn => { const m = {}; rows.forEach(r => { const k = keyFn(r) || '—'; (m[k] = m[k] || []).push(r.delta); }); return Object.entries(m).map(([k, a]) => ({ k, avg: a.reduce((x, y) => x + y, 0) / a.length, n: a.length })).sort((a, b) => a.avg - b.avg); };
  const p = v => (v >= 0 ? '+' : '') + v.toFixed(3) + '%';
  const nf = v => Math.round(v).toLocaleString('en-US');
  const pc = v => v < -0.5 ? '#c0392b' : (v > 0.1 ? '#1565c0' : '#2e7d32');
  const now = new Date().toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' });
  const grpTable = (title, g) => `<h3>${title}</h3><table><thead><tr><th>Grupo</th><th style="text-align:center">Ops</th><th style="text-align:right">Δ GSV promedio</th></tr></thead><tbody>
    ${g.map(x => `<tr><td>${x.k}</td><td style="text-align:center">${x.n}</td><td style="text-align:right;color:${pc(x.avg)};font-weight:700">${p(x.avg)}</td></tr>`).join('')}</tbody></table>`;

  const css = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;color:#1a1a2e;padding:24px 30px;font-size:11px}
    .head{border-bottom:3px solid #1a2f5a;padding-bottom:14px;margin-bottom:18px}
    .logo{font-size:26px;font-weight:900;color:#1a2f5a}.logo span{color:#c8a415}
    .sub{font-size:12px;color:#555;text-transform:uppercase;letter-spacing:1px;margin-top:2px}
    .meta{margin-top:10px;font-size:12px;color:#333}.meta b{color:#1a2f5a}
    .kpis{display:flex;gap:12px;margin:16px 0}.kpi{flex:1;border:1px solid #ddd;border-radius:6px;padding:12px;text-align:center}
    .kpi .v{font-size:20px;font-weight:800;color:#1a2f5a}.kpi .l{font-size:10px;color:#777;text-transform:uppercase;margin-top:2px}
    h3{font-size:13px;color:#1a2f5a;margin:18px 0 8px;border-bottom:1px solid #1a2f5a;padding-bottom:3px}
    table{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10.5px}
    th{background:#1a2f5a;color:#fff;padding:5px 8px;text-align:left;font-size:9.5px}td{padding:4px 8px;border-bottom:1px solid #eee}
    tr:nth-child(even) td{background:#f9f9f9}
    @page{size:letter;margin:14mm 12mm}@media print{body{padding:0}}`;

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>Inteligencia de Flota — ACI</title><style>${css}</style></head><body>
    <div class="head"><div class="logo">ACI <span>Loss Control</span></div><div class="sub">Reporte de Inteligencia de Flota</div>
      <div class="meta"><b>Alcance:</b> ${filter || 'Toda la flota'} &nbsp;·&nbsp; <b>Operaciones:</b> ${n} &nbsp;·&nbsp; <b>Fecha:</b> ${now}</div></div>
    <div class="kpis">
      <div class="kpi"><div class="v">${n}</div><div class="l">Operaciones</div></div>
      <div class="kpi"><div class="v" style="color:${pc(avg)}">${p(avg)}</div><div class="l">Δ GSV promedio</div></div>
      <div class="kpi"><div class="v">${worst ? worst.code : '—'}</div><div class="l">Peor operación</div></div>
      <div class="kpi"><div class="v">${nf(totalGsv)}</div><div class="l">GSV total (BBL)</div></div>
    </div>
    <h3>Valor entregado por ACI</h3>
    <table><tbody>
      <tr><td>Discrepancias volumétricas cuantificadas</td><td style="text-align:right;font-weight:700">${nf(totalDiscBbl)} BBL</td></tr>
      <tr><td>Valor en riesgo gestionado${price?' (a $'+price+'/BBL)':''}</td><td style="text-align:right;font-weight:700;color:#2e7d32">${price?'$'+nf(valueUsd):'— (ingresar precio)'}</td></tr>
      <tr><td>Casos fuera de rango detectados</td><td style="text-align:right;font-weight:700">${outliers.length}</td></tr>
      <tr><td>Cartas de protesta emitidas</td><td style="text-align:right;font-weight:700">${lopsCount}</td></tr>
    </tbody></table>
    ${grpTable('Δ promedio por buque', grp(r => r.vessel))}
    ${grpTable('Δ promedio por crudo', grp(r => r.crude))}
    ${grpTable('Δ promedio por terminal / puerto', grp(r => r.port))}
    <h3>Operaciones fuera de rango (|Δ| &gt; 0.5%)</h3>
    ${outliers.length ? `<table><thead><tr><th>Código</th><th>Buque</th><th>Crudo</th><th>Terminal</th><th style="text-align:right">Δ GSV</th></tr></thead><tbody>
      ${outliers.map(r => `<tr><td>${r.code}</td><td>${r.vessel}</td><td>${r.crude}</td><td>${r.port}</td><td style="text-align:right;color:${pc(r.delta)};font-weight:700">${p(r.delta)}</td></tr>`).join('')}</tbody></table>`
      : '<p style="color:#2e7d32">Ninguna operación supera ±0.5%. Flota dentro de tolerancia.</p>'}
    <h3>Detalle cronológico</h3>
    <table><thead><tr><th>Fecha</th><th>Código</th><th>Buque</th><th>Cliente</th><th style="text-align:right">Δ GSV</th></tr></thead><tbody>
      ${[...rows].sort((a, b) => String(a.date).localeCompare(String(b.date))).map(r => `<tr><td>${r.date ? new Date(r.date).toLocaleDateString('es-CL') : '—'}</td><td>${r.code}</td><td>${r.vessel}</td><td>${r.client}</td><td style="text-align:right;color:${pc(r.delta)};font-weight:700">${p(r.delta)}</td></tr>`).join('')}</tbody></table>
    <div style="text-align:right;font-size:8px;color:#aaa;margin-top:20px">Generado ${now} · ACI Loss Control SpA · acilatam.cl</div>
  </body></html>`;

  const win = window.open('', '_blank');
  if (!win) { alert('Permite ventanas emergentes para generar el PDF.'); return; }
  win.document.write(html); win.document.close(); win.focus();
  setTimeout(() => win.print(), 600);
}

// ===== CONSULTOR IA =====
function buildConsultorView() {
  const msgs = state.chatHistory || [];
  const isLoading = state.chatLoading;
  return `
    <div style="display:flex;flex-direction:column;height:100%;max-height:calc(100vh - 54px)">
      <div style="padding:24px 28px 0;flex-shrink:0">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px">
          <div style="background:var(--amber);width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0">🤖</div>
          <div>
            <div style="font-size:18px;font-weight:700;color:var(--ink)">Consultor IA — ACI Loss Control</div>
            <div style="font-size:12px;color:var(--muted)">Asistente especializado en control de pérdidas, API MPMS, VEF y operaciones petroleras</div>
          </div>
          <div style="margin-left:auto">
            <button class="btn btn-secondary btn-sm" data-action="chat-clear">Limpiar chat</button>
          </div>
        </div>
        <hr class="divider" style="margin-top:16px;margin-bottom:0">
      </div>

      <div id="chat-messages" style="flex:1;overflow-y:auto;padding:20px 28px;display:flex;flex-direction:column;gap:14px">
        ${msgs.length === 0 ? `
          <div style="margin:auto;text-align:center;max-width:420px;opacity:.7">
            <div style="font-size:40px;margin-bottom:12px">🛢️</div>
            <div style="font-size:14px;font-weight:600;color:var(--ink);margin-bottom:6px">Consultor especializado en operaciones</div>
            <div style="font-size:12px;color:var(--muted);line-height:1.6">
              Haz preguntas sobre control de pérdidas, cálculos de VEF, API MPMS, reconciliación de figuras,
              ullage, operaciones STS, normativas ISGOTT y cualquier aspecto técnico de la industria petrolera.
            </div>
            <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center">
              ${[
                '¿Cómo se calcula el VEF?',
                '¿Qué es el ullage y cómo se mide?',
                '¿Criterios de varianza aceptable?',
                '¿Procedimiento operación STS?',
              ].map(q => `<button class="btn btn-secondary btn-sm" data-action="chat-suggest" data-q="${q}">${q}</button>`).join('')}
            </div>
          </div>
        ` : msgs.map(m => buildChatMsg(m)).join('')}
        ${isLoading ? `
          <div style="display:flex;gap:10px;align-items:flex-start">
            <div style="background:var(--amber);width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">🤖</div>
            <div style="background:var(--white);border:1px solid var(--line);border-radius:0 var(--rmd) var(--rmd) var(--rmd);padding:10px 14px">
              <div class="chat-typing"><span></span><span></span><span></span></div>
            </div>
          </div>` : ''}
      </div>

      <div style="padding:14px 28px 20px;flex-shrink:0;border-top:1px solid var(--line2);background:var(--white)">
        <div style="display:flex;gap:10px;align-items:flex-end">
          <textarea id="chat-input" class="field-textarea"
            style="flex:1;min-height:44px;max-height:120px;resize:none;font-size:13px"
            placeholder="Escribe tu consulta sobre operaciones petroleras…"
            ${isLoading ? 'disabled' : ''}></textarea>
          <button class="btn btn-primary" data-action="chat-send" style="height:44px;padding:0 20px" ${isLoading ? 'disabled' : ''}>
            ${isLoading ? '…' : 'Enviar ↵'}
          </button>
        </div>
        <div style="font-size:11px;color:var(--muted);margin-top:6px">
          Requiere <code>ANTHROPIC_API_KEY</code> configurada en el servidor.
          &nbsp;·&nbsp; Presiona Enter para enviar, Shift+Enter para nueva línea.
        </div>
      </div>
    </div>`;
}

function buildChatMsg(m) {
  const isUser = m.role === 'user';
  return `
    <div style="display:flex;gap:10px;align-items:flex-start;${isUser?'flex-direction:row-reverse':''}">
      <div style="background:${isUser?'var(--sea)':'var(--amber)'};width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;color:white;font-weight:700">
        ${isUser ? '👤' : '🤖'}
      </div>
      <div style="max-width:78%;background:${isUser?'var(--sea)':'var(--white)'};color:${isUser?'white':'var(--ink)'};border:1px solid ${isUser?'var(--sea)':'var(--line)'};border-radius:${isUser?'var(--rmd) 0':'0 var(--rmd)'} var(--rmd) var(--rmd);padding:10px 14px;font-size:13px;line-height:1.6;white-space:pre-wrap">${escHtml(m.content)}</div>
    </div>`;
}

function escHtml(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function serializeOpForAI(op) {
  if (!op) return null;
  const mods = op.modules || {};
  const origen = mods['origen'] || {};
  const ullI   = mods['ullage-inicial'] || {};
  const ullF   = mods['ullage-final']   || {};
  const vefMod = mods['vef'] || {};

  const blGSV    = parseFloat(origen.bl?.gsv60F || 0);
  const shoreGSV = parseFloat(origen.shore?.gsv60F || 0);
  const shipGSV  = parseFloat(origen.shipFigureOrigin?.gsv60F || 0);

  const pct = (a, b) => (a > 0 && b > 0) ? ((a - b) / b * 100).toFixed(4) + '%' : 'N/D';

  return {
    codigo: op.code, tipo: op.type, buque: op.vessel, viaje: op.voyage,
    imo: op.imo, producto: op.product, crudo: op.crudeName,
    puerto: op.port, terminal: op.terminal,
    clientes: (op.clients || []).map(c => c.name).join(', '),
    origen: {
      puertoOrigen: origen.loadPort, terminalOrigen: origen.loadTerminal,
      fechaCarga: origen.loadDate, blNum: origen.blNumber,
      api: origen.originApi, tempC: origen.originTemp, bsw: origen.originBsw,
      bl:    { gsv60F: origen.bl?.gsv60F, tmAire: origen.bl?.tmAir, longTons: origen.bl?.longTons, bbl: origen.bl?.bbl },
      tierra:{ gsv60F: origen.shore?.gsv60F, tmAire: origen.shore?.tmAir, vef: origen.shore?.vef },
      buque: { gsv60F: origen.shipFigureOrigin?.gsv60F, tmAire: origen.shipFigureOrigin?.tmAir, vef: origen.shipFigureOrigin?.vef },
    },
    vefDestino: vefMod.vef || 'N/D',
    diferencias: {
      buqueVsTierra: pct(shipGSV, shoreGSV),
      blVsTierra: pct(shoreGSV, blGSV),
      blVsBuque: pct(shipGSV, blGSV),
    },
    ullageInicial: {
      tanques: (ullI.tanks || []).length,
      gov: ullageTotal(ullI.tanks || [], 'gov'),
      gsv: ullageTotal(ullI.tanks || [], 'gsv'),
    },
    ullajeFinale: ullF.tanks ? {
      tanques: (ullF.tanks || []).length,
      gov: ullageTotal(ullF.tanks || [], 'gov'),
      gsv: ullageTotal(ullF.tanks || [], 'gsv'),
    } : null,
    notas: (mods['summary'] || {}).notes || '',
  };
}

function detectOpCodes(text) {
  return [...text.matchAll(/ACI(?:CH|CO|EC|PE|CA|USA)-\d{3,}/gi)].map(m => m[0].toUpperCase());
}

async function chatSend() {
  const input = document.getElementById('chat-input');
  const text = input?.value?.trim();
  if (!text || state.chatLoading) return;

  if (!state.chatHistory) state.chatHistory = [];

  // Inject operation data when the user mentions an operation code
  const codes = detectOpCodes(text);
  let enrichedText = text;
  if (codes.length > 0) {
    const parts = [];
    for (const code of codes) {
      const op = loadOps().find(o => (o.code || '').toUpperCase() === code);
      if (op) {
        parts.push(`\n\n--- DATOS COMPLETOS OPERACIÓN ${code} ---\n${JSON.stringify(serializeOpForAI(op), null, 2)}\n---`);
      } else {
        parts.push(`\n\n[Nota: La operación ${code} no fue encontrada en el sistema.]`);
      }
    }
    enrichedText = text + parts.join('');
  }

  state.chatHistory.push({ role: 'user', content: enrichedText });
  state.chatLoading = true;
  input.value = '';
  render();
  scrollChatToBottom();

  try {
    const res = await aciFetch('/api/consultar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ACI-Session': _aciSessionToken() },
      body: JSON.stringify({ messages: state.chatHistory }),
    });
    const data = await res.json();
    if (data.reply) {
      state.chatHistory.push({ role: 'assistant', content: data.reply });
    } else {
      state.chatHistory.push({ role: 'assistant', content: '⚠️ ' + (data.error || 'Error desconocido.') });
    }
  } catch (err) {
    state.chatHistory.push({ role: 'assistant', content: '⚠️ No se pudo conectar con el servidor (localhost:3030). Asegúrate de que esté corriendo.' });
  }

  state.chatLoading = false;
  render();
  scrollChatToBottom();
}

function scrollChatToBottom() {
  setTimeout(() => {
    const el = document.getElementById('chat-messages');
    if (el) el.scrollTop = el.scrollHeight;
  }, 50);
}

// ===== CLIENTES VIEW =====
function buildClientesView() {
  return `
  <div style="max-width:760px;margin:0 auto;padding:32px 16px">
    <div class="card-title" style="font-size:18px;margin-bottom:4px">🏢 Empresas Cliente</div>
    <div style="font-size:13px;color:var(--muted);margin-bottom:24px">Alta de empresas por <strong>RUT</strong> y sus contactos. El acceso del cliente es en <strong>acilatam.cl/cliente</strong>.</div>

    <div class="card" style="margin-bottom:20px">
      <div class="card-title">Nuevo cliente — conexión por RUT</div>
      <div style="display:grid;grid-template-columns:2fr auto;gap:12px;margin-top:12px;align-items:end">
        <div>
          <label class="field-label">RUT de la empresa</label>
          <input class="field-input" id="emp-rut" placeholder="76.123.456-7" type="text" autocomplete="off" oninput="rutFeedback(this)">
          <div id="emp-rut-fb" style="font-size:11px;margin-top:4px;min-height:14px"></div>
        </div>
        <div><button class="btn btn-primary btn-sm" data-action="empresa-lookup" style="width:100%">🔍 Buscar RUT</button></div>
      </div>
      <div id="empresa-onboard" style="margin-top:8px"></div>
    </div>

    <div class="card">
      <div class="card-title" style="margin-bottom:12px">Empresas registradas</div>
      <div id="empresas-list"><div style="color:var(--muted);font-size:12px">Cargando…</div></div>
    </div>
  </div>`;
}

// ── RUT chileno (validación en el navegador; el servidor revalida) ──
function rutClean(r) { return String(r || '').trim().toUpperCase().replace(/[.\-\s]/g, ''); }
function rutDV(cuerpo) {
  let s = 0, m = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) { s += parseInt(cuerpo[i], 10) * m; m = m === 7 ? 2 : m + 1; }
  const r = 11 - (s % 11);
  return r === 11 ? '0' : r === 10 ? 'K' : String(r);
}
function rutValid(r) {
  const s = rutClean(r);
  if (s.length < 2 || !/^\d+$/.test(s.slice(0, -1))) return false;
  return rutDV(s.slice(0, -1)) === s.slice(-1);
}
function rutFormat(r) { const s = rutClean(r); return s.length < 2 ? s : s.slice(0, -1) + '-' + s.slice(-1); }
function rutFeedback(el) {
  const fb = document.getElementById('emp-rut-fb'); if (!fb) return;
  const v = el.value.trim();
  fb.innerHTML = v === '' ? '' : (rutValid(v)
    ? '<span style="color:#66bb6a">✓ RUT válido</span>'
    : '<span style="color:#e57373">✗ dígito verificador no coincide</span>');
}
function _empVal(id) { return (document.getElementById(id)?.value || '').trim(); }
function _empContactFields() {
  return `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px">
    <div><label class="field-label">Nombre del contacto</label><input class="field-input" id="emp-c-name" placeholder="Juan Pérez"></div>
    <div><label class="field-label">Email del contacto</label><input class="field-input" id="emp-c-email" type="email" placeholder="juan@empresa.cl"></div>
    <div><label class="field-label">Contraseña inicial</label><input class="field-input" id="emp-c-pass" type="text" autocomplete="off" placeholder="mín. 6 caracteres"></div>
  </div>`;
}
function renderExistingEmpresa(e) {
  return `<div style="background:var(--line2);border:1px solid var(--accent2);border-radius:8px;padding:14px;margin-top:8px">
    <div style="font-size:13px;font-weight:700;color:var(--ink)">🏢 ${e.razon_social} <span style="color:var(--muted);font-weight:400">· ${e.rut}</span></div>
    <div style="font-size:11px;color:var(--muted);margin:6px 0">Contactos actuales: ${(e.contactos || []).map(c => c.name).join(', ') || '—'}</div>
    <div style="font-size:12px;color:var(--accent);margin:10px 0 6px">Agregar un nuevo contacto a esta empresa:</div>
    ${_empContactFields()}
    <input type="hidden" id="emp-existing-id" value="${e.id}">
    <button class="btn btn-primary btn-sm" data-action="empresa-add-contact" style="margin-top:10px">＋ Agregar contacto</button>
    <div id="emp-onboard-result" style="font-size:12px;margin-top:8px"></div>
  </div>`;
}
function renderNewEmpresa(rut) {
  return `<div style="background:var(--line2);border:1px dashed var(--accent2);border-radius:8px;padding:14px;margin-top:8px">
    <div style="font-size:12px;color:#66bb6a;margin-bottom:10px">✓ RUT nuevo (${rut}). Creá la empresa y su primer contacto:</div>
    <label class="field-label">Razón social</label>
    <input class="field-input" id="emp-razon" placeholder="Petrolera ACI S.A." type="text" style="margin-bottom:10px">
    <input type="hidden" id="emp-new-rut" value="${rut}">
    ${_empContactFields()}
    <button class="btn btn-primary btn-sm" data-action="empresa-create" style="margin-top:10px">＋ Crear empresa + contacto</button>
    <div id="emp-onboard-result" style="font-size:12px;margin-top:8px"></div>
  </div>`;
}
function _empPost(payload, resultId) {
  const box = document.getElementById(resultId);
  const tok = _aciSessionToken();
  if (box) box.innerHTML = '<span style="color:var(--muted)">Guardando…</span>';
  aciFetch('/api/empresas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': tok }, body: JSON.stringify(payload) })
    .then(r => r.json().then(d => ({ ok: r.ok, d })))
    .then(({ ok, d }) => {
      if (ok && d.ok) {
        if (box) box.innerHTML = '<span style="color:#66bb6a">✓ Guardado.</span>';
        const ob = document.getElementById('empresa-onboard'); if (ob) ob.innerHTML = '';
        const rf = document.getElementById('emp-rut'); if (rf) rf.value = '';
        const fb = document.getElementById('emp-rut-fb'); if (fb) fb.innerHTML = '';
        loadEmpresasList();
      } else if (box) {
        box.innerHTML = '<span style="color:#e57373">' + (d.error || 'Error') + '</span>';
      }
    }).catch(() => { if (box) box.innerHTML = '<span style="color:#e57373">Error de conexión.</span>'; });
}
function loadEmpresasList() {
  const el = document.getElementById('empresas-list'); if (!el) return;
  const tok = _aciSessionToken();
  aciFetch('/api/empresas?_t=' + encodeURIComponent(tok), { headers: { 'X-ACI-Session': tok } })
    .then(r => r.json()).then(d => {
      const emps = Object.values(d.empresas || {});
      if (!emps.length) { el.innerHTML = '<div style="color:var(--muted);font-size:12px">Sin empresas registradas aún.</div>'; return; }
      el.innerHTML = emps.map(e => `<div style="border-bottom:1px solid var(--line);padding:10px 0">
        <div style="font-size:13px;font-weight:700;color:var(--ink)">🏢 ${e.razon_social} <span style="color:var(--muted);font-weight:400;font-size:11px">· ${e.rut}</span></div>
        ${(e.contactos || []).length ? (e.contactos).map(c => `
          <div style="font-size:11px;color:var(--muted);margin-top:5px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <span>${c.name} &lt;${c.email}&gt;${c.active ? '' : ' (inactivo)'}</span>
            <button class="btn btn-ghost btn-sm" style="padding:1px 8px;font-size:10px;border-color:${c.alerts !== false ? '#66bb6a' : 'var(--line)'};color:${c.alerts !== false ? '#66bb6a' : 'var(--muted)'}" onclick="toggleContactAlerts('${c.email}', ${c.alerts !== false})">${c.alerts !== false ? '🔔 Alertas ON' : '🔕 Alertas OFF'}</button>
            <button class="btn btn-ghost btn-sm" style="padding:1px 8px;font-size:10px" onclick="resetContactPass('${c.email}')">🔑 Clave</button>
            <button class="btn btn-ghost btn-sm" style="padding:1px 8px;font-size:10px;color:var(--danger)" onclick="deleteContact('${c.email}','${(c.name||'').replace(/'/g,'')}')">🗑 Eliminar</button>
          </div>`).join('') : '<div style="font-size:11px;color:var(--muted);margin-top:4px">sin contactos</div>'}
        <button class="btn btn-secondary btn-sm" style="margin-top:8px;font-size:11px" onclick="document.getElementById('addc-${e.id}').style.display='block';this.style.display='none'">＋ Agregar contacto</button>
        <div id="addc-${e.id}" style="display:none;margin-top:8px;background:var(--line2);border-radius:8px;padding:10px">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
            <input class="field-input" id="addc-name-${e.id}" placeholder="Nombre del contacto">
            <input class="field-input" id="addc-email-${e.id}" type="email" placeholder="email@empresa.cl">
            <input class="field-input" id="addc-pass-${e.id}" type="text" autocomplete="off" placeholder="Contraseña (mín. 6)">
          </div>
          <div style="margin-top:8px;display:flex;align-items:center;gap:10px">
            <button class="btn btn-primary btn-sm" onclick="submitAddContact('${e.id}')">Agregar contacto</button>
            <span id="addc-msg-${e.id}" style="font-size:11px"></span>
          </div>
        </div>
      </div>`).join('');
    }).catch(() => { el.innerHTML = '<div style="color:#e57373;font-size:12px">Error al cargar.</div>'; });
}
function submitAddContact(empresaId) {
  const name = (document.getElementById('addc-name-' + empresaId)?.value || '').trim();
  const email = (document.getElementById('addc-email-' + empresaId)?.value || '').trim();
  const password = (document.getElementById('addc-pass-' + empresaId)?.value || '').trim();
  const msg = document.getElementById('addc-msg-' + empresaId);
  if (!name || !email || password.length < 6) { if (msg) { msg.style.color = '#e57373'; msg.textContent = 'Completá nombre, email y contraseña (mín. 6).'; } return; }
  const tok = _aciSessionToken();
  if (msg) { msg.style.color = 'var(--muted)'; msg.textContent = 'Agregando…'; }
  aciFetch('/api/empresas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': tok }, body: JSON.stringify({ action: 'add_contact', empresa_id: empresaId, contact: { name, email, password } }) })
    .then(r => r.json().then(d => ({ ok: r.ok, d })))
    .then(({ ok, d }) => {
      if (ok && d.ok) { if (msg) { msg.style.color = '#66bb6a'; msg.textContent = '✓ Contacto agregado.'; } loadEmpresasList(); }
      else if (msg) { msg.style.color = '#e57373'; msg.textContent = d.error || 'Error.'; }
    }).catch(() => { if (msg) { msg.style.color = '#e57373'; msg.textContent = 'Error de conexión.'; } });
}
function toggleContactAlerts(email, currentlyOn) {
  const tok = _aciSessionToken();
  aciFetch('/api/empresas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': tok }, body: JSON.stringify({ action: 'set_alerts', email: email.toLowerCase(), enabled: !currentlyOn }) })
    .then(r => r.json()).then(d => { if (d.ok) loadEmpresasList(); else alert(d.error || 'Error'); })
    .catch(() => alert('Error de conexión.'));
}
function deleteContact(email, name) {
  if (!confirm('¿Eliminar el contacto ' + (name || email) + '? Perderá el acceso al portal. Esta acción no se puede deshacer.')) return;
  const tok = _aciSessionToken();
  aciFetch('/api/empresas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': tok }, body: JSON.stringify({ action: 'delete_contact', email: email.toLowerCase() }) })
    .then(r => r.json()).then(d => { if (d.ok) loadEmpresasList(); else alert(d.error || 'Error'); })
    .catch(() => alert('Error de conexión.'));
}
function resetContactPass(email) {
  const p = prompt('Nueva contraseña para ' + email + ' (mín. 6 caracteres):');
  if (p === null) return;
  if (p.trim().length < 6) { alert('La contraseña debe tener al menos 6 caracteres.'); return; }
  const tok = _aciSessionToken();
  aciFetch('/api/empresas', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': tok }, body: JSON.stringify({ action: 'reset_password', email: email.toLowerCase(), password: p.trim() }) })
    .then(r => r.json()).then(d => { alert(d.ok ? '✓ Contraseña actualizada. El cliente ya puede entrar con ella.' : (d.error || 'Error')); })
    .catch(() => alert('Error de conexión.'));
}

// ===== ALERTAS TELÉFONO (hitos de seguimiento del cliente) =====
// Métricas de volumen: GSV/NSV del B/L vs medido en Chile (Ullage al arribo).
function _opVolMetrics(op) {
  const mods = op.modules || {};
  const bl = (mods['datos-origen'] || {}).bl || {};
  const arrKeys = (op.moduleOrder || []).filter(k => k === 'ullage-arribo' || k.startsWith('ullage-ini') || k.startsWith('ullage-fin'));
  const arr = arrKeys.map(k => mods[k]).find(m => m && m.totals && m.totals.gsv) || (mods['ullage-arribo'] || {});
  const tot = arr.totals || {};
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const nsv = q => { if (num(q.nsv) != null) return num(q.nsv); const g = num(q.gsv), b = num(q.bsw); return g != null ? g * (1 - (b || 0) / 100) : null; };
  return { blGsv: num(bl.gsv), chGsv: num(tot.gsv), blNsv: nsv(bl), chNsv: nsv(tot), blFw: num(bl.fw), chFw: num(tot.fw) };
}
// Métricas de volumen por producto (B/L vs medido en Chile).
function _opVolMetricsPerProduct(op) {
  const mods = op.modules || {};
  const origen = mods['datos-origen'] || {};
  const products = (op.products && op.products.length) ? op.products : [op.product || { type: '', crudeName: '' }];
  const arr = mods['ullage-arribo'] || {};
  const arrActive = arr._activeProdIdx || 0;
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const prodLabel = p => (p && (p.crudeName || (PRODUCTS.find(x => x.id === p.type) || {}).label || p.type)) || 'Producto';
  const arrSummaryFor = i => (i === arrActive) ? (arr.summary || arr.totals || {}) : ((arr._prodStore && arr._prodStore[i] && (arr._prodStore[i].summary || arr._prodStore[i].totals)) || {});
  const nsvOf = (gsv, bsw) => gsv != null ? gsv * (1 - (bsw || 0) / 100) : null;
  return products.map((p, i) => {
    const bl = origen[i === 0 ? 'bl' : 'bl' + i] || {};
    const as = arrSummaryFor(i);
    const bsw = num(bl.bsw) || 0;
    const chGsv = num(as.gsv60 != null ? as.gsv60 : as.gsv);
    return { label: prodLabel(p), blGsv: num(bl.gsv), chGsv, blNsv: num(bl.nsv), chNsv: nsvOf(chGsv, bsw), blFw: num(bl.fw), chFw: num(as.lessFW != null ? as.lessFW : as.fw) };
  });
}
function _nowLocalDT() {
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
// Devuelve (creando si hace falta) el slot de hito i de una operación.
function _slot(op, idx) {
  op.tracking = op.tracking || { slots: [], tolerance: 0.5 };
  if (!Array.isArray(op.tracking.slots)) op.tracking.slots = [];
  while (op.tracking.slots.length <= idx) op.tracking.slots.push({ event: '', ts: '', done: false, note: '' });
  if (!op.tracking.slots[idx]) op.tracking.slots[idx] = { event: '', ts: '', done: false, note: '' };
  return op.tracking.slots[idx];
}
function _fmtDT(v) {
  if (!v) return '';
  const d = new Date(v);
  return isNaN(d) ? v : d.toLocaleString('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function buildAlertasView(ops) {
  const sel = state.alertasOpId || '';
  const op = sel ? getOp(sel) : null;
  const optList = ops.map(o => `<option value="${o.id}" ${o.id === sel ? 'selected' : ''}>${o.code} · ${o.vessel?.name || ''}${getClient(o) ? ' · ' + getClient(o) : ''}</option>`).join('');
  return `
  <div style="max-width:820px;margin:0 auto;padding:32px 16px">
    <div class="card-title" style="font-size:18px;margin-bottom:4px">📲 Alertas Teléfono</div>
    <div style="font-size:13px;color:var(--muted);margin-bottom:20px">Marcá los hitos de la operación. Cada hito queda con fecha/hora y (próximamente) notifica al teléfono del cliente y actualiza su seguimiento en vivo.</div>
    <div class="card" style="margin-bottom:20px">
      <label class="field-label">Operación</label>
      <select class="field-select" data-action="alertas-select-op">
        <option value="">— Seleccioná una operación —</option>
        ${optList}
      </select>
    </div>
    ${op ? buildAlertasPanel(op) : '<div class="info-box">Elegí una operación para ver y marcar sus hitos.</div>'}
  </div>`;
}

function buildAlertasPanel(op) {
  const ctx = encodeCtx({ opId: op.id });
  const tr = op.tracking || { hitos: {}, tolerance: 0.5 };
  const hitos = tr.hitos || {};
  const tol = (tr.tolerance != null && tr.tolerance !== '') ? tr.tolerance : 0.5;
  const m = _opVolMetrics(op);
  const fmt = v => v == null ? '—' : Math.round(v).toLocaleString('en-US');
  const merma = (bl, ch) => (bl != null && ch != null && bl !== 0) ? ((bl - ch) / bl * 100) : null;
  const mg = merma(m.blGsv, m.chGsv), mn = merma(m.blNsv, m.chNsv);
  const dCell = (bl, ch) => (bl != null && ch != null) ? fmt(bl - ch) : '—';
  const mermaCell = v => {
    if (v == null) return '<td style="text-align:right">—</td>';
    const over = Math.abs(v) > parseFloat(tol);
    return `<td style="text-align:right;font-weight:700;color:${over ? '#e57373' : '#66bb6a'}">${v.toFixed(3)}%</td>`;
  };
  const active = !!(op.tracking && op.tracking.alertsActive);
  const pub = (op.tracking && op.tracking.volsSnapshot) || null;
  const slots = (op.tracking && Array.isArray(op.tracking.slots)) ? op.tracking.slots : [];
  const rowCount = Math.max(SLOT_COUNT, slots.length);
  const eventSlots = slots.filter(s => s && s.event);
  const done = eventSlots.filter(s => s.done).length;
  const firstPendingIdx = slots.findIndex(s => s && s.event && !s.done);
  const finalSlot = eventSlots.find(s => s.event === 'lc_finalizado');
  const reportReady = !!(finalSlot && finalSlot.done);

  const timeline = Array.from({ length: rowCount }, (_, i) => {
    const st = slots[i] || {};
    const hasEvent = !!st.event;
    const isDone = !!st.done;
    const isCurrent = firstPendingIdx === i;
    const ring = isDone ? '#66bb6a' : (isCurrent ? 'var(--amber)' : 'var(--muted)');
    const isEntend = st.event === 'nom_entendimientos';
    const options = `<option value="">— hito ${i + 1} —</option>` +
      HITO_CATALOG.map(h => `<option value="${h.id}" ${st.event === h.id ? 'selected' : ''}>${h.label}</option>`).join('');
    const inputField = !hasEvent ? '' : (isEntend
      ? `<textarea class="field-input" style="width:250px;height:52px;resize:vertical" placeholder="¿Qué entendemos que hay que hacer?" data-action="slot-note" data-ctx="${ctx}" data-idx="${i}">${st.note || ''}</textarea>`
      : `<input class="field-input" type="datetime-local" style="width:190px" value="${st.ts || ''}" data-action="slot-time" data-ctx="${ctx}" data-idx="${i}">`);
    const markBtn = !hasEvent ? '' :
      `<button class="btn ${isDone ? 'btn-ghost' : 'btn-primary'} btn-sm" data-action="slot-toggle" data-ctx="${ctx}" data-idx="${i}">${isDone ? 'Deshacer' : 'Marcar y enviar'}</button>`;
    return `<div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);flex-wrap:wrap">
      <span style="width:14px;height:14px;border-radius:50%;background:${isDone ? '#66bb6a' : 'transparent'};border:2px solid ${ring};flex:0 0 auto"></span>
      <select class="field-select" style="flex:1;min-width:220px;font-size:12px" data-action="slot-event" data-ctx="${ctx}" data-idx="${i}">${options}</select>
      ${inputField}
      ${markBtn}
    </div>`;
  }).join('');

  const fwRow = (label, bl, ch) => `<tr><td style="font-weight:600;color:var(--muted)">${label}</td><td style="text-align:right">${fmt(bl)}</td><td style="text-align:right">${fmt(ch)}</td><td style="text-align:right">${dCell(bl, ch)}</td><td style="text-align:right">—</td></tr>`;
  // Volúmenes por producto (multi-producto)
  const perProd = _opVolMetricsPerProduct(op);
  const volBody = perProd.map(pm => {
    const mgp = merma(pm.blGsv, pm.chGsv), mnp = merma(pm.blNsv, pm.chNsv);
    const header = perProd.length > 1 ? `<tr style="background:var(--line2)"><td colspan="5" style="font-weight:700;color:var(--amber);font-size:12px">📦 ${pm.label}</td></tr>` : '';
    return header
      + `<tr><td style="font-weight:600">GSV @60°F</td><td style="text-align:right">${fmt(pm.blGsv)}</td><td style="text-align:right">${fmt(pm.chGsv)}</td><td style="text-align:right;font-weight:700">${dCell(pm.blGsv, pm.chGsv)}</td>${mermaCell(mgp)}</tr>`
      + `<tr><td style="font-weight:600">NSV @60°F</td><td style="text-align:right">${fmt(pm.blNsv)}</td><td style="text-align:right">${fmt(pm.chNsv)}</td><td style="text-align:right;font-weight:700">${dCell(pm.blNsv, pm.chNsv)}</td>${mermaCell(mnp)}</tr>`
      + fwRow('Free Water (info)', pm.blFw, pm.chFw);
  }).join('');

  return `
    <div class="card" style="margin-bottom:16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <div style="flex:1;min-width:200px">
        <div style="font-size:13px;font-weight:700;color:var(--ink)">${active ? '📲 Alertas activas para el cliente' : 'Alertas desactivadas'}</div>
        <div style="font-size:11px;color:var(--muted)">${active ? 'El cliente ve esta operación en su teléfono.' : 'Actívalas para que el cliente vea esta operación en curso.'}</div>
      </div>
      <button class="btn ${active ? 'btn-ghost' : 'btn-primary'}" data-action="toggle-alerts" data-ctx="${ctx}">${active ? 'Desactivar alertas' : '📲 Activar alertas al teléfono'}</button>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-title">Volúmenes — B/L vs medido en Chile</div>
      <div style="overflow-x:auto">
        <table class="data-table" style="width:100%">
          <thead><tr>
            <th>Parámetro</th>
            <th style="text-align:right">B/L</th>
            <th style="text-align:right">Chile (medido)</th>
            <th style="text-align:right">Δ (BL − Chile)</th>
            <th style="text-align:right">Merma %</th>
          </tr></thead>
          <tbody>${volBody}</tbody>
        </table>
      </div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:12px">
        <label class="field-label" style="margin:0">Tolerancia de merma (%)</label>
        <input class="field-input" type="number" step="0.01" style="width:100px" value="${tol}" data-action="alertas-tolerance" data-ctx="${ctx}">
        <span style="font-size:11px;color:var(--muted)">La merma se marca en rojo si supera este valor.</span>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:12px">
        <button class="btn btn-primary btn-sm" data-action="publish-vols" data-ctx="${ctx}">${pub ? '↻ Actualizar publicación' : '📤 Publicar volúmenes al cliente'}</button>
        ${pub
          ? `<span style="font-size:11px;color:#66bb6a">✓ Publicado ${_fmtDT(pub.publishedAt)}</span><button class="btn btn-ghost btn-sm" data-action="unpublish-vols" data-ctx="${ctx}">Ocultar al cliente</button>`
          : '<span style="font-size:11px;color:var(--muted)">El cliente NO ve los volúmenes hasta que publiques. Los de arriba son en vivo (tu referencia).</span>'}
      </div>
    </div>

    <div class="card">
      <div class="card-title">Línea de tiempo de hitos <span style="font-size:12px;font-weight:400;color:var(--muted)">(${done}/${eventSlots.length})</span></div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:8px">Elegí el evento de cada hito en la <b>lista desplegable</b>, ajustá la fecha/hora y presioná <b>Marcar y enviar</b>: se registra y se notifica al cliente.</div>
      ${timeline}
      <div style="margin-top:14px;padding:12px;border-radius:8px;background:${reportReady ? 'rgba(79,191,122,.12)' : 'var(--line2)'};font-size:12px;color:${reportReady ? '#66bb6a' : 'var(--muted)'}">
        ${reportReady ? '✓ <b>Operación finalizada</b> — el informe (Reporte Evolutivo) quedó habilitado para que el cliente lo vea y descargue.' : 'Cargá el hito <b>“Loss control finalizado”</b> y marcalo para finalizar la operación y habilitar el informe (Reporte Evolutivo) al cliente.'}
      </div>
    </div>`;
}

function _aciSessionToken() {
  return document.cookie.split(';').map(c=>c.trim()).find(c=>c.startsWith('aci_session='))?.split('=')[1]||'';
}

// ── Fotos en Vercel Blob (privado) ──────────────────────────
// photoSrc: URL para <img>; usa el proxy si la foto está en Blob (url),
// o el base64 embebido para fotos antiguas (data).
function photoSrc(p) {
  if (!p) return '';
  if (p.url) return location.origin + '/api/photo?u=' + encodeURIComponent(p.url);
  return p.data || '';
}
// uploadPhoto: sube el base64 a Blob y devuelve la url privada, o null si falla.
async function uploadPhoto(base64, name, contentType) {
  if (ACI_NOM_PILOT) return null;
  try {
    const res = await aciFetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ACI-Session': _aciSessionToken() },
      body: JSON.stringify({ filename: name || 'foto.jpg', contentType: contentType || 'image/jpeg', dataBase64: base64 })
    });
    if (!res.ok) return null;
    const d = await res.json();
    return d.url || null;
  } catch (_) { return null; }
}
// renderKeepScroll: re-renderiza conservando la posición de scroll del
// contenedor real (.module-content o .main), no de la ventana.
// Evita el salto al inicio al subir/borrar una foto.
function renderKeepScroll() {
  const mc = document.querySelector('.module-content');
  const mn = document.querySelector('.main');
  const mcY = mc ? mc.scrollTop : 0;
  const mnY = mn ? mn.scrollTop : 0;
  const wY = window.scrollY;
  // Capturar el campo enfocado (p. ej. el siguiente al pulsar Tab) para
  // reponer el foco tras el re-render y no romper la navegación con Tab.
  const focusSel = buildFocusSelector(document.activeElement);
  let selStart = null, selEnd = null;
  if (focusSel && document.activeElement && 'selectionStart' in document.activeElement) {
    try { selStart = document.activeElement.selectionStart; selEnd = document.activeElement.selectionEnd; } catch (_) {}
  }
  render();
  const restore = () => {
    const mc2 = document.querySelector('.module-content');
    const mn2 = document.querySelector('.main');
    if (mc2) mc2.scrollTop = mcY;
    if (mn2) mn2.scrollTop = mnY;
    window.scrollTo(0, wY);
  };
  restore();
  requestAnimationFrame(restore);
  if (focusSel) {
    const el = document.querySelector(focusSel);
    if (el && el !== document.activeElement) {
      el.focus({ preventScroll: true });
      if (selStart !== null && 'setSelectionRange' in el) { try { el.setSelectionRange(selStart, selEnd); } catch (_) {} }
      restore();
    }
  }
}
// Construye un selector CSS estable a partir de los data-attrs del campo,
// para reencontrarlo tras re-renderizar (usado por renderKeepScroll → Tab).
function buildFocusSelector(el) {
  if (!el || !el.tagName) return null;
  const tag = el.tagName.toLowerCase();
  if (!['input', 'select', 'textarea'].includes(tag)) return null;
  if (el.id) return `#${CSS.escape(el.id)}`;
  const attrs = ['data-action', 'data-ctx', 'data-idx', 'data-field', 'data-sub', 'data-obj', 'data-tank', 'data-block', 'data-phase', 'data-col', 'data-path', 'data-id'];
  const parts = attrs.filter(a => el.hasAttribute(a)).map(a => `[${a}="${CSS.escape(el.getAttribute(a))}"]`);
  return parts.length ? tag + parts.join('') : null;
}
// photoBase64: base64 de una foto (embebida o traída desde Blob) para el análisis IA.
async function photoBase64(p) {
  if (!p) return null;
  if (p.base64) return p.base64;
  if (p.data && p.data.includes(',')) return p.data.split(',')[1];
  if (p.url) {
    try {
      const res = await aciFetch(photoSrc(p));
      const blob = await res.blob();
      return await new Promise(r => {
        const fr = new FileReader();
        fr.onload = () => r(String(fr.result).split(',')[1] || null);
        fr.onerror = () => r(null);
        fr.readAsDataURL(blob);
      });
    } catch (_) { return null; }
  }
  return null;
}

async function loadClientsList() {
  const el = document.getElementById('clients-list');
  if (!el) return;
  try {
    const tok = _aciSessionToken();
    const res = await aciFetch(`/api/clients?_t=${encodeURIComponent(tok)}`, { headers: { 'X-ACI-Session': tok } });
    if (!res.ok) {
      let msg = 'Error al cargar';
      try { const d = await res.json(); if (d.auth_configured === false) msg = 'Error de configuración del servidor (AUTH_TOKEN)'; } catch(e) {}
      el.innerHTML = `<div style="color:var(--danger);font-size:12px">${msg} (${res.status})</div>`; return;
    }
    const clients = await res.json();
    const entries = Object.entries(clients);
    if (!entries.length) {
      el.innerHTML = '<div style="color:var(--muted);font-size:12px">Sin clientes creados aún.</div>';
      return;
    }
    el.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px">
      <thead><tr>
        <th style="text-align:left;padding:8px 10px;color:var(--muted2);font-size:11px;border-bottom:1px solid var(--line)">Empresa</th>
        <th style="text-align:left;padding:8px 10px;color:var(--muted2);font-size:11px;border-bottom:1px solid var(--line)">Contacto</th>
        <th style="text-align:left;padding:8px 10px;color:var(--muted2);font-size:11px;border-bottom:1px solid var(--line)">Email</th>
        <th style="text-align:left;padding:8px 10px;color:var(--muted2);font-size:11px;border-bottom:1px solid var(--line)">Estado</th>
        <th style="padding:8px 10px;border-bottom:1px solid var(--line)"></th>
      </tr></thead>
      <tbody>
        ${entries.map(([email, c]) => `
        <tr id="client-row-${btoa(email).replace(/=/g,'')}">
          <td style="padding:10px;font-weight:600">${c.org || c.name}</td>
          <td style="padding:10px">${c.name}</td>
          <td style="padding:10px;color:var(--muted)">${email}</td>
          <td style="padding:10px">
            <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;${c.active ? 'background:#16a34a20;color:#4ade80;border:1px solid #16a34a40' : 'background:#dc262620;color:#f87171;border:1px solid #dc262640'}">
              ${c.active ? 'Activo' : 'Inactivo'}
            </span>
          </td>
          <td style="padding:10px;display:flex;gap:6px;justify-content:flex-end">
            <button class="btn btn-secondary btn-sm" style="font-size:11px" data-action="client-reset-pass" data-email="${email}">🔑 Cambiar clave</button>
            <button class="btn btn-secondary btn-sm" style="font-size:11px" data-action="client-toggle" data-email="${email}">${c.active ? 'Suspender' : 'Activar'}</button>
            <button class="btn btn-sm" style="font-size:11px;background:var(--danger);color:#fff;border:none;border-radius:6px;padding:4px 10px;cursor:pointer" data-action="client-delete" data-email="${email}">Eliminar</button>
          </td>
        </tr>`).join('')}
      </tbody>
    </table>`;
  } catch(e) {
    el.innerHTML = '<div style="color:var(--danger);font-size:12px">Error de conexión</div>';
  }
}

// ===== HOME =====
function getClient(op) { return op.client || op.clients?.[0]?.name || ''; }

function buildHome(ops) {
  if (ops.length === 0) return `
    <div class="empty-state">
      <div class="empty-icon">📋</div>
      <div class="empty-title">No hay operaciones registradas</div>
      <div class="empty-sub">Inicia una nueva operación para comenzar el seguimiento y control de pérdidas.</div>
      <button class="btn btn-primary" data-action="open-new-op">+ Nueva Operación</button>
    </div>`;

  const clients = [...new Set(ops.map(getClient).filter(Boolean))].sort();
  const filtered = state.filterClient
    ? ops.filter(o => getClient(o) === state.filterClient)
    : ops;

  // KPIs de flota (centro de mando)
  const mrows = fleetMetrics(ops).filter(r => r.delta != null);
  const avgD = mrows.length ? mrows.reduce((s, r) => s + r.delta, 0) / mrows.length : null;
  let openAlerts = 0, lops = 0;
  for (const op of ops) {
    try { openAlerts += computeRules(op).filter(x => x.status === 'fail' || (x.status === 'warn' && x.action)).length; } catch (_) {}
    lops += ((op.modules && op.modules['lop-noad'] && op.modules['lop-noad'].letters) || []).length;
  }
  const kColor = avgD == null ? 'var(--muted)' : (avgD < -0.5 ? '#e46a63' : avgD > 0.1 ? '#5b8fd6' : '#4fbf7a');
  const tile = (val, label, color) => `<div style="flex:1;min-width:120px;background:var(--well);border:1px solid var(--line2);border-radius:12px;padding:14px 16px;box-shadow:inset 0 2px 6px rgba(0,0,0,.5)">
    <div style="font-family:ui-monospace,monospace;font-size:24px;font-weight:700;color:${color||'var(--amber-lt)'};text-shadow:0 0 8px rgba(238,199,120,.2)">${val}</div>
    <div style="font-size:10px;color:var(--dim);text-transform:uppercase;letter-spacing:.06em;margin-top:2px">${label}</div></div>`;

  return `
    <div class="home-header">
      <div class="home-title">Centro de Operaciones</div>
      <div class="home-sub">${filtered.length} de ${ops.length} operación${ops.length !== 1 ? 'es' : ''}</div>
    </div>
    <div style="padding:16px 32px 0;display:flex;gap:12px;flex-wrap:wrap">
      ${tile(ops.length, 'Operaciones')}
      ${tile(mrows.length, 'Con datos de custodia')}
      ${tile(avgD == null ? '—' : (avgD >= 0 ? '+' : '') + avgD.toFixed(3) + '%', 'Δ GSV promedio', kColor)}
      ${tile(openAlerts, 'Alertas abiertas', openAlerts ? '#e46a63' : '#4fbf7a')}
      ${tile(lops, 'Cartas de protesta', lops ? '#d4a54a' : 'var(--muted)')}
    </div>
    <div class="home-actions">
      <button class="btn btn-primary" data-action="open-new-op">+ Nueva Operación</button>
      <button class="btn" style="background:var(--paper);border:1px solid var(--line);color:var(--muted);font-size:12px;padding:6px 12px" data-action="export-ops" title="Exportar todas las operaciones a JSON">⬇ Exportar</button>
      <label style="background:var(--paper);border:1px solid var(--line);color:var(--muted);font-size:12px;padding:6px 12px;border-radius:var(--r);cursor:pointer" title="Importar operaciones desde JSON">
        ⬆ Importar <input type="file" accept=".json" style="display:none" data-action="import-ops">
      </label>
      <select id="filter-client-sel" onchange="state.filterClient=this.value;render()"
        style="background:var(--paper);border:1px solid ${state.filterClient ? 'var(--accent)' : 'var(--line)'};color:${state.filterClient ? 'var(--accent)' : 'var(--muted)'};font-size:12px;padding:6px 12px;border-radius:var(--r);cursor:pointer;font-weight:${state.filterClient ? '600' : '400'}">
        <option value="">Todos los clientes</option>
        ${clients.map(c => `<option value="${c}" ${state.filterClient === c ? 'selected' : ''}>${c}</option>`).join('')}
      </select>
      ${state.filterClient ? `<button class="btn" onclick="state.filterClient='';render()" style="background:var(--paper);border:1px solid var(--line);color:var(--muted);font-size:11px;padding:6px 10px">✕ Limpiar</button>` : ''}
    </div>
    ${filtered.length === 0 ? `<div style="text-align:center;padding:48px;color:var(--muted);font-size:14px">Sin operaciones para <strong>${state.filterClient}</strong></div>` : `
    <div class="ops-grid">
      ${filtered.map(op => buildOpCard(op)).join('')}
    </div>`}`;
}

function buildOpCard(op) {
  const t = OP_TYPES[op.type];
  const clients = (op.clients || []).map(c => c.name).filter(Boolean).join(', ') || '—';
  const date = op.createdAt ? new Date(op.createdAt).toLocaleDateString('es', { day:'2-digit', month:'short', year:'numeric' }) : '';
  return `
    <div class="op-card" data-action="open-op" data-id="${op.id}">
      <div class="op-card-header">
        <span class="op-card-code">${op.code}</span>
        <span class="op-card-status status-active">Activa</span>
      </div>
      <div class="op-card-vessel">${op.vessel.name || 'Buque sin nombre'}</div>
      <div class="op-card-meta">Viaje ${op.vessel.voyage || '—'} &nbsp;·&nbsp; IMO ${op.vessel.imo || '—'}</div>
      <div class="op-card-meta" style="margin-top:4px">${getClient(op) ? `<span style="color:var(--accent2);font-weight:600">${getClient(op)}</span>` : '—'}</div>
      <div class="op-card-footer">
        <span class="op-type-badge ${op.type === 'vef' ? 'type-vef' : op.type === 'alije' ? 'type-alije' : op.type === 'terminal' ? 'type-terminal' : 'type-custom'}">${t?.label || (op.type ? op.type : 'Personalizada')}</span>
        <span class="op-card-date">${date}</span>
      </div>
    </div>`;
}

// ===== MODALS =====
function buildModal() {
  if (state.modal === 'new-op-1') return buildModalNewOp1();
  if (state.modal === 'new-op-2') return buildModalNewOp2();
  if (state.modal === 'module-picker') return buildModulePicker();
  return '';
}

function buildModulePicker() {
  const opId = state.modalData?.pickerOpId;
  const op = getOp(opId);
  if (!op) return '';
  const order = resolveModuleOrder(op);
  return `
    <div class="overlay" data-action="close-modal-bg">
      <div class="modal" data-stop-propagation="true" style="max-width:520px">
        <div class="modal-header">
          <div>
            <div class="modal-title">Agregar Módulo</div>
            <div class="modal-subtitle">Selecciona el bloque que quieres agregar a esta operación</div>
          </div>
          <button class="modal-close" data-action="close-modal">×</button>
        </div>
        <div class="modal-body" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:20px">
          ${MODULE_LIBRARY.map(lib => {
            const alreadyHas = !lib.multi && order.some(k => moduleType(k) === lib.type);
            return `
              <div class="module-picker-card ${alreadyHas ? 'disabled' : ''}"
                   data-action="${alreadyHas ? '' : 'add-module-type'}"
                   data-opid="${opId}" data-type="${lib.type}"
                   style="border:1.5px solid var(--line2);border-radius:10px;padding:14px 16px;cursor:${alreadyHas?'default':'pointer'};opacity:${alreadyHas?'0.45':'1'};transition:border-color .15s,box-shadow .15s"
                   ${alreadyHas?'':'onmouseover="this.style.borderColor=\'var(--gold)\';this.style.boxShadow=\'0 0 0 2px rgba(204,157,61,.18)\'" onmouseout="this.style.borderColor=\'var(--line2)\';this.style.boxShadow=\'none\'"'}>
                <div style="font-size:22px;margin-bottom:6px">${lib.icon}</div>
                <div style="font-weight:700;font-size:13px;color:var(--fg)">${lib.label}</div>
                <div style="font-size:11.5px;color:var(--muted);margin-top:4px">${lib.desc}</div>
                ${alreadyHas ? '<div style="font-size:10.5px;color:var(--gold);margin-top:6px">Ya agregado</div>' : ''}
                ${lib.multi ? '<div style="font-size:10.5px;color:var(--accent);margin-top:4px">Se pueden agregar varios</div>' : ''}
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>`;
}

function buildModalNewOp1() {
  const d = state.modalData;
  const clients = d.clients || [{ name: '', ref: '' }];
  return `
    <div class="overlay" data-action="close-modal-bg">
      <div class="modal modal-lg" data-stop-propagation="true">
        <div class="modal-header">
          <div>
            <div class="modal-step">Paso 1 de 2</div>
            <div class="modal-title">Nueva Operación</div>
            <div class="modal-subtitle">Ingrese los datos generales de la operación</div>
          </div>
          <button class="modal-close" data-action="close-modal">×</button>
        </div>
        <div class="modal-body">
          <div class="progress-steps">
            <div class="progress-step active">1. Datos generales</div>
            <div class="progress-step">2. Tipo de operación</div>
          </div>
          ${ACI_NOM_PILOT && !d.editOpId ? aciPilotIntakePanel(d) : ''}

          <div class="form-section">
            <div class="form-section-title">Identificación</div>
            <div class="form-row form-row-3">
              <div class="field">
                <label class="field-label">País <span class="req">*</span></label>
                <select class="field-select" id="f-country">
                  <option value="">— Seleccionar —</option>
                  ${Object.entries(COUNTRY_PREFIXES).map(([k,v]) => `<option value="${k}" ${d.country===k?'selected':''}>${v.label} (${v.code})</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label class="field-label">Código operación</label>
                <input class="field-input" id="f-opcode" placeholder="Auto-generado" readonly style="background:var(--line2);color:var(--muted)" value="${d.code||''}">
              </div>
              <div class="field">
                <label class="field-label">Empresa de inspección auditada <span class="req">*</span></label>
                <input class="field-input" id="f-inscomp" placeholder="Ej: SGS, Bureau Veritas..." value="${d.inspectionCompany||''}">
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title">Buque</div>
            <div class="form-row form-row-3">
              <div class="field">
                <label class="field-label">Nombre del buque <span class="req">*</span></label>
                <input class="field-input" id="f-vessel" placeholder="Nombre del buque" value="${d.vesselName||''}">
              </div>
              <div class="field">
                <label class="field-label">Número de viaje</label>
                <input class="field-input" id="f-voyage" placeholder="Ej: V-001" value="${d.voyage||''}">
              </div>
              <div class="field">
                <label class="field-label">IMO</label>
                <input class="field-input" id="f-imo" placeholder="Ej: 9876543" value="${d.imo||''}">
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title">Productos a bordo</div>
            <div style="font-size:11px;color:var(--muted);margin-bottom:8px">Si la nominación trae más de un producto (operación segregada), agregá cada uno. Cada producto tendrá su B/L, su Ullage de Origen y su Ullage al Arribo.</div>
            <div id="products-container">
              ${((d.products && d.products.length) ? d.products : [{ type: d.product || '', crudeName: d.crudeName || '' }]).map((p, i) => buildProductBlock(p, i)).join('')}
            </div>
            <button class="add-client-btn" data-action="add-product">＋ Agregar producto</button>
          </div>

          <div class="form-section">
            <div class="form-section-title">Puerto y Terminal</div>
            <div class="form-row">
              <div class="field">
                <label class="field-label">Puerto <span class="req">*</span></label>
                <input class="field-input" id="f-port" placeholder="Ej: Cartagena, Manta..." value="${d.port||''}">
              </div>
              <div class="field">
                <label class="field-label">Terminal</label>
                <input class="field-input" id="f-terminal" placeholder="Ej: Terminal Pacífico..." value="${d.terminal||''}">
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section-title">Clientes</div>
            <div id="clients-container">
              ${clients.map((c, i) => buildClientBlock(c, i)).join('')}
            </div>
            <button class="add-client-btn" data-action="add-client">＋ Agregar cliente</button>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" data-action="close-modal">Cancelar</button>
          <button class="btn btn-primary" data-action="modal-next">Siguiente →</button>
        </div>
      </div>
    </div>`;
}

function buildClientBlock(c, i) {
  const empresas = state.modalData?.empresas || [];
  const isNew = c.empresa_id === '__new__';
  const selectHtml = `
    <select class="field-select client-name" data-idx="${i}" onchange="onClientOrgChange(this,${i})">
      <option value="">— Seleccionar empresa —</option>
      ${empresas.map(e => `<option value="${e.id}" data-razon="${(e.razon_social||'').replace(/"/g,'&quot;')}" data-rut="${e.rut||''}" ${c.empresa_id===e.id?'selected':''}>${e.razon_social} · ${e.rut}</option>`).join('')}
      <option value="__new__" ${isNew?'selected':''}>＋ Nueva empresa (por RUT)...</option>
    </select>`;

  return `
    <div class="client-block" data-client-idx="${i}" id="client-block-${i}">
      <div class="client-block-header">
        <span class="client-block-title">Cliente ${i + 1}</span>
        ${i > 0 ? `<button class="btn btn-ghost btn-sm" data-action="remove-client" data-idx="${i}">✕ Eliminar</button>` : ''}
      </div>
      <div class="form-row">
        <div class="field">
          <label class="field-label">Empresa cliente <span class="req">*</span></label>
          ${selectHtml}
        </div>
        <div class="field">
          <label class="field-label">Referencia del cliente</label>
          <input class="field-input client-ref" data-idx="${i}" placeholder="N° referencia / contrato" value="${c.ref||''}">
        </div>
      </div>
      ${isNew ? buildNewEmpresaInline(i) : ''}
    </div>`;
}

function buildNewEmpresaInline(idx) {
  return `
    <div class="new-client-inline" id="new-client-inline-${idx}" style="background:var(--line2);border:1px dashed var(--accent2);border-radius:8px;padding:14px 16px;margin-top:10px">
      <div style="font-size:11px;font-weight:700;color:var(--accent2);margin-bottom:10px;text-transform:uppercase;letter-spacing:.5px">Nueva empresa — conexión por RUT</div>
      <div class="form-row form-row-2">
        <div class="field">
          <label class="field-label">RUT de la empresa <span class="req">*</span></label>
          <input class="field-input" id="nc-rut-${idx}" placeholder="76.123.456-7" autocomplete="off"
            oninput="const fb=document.getElementById('nc-rut-fb-'+${idx});if(fb)fb.innerHTML=this.value.trim()===''?'':(rutValid(this.value)?'<span style=&quot;color:#66bb6a&quot;>✓ válido</span>':'<span style=&quot;color:#e57373&quot;>✗ DV no coincide</span>');">
          <div id="nc-rut-fb-${idx}" style="font-size:11px;margin-top:4px;min-height:14px"></div>
        </div>
        <div class="field">
          <label class="field-label">Razón social <span class="req">*</span></label>
          <input class="field-input" id="nc-org-${idx}" placeholder="Ej: Petrolera ACI S.A.">
        </div>
      </div>
      <div class="form-row form-row-3" style="margin-top:6px">
        <div class="field">
          <label class="field-label">Nombre contacto <span class="req">*</span></label>
          <input class="field-input" id="nc-name-${idx}" placeholder="Ej: Juan Pérez">
        </div>
        <div class="field">
          <label class="field-label">Email <span class="req">*</span></label>
          <input class="field-input" id="nc-email-${idx}" type="email" placeholder="juan@empresa.com">
        </div>
        <div class="field">
          <label class="field-label">Contraseña temporal <span class="req">*</span></label>
          <input class="field-input" id="nc-pass-${idx}" type="password" placeholder="Mínimo 6 caracteres">
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:10px">
        <button class="btn btn-primary btn-sm" onclick="createEmpresaInline(${idx})" style="margin-bottom:0">Crear y vincular</button>
        <button class="btn btn-ghost btn-sm" onclick="cancelClientInline(${idx})" style="margin-bottom:0">Cancelar</button>
      </div>
      <div id="nc-msg-${idx}" style="font-size:11px;margin-top:6px"></div>
    </div>`;
}

function onClientOrgChange(sel, idx) {
  const block = document.getElementById('client-block-' + idx);
  const existing = block.querySelector('.new-client-inline');
  if (sel.value === '__new__') {
    if (!existing) block.insertAdjacentHTML('beforeend', buildNewEmpresaInline(idx));
  } else {
    if (existing) existing.remove();
  }
}

async function createEmpresaInline(idx) {
  const rut   = document.getElementById('nc-rut-'+idx)?.value.trim();
  const razon = document.getElementById('nc-org-'+idx)?.value.trim();
  const name  = document.getElementById('nc-name-'+idx)?.value.trim();
  const email = document.getElementById('nc-email-'+idx)?.value.trim();
  const pass  = document.getElementById('nc-pass-'+idx)?.value.trim();
  const msg   = document.getElementById('nc-msg-'+idx);

  if (!rut || !razon || !name || !email || !pass) { msg.style.color='#e57373'; msg.textContent='Completa todos los campos.'; return; }
  if (!rutValid(rut)) { msg.style.color='#e57373'; msg.textContent='RUT inválido (revisá el dígito verificador).'; return; }
  if (pass.length < 6) { msg.style.color='#e57373'; msg.textContent='La contraseña debe tener al menos 6 caracteres.'; return; }

  msg.style.color='var(--muted)'; msg.textContent='Creando empresa…';
  const tok = _aciSessionToken();
  try {
    const res = await aciFetch('/api/empresas' + (tok ? '?_t='+encodeURIComponent(tok) : ''), {
      method: 'POST',
      headers: {'Content-Type':'application/json', ...(tok ? {'X-ACI-Session': tok} : {})},
      body: JSON.stringify({ action:'create', razon_social: razon, rut, contact:{ name, email, password: pass } })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) { msg.style.color='#e57373'; msg.textContent = data.error || 'Error al crear la empresa.'; return; }

    const empresa = { id: data.empresa_id, razon_social: razon, rut: data.rut || rutFormat(rut) };
    if (!state.modalData.empresas) state.modalData.empresas = [];
    state.modalData.empresas.push(empresa);
    state.modalData.empresas.sort((a,b) => a.razon_social.localeCompare(b.razon_social));

    const sel = document.querySelector(`#client-block-${idx} .client-name`);
    if (sel && sel.tagName === 'SELECT') {
      const opt = document.createElement('option');
      opt.value = empresa.id; opt.textContent = `${empresa.razon_social} · ${empresa.rut}`;
      opt.dataset.razon = empresa.razon_social; opt.dataset.rut = empresa.rut; opt.selected = true;
      sel.insertBefore(opt, sel.querySelector('option[value="__new__"]'));
      sel.value = empresa.id;
    }
    const inline = document.getElementById('new-client-inline-'+idx);
    if (inline) inline.remove();
    msg.textContent = '';
  } catch(e) {
    msg.style.color='#e57373'; msg.textContent='Error de red. Intenta nuevamente.';
  }
}

function cancelClientInline(idx) {
  const sel = document.querySelector(`#client-block-${idx} .client-name`);
  if (sel && sel.tagName === 'SELECT') sel.value = '';
  const inline = document.getElementById('new-client-inline-'+idx);
  if (inline) inline.remove();
}

function buildModalNewOp2() {
  const d = state.modalData;
  return `
    <div class="overlay" data-action="close-modal-bg">
      <div class="modal modal-lg" data-stop-propagation="true">
        <div class="modal-header">
          <div>
            <div class="modal-step">Paso 2 de 2</div>
            <div class="modal-title">Estructura de la Operación</div>
            <div class="modal-subtitle">${d.code} — ${d.vesselName}</div>
          </div>
          <button class="modal-close" data-action="close-modal">×</button>
        </div>
        <div class="modal-body">
          <div class="progress-steps">
            <div class="progress-step done">1. Datos generales</div>
            <div class="progress-step active">2. Estructura</div>
          </div>
          ${ACI_NOM_PILOT ? aciPilotModuleSelection(d) : `<p style="font-size:13px;color:var(--muted);margin-bottom:20px">Elige un inicio rápido o arma tu operación desde cero con los módulos que necesites.</p>

          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;margin-bottom:10px">Tipo de operación</div>
          <div class="type-cards">
            ${['vef-arribo','completa'].map(k => { const t = OP_TYPES[k]; return `
              <div class="type-card ${d.opType===k?'selected':''}" data-action="select-type" data-type="${k}">
                <div class="type-card-icon">${t.icon}</div>
                <div class="type-card-title">${t.label}</div>
                <div class="type-card-desc">${t.desc}</div>
                <div class="type-card-modules">
                  ${t.modules.map(m => `<span class="type-card-module">${MODULE_META[m]?.label || m}</span>`).join('')}
                </div>
              </div>`; }).join('')}
          </div>

          <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;margin:20px 0 6px">Módulos opcionales</div>
          <div style="font-size:12px;color:var(--muted);margin-bottom:12px">Se incluyen por defecto. Desactiva los que el cliente no requiera.</div>
          <div style="display:flex;gap:16px;flex-wrap:wrap">
            ${[['discharge-record','📋 Discharge Record'],['termometros','🌡️ Termómetros (API 7.1)']].map(([k,label]) => `
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;padding:8px 14px;border:1px solid var(--line);border-radius:8px;background:var(--paper)">
                <input type="checkbox" id="opt-${k}" ${d['opt_'+k]===false?'':'checked'} onchange="state.modalData['opt_${k}']=this.checked">
                ${label}
              </label>`).join('')}
          </div>`}
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" data-action="modal-back">← Anterior</button>
          <button class="btn btn-primary" data-action="modal-create">Crear Operación</button>
        </div>
      </div>
    </div>`;
}

// ===== OPERATION DETAIL =====
function buildOpDetail(op) {
  const moduleOrder = resolveModuleOrder(op);
  const isCustom = !!op.moduleOrder; // true = nueva arquitectura modular
  const clients = (op.clients || []).map(c => `<span class="badge badge-client">${c.name}</span>`).join('');
  const mod = state.currentModule || moduleOrder[0];
  const typeLabel = op.type ? (OP_TYPES[op.type]?.label || op.type) : 'Personalizada';
  const typeCls = op.type === 'vef' ? 'type-vef' : op.type === 'alije' ? 'type-alije' : 'type-terminal';

  let content = '';
  if (op.type === 'alije' && !op.moduleOrder && ['ullage-inicial','ullage-final','time-log','vef','discharge-record','slops','checklist-madre','checklist-alijador'].includes(mod)) {
    content = buildAlijeWrapper(op, mod);
  } else {
    content = buildModuleContent(op, mod, null);
  }

  const tabs = moduleOrder.map(m => {
    const icon = MODULE_META[m]?.icon || MODULE_LIBRARY.find(l=>l.type===moduleType(m))?.icon || '📄';
    const label = moduleLabel(op, m);
    const canRemove = isCustom && moduleOrder.length > 1;
    return `
      <div class="module-tab ${mod===m?'active':''}" data-action="switch-module" data-module="${m}" style="display:flex;align-items:center;gap:4px;padding-right:${canRemove?'6px':''}">
        <span>${icon} ${label}</span>
        ${canRemove ? `<span class="module-tab-remove" data-action="remove-module" data-mod="${m}" data-opid="${op.id}" title="Eliminar módulo">×</span>` : ''}
      </div>`;
  }).join('');

  return `
    <div class="op-detail">
      <div class="op-detail-header">
        <div class="op-detail-top">
          <div>
            <div class="op-detail-code">${op.code}</div>
            <div class="op-detail-vessel">${op.vessel.name || 'Buque sin nombre'}</div>
            <div class="op-detail-meta">
              Viaje ${op.vessel.voyage || '—'} &nbsp;·&nbsp; IMO ${op.vessel.imo || '—'} &nbsp;·&nbsp;
              ${op.port}${op.terminal ? ' / ' + op.terminal : ''} &nbsp;·&nbsp;
              ${op.product.type ? PRODUCTS.find(p=>p.id===op.product.type)?.label : '—'}
              ${op.product.crudeName ? ` — ${op.product.crudeName}` : ''}
            </div>
            <div class="op-detail-badges" style="margin-top:8px">
              ${clients}
              <span class="badge badge-port">${op.port || '—'}</span>
              <span class="op-type-badge ${typeCls}">${typeLabel}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
            <button class="btn ${op.tracking&&op.tracking.alertsActive?'btn-ghost':'btn-primary'} btn-sm" data-action="toggle-alerts" data-ctx="${encodeCtx({opId:op.id})}">${op.tracking&&op.tracking.alertsActive?'📲 Alertas activas ✓':'📲 Activar alertas al teléfono'}</button>
            <button class="btn btn-secondary btn-sm" data-action="edit-op" data-id="${op.id}">Editar</button>
            <button class="btn btn-danger btn-sm" data-action="delete-op" data-id="${op.id}">Eliminar</button>
          </div>
        </div>
      </div>
      <div class="module-tabs">
        ${tabs}
        <div class="module-tab module-tab-add" data-action="open-module-picker" data-opid="${op.id}" title="Agregar módulo">＋ Módulo</div>
      </div>
      <div class="module-content" id="module-content">
        ${content}
      </div>
    </div>`;
}

function buildAlijeWrapper(op, mod) {
  const alijos = op.alijos || [];
  const idx = Math.min(state.currentAlijoIdx, alijos.length - 1);
  const isMotherModule = ['checklist-madre'].includes(mod);

  if (mod === 'checklist-madre') {
    return buildModuleContent(op, mod, null);
  }

  return `
    <div class="alije-header">
      <div>
        <div style="font-size:13px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:8px">Buque Alijador</div>
        <div class="alije-tabs">
          ${alijos.map((a, i) => `
            <div class="alije-tab ${i===idx?'active':''}" data-action="switch-alijo" data-idx="${i}">
              ${a.vessel.name || `Alijador ${i+1}`}
            </div>`).join('')}
          <div class="alije-tab add-alije" data-action="add-alijo">＋ Agregar alijador</div>
        </div>
      </div>
    </div>
    ${alijos.length === 0
      ? `<div class="info-box">Agregue al menos un buque alijador para comenzar.</div>`
      : buildAlijoContent(op, alijos[idx], idx, mod)
    }`;
}

function buildAlijoContent(op, alijo, idx, mod) {
  if (!alijo) return '';
  return `
    <div class="card" style="margin-bottom:16px">
      <div class="card-title">Datos del Alijador ${idx+1}</div>
      <div class="form-row">
        <div class="field">
          <label class="field-label">Nombre del buque alijador</label>
          <input class="field-input" data-action="save-alijo-vessel-name" data-idx="${idx}" value="${alijo.vessel.name||''}" placeholder="Nombre del buque">
        </div>
        <div class="field">
          <label class="field-label">IMO</label>
          <input class="field-input" data-action="save-alijo-vessel-imo" data-idx="${idx}" value="${alijo.vessel.imo||''}" placeholder="IMO">
        </div>
      </div>
    </div>
    ${buildModuleContentInner(alijo.modules[mod] || {}, mod, { opId: op.id, alijoIdx: idx, mod })}`;
}

// ===== MODULE DISPATCHER =====
function buildModuleContent(op, mod, context) {
  const data = (op.modules || {})[mod] || {};
  return buildModuleContentInner(data, mod, { opId: op.id, mod });
}

function buildModuleContentInner(data, mod, ctx) {
  const meta = MODULE_META[mod] || {};
  const ctxStr = encodeCtx(ctx);
  const mtype = moduleType(mod);
  const NO_IA_PANEL = new Set(['reporte-evolutivo','summary']);

  let html = '';
  // Nuevos módulos
  if (ACI_NOM_PILOT && mod === 'certificado-piloto') return aciPilotCertPanel(getOp(ctx.opId)||{});
  if (ACI_NOM_PILOT && mod === 'auditoria-piloto') return aciPilotAuditPanel(data,ctxStr);
  if (ACI_NOM_PILOT && mod === 'preinforme-piloto') return aciPilotPreReport(getOp(ctx.opId)||{});
  if (mod === 'datos-origen')                                             html = buildDatosOrigen(data, ctxStr);
  else if (mod === 'ullage-arribo' || mtype === 'ullage-ini' || mtype === 'ullage-fin') html = buildUllageArribo(data, mod, ctxStr);
  else if (mod === 'vef-comparativo')                                     html = buildVEFComparativo(data, ctxStr);
  else if (mod === 'var-175') { const opV = getOp(ctx.opId); html = opV ? buildVAR(opV, data, ctxStr) : ''; }
  else if (mod === 'vsrr-175') { const opV = getOp(ctx.opId); html = opV ? buildVSRR(opV, data, ctxStr) : ''; }
  else if (mod === 'hechos-campo') html = buildHechosCampo(data, ctxStr);
  else if (mod === 'reglas') { const opV = getOp(ctx.opId); html = opV ? buildReglas(opV, data, ctxStr) : ''; }
  else if (mod === 'incertidumbre') { const opV = getOp(ctx.opId); html = opV ? buildIncertidumbre(opV, data, ctxStr) : ''; }
  else if (mod === 'auditoria-doc') { const opV = getOp(ctx.opId); html = opV ? buildAuditoriaDoc(opV, data, ctxStr) : ''; }
  else if (mod === 'draft-survey') html = buildDraftSurvey(data, ctxStr);
  else if (mod === 'muestreo') html = buildMuestreo(data, ctxStr);
  else if (mod === 'lop-noad') { const opV = getOp(ctx.opId); html = opV ? buildLopNoad(opV, data, ctxStr) : ''; }
  else if (mod === 'resumen-ejec') { const opV = getOp(ctx.opId); html = opV ? buildResumen(opV, data, ctxStr) : ''; }
  else if (mod === 'reporte-evolutivo') { const op2 = getOp(ctx.opId); return op2 ? buildReporteEvolutivo(op2, ctxStr) : ''; }
  else if (mod === 'termometros')                                         html = buildTermometros(data, ctxStr);
  // Legacy
  else if (mod === 'origen')                                              html = buildOrigen(data, ctxStr);
  else if (mod === 'key-meeting')                                         html = buildKeyMeeting(data, ctxStr);
  else if (mod === 'ullage-inicial' || mod === 'ullage-final' || mtype === 'ullage' || mtype === 'ullage-inicial' || mtype === 'ullage-final') html = buildUllage(data, mod, ctxStr);
  else if (mod === 'vef')                                                 html = buildVEF(data, ctxStr);
  else if (mod === 'time-log')                                            html = buildTimeLog(data, ctxStr);
  else if (mod === 'discharge-record')                                    html = buildDischargeRecord(data, ctxStr);
  else if (mod === 'slops')                                               html = buildSlops(data, ctxStr);
  else if (mod.startsWith('checklist') || mtype === 'checklist')         html = buildChecklist(data, mod, ctxStr);
  else if (mod === 'summary') {
    const op = getOp(ctx.opId);
    return op ? buildSummary(op, ctxStr) : '<div class="text-muted">Operación no encontrada.</div>';
  } else {
    html = `<div class="module-title">${meta.label}</div><div class="text-muted">Módulo en desarrollo.</div>`;
  }

  // Consultor IA solo en Datos de Origen (el Reporte Evolutivo tiene su propio análisis integral).
  if (mod === 'datos-origen') html += ACI_NOM_PILOT ? aciPilotOriginPanel(data,ctxStr) : buildModuleIAPanel(data, mod, ctx, ctxStr);
  return html;
}

// ===== PANEL IA POR MÓDULO =====
function buildModuleIAPanel(data, mod, ctx, ctxStr) {
  const meta = MODULE_META[mod] || {};
  const label = meta.label || mod;
  const analysis = data.iaAnalysis || '';
  const iaDate   = data.iaDate   || '';
  const analyzing = data._iaLoading;
  // iaIncludeInReport: true by default (undefined = true), false = excluded
  const included = data.iaIncludeInReport !== false;

  const includeToggle = analysis ? `
    <div style="display:flex;align-items:center;gap:8px;margin-top:10px;padding:8px 12px;background:${included?'rgba(79,191,122,.1)':'rgba(212,165,74,.1)'};border-radius:6px;border:1px solid ${included?'#6aaa6a':'#e8a030'}">
      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;flex:1;margin:0">
        <input type="checkbox" ${included?'checked':''} data-action="mod-ia-toggle-report" data-ctx="${ctxStr}" data-mod="${mod}"
          style="width:15px;height:15px;accent-color:var(--ink);cursor:pointer">
        <span style="font-size:12px;font-weight:600;color:${included?'#2a6a2a':'#b06000'}">
          ${included ? '📊 Incluido en Reporte Evolutivo' : '⬜ No incluido en Reporte Evolutivo'}
        </span>
      </label>
      <span style="font-size:10px;color:var(--muted)">Opcional</span>
    </div>` : '';

  return `
  <div class="card mod-ia-panel" style="margin-top:20px;border-top:2px solid var(--amber);background:linear-gradient(135deg,var(--panel2) 0%,var(--panel2) 100%)">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:${analysis?'10px':'0'}">
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:18px">🤖</span>
        <div>
          <div style="font-weight:700;font-size:13px;color:var(--ink)">Consultor IA — ${label}</div>
          ${iaDate ? `<div style="font-size:10px;color:var(--muted)">Último análisis: ${new Date(iaDate).toLocaleString('es-CL',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</div>` : ''}
        </div>
      </div>
      <button class="btn btn-primary btn-sm" data-action="mod-ia-analyze" data-ctx="${ctxStr}" data-mod="${mod}"
        ${analyzing?'disabled':''} style="gap:6px">
        ${analyzing ? '⏳ Analizando…' : analysis ? '🔄 Re-Analizar' : '🤖 Analizar Módulo'}
      </button>
    </div>
    ${analysis
      ? `<div class="ia-response" style="margin-top:8px;white-space:pre-wrap;font-size:12px;line-height:1.65;color:var(--ink);background:var(--white);border:1px solid var(--line);border-radius:6px;padding:12px 14px">${analysis}</div>${includeToggle}`
      : `<div style="font-size:12px;color:var(--muted);padding-top:6px">Haga clic en "Analizar Módulo" para obtener comentarios técnicos del inspector IA basados en los datos ingresados.</div>`}
  </div>`;
}

function encodeCtx(ctx) { return encodeURIComponent(JSON.stringify(ctx)); }
function decodeCtx(s) { try { return JSON.parse(decodeURIComponent(s)); } catch { return {}; } }

// ===== MODULE: ORIGEN =====
function buildOrigen(d, ctx) {
  const bl = d.bl || {};
  const shore = d.shore || {};
  const ship = d.shipFigureOrigin || {};
  const tempUnit = d.tempUnit || 'C'; // 'C' or 'F'
  const tempLabel = tempUnit === 'F' ? 'Temperatura (°F)' : 'Temperatura (°C)';
  const tempPlaceholder = tempUnit === 'F' ? '°F' : '°C';
  const tempToggle = (colData, objKey) => `
    <tr>
      <td style="font-weight:600;color:var(--ink);font-size:12px">${tempLabel}</td>
      <td><input class="tbl-input" type="number" step="0.01" value="${colData['temp']||''}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="${objKey}" data-field="temp" placeholder="—"></td>
      <td style="color:var(--muted);font-size:11px">${tempPlaceholder}</td>
      <td>
        <span style="display:inline-flex;gap:2px">
          <button style="padding:1px 5px;font-size:10px;font-weight:700;border-radius:3px;border:1px solid var(--line);cursor:pointer;background:${tempUnit==='C'?'var(--accent)':'var(--white)'};color:${tempUnit==='C'?'#fff':'var(--muted)'}"
            data-action="set-temp-unit" data-ctx="${ctx}" data-unit="C">°C</button>
          <button style="padding:1px 5px;font-size:10px;font-weight:700;border-radius:3px;border:1px solid var(--line);cursor:pointer;background:${tempUnit==='F'?'var(--accent)':'var(--white)'};color:${tempUnit==='F'?'#fff':'var(--muted)'}"
            data-action="set-temp-unit" data-ctx="${ctx}" data-unit="F">°F</button>
        </span>
      </td>
    </tr>`;

  const qRow = (label, obj, field, unit, hint='') => `
    <tr>
      <td style="font-weight:600;color:var(--ink);font-size:12px">${label}</td>
      <td><input class="tbl-input" type="number" step="0.001" value="${obj[field]||''}"
          data-action="save-origen-qty" data-ctx="${ctx}" data-obj="${field==='vef'?'shore':field.startsWith('bl')?'bl':''}" data-subobj="${field}" placeholder="—"></td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
      ${hint ? `<td style="color:var(--muted);font-size:10px">${hint}</td>` : '<td></td>'}
    </tr>`;

  const blRow = (label, field, unit, hint='') => `
    <tr>
      <td style="font-weight:600;color:var(--ink);font-size:12px">${label}</td>
      <td><input class="tbl-input" type="number" step="0.001" value="${bl[field]||''}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="bl" data-field="${field}" placeholder="—"></td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
      <td style="color:var(--muted);font-size:10px">${hint}</td>
    </tr>`;

  const shoreRow = (label, field, unit, hint='') => `
    <tr>
      <td style="font-weight:600;color:var(--ink);font-size:12px">${label}</td>
      <td><input class="tbl-input" type="number" step="0.001" value="${shore[field]||''}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="shore" data-field="${field}" placeholder="—"></td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
      <td style="color:var(--muted);font-size:10px">${hint}</td>
    </tr>`;

  const shipRow = (label, field, unit, hint='') => `
    <tr>
      <td style="font-weight:600;color:var(--ink);font-size:12px">${label}</td>
      <td><input class="tbl-input" type="number" step="0.001" value="${ship[field]||''}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="shipFigureOrigin" data-field="${field}" placeholder="—"></td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
      <td style="color:var(--muted);font-size:10px">${hint}</td>
    </tr>`;

  return `
    <div class="module-title">📦 Datos de Origen / Puerto de Carga</div>
    <div class="module-subtitle">Bill of Lading, figura tierra origen, figura buque en carga</div>

    <!-- PUERTO Y TERMINAL ORIGEN -->
    <div class="card">
      <div class="card-title">Puerto y Terminal de Carga</div>
      <div class="form-row form-row-3">
        <div class="field">
          <label class="field-label">Puerto de carga</label>
          <input class="field-input" value="${d.loadPort||''}" placeholder="Ej: Coveñas, Esmeraldas..."
            data-action="save-field" data-ctx="${ctx}" data-field="loadPort">
        </div>
        <div class="field">
          <label class="field-label">Terminal</label>
          <input class="field-input" value="${d.loadTerminal||''}" placeholder="Nombre de la terminal"
            data-action="save-field" data-ctx="${ctx}" data-field="loadTerminal">
        </div>
        <div class="field">
          <label class="field-label">Muelle / Berth</label>
          <input class="field-input" value="${d.loadBerth||''}" placeholder="Ej: Berth 1, Muelle 3..."
            data-action="save-field" data-ctx="${ctx}" data-field="loadBerth">
        </div>
      </div>
      <div class="form-row form-row-3">
        <div class="field">
          <label class="field-label">Fecha inicio carga</label>
          <input class="field-input" type="datetime-local" value="${d.loadDate||''}"
            data-action="save-field" data-ctx="${ctx}" data-field="loadDate">
        </div>
        <div class="field">
          <label class="field-label">N° B/L</label>
          <input class="field-input" value="${d.blNumber||''}" placeholder="Número Bill of Lading"
            data-action="save-field" data-ctx="${ctx}" data-field="blNumber">
        </div>
        <div class="field">
          <label class="field-label">Fecha B/L</label>
          <input class="field-input" type="date" value="${d.blDate||''}"
            data-action="save-field" data-ctx="${ctx}" data-field="blDate">
        </div>
      </div>
    </div>

    <!-- PROPIEDADES GENERALES ORIGEN -->
    <div class="card">
      <div class="card-title">Propiedades del Producto en Origen</div>
      <div class="form-row form-row-3" style="margin-bottom:0">
        <div class="field">
          <label class="field-label">API Gravity @60°F</label>
          <input class="field-input" type="number" step="0.1" value="${d.originApi||''}" placeholder="°API"
            data-action="save-field" data-ctx="${ctx}" data-field="originApi">
        </div>
        <div class="field">
          <label class="field-label">Temperatura observada (${tempPlaceholder})</label>
          <input class="field-input" type="number" step="0.01" value="${d.originTemp||''}" placeholder="${tempPlaceholder}"
            data-action="save-field" data-ctx="${ctx}" data-field="originTemp">
        </div>
        <div class="field">
          <label class="field-label">BS&W (%)</label>
          <input class="field-input" type="number" step="0.001" value="${d.originBsw||''}" placeholder="% vol"
            data-action="save-field" data-ctx="${ctx}" data-field="originBsw">
        </div>
      </div>
    </div>

    <!-- TRES FIGURAS EN PARALELO -->
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px">

      <!-- B/L -->
      <div class="card" style="padding:0;overflow:hidden">
        <div style="background:#1f3a5f;color:#7eb8e8;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;padding:10px 14px">
          📄 Bill of Lading (B/L)
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th style="text-align:left">Cantidad</th><th>Valor</th><th>Ud.</th><th></th></tr></thead>
            <tbody>
              ${blRow('m³ @15°C','m3_15','m³','')}
              ${blRow('m³ @20°C','m3_20','m³','')}
              ${blRow('BBL @60°F','bbl','BBL','')}
              ${blRow('TM Vacío','tmVac','MT','')}
              ${blRow('TM Aire','tmAir','MT','')}
              ${blRow('Long Tons','longTons','LT','')}
              ${blRow('Short Tons','shortTons','ST','')}
              ${blRow('US Gallons','gallons','gal','')}
              <tr style="background:var(--line2)"><td style="font-size:11px;color:var(--muted);padding:6px 8px" colspan="4">Propiedades</td></tr>
              ${blRow('API @60°F','api','°API','')}
              ${tempToggle(bl,'bl')}
              ${blRow('BS&W','bsw','%','')}
              ${blRow('VCF aplicado','vcf','—','')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- SHORE / TIERRA ORIGEN -->
      <div class="card" style="padding:0;overflow:hidden">
        <div style="background:#1a3a2a;color:#7ecc9e;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;padding:10px 14px">
          🏭 Figura Tierra (Shore) Origen
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th style="text-align:left">Cantidad</th><th>Valor</th><th>Ud.</th><th></th></tr></thead>
            <tbody>
              ${shoreRow('TOV','tov','m³','')}
              ${shoreRow('GOV','gov','m³','')}
              ${shoreRow('GSV @60°F','gsv60F','m³','')}
              ${shoreRow('m³ @15°C','m3_15','m³','')}
              ${shoreRow('m³ @20°C','m3_20','m³','')}
              ${shoreRow('BBL @60°F','bbl','BBL','')}
              ${shoreRow('TM Vacío','tmVac','MT','')}
              ${shoreRow('TM Aire','tmAir','MT','')}
              ${shoreRow('Long Tons','longTons','LT','')}
              ${shoreRow('Short Tons','shortTons','ST','')}
              ${shoreRow('US Gallons','gallons','gal','')}
              <tr style="background:var(--line2)"><td style="font-size:11px;color:var(--muted);padding:6px 8px" colspan="4">Propiedades / VEF</td></tr>
              ${shoreRow('API @60°F','api','°API','')}
              ${tempToggle(shore,'shore')}
              ${shoreRow('BS&W','bsw','%','')}
              ${shoreRow('VEF origen','vef','—','Shore/Ship')}
            </tbody>
          </table>
        </div>
        <div style="padding:10px 12px">
          <label class="field-label" style="font-size:11px">Detalle tanques tierra</label>
          <textarea class="field-textarea" style="width:100%;min-height:60px;font-size:11px"
            placeholder="N° tanques, IDs, mediciones..."
            data-action="save-nested" data-ctx="${ctx}" data-obj="shore" data-field="tankDetails">${shore.tankDetails||''}</textarea>
        </div>
      </div>

      <!-- SHIP FIGURE ORIGEN -->
      <div class="card" style="padding:0;overflow:hidden">
        <div style="background:#3a1f2a;color:#e87eaa;font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;padding:10px 14px">
          🛢️ Figura Buque en Carga
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th style="text-align:left">Cantidad</th><th>Valor</th><th>Ud.</th><th></th></tr></thead>
            <tbody>
              ${shipRow('TOV','tov','m³','')}
              ${shipRow('GOV','gov','m³','')}
              ${shipRow('GSV @60°F','gsv60F','m³','')}
              ${shipRow('m³ @15°C','m3_15','m³','')}
              ${shipRow('m³ @20°C','m3_20','m³','')}
              ${shipRow('BBL @60°F','bbl','BBL','')}
              ${shipRow('TM Vacío','tmVac','MT','')}
              ${shipRow('TM Aire','tmAir','MT','')}
              ${shipRow('Long Tons','longTons','LT','')}
              ${shipRow('Short Tons','shortTons','ST','')}
              ${shipRow('US Gallons','gallons','gal','')}
              <tr style="background:var(--line2)"><td style="font-size:11px;color:var(--muted);padding:6px 8px" colspan="4">Propiedades / VEF</td></tr>
              ${shipRow('API @60°F','api','°API','')}
              ${tempToggle(ship,'shipFigureOrigin')}
              ${shipRow('BS&W','bsw','%','')}
              ${shipRow('VEF origen','vef','—','Buque')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Notas de Origen</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px"
        placeholder="Observaciones sobre la carga, discrepancias de origen, condiciones especiales..."
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: SUMMARY =====
function buildSummary(op, ctx) {
  const mods = op.modules || {};
  const origen = mods['origen'] || {};
  const ullI   = mods['ullage-inicial'] || {};
  const ullF   = mods['ullage-final']   || {};
  const vef    = mods['vef'] || {};

  // Aggregate ullage quantities
  const getTankGSV = (ull) => ullageTotal(ull.tanks || [], 'gsv');
  const getTankGOV = (ull) => ullageTotal(ull.tanks || [], 'gov');
  const getTankTOV = (ull) => ullageTotal(ull.tanks || [], 'tov');

  // Key figures (all in m³ GSV @60°F)
  const blGSV     = parseFloat(origen.bl?.gsv60F || 0);
  const shoreGSV  = parseFloat(origen.shore?.gsv60F || 0) ||
                    parseFloat(vef.shoreGSV || 0);
  const shipInit  = parseFloat(origen.shipFigureOrigin?.gsv60F || 0) || getTankGSV(ullI);
  const shipFinal = getTankGSV(ullF);

  // Discharge figure: shipInit - shipFinal (quantity discharged by ship)
  const shipDischarged = shipInit > 0 && shipFinal >= 0 ? shipInit - shipFinal : 0;
  const shoreReceived  = shoreGSV;

  // All B/L figures
  const blTmAir    = parseFloat(origen.bl?.tmAir || 0);
  const shoreTmAir = parseFloat(origen.shore?.tmAir || 0);
  const shipTmAir  = parseFloat(origen.shipFigureOrigin?.tmAir || 0);

  const hasData = blGSV > 0 || shoreGSV > 0 || shipInit > 0;

  // Difference calculations
  const diffShipShore = shoreReceived > 0 && shipDischarged > 0
    ? ((shipDischarged - shoreReceived) / shoreReceived * 100) : null;
  const diffBLShip = blGSV > 0 && shipDischarged > 0
    ? ((shipDischarged - blGSV) / blGSV * 100) : null;
  const diffBLShore = blGSV > 0 && shoreReceived > 0
    ? ((shoreReceived - blGSV) / blGSV * 100) : null;

  const statusBadge = (pct) => {
    if (pct === null) return '<span style="color:var(--muted)">—</span>';
    const abs = Math.abs(pct);
    const color = abs <= 0.2 ? '#3d6b45' : abs <= 0.5 ? '#c88c3a' : '#8b3030';
    const label = abs <= 0.2 ? 'Normal' : abs <= 0.5 ? 'Monitorear' : 'Investigar';
    return `<span style="background:${color}22;color:${color};padding:2px 8px;border-radius:20px;font-size:11px;font-weight:700">${pct > 0 ? '+' : ''}${pct.toFixed(4)}% — ${label}</span>`;
  };

  // API MPMS 13 causes analysis
  const causes = analyzeCauses(diffShipShore, diffBLShip, diffBLShore, op);

  const summaryRow = (label, value, unit, style='') =>
    `<tr ${style}>
      <td style="font-weight:600;font-size:12px">${label}</td>
      <td class="calc-cell">${value != null && value !== 0 ? fmt(value) : '—'}</td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
    </tr>`;

  return `
    <div class="module-title">📊 Summary — Reconciliación Global</div>
    <div class="module-subtitle">Comparación figuras B/L · Tierra · Buque &nbsp;|&nbsp; API MPMS 13 &nbsp;·&nbsp; Referencia: ${op.code}</div>

    ${!hasData ? `<div class="warn-box">Complete los módulos <strong>Datos Origen</strong>, <strong>Ullage Inicial</strong> y <strong>VEF</strong> para ver el resumen automático.</div>` : ''}

    <!-- COMPARATIVA GLOBAL DE FIGURAS -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
      <div style="background:var(--panel);color:var(--amber);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 16px">
        Figuras de Referencia (GSV @60°F — m³)
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0;border-bottom:1px solid var(--line)">
        ${[
          ['B/L', blGSV, '#1f3a5f', '#7eb8e8'],
          ['Tierra Origen', shoreGSV, '#1a3a2a', '#7ecc9e'],
          ['Buque Cargado', shipInit, '#2a1a3a', '#b07ecc'],
          ['Descargado Buque', shipDischarged, '#3a1f12', '#cc9e7e'],
        ].map(([lbl,val,bg,fg]) => `
          <div style="background:${bg};padding:16px 20px;border-right:1px solid rgba(255,255,255,.06)">
            <div style="font-size:10px;color:${fg}88;text-transform:uppercase;letter-spacing:.06em;margin-bottom:4px">${lbl}</div>
            <div style="font-size:22px;font-weight:700;font-family:monospace;color:${val>0?fg:'rgba(255,255,255,.2)'}">${val>0?fmt(val):'—'}</div>
            <div style="font-size:10px;color:${fg}66;margin-top:2px">m³ GSV @60°F</div>
          </div>`).join('')}
      </div>
    </div>

    <!-- DIFERENCIAS -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
      <div style="background:var(--panel);color:var(--amber);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 16px">
        Diferencias — Criterio API MPMS 13 (tolerancia ±0.2% alerta / ±0.5% significativa)
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr style="background:var(--panel2)">
          <th style="text-align:left;padding:10px 16px;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.06em">Comparación</th>
          <th style="padding:10px 16px;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.06em">Δ m³</th>
          <th style="padding:10px 16px;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.06em">Δ %</th>
          <th style="padding:10px 16px;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.06em">Estado</th>
        </tr></thead>
        <tbody>
          ${[
            ['Buque descargado vs Tierra recibida', shipDischarged, shoreReceived, diffShipShore],
            ['Buque descargado vs B/L', shipDischarged, blGSV, diffBLShip],
            ['Tierra recibida vs B/L', shoreReceived, blGSV, diffBLShore],
          ].map(([lbl, a, b, pct]) => {
            const delta = a > 0 && b > 0 ? a - b : null;
            return `<tr style="border-bottom:1px solid var(--line2)">
              <td style="padding:12px 16px;font-weight:600;font-size:13px">${lbl}</td>
              <td style="padding:12px 16px;text-align:center;font-family:monospace;color:var(--sea);font-weight:700">${delta !== null ? (delta > 0 ? '+' : '') + fmt(delta) : '—'}</td>
              <td style="padding:12px 16px;text-align:center">${statusBadge(pct)}</td>
              <td style="padding:12px 16px;text-align:center">${pct !== null ? (Math.abs(pct)<=0.2?'✅':Math.abs(pct)<=0.5?'⚠️':'🔴') : '—'}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>

    <!-- TABLA COMPLETA DE CANTIDADES POR FIGURA -->
    <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
      <div style="background:var(--panel);color:var(--amber);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 16px">
        Resumen Completo de Cantidades por Figura
      </div>
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th style="text-align:left;min-width:180px">Cantidad</th>
              <th>B/L</th>
              <th>Tierra Origen</th>
              <th>Buque Cargado</th>
              <th>Descargado</th>
              <th>Unidad</th>
            </tr>
          </thead>
          <tbody>
            ${[
              ['TOV', 'tov', 'm³'],
              ['GOV', 'gov', 'm³'],
              ['GSV @60°F', 'gsv60F', 'm³'],
              ['m³ @15°C', 'm3_15', 'm³'],
              ['m³ @20°C', 'm3_20', 'm³'],
              ['BBL @60°F', 'bbl', 'BBL'],
              ['TM Vacío', 'tmVac', 'MT'],
              ['TM Aire', 'tmAir', 'MT'],
              ['Long Tons', 'longTons', 'LT'],
              ['Short Tons', 'shortTons', 'ST'],
              ['US Gallons', 'gallons', 'US gal'],
            ].map(([lbl, field, unit]) => {
              const bv  = parseFloat(origen.bl?.[field] || 0);
              const sv  = parseFloat(origen.shore?.[field] || 0);
              const shv = parseFloat(origen.shipFigureOrigin?.[field] || 0);
              return `<tr style="border-bottom:1px solid var(--line2)">
                <td style="font-weight:600;font-size:12px;padding:8px 10px">${lbl}</td>
                <td class="calc-cell" style="color:#7eb8e8">${bv>0?fmt(bv):'—'}</td>
                <td class="calc-cell" style="color:#7ecc9e">${sv>0?fmt(sv):'—'}</td>
                <td class="calc-cell" style="color:#b07ecc">${shv>0?fmt(shv):'—'}</td>
                <td class="calc-cell">${shipDischarged>0?fmt(shipDischarged):'—'}</td>
                <td style="color:var(--muted);font-size:11px">${unit}</td>
              </tr>`;
            }).join('')}
            <tr style="border-bottom:1px solid var(--line2);background:var(--line2)">
              <td style="font-weight:600;font-size:12px;padding:8px 10px">API @60°F</td>
              <td class="calc-cell" style="color:#7eb8e8">${origen.bl?.api||'—'}</td>
              <td class="calc-cell" style="color:#7ecc9e">${origen.shore?.api||'—'}</td>
              <td class="calc-cell" style="color:#b07ecc">${origen.shipFigureOrigin?.api||'—'}</td>
              <td class="calc-cell">—</td>
              <td style="color:var(--muted);font-size:11px">°API</td>
            </tr>
            <tr style="border-bottom:1px solid var(--line2);background:var(--line2)">
              <td style="font-weight:600;font-size:12px;padding:8px 10px">Temperatura</td>
              <td class="calc-cell" style="color:#7eb8e8">${origen.bl?.temp||'—'}</td>
              <td class="calc-cell" style="color:#7ecc9e">${origen.shore?.temp||'—'}</td>
              <td class="calc-cell" style="color:#b07ecc">${origen.shipFigureOrigin?.temp||'—'}</td>
              <td class="calc-cell">—</td>
              <td style="color:var(--muted);font-size:11px">°C</td>
            </tr>
            <tr style="background:var(--line2)">
              <td style="font-weight:600;font-size:12px;padding:8px 10px">VEF</td>
              <td class="calc-cell">—</td>
              <td class="calc-cell" style="color:#7ecc9e">${origen.shore?.vef||'—'}</td>
              <td class="calc-cell" style="color:#b07ecc">${origen.shipFigureOrigin?.vef||'—'}</td>
              <td class="calc-cell" style="color:var(--amber)">${vef.vef||'—'}</td>
              <td style="color:var(--muted);font-size:11px">—</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ANÁLISIS DE CAUSAS API MPMS 13 -->
    ${causes.length > 0 ? `
    <div class="card" style="border-left:4px solid var(--amber)">
      <div class="card-title">🔍 Análisis de Posibles Causas — API MPMS 13</div>
      <div style="display:flex;flex-direction:column;gap:10px">
        ${causes.map(c => `
          <div style="display:flex;gap:12px;align-items:flex-start;padding:10px;background:var(--paper);border-radius:var(--r)">
            <div style="font-size:20px;flex-shrink:0">${c.icon}</div>
            <div>
              <div style="font-weight:700;font-size:13px;color:var(--ink);margin-bottom:2px">${c.title}</div>
              <div style="font-size:12px;color:var(--muted);line-height:1.5">${c.desc}</div>
              <div style="font-size:11px;color:var(--steel);margin-top:4px">Referencia: ${c.ref}</div>
            </div>
          </div>`).join('')}
      </div>
      <div class="info-box" style="margin-top:16px;margin-bottom:0">
        Para un análisis exhaustivo con recomendaciones específicas, use el <strong>Consultor IA</strong> mencionando el código <strong>${op.code}</strong>.
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">Notas del Summary</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px"
        placeholder="Conclusiones, acciones a tomar, acuerdos de reclamo..."
        data-action="save-field" data-ctx="${ctx}" data-field="notes"
        >${(mods['summary']||{}).notes||''}</textarea>
    </div>`;
}

function analyzeCauses(diffShipShore, diffBLShip, diffBLShore, op) {
  const causes = [];
  const allDiffs = [diffShipShore, diffBLShip, diffBLShore].filter(d => d !== null);
  if (allDiffs.length === 0) return causes;

  const maxAbs = Math.max(...allDiffs.map(Math.abs));
  if (maxAbs === 0) return causes;

  // Always include measurement uncertainty
  causes.push({
    icon: '📏', title: 'Incertidumbre de Medición (API MPMS 12.1.1)',
    desc: 'El ullage manual tiene una precisión de ±1-2 mm, lo que equivale a una incertidumbre volumétrica de ±0.05-0.15% según el tipo de tanque. En tanques de gran capacidad esta incertidumbre puede ser dominante.',
    ref: 'API MPMS 12.1.1 / ISO 4512',
  });

  if (op.modules?.origen?.bl?.temp && op.modules?.['ullage-inicial']?.avgTemp) {
    const dT = Math.abs(parseFloat(op.modules.origen.bl.temp) - parseFloat(op.modules['ullage-inicial'].avgTemp));
    if (dT > 2) {
      causes.push({
        icon: '🌡️', title: `Diferencia de Temperatura (ΔT ≈ ${dT.toFixed(1)}°C detectada)`,
        desc: 'Un diferencial de temperatura entre la medición en origen y destino produce diferencia volumétrica directa. Para crudos pesados (API 20-30) cada 1°C representa ≈0.04-0.06% de variación en VCF. Un ΔT de 5°C puede explicar una diferencia de 0.2-0.3%.',
        ref: 'API MPMS 11.1 (Tabla 6A/6B) — coeficiente de expansión térmica',
      });
    }
  }

  if (maxAbs > 0.1) {
    causes.push({
      icon: '⚖️', title: 'VEF — Vessel Experience Factor (API MPMS 17.9)',
      desc: 'El VEF corrige la diferencia sistemática entre la figura del buque y la figura de tierra. Un VEF diferente al histórico del buque indica posible cambio en el comportamiento del casco, error en la tabla de estiba, o condiciones anómalas de trim/escora durante la medición.',
      ref: 'API MPMS 17.9 — criterio: VEF histórico ± 0.002 (±0.2%)',
    });
  }

  if (maxAbs > 0.15) {
    causes.push({
      icon: '🚢', title: 'Trim y Escora del Buque',
      desc: 'Desviaciones de trim superiores a 0.5 m o escoras superiores a 0.5° afectan la exactitud de las tablas de calibración. La corrección de trim debe aplicarse según el método de la compañía y las tablas del Lloyd\'s Register.',
      ref: 'API MPMS 2.8A — Trim and List corrections',
    });
  }

  if (maxAbs > 0.2) {
    causes.push({
      icon: '💧', title: 'Agua Libre y Sedimentos (BS&W)',
      desc: 'Una diferencia de 0.1% en BS&W entre origen y destino produce directamente ≈0.1% de diferencia en NSV. Si el muestreo no fue representativo (API MPMS 8.2), la determinación de BS&W puede tener un error sistemático.',
      ref: 'API MPMS 8.2 / ASTM D4007 / IP 372',
    });
    causes.push({
      icon: '🏭', title: 'Calibración de Tanques de Tierra (API MPMS 2.2)',
      desc: 'Los tanques de tierra con tablas de calibración antiguas (>5 años sin revalidación) o con deformaciones estructurales introducen errores sistemáticos. La tabla del techo flotante y la zona muerta del fondo son fuentes críticas de error.',
      ref: 'API MPMS 2.2A/2.2B — Calibración tanques verticales',
    });
  }

  if (maxAbs > 0.35) {
    causes.push({
      icon: '🔧', title: 'Cargo No Entregado / Líneas y Codos de Tubería',
      desc: 'El cargo retenido en líneas, codos y sistemas de stripping puede representar 10-50 m³ dependiendo del diámetro y longitud de la instalación. Considerar también vapores, inertización, y sistema de recuperación de vapores (VRS).',
      ref: 'API MPMS 17.6 — Hoses & Pipelines / API 14.2.1',
    });
    causes.push({
      icon: '📊', title: 'Incertidumbre Combinada Excede Tolerancia',
      desc: `La diferencia de ${maxAbs.toFixed(3)}% supera el límite de alerta del 0.5%. Se recomienda revisión formal de todas las mediciones, verificación de equipos de medición (calibración), y posiblemente una mediación técnica con las partes involucradas.`,
      ref: 'ASTM E177 / API MPMS 13.2 — Statistical analysis of measurement uncertainty',
    });
  }

  return causes;
}

// ===== VEF TABLE HELPERS =====
const VEF_CATS = {
  'TERMINAL':            { label:'Terminal (Shore)',              k:'Shore', autoReject:false },
  'BUQUE_CON_VEF':      { label:'Buque con VEF (Ship)',          k:'Ship',  autoReject:true  },
  'MODIFICACION_TABLA': { label:'Modificación Tabla Capacidad',  k:'Shore', autoReject:true  },
  'ENTRADA_DIQUE':      { label:'Entrada a Dique (Dry Dock)',     k:'Shore', autoReject:true  },
  'SIN_REGISTRO_FISICO':{ label:'Sin Registro Físico',           k:'Shore', autoReject:true  },
};

function emptyVEFVoyage() {
  return { voyageNum:'', product:'', terminal:'', date:'', vesselTCV:'', obq:'0', shoreTCV:'', category:'TERMINAL', comment:'', manualReject:false };
}

// Lee un Excel/CSV de VEF y traspasa los viajes al módulo (detección de encabezados).
async function vefUploadExcel(input, ctxStr, sub, msgId) {
  const file = input.files && input.files[0];
  const msgEl = msgId ? document.getElementById(msgId) : null;
  if (!file) return;
  if (typeof XLSX === 'undefined') { if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'El lector de Excel aún no cargó, reintentá en unos segundos.'; } return; }
  try {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: '' });
    const voyages = parseVefRows(rows);
    if (!voyages.length) { if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'No encontré filas de viajes en el Excel.'; } input.value = ''; return; }
    const ref = getModuleRef(decodeCtx(ctxStr));
    if (!ref) { input.value = ''; return; }
    const tgt = sub ? (ref.data[sub] || (ref.data[sub] = { voyages: [], notes: '' })) : ref.data;
    // El Excel del VEF es el historial completo → reemplaza lo que hubiera (limpia basura previa).
    tgt.voyages = voyages;
    tgt._seeded = true;
    ref.save();
    if (msgEl) { msgEl.style.color = '#66bb6a'; msgEl.textContent = '✓ ' + voyages.length + ' viaje(s) importados de ' + file.name; }
    input.value = '';
    renderKeepScroll();
  } catch (e) {
    if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'Error al leer el Excel: ' + (e.message || e); }
    input.value = '';
  }
}
function _vefFmtDate(v) {
  if (v == null || v === '') return '';
  if (v instanceof Date && !isNaN(v)) { const p = n => String(n).padStart(2, '0'); return v.getFullYear() + '-' + p(v.getMonth() + 1) + '-' + p(v.getDate()); }
  return String(v).trim();
}
function parseVefRows(rows) {
  if (!rows || !rows.length) return [];
  const num = s => (s == null ? '' : String(s)).replace(/[,\s]/g, '').replace(/[^0-9.\-]/g, '');
  const isDateLike = v => (v instanceof Date && !isNaN(v)) || (typeof v === 'string' && /(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})|(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4})/.test(v));
  const isNumLike = v => v !== '' && v != null && !isNaN(parseFloat(String(v).replace(/[,\s]/g, '')));

  // 1) Plantilla AMSPEC "NEW VEF": columnas fijas por posición
  //    2=Fecha · 3=N°Viaje · 4=Puerto/Terminal · 5=Cargo · 6=TCV Nave(Arrival) · 7=OBQ/ROB · 9=TCV Shore(B/L) · 39=Categoría · 18=Comentario
  const amspec = rows.filter(r => r && isDateLike(r[2]) && isNumLike(r[3]) && isNumLike(r[6]) && isNumLike(r[9]));
  if (amspec.length >= 2) {
    return amspec.map(r => {
      const rawCat = String(r[39] || '').trim().toUpperCase().replace(/\s+/g, '_');
      const category = (typeof VEF_CATS !== 'undefined' && VEF_CATS[rawCat]) ? rawCat : 'TERMINAL';
      return { date: _vefFmtDate(r[2]), voyageNum: String(r[3] == null ? '' : r[3]).trim(),
        terminal: String(r[4] || '').trim(), product: String(r[5] || '').trim(),
        vesselTCV: num(r[6]), obq: num(r[7]) || '0', shoreTCV: num(r[9]),
        category, comment: String(r[18] || '').trim(), manualReject: false };
    });
  }

  // 2) Fallback genérico: detección por encabezados / posicional
  const keyMap = {
    date: ['fecha', 'date'], voyageNum: ['viaje', 'voyage', 'n°', 'nº', 'num'],
    terminal: ['terminal', 'puerto', 'port'], product: ['cargo', 'producto', 'product', 'grade'],
    vesselTCV: ['tcv nave', 'nave', 'vessel', 'buque', 'ship'], obq: ['obq', 'rob'],
    shoreTCV: ['tcv shore', 'shore', 'tierra', 'b/l', 'bl'], category: ['categor', 'category', 'tipo'],
  };
  let headerIdx = -1, colIdx = {};
  for (let i = 0; i < Math.min(rows.length, 12); i++) {
    const cells = (rows[i] || []).map(c => String(c || '').toLowerCase().trim());
    const map = {}; let hits = 0;
    Object.keys(keyMap).forEach(field => {
      const ci = cells.findIndex(cell => cell && keyMap[field].some(k => cell.includes(k)));
      if (ci >= 0) { map[field] = ci; hits++; }
    });
    if (hits >= 3) { headerIdx = i; colIdx = map; break; }
  }
  const mk = (get) => {
    const rawCat = String(get('category') || '').trim().toUpperCase();
    const category = (typeof VEF_CATS !== 'undefined' && VEF_CATS[rawCat]) ? rawCat : 'TERMINAL';
    return { date: _vefFmtDate(get('date')), voyageNum: String(get('voyageNum') || '').trim(),
      terminal: String(get('terminal') || '').trim(), product: String(get('product') || '').trim(),
      vesselTCV: num(get('vesselTCV')), obq: num(get('obq')) || '0', shoreTCV: num(get('shoreTCV')),
      category, comment: '', manualReject: false };
  };
  const out = [];
  if (headerIdx >= 0) {
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const r = rows[i]; if (!r) continue;
      const v = mk(f => colIdx[f] != null ? r[colIdx[f]] : '');
      if (v.vesselTCV || v.shoreTCV || v.voyageNum || v.date) out.push(v);
    }
  } else {
    // Sin encabezados: orden posicional Fecha|Viaje|Terminal|Cargo|TCVnave|OBQ|TCVshore|Cat
    const order = ['date', 'voyageNum', 'terminal', 'product', 'vesselTCV', 'obq', 'shoreTCV', 'category'];
    rows.forEach(r => {
      if (!r || !r.length) return;
      const v = mk(f => r[order.indexOf(f)]);
      if (v.vesselTCV || v.shoreTCV) out.push(v);
    });
  }
  return out;
}

function computeVEFStats(voyages) {
  const GROSS_ERR = 0.02, BAND = 0.003;
  const rows = voyages.map(v => {
    const vessel = parseFloat(v.vesselTCV) || 0;
    const obq    = parseFloat(v.obq) || 0;
    const shore  = parseFloat(v.shoreTCV) || 0;
    const discharged = vessel - obq;
    const ratio = shore > 0 ? discharged / shore : null;
    const cat = VEF_CATS[v.category] || VEF_CATS['TERMINAL'];
    const grossErr = ratio !== null && Math.abs(ratio - 1) > GROSS_ERR;
    const isRejected = v.manualReject || cat.autoReject || grossErr;
    return { ...v, discharged, ratio, grossErr, cat, isRejected, qualifying: false };
  });
  const nonRej = rows.filter(r => !r.isRejected && r.ratio !== null);
  const sumNRV = nonRej.reduce((s,r) => s + r.discharged, 0);
  const sumNRS = nonRej.reduce((s,r) => s + (parseFloat(r.shoreTCV)||0), 0);
  const meanRatio = sumNRS > 0 ? sumNRV / sumNRS : null;
  const lo = meanRatio !== null ? meanRatio - BAND : null;
  const hi = meanRatio !== null ? meanRatio + BAND : null;
  const rows2 = rows.map(r => ({
    ...r,
    qualifying: !r.isRejected && r.ratio !== null && lo !== null && r.ratio >= lo && r.ratio <= hi && r.cat.k !== 'Ship'
  }));
  const qualRows = rows2.filter(r => r.qualifying);
  const sumQV = qualRows.reduce((s,r) => s + r.discharged, 0);
  const sumQS = qualRows.reduce((s,r) => s + (parseFloat(r.shoreTCV)||0), 0);
  const vef = qualRows.length >= 5 && sumQS > 0 ? sumQV / sumQS : (qualRows.length > 0 && sumQS > 0 ? sumQV / sumQS : 1);
  return { rows: rows2, meanRatio, lo, hi, qualCount: qualRows.length, sumQV, sumQS, vef, sumNRV, sumNRS };
}

function buildVEFTableSection(vefData, ctx, sub) {
  // VEF al Arribo (sub=null): precargar 20 filas vacías una sola vez para
  // agilizar la carga. El usuario luego elimina las que sobren (_seeded evita
  // que se vuelvan a agregar tras borrarlas).
  if (!sub && !vefData._seeded) {
    vefData._seeded = true;
    if (!Array.isArray(vefData.voyages)) vefData.voyages = [];
    while (vefData.voyages.length < 20) vefData.voyages.push(emptyVEFVoyage());
    const _r = ctx ? getModuleRef(decodeCtx(ctx)) : null;
    if (_r) _r.save();
  }
  const voyages = vefData.voyages || [];
  const stats = computeVEFStats(voyages);
  const ds = sub ? `data-sub="${sub}"` : '';
  const fmtR = v => v !== null ? v.toFixed(5) : '—';
  const fmtN = v => v ? Math.round(v).toLocaleString('en-US') : '—';
  const vefColor = Math.abs(stats.vef - 1) < 0.003 ? 'var(--ink)' : (stats.vef < 1 ? '#c62828' : '#1565c0');

  // Ordinal for non-rejected rows
  let ord = 0;
  const ordinals = ['1st','2nd','3rd','4th','5th','6th','7th','8th','9th','10th',
    '11th','12th','13th','14th','15th','16th','17th','18th','19th','20th'];

  const voyageRows = voyages.map((v, i) => {
    const r = stats.rows[i];
    const rejClass = r.isRejected ? 'color:var(--muted);text-decoration:line-through' : '';
    const seq = r.isRejected ? '' : (ordinals[ord++] || `${ord}th`);
    const ratioColor = r.ratio === null ? '' : (Math.abs(r.ratio - 1) > 0.02 ? 'color:#c62828;font-weight:700' : '');
    const qualBadge = r.qualifying
      ? '<span style="background:rgba(79,191,122,.12);color:#2e7d32;padding:1px 6px;border-radius:10px;font-size:10px;font-weight:700">Y</span>'
      : '<span style="background:var(--line2);color:var(--muted);padding:1px 6px;border-radius:10px;font-size:10px">N</span>';
    const rejBadge = r.isRejected
      ? `<span style="background:rgba(228,106,99,.12);color:#c62828;padding:1px 6px;border-radius:10px;font-size:10px;font-weight:700">YES${r.cat.autoReject||r.grossErr?'*':''}</span>`
      : '<span style="background:rgba(79,191,122,.12);color:#2e7d32;padding:1px 6px;border-radius:10px;font-size:10px">No</span>';
    const catOpts = Object.entries(VEF_CATS).map(([k,c]) =>
      `<option value="${k}"${v.category===k?' selected':''}>${c.label}</option>`).join('');
    return `
      <tr>
        <td style="font-weight:600;font-size:11px;color:var(--muted);text-align:center;min-width:40px">${seq}</td>
        <td style="min-width:95px"><input class="tbl-input" type="text" inputmode="numeric" placeholder="dd/mm/aaaa" value="${v.date||''}"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="date"></td>
        <td style="min-width:70px"><input class="tbl-input" value="${v.voyageNum||''}" placeholder="N° viaje"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="voyageNum"></td>
        <td style="min-width:130px"><input class="tbl-input" value="${v.terminal||''}" placeholder="Puerto/Terminal"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="terminal"></td>
        <td style="min-width:110px"><input class="tbl-input" value="${v.product||''}" placeholder="Cargo"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="product"></td>
        <td style="min-width:100px"><input class="tbl-input" type="number" step="1" value="${v.vesselTCV||''}" placeholder="0"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="vesselTCV"></td>
        <td style="min-width:80px"><input class="tbl-input" type="number" step="1" value="${v.obq||'0'}" placeholder="0"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="obq"></td>
        <td style="min-width:90px;font-size:12px;color:var(--ink);${rejClass}">${fmtN(r.discharged)}</td>
        <td style="min-width:100px"><input class="tbl-input" type="number" step="1" value="${v.shoreTCV||''}" placeholder="0 (B/L)"
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="shoreTCV"></td>
        <td style="min-width:160px">
          <select class="tbl-input" data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="category" style="font-size:11px">
            ${catOpts}
          </select>
        </td>
        <td style="min-width:70px;font-size:12px;${ratioColor}">${fmtR(r.ratio)}</td>
        <td style="text-align:center">${r.grossErr ? '<span style="color:#c62828;font-weight:700;font-size:11px">Y</span>' : '<span style="color:var(--muted);font-size:11px">N</span>'}</td>
        <td style="text-align:center">${qualBadge}</td>
        <td style="text-align:center">${rejBadge}</td>
        <td style="min-width:130px"><input class="tbl-input" value="${v.comment||''}" placeholder="Obs."
          data-action="vef-save-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}" data-field="comment"></td>
        <td><button class="btn btn-ghost btn-sm" style="color:var(--danger);padding:2px 6px"
          data-action="vef-del-voyage" ${ds} data-ctx="${ctx}" data-idx="${i}">×</button></td>
      </tr>`;
  }).join('');

  const vefDisplay = stats.qualCount >= 5
    ? `<span style="font-size:28px;font-weight:800;color:${vefColor}">${stats.vef.toFixed(4)}</span>`
    : `<span style="font-size:28px;font-weight:800;color:var(--muted)">1.0000</span><span style="font-size:11px;color:var(--muted);margin-left:8px">(< 5 viajes calificantes → VEF=1)</span>`;

  return `
    <div style="overflow-x:auto;margin-bottom:0">
      <table class="data-table" style="min-width:1100px;font-size:12px">
        <thead>
          <tr style="background:var(--line2)">
            <th style="min-width:40px">#</th>
            <th>Fecha</th>
            <th>Viaje</th>
            <th>Puerto / Terminal</th>
            <th>Cargo</th>
            <th>TCV Nave<br><span style="font-weight:400;font-size:10px">Arribo (BBL)</span></th>
            <th>OBQ/ROB<br><span style="font-weight:400;font-size:10px">(BBL)</span></th>
            <th>TCV Descarg.<br><span style="font-weight:400;font-size:10px">(BBL)</span></th>
            <th>TCV Shore<br><span style="font-weight:400;font-size:10px">B/L (BBL)</span></th>
            <th>Categoría</th>
            <th>Ratio V/S</th>
            <th>Gross<br>Err</th>
            <th>Qual.</th>
            <th>Rechaz.</th>
            <th>Comentario</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${voyageRows || `<tr><td colspan="16" style="text-align:center;color:var(--muted);padding:20px;font-size:12px">Sin viajes registrados. Use "＋ Agregar Viaje" para iniciar el historial.</td></tr>`}
        </tbody>
      </table>
    </div>
    <div style="padding:10px 0 4px">
      <button class="btn btn-secondary btn-sm" data-action="vef-add-voyage" ${ds} data-ctx="${ctx}">＋ Agregar Viaje</button>
      <span style="font-size:11px;color:var(--muted);margin-left:10px">Registros rechazados (*) son automáticos por categoría o Gross Error &gt;2%. El ratio se calcula: TCV Descargado / TCV Shore.</span>
    </div>
    <details style="margin-top:8px;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:10px 12px">
      <summary style="cursor:pointer;font-size:12px;font-weight:600;color:var(--sea)">📄 Cargar VEF desde Excel</summary>
      <div style="margin-top:10px">
        <div style="font-size:11px;color:var(--muted);margin-bottom:8px">Subí el archivo <b>.xlsx / .csv</b> del VEF y lo leo automáticamente (detecta los encabezados: Fecha, Viaje, Puerto/Terminal, Cargo, TCV Nave, OBQ/ROB, TCV Shore, Categoría). Podés editar los viajes después.</div>
        <input type="file" accept=".xlsx,.xls,.csv" style="font-size:12px;margin-bottom:8px"
          onchange="vefUploadExcel(this, '${ctx}', '${sub || ''}', 'vef-paste-msg-${sub || 'main'}')">
        <div style="font-size:11px;color:var(--muted);margin:6px 0 4px">O pegá las filas desde Excel (TAB entre columnas), una por viaje:</div>
        <textarea id="vef-paste-${sub || 'main'}" class="field-input" style="height:70px;font-family:monospace;font-size:11px" placeholder="2024-03-15	V-102	Terminal Quintero	Crudo	998450	120	999100	TERMINAL"></textarea>
        <div style="margin-top:6px;display:flex;align-items:center;gap:10px">
          <button class="btn btn-secondary btn-sm" data-action="vef-paste" ${ds} data-ctx="${ctx}" data-target="vef-paste-${sub || 'main'}">Cargar desde texto pegado</button>
          <span id="vef-paste-msg-${sub || 'main'}" style="font-size:11px"></span>
        </div>
      </div>
    </details>

    ${voyages.length > 0 ? `
    <div style="margin-top:16px;background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:16px">
      <div style="font-size:11px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:12px">Resultados VEF</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:14px">
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">Viajes no rechazados</div>
          <div style="font-size:18px;font-weight:700">${stats.rows.filter(r=>!r.isRejected).length}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">Ratio Medio V/S</div>
          <div style="font-size:18px;font-weight:700">${fmtR(stats.meanRatio)}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">Banda ±0.30%</div>
          <div style="font-size:14px;font-weight:600">${fmtR(stats.lo)} – ${fmtR(stats.hi)}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">Viajes calificantes</div>
          <div style="font-size:18px;font-weight:700;color:${stats.qualCount>=5?'#2e7d32':'#c62828'}">${stats.qualCount}</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">ΣVessel calificantes</div>
          <div style="font-size:14px;font-weight:600">${fmtN(stats.sumQV)} BBL</div>
        </div>
        <div style="text-align:center">
          <div style="font-size:10px;color:var(--muted)">ΣShore calificantes</div>
          <div style="font-size:14px;font-weight:600">${fmtN(stats.sumQS)} BBL</div>
        </div>
      </div>
      <div style="text-align:center;padding:12px;border-top:1px solid var(--line);margin-top:4px">
        <div style="font-size:10px;color:var(--muted);margin-bottom:4px;text-transform:uppercase;letter-spacing:.5px">VESSEL EXPERIENCE FACTOR</div>
        ${vefDisplay}
      </div>
    </div>` : ''}

    <div style="margin-top:12px">
      <label class="field-label">Observaciones VEF</label>
      <textarea class="field-input" style="height:60px" placeholder="Notas del VEF, fuente del historial, observaciones…"
        data-action="${sub ? 'vef-save-notes' : 'save-field'}" ${ds} data-ctx="${ctx}" data-field="notes">${vefData.notes||''}</textarea>
    </div>`;
}

// Sección de Ullage estilo AMSPEC (tanques + auto VCF/GOV/GSV + summary + Excel),
// reutilizable. `ud` = objeto ullage (con .tanks/.summary/.vcfTabla). `sub` = clave
// donde vive (p.ej. 'ullageOrigen', 'ull1'); los handlers usan data-sub para rutear.
function buildAmspecUllageSection(ud, ctx, sub, uid) {
  ud = ud || {};
  const s = ud.summary || {};
  const tanks = (ud.tanks && ud.tanks.length) ? ud.tanks : TANK_NAMES.map(n => ({ name: n }));
  const esc = v => (v == null ? '' : String(v)).replace(/"/g, '&quot;');
  const sNum = (field, dec = 2) => { const v = s[field]; const disp = (v !== '' && v != null && !isNaN(parseFloat(v))) ? parseFloat(v).toFixed(dec) : (v || ''); return `<input class="field-input" type="text" inputmode="decimal" value="${esc(disp)}" placeholder="—" data-action="save-ull-summary" data-ctx="${ctx}" data-sub="${sub}" data-field="${field}" onblur="this.value=this.value&&!isNaN(parseFloat(this.value))?parseFloat(this.value).toFixed(${dec}):this.value">`; };
  const sField = (l, i) => `<div class="field"><label class="field-label">${l}</label>${i}</div>`;
  const TCOLS = [['measured', 'Ullage Corr. (m)', '0.001'], ['ullageInn', 'Ullage Inn. (m)', '0.001'], ['tov', 'T.O.V. (m³)', '0.001'], ['fwInn', 'FW (m)', '0.001'], ['fw', 'FW Vol (m³)', '0.001'], ['gov', 'G.O.V. (BBL)', '0.001'], ['api', 'API@60', '0.1'], ['temp', 'Temp °F', '0.1'], ['vcf', 'VCF', '0.00001'], ['gsv', 'G.S.V. (BBL)', '0.001']];
  const tankRow = (t, i) => `<tr>
    <td style="width:70px"><input class="tbl-input" style="text-align:center;color:var(--amber);font-weight:700" value="${esc(t.name)}" placeholder="TK" data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${sub}" data-idx="${i}" data-field="name"></td>
    ${TCOLS.map(([f, , step]) => { const auto = ['gov', 'vcf', 'gsv'].includes(f); return `<td><input class="tbl-input" type="number" step="${step}" style="min-width:86px${auto ? ';background:rgba(212,165,74,.08)' : ''}" value="${t[f] != null ? t[f] : ''}" data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${sub}" data-idx="${i}" data-field="${f}" placeholder="—"></td>`; }).join('')}
    <td style="width:28px"><button class="btn-icon-sm" data-action="ull-rm-tank" data-ctx="${ctx}" data-sub="${sub}" data-idx="${i}" title="Quitar tanque">✕</button></td>
  </tr>`;
  return `
    <div class="card">
      <div class="card-title">📄 Cargar Ullage desde Excel</div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:8px">Subí el <b>.xlsx</b> del Vessel Ullage Report y lo replico (tanques + summary).</div>
      <input type="file" accept=".xlsx,.xls" style="font-size:12px" onchange="ullageUploadExcel(this, '${ctx}', 'ull-upl-${uid}', '${sub}')">
      <span id="ull-upl-${uid}" style="font-size:11px;margin-left:10px"></span>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div class="card-title" style="margin:0">Medición por Tanque</div>
        <div style="display:flex;align-items:center;gap:8px">
          <label class="field-label" style="margin:0">Tabla VCF</label>
          <select class="field-select" style="width:auto" data-action="ull-set-tabla" data-ctx="${ctx}" data-sub="${sub}">
            ${['6A', '6B', '6C', '6D'].map(tb => `<option value="${tb}" ${(ud.vcfTabla || '6A') === tb ? 'selected' : ''}>${tb}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-sm" data-action="ull-recalc" data-ctx="${ctx}" data-sub="${sub}">🔄 Recalcular</button>
        </div>
      </div>
      <div style="font-size:11px;color:var(--muted);margin:6px 0 10px">Las columnas <b>VCF</b>, <b>G.O.V.</b> y <b>G.S.V.</b> (dorado) se calculan por API MPMS 11.1: G.O.V. = (T.O.V.−FW) × 6.289812 · G.S.V. = G.O.V. × VCF.</div>
      <div style="overflow-x:auto"><table class="data-table" style="min-width:1120px;font-size:12px">
        <thead><tr><th>Tanque</th>${TCOLS.map(([, l]) => `<th>${l}</th>`).join('')}<th></th></tr></thead>
        <tbody>${tanks.map((t, i) => tankRow(t, i)).join('')}</tbody>
      </table></div>
      <button class="btn btn-secondary btn-sm" data-action="ull-add-tank" data-ctx="${ctx}" data-sub="${sub}" style="margin-top:12px">＋ Agregar tanque</button>
    </div>
    <div class="card">
      <div class="card-title">Summary — Cantidades</div>
      <div class="form-row form-row-3">
        ${sField('Total Observed Volume (BBL)', sNum('tov'))}
        ${sField('Less Free Water (BBL)', sNum('lessFW'))}
        ${sField('Gross Observed Volume (BBL)', sNum('gov'))}
        ${sField('Gross Standard Volume @60°F (BBL)', sNum('gsv60'))}
        ${sField('Cubic Meters @15°C (m³)', sNum('m3_15'))}
        ${sField('VEF (API 17.9)', sNum('vef', 4))}
        ${sField('G.S.V. @60°F con VEF (BBL)', sNum('gsvVef'))}
        ${sField('Density @15°C', sNum('density15', 5))}
        ${sField('API Gravity @60°F', sNum('api', 1))}
        ${sField('Metric Tons in Vacuum', sNum('mtVacuum', 3))}
        ${sField('Long Tons', sNum('longTons', 3))}
        ${sField('Metric Tons', sNum('mt', 3))}
        ${sField('US Barrels @60°F', sNum('usBbl60'))}
        ${sField('US Gallons @60°F', sNum('usGal60', 0))}
        ${sField('Cubic Meters @60°F (m³)', sNum('m3_60'))}
      </div>
    </div>`;
}

// ===== MODULE: DATOS DE ORIGEN =====
function buildDatosOrigen(d, ctx) {
  const _op = getOp(decodeCtx(ctx).opId) || {};
  const products = (_op.products && _op.products.length) ? _op.products : [_op.product || { type: '', crudeName: '' }];
  const multiP = products.length > 1;
  let activeIdx = d._activeProdIdx || 0;
  if (activeIdx >= products.length) activeIdx = 0;
  const prodLabel = p => (p && (p.crudeName || (PRODUCTS.find(x => x.id === p.type) || {}).label || p.type)) || 'Producto';
  const blObj = activeIdx === 0 ? 'bl' : 'bl' + activeIdx;
  const ullSub = activeIdx === 0 ? 'ullageOrigen' : 'ull' + activeIdx;
  const bl = d[blObj] || {};
  const vef = d.vefOrigen || {};
  const ull = d[ullSub] || {};
  const ullTanks = ull.tanks || TANK_NAMES.map(n => ({ name:n, refHeight:'', measured:'', api:'', temp:'', vcf:'', gsv:'', tcv:'' }));

  const fmtVal = (v, dec=2) => v !== '' && v !== undefined && v !== null && !isNaN(parseFloat(v)) ? parseFloat(v).toFixed(dec) : '';
  const row = (label, field, step='0.001', unit='', dec=2) => `
    <tr>
      <td style="font-weight:600;font-size:12px;color:var(--ink);white-space:nowrap">${label}</td>
      <td><input class="tbl-input" type="text" inputmode="decimal" value="${fmtVal(bl[field], dec)}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="${field}" placeholder="—"
          onblur="this.value=this.value&&!isNaN(parseFloat(this.value))?parseFloat(this.value).toFixed(${dec}):this.value"></td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
    </tr>`;

  const blNsvCalc = (parseFloat(bl.gsv)||0) * (1 - (parseFloat(bl.bsw)||0) / 100);
  // Fila Gross / Net del B/L (tabla ASTM 60A)
  const blGN = (label, gField, nField, unit, dec = 2) => `
    <tr>
      <td style="font-weight:600;font-size:12px;color:var(--ink);white-space:nowrap">${label}</td>
      <td><input class="tbl-input" type="text" inputmode="decimal" value="${fmtVal(bl[gField], dec)}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="${gField}" placeholder="—"
          onblur="this.value=this.value&&!isNaN(parseFloat(this.value))?parseFloat(this.value).toFixed(${dec}):this.value"></td>
      <td><input class="tbl-input" type="text" inputmode="decimal" value="${fmtVal(bl[nField], dec)}"
          data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="${nField}" placeholder="—"
          onblur="this.value=this.value&&!isNaN(parseFloat(this.value))?parseFloat(this.value).toFixed(${dec}):this.value"></td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
    </tr>`;

  const ullRow = (t, i) => `
    <tr>
      <td style="width:64px"><input class="tbl-input" style="text-align:center;color:var(--amber);font-weight:700" value="${t.name||''}" placeholder="TK"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="name"></td>
      <td><input class="tbl-input" type="number" step="0.001" value="${t.refHeight||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="refHeight" placeholder="—"></td>
      <td><input class="tbl-input" type="number" step="0.001" value="${t.measured||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="measured" placeholder="—"></td>
      <td><input class="tbl-input" type="number" step="0.1" value="${t.api||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="api" placeholder="—"></td>
      <td><input class="tbl-input" type="number" step="0.1" value="${t.temp||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="temp" placeholder="—"></td>
      <td><input class="tbl-input" type="number" step="0.00001" value="${t.vcf||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="vcf" placeholder="—"></td>
      <td><input class="tbl-input" type="number" step="0.001" value="${t.gsv||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="gsv" placeholder="—"></td>
      <td><input class="tbl-input" type="number" step="0.001" value="${t.fw||''}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="fw" placeholder="0"></td>
      <td><input class="tbl-input tbl-tcv-${i}" type="number" step="0.001" value="${(t.tcv!==''&&t.tcv!=null)?t.tcv:( (parseFloat(t.gsv)||0)+(parseFloat(t.fw)||0) ? ((parseFloat(t.gsv)||0)+(parseFloat(t.fw)||0)).toFixed(3):'')}"
          data-action="save-ull-origen" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" data-field="tcv" placeholder="auto"
          title="Auto = GSV + FW (editable)"></td>
      <td style="width:28px"><button class="btn-icon-sm" data-action="ull-rm-tank" data-ctx="${ctx}" data-sub="${ullSub}" data-idx="${i}" title="Quitar tanque">✕</button></td>
    </tr>`;

  return `
    <div class="module-title">📦 Datos de Origen</div>
    <div class="module-subtitle">Bill of Lading · Ullage de Origen · VEF</div>

    ${multiP ? `
    <div class="card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <span style="font-size:12px;font-weight:600;color:var(--muted)">📦 Producto (B/L + Ullage):</span>
      ${products.map((p, i) => `<button class="btn ${i === activeIdx ? 'btn-primary' : 'btn-secondary'} btn-sm" data-action="origen-set-product" data-ctx="${ctx}" data-idx="${i}">${prodLabel(p)}</button>`).join('')}
      <span style="font-size:11px;color:var(--muted);margin-left:6px">El VEF de origen es único (responde al buque).</span>
    </div>` : ''}

    <div class="card">
      <div class="card-title">Bill of Lading${multiP ? ` <span style="font-size:12px;font-weight:400;color:var(--amber)">· ${prodLabel(products[activeIdx])}</span>` : ''}</div>
      <div class="form-row form-row-3" style="margin-bottom:12px">
        <div class="field">
          <label class="field-label">N° BL</label>
          <input class="field-input" value="${(bl.blNumber!=null?bl.blNumber:(d.blNumber||''))}" placeholder="Número de BL"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="blNumber">
        </div>
        <div class="field">
          <label class="field-label">Fecha BL</label>
          <input class="field-input" type="date" value="${(bl.blDate!=null?bl.blDate:(d.blDate||''))}"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="blDate">
        </div>
        <div class="field">
          <label class="field-label">Puerto de carga</label>
          <input class="field-input" value="${(bl.loadPort!=null?bl.loadPort:(d.loadPort||''))}" placeholder="Puerto"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="loadPort">
        </div>
      </div>
      <div class="form-row form-row-2" style="margin-bottom:0">
        <div class="field">
          <label class="field-label">Terminal</label>
          <input class="field-input" value="${(bl.loadTerminal!=null?bl.loadTerminal:(d.loadTerminal||''))}" placeholder="Terminal"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="loadTerminal">
        </div>
        <div class="field">
          <label class="field-label">Berth / Muelle</label>
          <input class="field-input" value="${(bl.loadBerth!=null?bl.loadBerth:(d.loadBerth||''))}" placeholder="Berth"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="loadBerth">
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Cantidades BL — Tabla ASTM 60A (Gross / Net)</div>
      <div class="form-row form-row-2" style="margin-bottom:12px">
        <div class="field"><label class="field-label">API Gravity @60°F</label>
          <input class="field-input" type="number" step="0.1" value="${bl.api||''}"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="api" placeholder="—"></div>
        <div class="field"><label class="field-label">BS&W (%)</label>
          <input class="field-input" type="number" step="0.01" value="${bl.bsw||''}"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${blObj}" data-field="bsw" placeholder="—"></div>
      </div>
      <div style="overflow-x:auto">
        <table class="data-table" style="width:100%;min-width:520px">
          <thead><tr>
            <th style="width:200px">Parámetro</th>
            <th style="text-align:right">GROSS</th>
            <th style="text-align:right">NET</th>
            <th style="width:70px">Unidad</th>
          </tr></thead>
          <tbody>
            ${blGN('Liters @20°C','liters20_g','liters20_n','L',0)}
            ${blGN('Liters @15°C','liters15_g','liters15_n','L',0)}
            ${blGN('Metric Tons (Vacuum)','mtVac_g','mtVac_n','MT',3)}
            ${blGN('Metric Tons (Air)','metricTons','mtAir_n','MT',3)}
            ${blGN('Long Tons (Air)','longTons','longTons_n','LT',3)}
            ${blGN('US Bbls @60°F','gsv','nsv','BBL',2)}
            ${blGN('US Gallons @60°F','usGal_g','usGal_n','gal',2)}
            ${blGN('Cubic Meters @20°C','m3_20_g','m3_20_n','m³',3)}
            ${blGN('Cubic Meters @15°C','m3_15_g','m3_15_n','m³',3)}
          </tbody>
        </table>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">GROSS = GSV (bruto) · NET = NSV (neto, descontado S&W). Cargá ambos tal como figuran en el B/L. Las US Bbls @60°F Gross/Net alimentan el tracking y el análisis.</div>
    </div>

    <div class="card">
      <div class="card-title">VEF de Origen — Historial de Viajes</div>
      <div class="info-box" style="margin-bottom:12px">Registra el historial de viajes del buque para calcular el VEF según API MPMS 17.9. Mínimo 5 viajes calificantes para un VEF distinto de 1.0000. Los viajes con Buque con VEF, Gross Error &gt;2%, dique o modificación de tabla se rechazan automáticamente.</div>
      ${buildVEFTableSection(d.vefOrigen || {voyages:[],notes:''}, ctx, 'vefOrigen')}
    </div>

    <div class="card">
      <div class="card-title">Ullage de Origen${multiP ? ` <span style="font-size:12px;font-weight:400;color:var(--amber)">· ${prodLabel(products[activeIdx])}</span>` : ''}</div>
      <div style="font-size:12px;color:var(--muted)">Vessel Ullage Report de origen — misma estructura que el Ullage al Arribo (auto-cálculo y carga de Excel).</div>
    </div>
    ${buildAmspecUllageSection(d[ullSub], ctx, ullSub, 'orig-' + activeIdx)}
    <div class="card">
      <label class="field-label">Notas ullage de origen</label>
      <textarea class="field-input" style="height:60px" placeholder="Notas ullage de origen…"
        data-action="save-nested" data-ctx="${ctx}" data-obj="${ullSub}" data-field="notes">${(d[ullSub]&&d[ullSub].notes)||''}</textarea>
    </div>

    <div class="card">
      <label class="field-label">Observaciones generales</label>
      <textarea class="field-input" style="height:70px" placeholder="Notas adicionales…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// Factor m³ → US Barrels @60°F
const _M3_BBL = 6.289812;
// Motor de cálculo del Ullage: VCF (11.1), GOV, GSV por tanque y summary completo.
// Reproduce la planilla AMSPEC (verificado exacto). Se corre al editar tanques.
function computeUllageDerived(d) {
  const tabla = d.vcfTabla || '6A';
  const N = v => { const x = parseFloat(v); return isNaN(x) ? null : x; };
  let sTov = 0, sFwM = 0, sGov = 0, sGsv = 0, apiSum = 0, govW = 0;
  (d.tanks || []).forEach(t => {
    const tov = N(t.tov), fw = N(t.fw) || 0, api = N(t.api), temp = N(t.temp);
    if (api != null && temp != null) { try { t.vcf = vcfCalc(api, temp, tabla); } catch (e) {} }
    const vcf = N(t.vcf);
    if (tov != null) t.gov = +((tov - fw) * _M3_BBL).toFixed(2);   // GOV bbl = (TOV−FW) m³ × 6.289812
    const gov = N(t.gov);
    if (gov != null && vcf != null) t.gsv = +(gov * vcf).toFixed(2); // GSV bbl = GOV × VCF
    if (tov != null) sTov += tov;
    sFwM += fw;
    if (gov != null) { sGov += gov; if (api != null) { apiSum += api * gov; govW += gov; } }
    const gsv = N(t.gsv); if (gsv != null) sGsv += gsv;
  });
  const s = d.summary || (d.summary = {});
  const api = govW ? apiSum / govW : N(s.api);
  const vef = N(s.vef);
  const m3_60 = sGsv / _M3_BBL;
  s.tov = (sTov * _M3_BBL).toFixed(2);
  s.lessFW = (sFwM * _M3_BBL).toFixed(2);
  s.gov = sGov.toFixed(2);
  s.gsv60 = sGsv.toFixed(2);
  s.usBbl60 = sGsv.toFixed(2);
  s.usGal60 = (sGsv * 42).toFixed(0);
  s.m3_60 = m3_60.toFixed(3);
  s.gsvVef = vef ? (sGsv / vef).toFixed(2) : sGsv.toFixed(2);
  if (api != null) {
    const rho60 = _rho60(api);                 // kg/m³ @60°F
    let rho15 = rho60; try { rho15 = rho60 * vcfCalc(api, 59, tabla); } catch (e) {}  // @15°C
    const mass = m3_60 * rho60;                // kg (masa en vacío)
    const m3_15 = mass / rho15;
    s.api = api.toFixed(2);
    s.density15 = (rho15 / 1000).toFixed(5);
    s.m3_15 = m3_15.toFixed(2);
    s.mtVacuum = (mass / 1000).toFixed(3);
    const mtAir = (mass - m3_15 * 1.1) / 1000; // corrección por empuje del aire (~1.1 kg/m³)
    s.mt = mtAir.toFixed(3);
    s.longTons = (mtAir / 1.016047).toFixed(3);
  }
  _syncUllageTotals(d);
}

// Cambia el producto activo del Ullage al Arribo: guarda el bundle actual en
// _prodStore[viejo] y carga el de _prodStore[nuevo] en las claves estándar, así
// todos los handlers (carga Excel, cálculo, fotos) siguen operando sin cambios.
function _ullSwitchProduct(d, newIdx) {
  const old = d._activeProdIdx || 0;
  if (old === newIdx) return;
  const KEYS = ['header', 'tanks', 'summary', 'totals', 'tankMedia', 'media', 'vcfTabla', 'notes', 'docs'];
  d._prodStore = d._prodStore || {};
  const cur = {}; KEYS.forEach(k => { cur[k] = d[k]; });
  d._prodStore[old] = cur;
  const nxt = d._prodStore[newIdx] || {};
  KEYS.forEach(k => { d[k] = nxt[k]; });
  if (!d.header) d.header = { vessel:'', voyage:'', terminal:'', date:'', port:'', product:'', ourRef:'', yourRef:'' };
  if (!Array.isArray(d.tanks)) d.tanks = TANK_NAMES.map(n => ({ name:n, measured:'', ullageInn:'', tov:'', fwInn:'', fw:'', gov:'', api:'', temp:'', vcf:'', gsv:'' }));
  if (!d.summary) d.summary = {};
  if (!d.totals) d.totals = {};
  if (!d.docs) d.docs = { vessel:[], surveyor:[], aci:[] };
  d._activeProdIdx = newIdx;
}

// Recalcula el objeto `totals` (compat con tracking/reporte/térmico) desde el summary.
function _syncUllageTotals(d) {
  const s = d.summary || {};
  const n = v => { const x = parseFloat(v); return isNaN(x) ? '' : x; };
  const gsv = n(s.gsv60), fw = n(s.lessFW);
  d.totals = Object.assign({}, d.totals, {
    gsv: s.gsv60, gov: s.gov, tov: s.tov, fw: s.lessFW, api: s.api,
    densityAt15: s.density15, m3At15: s.m3_15, longTons: s.longTons, metricTons: s.mt,
    tcv: (gsv !== '' && fw !== '') ? (gsv + fw) : (s.gov || ''),
  });
  if (d.totals.nsv == null) d.totals.nsv = '';
}

// Lee el Vessel Ullage Report (plantilla AMSPEC) y lo replica al módulo.
async function ullageUploadExcel(input, ctxStr, msgId, sub) {
  const file = input.files && input.files[0];
  const msgEl = msgId ? document.getElementById(msgId) : null;
  if (!file) return;
  if (typeof XLSX === 'undefined') { if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'El lector de Excel aún no cargó, reintentá.'; } return; }
  try {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: true });
    // Preferir una hoja tipo "Ullage"; si no, la primera.
    const sn = wb.SheetNames.find(n => /ullage/i.test(n)) || wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, blankrows: false, defval: '' });
    const parsed = parseUllageReport(rows);
    if (!parsed || !parsed.tanks.length) { if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'No reconocí la estructura del reporte (¿es la plantilla AMSPEC?).'; } input.value = ''; return; }
    const ref = getModuleRef(decodeCtx(ctxStr));
    if (!ref) { input.value = ''; return; }
    const dataObj = sub ? (ref.data[sub] || (ref.data[sub] = {})) : ref.data;
    dataObj.header = parsed.header;
    dataObj.tanks = parsed.tanks;
    dataObj.summary = parsed.summary;
    _syncUllageTotals(dataObj);
    ref.save();
    if (msgEl) { msgEl.style.color = '#66bb6a'; msgEl.textContent = '✓ Reporte importado: ' + parsed.tanks.length + ' tanques + summary (' + file.name + ')'; }
    input.value = '';
    renderKeepScroll();
  } catch (e) {
    if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'Error al leer el Excel: ' + (e.message || e); }
    input.value = '';
  }
}

function parseUllageReport(rows) {
  if (!rows || !rows.length) return null;
  const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/[,\s]/g, '')); return isNaN(n) ? '' : n; };
  const cell = (r, c) => (rows[r] && rows[r][c] != null) ? rows[r][c] : '';
  const findRow = lbl => rows.find(rr => String((rr && rr[0]) || '').toLowerCase().includes(lbl));
  const byLbl0 = lbl => { const r = findRow(lbl); return r ? num(r[4]) : ''; };   // valor en col 4
  const byLbl6 = lbl => { const r = rows.find(rr => String((rr && rr[6]) || '').toLowerCase().includes(lbl)); return r ? num(r[10]) : ''; }; // col 6 label → col 10 valor

  const header = {
    vessel: String(cell(2, 2)).trim(), voyage: String(cell(2, 10)).trim(),
    terminal: String(cell(3, 2)).trim(), date: String(cell(3, 10)).trim(),
    port: String(cell(4, 2)).trim(), ourRef: String(cell(4, 10)).trim(),
    product: String(cell(5, 2)).trim(), yourRef: String(cell(5, 10)).trim(),
  };
  // Tanques: col0 tipo "1 Port" / "6 Stbd."
  const tanks = rows.filter(r => r && /^\s*\d+\s*(port|stbd)/i.test(String(r[0]))).map(r => ({
    name: String(r[0]).trim(), measured: num(r[2]), ullageInn: num(r[3]), tov: num(r[4]),
    fwInn: num(r[5]), fw: num(r[7]), gov: num(r[8]), api: num(r[10]), temp: num(r[11]),
    vcf: num(r[13]), gsv: num(r[14]),
  }));
  const summary = {
    tov: byLbl0('total observed'), lessFW: byLbl0('less free water'), gov: byLbl0('gross observed'),
    gsv60: byLbl0('gross standar'), before60: byLbl0('before, barrels'), m3_15: byLbl0('cubic meters @ 15'),
    vef: byLbl0('vef api'), gsvVef: byLbl0('with vef'),
    density15: byLbl6('density @ 15'), api: byLbl6('api gravity'), mtVacuum: byLbl6('metric tons in vacuum'),
    longTons: byLbl6('long tons'), mt: (byLbl6('metric tons') || ''), usBbl60: byLbl6('us barrels'),
    usGal60: byLbl6('us gallons'), m3_60: byLbl6('cubic meters @ 60'),
    draftFwd: num(cell(30, 12)), draftAft: num(cell(31, 12)), trim: num(cell(32, 12)), list: num(cell(33, 12)),
    sealPort: String(cell(30, 14)).trim(), sealStbd: String(cell(31, 14)).trim(),
    sealObP: String(cell(32, 14)).trim(), sealObS: String(cell(33, 14)).trim(),
    utiTapeId: String(cell(36, 13)).trim(), calibrationDate: (cell(37, 13) instanceof Date ? cell(37, 13).toISOString().slice(0, 10) : String(cell(37, 13)).trim()),
  };
  // "Metric Tons" sin VEF (fila 36 col10) puede colisionar con "in vacuum"; forzar la correcta
  const mtRow = rows.find(rr => /(^|\s)metric tons(\s|$)/i.test(String((rr && rr[6]) || '')) && !/vacuum/i.test(String(rr[6])));
  if (mtRow) summary.mt = num(mtRow[10]);
  return { header, tanks, summary };
}

// ===== MODULE: ULLAGE ARRIBO (Vessel Ullage Report — Before Discharge) =====
function buildUllageArribo(d, mod, ctx) {
  const _op = getOp(decodeCtx(ctx).opId) || {};
  const products = (_op.products && _op.products.length) ? _op.products : [_op.product || { type: '', crudeName: '' }];
  const multiP = products.length > 1;
  let activeIdx = d._activeProdIdx || 0;
  if (activeIdx >= products.length) activeIdx = 0;
  const prodLabel = p => (p && (p.crudeName || (PRODUCTS.find(x => x.id === p.type) || {}).label || p.type)) || 'Producto';
  const label = d._label || 'Ullage al Arribo';
  const h = d.header || {};
  const s = d.summary || {};
  const tanks = d.tanks || TANK_NAMES.map(n => ({ name:n }));
  const esc = v => (v == null ? '' : String(v)).replace(/"/g, '&quot;');

  // Campos del encabezado (Vessel Ullage Report)
  const hIn = (field, ph) => `<input class="field-input" value="${esc(h[field])}" placeholder="${ph||''}" data-action="save-ull-header" data-ctx="${ctx}" data-field="${field}">`;
  // Campos del summary (numérico y texto)
  const sNum = (field, dec=2) => { const v=s[field]; const disp=(v!==''&&v!=null&&!isNaN(parseFloat(v)))?parseFloat(v).toFixed(dec):(v||''); return `<input class="field-input" type="text" inputmode="decimal" value="${esc(disp)}" placeholder="—" data-action="save-ull-summary" data-ctx="${ctx}" data-field="${field}" onblur="this.value=this.value&&!isNaN(parseFloat(this.value))?parseFloat(this.value).toFixed(${dec}):this.value">`; };
  const sTxt = (field, ph) => `<input class="field-input" value="${esc(s[field])}" placeholder="${ph||'—'}" data-action="save-ull-summary" data-ctx="${ctx}" data-field="${field}">`;
  const sField = (labelTxt, inputHtml) => `<div class="field"><label class="field-label">${labelTxt}</label>${inputHtml}</div>`;

  // Fila de tanque — columnas del reporte AMSPEC
  const TCOLS = [
    ['measured','Ullage Corr. (m)','0.001'], ['ullageInn','Ullage Inn. (m)','0.001'],
    ['tov','T.O.V. (m³)','0.001'], ['fwInn','FW (m)','0.001'], ['fw','FW Vol (m³)','0.001'],
    ['gov','G.O.V. (BBL)','0.001'], ['api','API@60','0.1'], ['temp','Temp °F','0.1'],
    ['vcf','VCF','0.00001'], ['gsv','G.S.V. (BBL)','0.001'],
  ];
  const tankRow = (t, i) => `
    <tr>
      <td style="width:70px"><input class="tbl-input" style="text-align:center;color:var(--amber);font-weight:700" value="${esc(t.name)}" placeholder="TK"
          data-action="save-ull-arribo" data-ctx="${ctx}" data-idx="${i}" data-field="name"></td>
      ${TCOLS.map(([f,,step]) => { const auto = ['gov','vcf','gsv'].includes(f); return `<td><input class="tbl-input" type="number" step="${step}" style="min-width:86px${auto ? ';background:rgba(212,165,74,.08)' : ''}" value="${t[f]!=null?t[f]:''}" data-action="save-ull-arribo" data-ctx="${ctx}" data-idx="${i}" data-field="${f}" placeholder="—"></td>`; }).join('')}
      <td style="width:28px"><button class="btn-icon-sm" data-action="ull-rm-tank" data-ctx="${ctx}" data-sub="" data-idx="${i}" title="Quitar tanque">✕</button></td>
    </tr>`;

  return `
    <div class="module-title">📐 ${label}${multiP ? ` <span style="font-size:14px;color:var(--amber)">· ${prodLabel(products[activeIdx])}</span>` : ''}</div>
    <div class="module-subtitle">Vessel Ullage Report — Before Discharge · API MPMS 17 / 11.1</div>

    ${multiP ? `
    <div class="card" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <span style="font-size:12px;font-weight:600;color:var(--muted)">📐 Ullage del producto:</span>
      ${products.map((p, i) => `<button class="btn ${i === activeIdx ? 'btn-primary' : 'btn-secondary'} btn-sm" data-action="ullarribo-set-product" data-ctx="${ctx}" data-idx="${i}">${prodLabel(p)}</button>`).join('')}
      <span style="font-size:11px;color:var(--muted);margin-left:6px">Cada producto tiene su propia medición, summary y fotos.</span>
    </div>` : ''}

    <div class="card">
      <div class="card-title">📄 Cargar Ullage desde Excel</div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:8px">Subí el <b>.xlsx</b> del Vessel Ullage Report y replico exactamente el encabezado, los tanques y el summary a este módulo.</div>
      <input type="file" accept=".xlsx,.xls" style="font-size:12px" onchange="ullageUploadExcel(this, '${ctx}', 'ull-upl-msg-${mod}')">
      <span id="ull-upl-msg-${mod}" style="font-size:11px;margin-left:10px"></span>
    </div>

    <div class="card">
      <div class="card-title">Encabezado del Reporte</div>
      <div class="form-row form-row-4" style="margin-bottom:12px">
        <div class="field"><label class="field-label">Buque (Vessel)</label>${hIn('vessel','NORDIC AQUARIUS')}</div>
        <div class="field"><label class="field-label">Viaje (Voyage)</label>${hIn('voyage','NAT058')}</div>
        <div class="field"><label class="field-label">Terminal</label>${hIn('terminal','STS / Terminal')}</div>
        <div class="field"><label class="field-label">Fecha (Date)</label>${hIn('date','JUNE 10, 2026')}</div>
      </div>
      <div class="form-row form-row-4" style="margin-bottom:0">
        <div class="field"><label class="field-label">Puerto (Port)</label>${hIn('port','CONCEPCION BAY; CHILE')}</div>
        <div class="field"><label class="field-label">Producto</label>${hIn('product','SURURU CRUDE OIL')}</div>
        <div class="field"><label class="field-label">Our Ref.</label>${hIn('ourRef','427-26-...')}</div>
        <div class="field"><label class="field-label">Your Ref.</label>${hIn('yourRef','P-.../2026')}</div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
        <div class="card-title" style="margin:0">Medición por Tanque</div>
        <div style="display:flex;align-items:center;gap:8px">
          <label class="field-label" style="margin:0">Tabla VCF</label>
          <select class="field-select" style="width:auto" data-action="ull-set-tabla" data-ctx="${ctx}">
            ${['6A','6B','6C','6D'].map(tb => `<option value="${tb}" ${(d.vcfTabla||'6A')===tb?'selected':''}>${tb}</option>`).join('')}
          </select>
          <button class="btn btn-primary btn-sm" data-action="ull-recalc" data-ctx="${ctx}">🔄 Recalcular</button>
        </div>
      </div>
      <div style="font-size:11px;color:var(--muted);margin:6px 0 10px">Las columnas <b>VCF</b>, <b>G.O.V.</b> y <b>G.S.V.</b> (fondo dorado) se calculan solas por API MPMS 11.1: G.O.V. = (T.O.V.−FW) × 6.289812 · G.S.V. = G.O.V. × VCF. Cargá API / Temp / T.O.V. y se actualizan al salir del campo o con <b>Recalcular</b>.</div>
      <div style="overflow-x:auto">
        <table class="data-table" style="min-width:1120px;font-size:12px">
          <thead><tr>
            <th>Tanque</th>${TCOLS.map(([,lbl]) => `<th>${lbl}</th>`).join('')}<th></th>
          </tr></thead>
          <tbody>${tanks.map((t,i) => tankRow(t,i)).join('')}</tbody>
        </table>
      </div>
      <button class="btn btn-secondary btn-sm" data-action="ull-add-tank" data-ctx="${ctx}" data-sub="" style="margin-top:12px">＋ Agregar tanque</button>
    </div>

    <div class="card">
      <div class="card-title">Summary — Cantidades</div>
      <div class="form-row form-row-3">
        ${sField('Total Observed Volume (BBL)', sNum('tov'))}
        ${sField('Less Free Water (BBL)', sNum('lessFW'))}
        ${sField('Gross Observed Volume (BBL)', sNum('gov'))}
        ${sField('Gross Standard Volume @60°F (BBL)', sNum('gsv60'))}
        ${sField('Cubic Meters @15°C (m³)', sNum('m3_15'))}
        ${sField('VEF (API 17.9)', sNum('vef',4))}
        ${sField('G.S.V. @60°F con VEF (BBL)', sNum('gsvVef'))}
        ${sField('Density @15°C', sNum('density15',5))}
        ${sField('API Gravity @60°F', sNum('api',1))}
        ${sField('Metric Tons in Vacuum', sNum('mtVacuum',3))}
        ${sField('Long Tons', sNum('longTons',3))}
        ${sField('Metric Tons', sNum('mt',3))}
        ${sField('US Barrels @60°F', sNum('usBbl60'))}
        ${sField('US Gallons @60°F', sNum('usGal60',0))}
        ${sField('Cubic Meters @60°F (m³)', sNum('m3_60'))}
      </div>
    </div>

    <div class="card">
      <div class="card-title">Condiciones del Buque y Sellos</div>
      <div class="form-row form-row-4" style="margin-bottom:12px">
        ${sField('Draft Fwd (m)', sNum('draftFwd'))}
        ${sField('Draft Aft (m)', sNum('draftAft'))}
        ${sField('Trim (m)', sNum('trim'))}
        ${sField('List (°)', sNum('list',1))}
      </div>
      <div class="form-row form-row-4" style="margin-bottom:12px">
        ${sField('Sea Valve Seal — Port', sTxt('sealPort','N°'))}
        ${sField('Sea Valve Seal — Stbd', sTxt('sealStbd','N°'))}
        ${sField('O/board Port', sTxt('sealObP','N°'))}
        ${sField('O/board Stbd', sTxt('sealObS','N°'))}
      </div>
      <div class="form-row form-row-2" style="margin-bottom:0">
        ${sField('UTI / MMC Tape ID', sTxt('utiTapeId','SN : ...'))}
        ${sField('Calibration Date', sTxt('calibrationDate','2026-03-20'))}
      </div>
    </div>

    <div class="card">
      <div class="card-title">Documentos Adjuntos</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
        ${[['vessel','📄 Documentos Nave'],['surveyor','📄 Documentos Surveyor'],['aci','📊 Excel ACI (Calculado)']].map(([k,lbl]) => {
          const files = d.docs?.[k] || [];
          return `
          <div style="border:1px dashed var(--line);border-radius:8px;padding:12px">
            <div style="font-size:12px;font-weight:600;color:var(--ink);margin-bottom:8px">${lbl}</div>
            ${files.map((f,i) => `
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;background:var(--bg2);border-radius:4px;padding:4px 8px">
                <a href="${f.data}" download="${f.name}" style="flex:1;font-size:11px;color:var(--sea);text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${f.name}">📎 ${f.name}</a>
                <button style="background:none;border:none;color:var(--muted);cursor:pointer;font-size:13px;line-height:1;padding:0"
                  data-action="doc-remove" data-ctx="${ctx}" data-slot="${k}" data-idx="${i}">✕</button>
              </div>`).join('')}
            <label style="display:block;margin-top:6px;cursor:pointer">
              <span style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--sea);font-weight:600;border:1px solid var(--sea);border-radius:4px;padding:3px 8px">
                + Adjuntar archivo
              </span>
              <input type="file" multiple style="display:none"
                data-action="doc-upload" data-ctx="${ctx}" data-slot="${k}">
            </label>
          </div>`;
        }).join('')}
      </div>
    </div>

    <div class="card">
      <label class="field-label">Observaciones</label>
      <textarea class="field-input" style="height:70px" placeholder="Notas…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>

    <div class="card">
      <div class="card-title">📷 Evidencia Fotográfica por Tanque</div>
      <div class="info-box" style="margin-bottom:16px">Dos fotos por tanque: <strong>Producto</strong> (cinta en interfase producto) y <strong>Agua</strong> (cinta en interfase agua libre). El Consultor IA las analiza junto con los datos numéricos.</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px">
        ${tanks.map((t, i) => {
          const tm = (d.tankMedia||{})[i] || {};
          const slotBlock = (slotKey, slotLabel, color) => {
            const photos = tm[slotKey] || [];
            return `
            <div style="flex:1;min-width:0">
              <div style="font-size:10px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">${slotLabel}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;min-height:36px;margin-bottom:6px">
                ${photos.map((p, pi) => `
                  <div style="position:relative;display:inline-block">
                    <img src="${photoSrc(p)}" alt="${p.name||''}" style="width:60px;height:60px;object-fit:cover;border-radius:6px;border:2px solid ${color}40">
                    <button style="position:absolute;top:-5px;right:-5px;background:var(--danger);color:#fff;border:none;border-radius:50%;width:16px;height:16px;font-size:9px;cursor:pointer;padding:0;line-height:16px;text-align:center"
                      data-action="tank-media-remove" data-ctx="${ctx}" data-tank-idx="${i}" data-slot="${slotKey}" data-idx="${pi}">×</button>
                  </div>`).join('')}
                ${!photos.length ? `<span style="font-size:11px;color:var(--muted2);line-height:60px">Sin foto</span>` : ''}
              </div>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:4px 10px">
                + Foto
                <input type="file" accept="image/*" style="display:none" data-action="tank-media-upload" data-ctx="${ctx}" data-tank-idx="${i}" data-slot="${slotKey}">
              </label>
            </div>`;
          };
          return `
          <div style="border:1px solid var(--line);border-radius:10px;padding:12px">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:10px;border-bottom:1px solid var(--line2);padding-bottom:6px">
              <span style="font-size:12px;font-weight:700;color:var(--muted)">Tanque</span>
              <input class="field-input" style="flex:1;margin:0;font-weight:700;color:var(--amber)" value="${(t.name||'').replace(/"/g,'&quot;')}" placeholder="Ej: 7P / SLP"
                data-action="save-ull-arribo" data-ctx="${ctx}" data-idx="${i}" data-field="name">
            </div>
            <div style="display:flex;gap:12px">
              ${slotBlock('producto','🛢 Producto','#3b82f6')}
              ${slotBlock('agua','💧 Agua','#06b6d4')}
            </div>
          </div>`;
        }).join('')}
      </div>
      <button class="btn btn-secondary btn-sm" data-action="ull-add-tank" data-ctx="${ctx}" data-sub="" style="margin-top:14px">＋ Agregar tanque</button>
      <span style="font-size:11px;color:var(--muted);margin-left:8px">Agrega un tanque (Slops, adicionales) a la medición y a las fotos.</span>
    </div>`;
}

// ===== MODULE: VEF COMPARATIVO =====
function buildVEFComparativo(d, ctx) {
  // Get VEF from datos-origen for comparison
  const opId = decodeCtx(ctx)?.opId;
  const op = opId ? getOp(opId) : null;
  const origenVEF = op?.modules?.['datos-origen']?.vefOrigen;
  const origenStats = origenVEF?.voyages?.length ? computeVEFStats(origenVEF.voyages) : null;
  const arriboStats = (d.voyages||[]).length ? computeVEFStats(d.voyages) : null;
  const vefO = origenStats?.vef;
  const vefA = arriboStats?.vef;
  const diff = (vefO && vefA) ? (vefA - vefO) : null;

  return `
    <div class="module-title">⚖️ VEF al Arribo</div>
    <div class="module-subtitle">Vessel Experience Factor · Historial al Arribo · API MPMS 17.9</div>

    ${(vefO || vefA) ? `
    <div class="card">
      <div class="card-title">Comparativa VEF Origen vs VEF Arribo</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
        <div style="text-align:center;padding:16px;background:var(--paper);border-radius:8px;border:1px solid var(--line)">
          <div style="font-size:10px;color:var(--muted);margin-bottom:4px;text-transform:uppercase">VEF Origen</div>
          <div style="font-size:24px;font-weight:800;color:var(--ink)">${vefO ? vefO.toFixed(4) : '—'}</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px">${origenStats?.qualCount||0} viajes cal.</div>
        </div>
        <div style="text-align:center;padding:16px;background:var(--paper);border-radius:8px;border:1px solid var(--line)">
          <div style="font-size:10px;color:var(--muted);margin-bottom:4px;text-transform:uppercase">VEF Arribo</div>
          <div style="font-size:24px;font-weight:800;color:var(--ink)">${vefA ? vefA.toFixed(4) : '—'}</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px">${arriboStats?.qualCount||0} viajes cal.</div>
        </div>
        ${diff !== null ? `
        <div style="text-align:center;padding:16px;border-radius:8px;border:1px solid ${diff<0?'#e57373':'#66bb6a'};background:${diff<0?'rgba(228,106,99,.12)':'rgba(79,191,122,.1)'}">
          <div style="font-size:10px;color:var(--muted);margin-bottom:4px;text-transform:uppercase">Δ VEF</div>
          <div style="font-size:24px;font-weight:800;color:${diff<0?'#c62828':'#2e7d32'}">${diff>0?'+':''}${diff.toFixed(5)}</div>
          <div style="font-size:10px;color:var(--muted);margin-top:2px">${diff>0?'+':''}${((diff/vefO)*100).toFixed(3)}%</div>
        </div>` : '<div></div>'}
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">VEF al Arribo — Historial de Viajes</div>
      <div class="info-box" style="margin-bottom:12px">Registra el historial de viajes al arribo para calcular el VEF actual del buque según API MPMS 17.9. Puede ser diferente al VEF de origen si el buque realizó viajes adicionales en tránsito.</div>
      ${buildVEFTableSection(d, ctx, null)}
    </div>`;
}

// ===== MODULE: VAR — ANÁLISIS DE VIAJE (API MPMS 17.5) =====
// Motor de cálculo puro. Lee B/L y VEF en vivo de otros módulos (fuente única
// de verdad); los datos de outturn y buque son manuales con estado.
function computeVAR(op, d) {
  const N = v => { const n = parseFloat(v); return (v==='' || v==null || isNaN(n)) ? null : n; };
  const mods = op.modules || {};
  const dor = mods['datos-origen'] || {};
  const blS = dor.bl || {};
  const st  = k => (d.states && d.states[k]) || 'pendiente';

  // ── Auto: B/L (tierra carga, línea 1) ──
  const blGsv = N(blS.gsv);
  const bl = {
    tcv: N(blS.tcv), fw: N(blS.fw), gsv: blGsv, api: N(blS.api),
    sw:  (blGsv!=null && N(blS.bsw)!=null) ? blGsv * N(blS.bsw)/100 : null,
    nsv: N(blS.nsv),
  };
  // ── Auto: VEF carga (vefOrigen) y descarga (vef-comparativo) ──
  const vefLoad  = dor.vefOrigen?.voyages?.length ? computeVEFStats(dor.vefOrigen.voyages).vef : null;
  const vefDisch = mods['vef-comparativo']?.voyages?.length ? computeVEFStats(mods['vef-comparativo'].voyages).vef : null;

  // ── Manual: outturn (tierra descarga, línea 2) ──
  const outAvail = st('outturn') === 'cargado';
  const outGsv = outAvail ? N(d.outturn?.gsv) : null;
  const outturn = outAvail ? {
    tcv: N(d.outturn?.tcv), fw: N(d.outturn?.fw), gsv: outGsv, api: N(d.outturn?.api),
    sw:  (outGsv!=null && N(d.outturn?.bsw)!=null) ? outGsv * N(d.outturn.bsw)/100 : null,
    nsv: N(d.outturn?.nsv),
  } : null;

  // ── Manual: figuras de buque (GSV) con estado ──
  const A = st('vesselDep')==='cargado' ? N(d.vesselDep?.gsv) : null;   // buque al zarpe
  const B = st('obqLoad')==='na' ? 0 : (st('obqLoad')==='cargado' ? N(d.obqLoad?.gsv) : null); // OBQ
  const K = st('vesselArr')==='cargado' ? N(d.vesselArr?.gsv) : null;   // buque al arribo
  const L = st('robDisch')==='na' ? 0 : (st('robDisch')==='cargado' ? N(d.robDisch?.gsv) : null); // ROB

  const pct = (a,b) => (a!=null && b!=null && b!==0) ? (a/b*100) : null;

  // ── Sección I: tierra-tierra (custody) ──
  const secI = {
    available: (bl.gsv!=null && outGsv!=null),
    difGsv: (bl.gsv!=null && outGsv!=null) ? outGsv - bl.gsv : null,
    difTcv: (bl.tcv!=null && outturn?.tcv!=null) ? outturn.tcv - bl.tcv : null,
    difNsv: (bl.nsv!=null && outturn?.nsv!=null) ? outturn.nsv - bl.nsv : null,
    difPct: (bl.gsv!=null && outGsv!=null) ? pct(outGsv-bl.gsv, bl.gsv) : null,
    reason: st('outturn')==='na' ? 'Outturn no aplica — base buque' :
            (!outAvail ? 'Falta outturn de tierra en descarga' : null),
  };
  // ── Sección II: buque/tierra en carga ──
  const C = (A!=null && B!=null) ? A - B : null;   // buque cargado
  const H = (C!=null && vefLoad) ? C / vefLoad : null; // tierra teórica
  const secII = {
    available: (C!=null && bl.gsv!=null),
    loaded: C,
    dif: (C!=null && bl.gsv!=null) ? C - bl.gsv : null,
    difPct: (C!=null && bl.gsv!=null) ? pct(C-bl.gsv, bl.gsv) : null,
    ratio: (C!=null && bl.gsv) ? C/bl.gsv : null,
    vef: vefLoad, theo: H,
    theoDif: (H!=null && bl.gsv!=null) ? H - bl.gsv : null,
    theoPct: (H!=null && bl.gsv!=null) ? pct(H-bl.gsv, bl.gsv) : null,
    reason: A==null ? 'Falta buque al zarpe' : (!vefLoad ? 'Sin VEF de carga (5+ viajes)' : null),
  };
  // ── Sección III: buque/tierra en descarga ──
  const M = (K!=null && L!=null) ? K - L : null;   // buque descargado
  const R = (M!=null && vefDisch) ? M / vefDisch : null;
  const secIII = {
    available: (M!=null && outGsv!=null),
    discharged: M,
    dif: (M!=null && outGsv!=null) ? M - outGsv : null,
    difPct: (M!=null && outGsv!=null) ? pct(M-outGsv, outGsv) : null,
    ratio: (M!=null && outGsv) ? M/outGsv : null,
    vef: vefDisch, theo: R,
    theoDif: (R!=null && outGsv!=null) ? R - outGsv : null,
    theoPct: (R!=null && outGsv!=null) ? pct(R-outGsv, outGsv) : null,
    reason: K==null ? 'Falta buque al arribo' : (outGsv==null ? 'Falta outturn tierra' : (!vefDisch ? 'Sin VEF de descarga' : null)),
  };
  // ── Sección IV: buque en tránsito ──
  const secIV = {
    available: (A!=null && K!=null),
    transit: (A!=null && K!=null) ? K - A : null,
    transitPct: (A!=null && K!=null) ? pct(K-A, A) : null,
    obqRob: (B!=null && L!=null) ? B - L : null,
    reason: (A==null || K==null) ? 'Faltan figuras de buque (zarpe/arribo)' : null,
  };
  // ── Indicadores ──
  const ind = {
    netNsv: (bl.nsv!=null && outturn?.nsv!=null) ? outturn.nsv - bl.nsv : null,
    netNsvPct: (bl.nsv!=null && outturn?.nsv!=null) ? pct(outturn.nsv-bl.nsv, bl.nsv) : null,
    swLoadPct: (bl.sw!=null && bl.gsv) ? pct(bl.sw, bl.gsv) : null,
    swDischPct: (outturn?.sw!=null && outGsv) ? pct(outturn.sw, outGsv) : null,
  };
  // ── Completitud ──
  const checks = [secI.available, secII.available, secIII.available, secIV.available];
  const done = checks.filter(Boolean).length;
  const completeness = Math.round(done / checks.length * 100);

  return { bl, outturn, vefLoad, vefDisch, A, B, C, K, L, secI, secII, secIII, secIV, ind, completeness,
           unit: d.meta?.unit || 'BBL' };
}

function buildVAR(op, d, ctx) {
  const r = computeVAR(op, d);
  const u = r.unit;
  const fmtN = v => v==null ? '<span style="color:var(--muted2)">—</span>' : Math.round(v).toLocaleString('en-US');
  const fmtP = v => v==null ? '<span style="color:var(--muted2)">—</span>' :
    `<span style="color:${Math.abs(v)>0.5?'#c62828':'var(--ink)'};font-weight:600">${v>=0?'+':''}${v.toFixed(3)}%</span>`;
  const compColor = r.completeness>=80?'#2e7d32':r.completeness>=50?'#b8901f':'#c62828';

  // Selector de estado por bloque
  const stSel = (block, label) => {
    const cur = (d.states && d.states[block]) || 'pendiente';
    const opt = (v,t) => `<option value="${v}" ${cur===v?'selected':''}>${t}</option>`;
    return `<select class="field-input" style="font-size:11px;padding:4px 6px;width:auto" data-action="var-state" data-ctx="${ctx}" data-block="${block}">
      ${opt('cargado','✓ Cargado')}${opt('na','— No aplica')}${opt('pendiente','⏳ Pendiente')}
    </select>`;
  };
  // Input de una cantidad manual
  const qtyInput = (block, field, ph='0') => `<input class="tbl-input" type="number" step="0.001"
    value="${(d[block]&&d[block][field])||''}" placeholder="${ph}"
    data-action="var-set" data-ctx="${ctx}" data-block="${block}" data-field="${field}">`;

  const secRow = (label, val, pctVal, ref) => `<tr>
    <td style="font-size:12px">${label}</td>
    <td style="text-align:right;font-family:var(--mono,monospace);font-size:12px">${fmtN(val)}</td>
    <td style="text-align:right">${pctVal!==undefined?fmtP(pctVal):''}</td>
    <td style="font-size:10px;color:var(--muted)">${ref||''}</td>
  </tr>`;

  const unavail = reason => `<tr><td colspan="4" style="font-size:11px;color:var(--amber);padding:8px 6px">⏳ ${reason||'Datos insuficientes'}</td></tr>`;

  return `
    <div class="module-title">🧭 Análisis de Viaje (VAR)</div>
    <div class="module-subtitle">API MPMS Cap. 17.5 · Conciliación de cantidades · Ref: ${op.code||''}</div>

    <div class="card" style="display:flex;align-items:center;gap:14px">
      <div style="flex:1">
        <div style="font-size:12px;color:var(--muted);margin-bottom:4px">Completitud del análisis</div>
        <div style="height:10px;background:var(--line2);border-radius:6px;overflow:hidden">
          <div style="height:100%;width:${r.completeness}%;background:${compColor};border-radius:6px"></div>
        </div>
      </div>
      <div style="font-size:24px;font-weight:800;color:${compColor}">${r.completeness}%</div>
    </div>

    <div class="info-box" style="margin-bottom:12px">Las cantidades del <strong>B/L</strong> y los <strong>VEF</strong> se toman automáticamente de los módulos Datos de Origen y VEF. Completa manualmente el <strong>outturn de tierra</strong> y las <strong>figuras de buque</strong>, marcando cada bloque como Cargado, No aplica o Pendiente.</div>

    <div class="card">
      <div class="card-title">Datos base (automáticos)</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Fuente</th><th style="text-align:right">GSV (${u})</th><th style="text-align:right">TCV</th><th style="text-align:right">NSV</th><th>Origen</th></tr></thead>
        <tbody>
          <tr><td style="font-weight:600">B/L (tierra carga)</td><td style="text-align:right">${fmtN(r.bl.gsv)}</td><td style="text-align:right">${fmtN(r.bl.tcv)}</td><td style="text-align:right">${fmtN(r.bl.nsv)}</td><td style="font-size:10px;color:var(--sea)">Datos de Origen</td></tr>
          <tr><td style="font-weight:600">VEF carga</td><td colspan="3" style="text-align:right">${r.vefLoad!=null?r.vefLoad.toFixed(5):'<span style=\"color:var(--muted2)\">—</span>'}</td><td style="font-size:10px;color:var(--sea)">VEF Origen</td></tr>
          <tr><td style="font-weight:600">VEF descarga</td><td colspan="3" style="text-align:right">${r.vefDisch!=null?r.vefDisch.toFixed(5):'<span style=\"color:var(--muted2)\">—</span>'}</td><td style="font-size:10px;color:var(--sea)">VEF al Arribo</td></tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">Outturn — Tierra en descarga (línea 2) ${stSel('outturn')}</div>
      ${(d.states?.outturn==='cargado') ? `
      <div class="form-row form-row-3">
        <div class="field"><label class="field-label">GSV (${u})</label>${qtyInput('outturn','gsv')}</div>
        <div class="field"><label class="field-label">TCV</label>${qtyInput('outturn','tcv')}</div>
        <div class="field"><label class="field-label">Free Water</label>${qtyInput('outturn','fw')}</div>
        <div class="field"><label class="field-label">API @60°F</label>${qtyInput('outturn','api')}</div>
        <div class="field"><label class="field-label">BS&W (%)</label>${qtyInput('outturn','bsw')}</div>
        <div class="field"><label class="field-label">NSV</label>${qtyInput('outturn','nsv')}</div>
      </div>` : `<div style="font-size:12px;color:var(--muted);padding:6px 0">${d.states?.outturn==='na'?'Marcado como no aplica — la comparación de custodia usará base buque.':'Pendiente de cargar.'}</div>`}
    </div>

    <div class="card">
      <div class="card-title">Figuras de buque (GSV)</div>
      <div style="overflow-x:auto"><table class="data-table" style="min-width:520px">
        <thead><tr><th>Figura</th><th>Estado</th><th style="text-align:right">GSV (${u})</th></tr></thead>
        <tbody>
          <tr><td>Buque al zarpe (A)</td><td>${stSel('vesselDep')}</td><td style="text-align:right">${d.states?.vesselDep==='cargado'?qtyInput('vesselDep','gsv'):'<span style=\"color:var(--muted2)\">—</span>'}</td></tr>
          <tr><td>OBQ total en carga (B)</td><td>${stSel('obqLoad')}</td><td style="text-align:right">${d.states?.obqLoad==='cargado'?qtyInput('obqLoad','gsv'):(d.states?.obqLoad==='na'?'0':'<span style=\"color:var(--muted2)\">—</span>')}</td></tr>
          <tr><td>Buque al arribo (K)</td><td>${stSel('vesselArr')}</td><td style="text-align:right">${d.states?.vesselArr==='cargado'?qtyInput('vesselArr','gsv'):'<span style=\"color:var(--muted2)\">—</span>'}</td></tr>
          <tr><td>ROB total en descarga (L)</td><td>${stSel('robDisch')}</td><td style="text-align:right">${d.states?.robDisch==='cargado'?qtyInput('robDisch','gsv'):(d.states?.robDisch==='na'?'0':'<span style=\"color:var(--muted2)\">—</span>')}</td></tr>
        </tbody>
      </table></div>
    </div>

    <div class="card">
      <div class="card-title">I. Comparación tierra-tierra (custody transfer)</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Concepto</th><th style="text-align:right">${u}</th><th style="text-align:right">%</th><th>Ref</th></tr></thead>
        <tbody>
          ${r.secI.available ? `
            ${secRow('Δ GSV (Outturn − B/L)', r.secI.difGsv, r.secI.difPct, '2−1')}
            ${secRow('Δ TCV', r.secI.difTcv, undefined, '')}
            ${secRow('Δ NSV', r.secI.difNsv, undefined, '')}
          ` : unavail(r.secI.reason)}
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">II. Buque/tierra en carga</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Concepto</th><th style="text-align:right">${u}</th><th style="text-align:right">%</th><th>Ref</th></tr></thead>
        <tbody>${r.secII.available ? `
          ${secRow('Buque cargado (C = A−B)', r.secII.loaded, undefined, 'C')}
          ${secRow('Diferencia vs B/L (D)', r.secII.dif, r.secII.difPct, 'D=C−1')}
          ${r.secII.theo!=null ? secRow('Tierra teórica por VEF (H=C/G)', r.secII.theo, r.secII.theoPct, 'H') : ''}
        ` : unavail(r.secII.reason)}</tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">III. Buque/tierra en descarga</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Concepto</th><th style="text-align:right">${u}</th><th style="text-align:right">%</th><th>Ref</th></tr></thead>
        <tbody>${r.secIII.available ? `
          ${secRow('Buque descargado (M = K−L)', r.secIII.discharged, undefined, 'M')}
          ${secRow('Diferencia vs Outturn (N)', r.secIII.dif, r.secIII.difPct, 'N=M−2')}
          ${r.secIII.theo!=null ? secRow('Tierra teórica por VEF (R=M/Q)', r.secIII.theo, r.secIII.theoPct, 'R') : ''}
        ` : unavail(r.secIII.reason)}</tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">IV. Buque en tránsito (carga → descarga)</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Concepto</th><th style="text-align:right">${u}</th><th style="text-align:right">%</th><th>Ref</th></tr></thead>
        <tbody>${r.secIV.available ? `
          ${secRow('Diferencia en tránsito (U = K−A)', r.secIV.transit, r.secIV.transitPct, 'U')}
          ${r.secIV.obqRob!=null ? secRow('Diferencia OBQ/ROB (W = B−L)', r.secIV.obqRob, undefined, 'W') : ''}
        ` : unavail(r.secIV.reason)}</tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">Indicadores</div>
      <table class="data-table" style="width:100%">
        <tbody>
          ${secRow('Pérdida/Ganancia neta NSV', r.ind.netNsv, r.ind.netNsvPct, 'Outturn−B/L')}
          ${secRow('S&W puerto carga', r.ind.swLoadPct!=null?null:null, r.ind.swLoadPct, 'S&W/GSV')}
          ${secRow('S&W puerto descarga', null, r.ind.swDischPct, 'S&W/GSV')}
        </tbody>
      </table>
    </div>

    <div class="card">
      <label class="field-label">Comentarios / Cartas de Protesta</label>
      <textarea class="field-input" style="height:70px" placeholder="Observaciones del análisis de viaje…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: VSRR — RECONCILIACIÓN DE VIAJE (API MPMS 17.5) =====
// Toma el total a explicar (Outturn NSV − B/L NSV) del VAR y lo descompone
// en causas. Verifica que causas + otras diferencias reconcilien el total.
function computeVSRR(op, d) {
  const N = v => { const n = parseFloat(v); return (v==='' || v==null || isNaN(n)) ? null : n; };
  const varMod = op.modules?.['var-175'] || {};
  const r = varMod._snapshot || (typeof computeVAR === 'function' ? computeVAR(op, varMod) : null);

  const netNsv    = r?.ind?.netNsv ?? null;      // total a explicar (con signo: recibido − cargado)
  const netNsvPct = r?.ind?.netNsvPct ?? null;
  const comp = {
    transit:   r?.secIV?.transit ?? null,
    obqRob:    r?.secIV?.obqRob ?? null,
    theoLoad:  r?.secII?.theoDif ?? null,
    theoDisch: r?.secIII?.theoDif ?? null,
  };
  const causes = d.causes || {};
  const CK = ['evaporation','onboard','contraction','robUndetected','lineFill','measurement'];
  const causeSum = CK.reduce((s,k) => s + (N(causes[k]) || 0), 0);
  const other = N(d.otherDiff) || 0;
  const explained = causeSum + other;                                   // magnitud explicada (pérdidas)
  const residual = (netNsv != null) ? (netNsv + explained) : null;      // pérdida (neg) + pérdidas explicadas (pos)
  const reconciled = (residual != null) && Math.abs(residual) < (r?.bl?.gsv ? r.bl.gsv * 0.0005 : 50);
  const unit = r?.unit || 'BBL';
  return { r, hasVar: !!r, netNsv, netNsvPct, comp, causes, causeSum, other, explained, residual, reconciled, unit };
}

function buildVSRR(op, d, ctx) {
  const v = computeVSRR(op, d);
  const u = v.unit;
  const fmtN = x => x==null ? '<span style="color:var(--muted2)">—</span>' : Math.round(x).toLocaleString('en-US');
  const fmtP = x => x==null ? '—' : `<span style="color:${Math.abs(x)>0.5?'#c62828':'var(--ink)'};font-weight:600">${x>=0?'+':''}${x.toFixed(3)}%</span>`;

  if (!v.hasVar || v.netNsv == null) {
    return `
    <div class="module-title">⚖️ Reconciliación de Viaje (VSRR)</div>
    <div class="module-subtitle">API MPMS Cap. 17.5 · Ref: ${op.code||''}</div>
    <div class="info-box" style="border-left-color:var(--amber)">Este módulo reconcilia la pérdida/ganancia del <strong>Análisis de Viaje (VAR)</strong>. Primero completa el VAR (B/L + Outturn NSV) para que aparezca el total a explicar.</div>`;
  }

  const causeRow = (key, label) => `
    <tr>
      <td style="font-size:12px">${label}</td>
      <td style="text-align:right"><input class="tbl-input" type="number" step="0.001" style="width:120px;text-align:right"
        value="${(d.causes&&d.causes[key])||''}" placeholder="0"
        data-action="vsrr-set" data-ctx="${ctx}" data-obj="causes" data-field="${key}"></td>
    </tr>`;
  const resColor = v.reconciled ? '#2e7d32' : (Math.abs(v.residual) > 0 ? '#c62828' : 'var(--muted)');

  return `
    <div class="module-title">⚖️ Reconciliación de Viaje (VSRR)</div>
    <div class="module-subtitle">API MPMS Cap. 17.5 · Descomposición de pérdida por causa · Ref: ${op.code||''}</div>

    <div class="card">
      <div class="card-title">Total a explicar (del VAR)</div>
      <table class="data-table" style="width:100%">
        <tbody>
          <tr><td>Pérdida/Ganancia neta NSV (Outturn − B/L)</td>
            <td style="text-align:right;font-weight:700">${fmtN(v.netNsv)} ${u}</td>
            <td style="text-align:right">${fmtP(v.netNsvPct)}</td></tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">Componentes de diferencia (automáticos del VAR)</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Componente</th><th style="text-align:right">${u}</th></tr></thead>
        <tbody>
          <tr><td>Diferencia en tránsito (buque)</td><td style="text-align:right">${fmtN(v.comp.transit)}</td></tr>
          <tr><td>Diferencia OBQ/ROB</td><td style="text-align:right">${fmtN(v.comp.obqRob)}</td></tr>
          <tr><td>Diferencia teórica puerto carga (VEF)</td><td style="text-align:right">${fmtN(v.comp.theoLoad)}</td></tr>
          <tr><td>Diferencia teórica puerto descarga (VEF)</td><td style="text-align:right">${fmtN(v.comp.theoDisch)}</td></tr>
        </tbody>
      </table>
      <div style="font-size:11px;color:var(--muted);margin-top:6px">Estos valores ayudan a atribuir la pérdida a las causas de abajo.</div>
    </div>

    <div class="card">
      <div class="card-title">Asignación de pérdida por causa</div>
      <div class="info-box" style="margin-bottom:10px">Distribuye la pérdida entre las causas (valores positivos = magnitud de pérdida atribuida). El sistema verifica que reconcilien el total.</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Causa</th><th style="text-align:right">${u}</th></tr></thead>
        <tbody>
          ${causeRow('evaporation','Pérdida por evaporación')}
          ${causeRow('onboard','Pérdida a bordo (clingage/líneas)')}
          ${causeRow('contraction','Contracción volumétrica')}
          ${causeRow('robUndetected','ROB no detectado')}
          ${causeRow('lineFill','Error de llenado de línea')}
          ${causeRow('measurement','Error de medición')}
          <tr style="border-top:2px solid var(--line)"><td style="font-weight:700">Otras diferencias</td>
            <td style="text-align:right"><input class="tbl-input" type="number" step="0.001" style="width:120px;text-align:right"
              value="${d.otherDiff||''}" placeholder="0" data-action="vsrr-set" data-ctx="${ctx}" data-field="otherDiff"></td></tr>
        </tbody>
      </table>
    </div>

    <div class="card" style="background:linear-gradient(135deg,var(--paper),var(--line2))">
      <div class="card-title">Reconciliación</div>
      <table class="data-table" style="width:100%">
        <tbody>
          <tr><td>Total a explicar (|NSV neto|)</td><td style="text-align:right">${fmtN(Math.abs(v.netNsv))} ${u}</td></tr>
          <tr><td>Total explicado (causas + otras)</td><td style="text-align:right">${fmtN(v.explained)} ${u}</td></tr>
          <tr style="border-top:2px solid var(--line)"><td style="font-weight:700">Residual sin explicar</td>
            <td style="text-align:right;font-weight:700;color:${resColor}">${fmtN(v.residual)} ${u}</td></tr>
        </tbody>
      </table>
      <div style="margin-top:8px;font-size:13px;font-weight:600;color:${resColor}">
        ${v.reconciled ? '✓ Reconciliado — las causas explican la diferencia.' : '⏳ Aún sin reconciliar — ajusta las causas hasta que el residual llegue a cero.'}
      </div>
    </div>

    <div class="card">
      <label class="field-label">Comentarios / explicación de la reconciliación</label>
      <textarea class="field-input" style="height:70px" placeholder="Fundamento técnico de la asignación de causas…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: HECHOS DE CAMPO (API MPMS 17.5) =====
const HECHOS_CAMPO = [
  { section: '1. Medición usada en transferencia de custodia', items: [
    { id:'1', text:'Base de custodia (tierra o buque)', type:'text' },
  ]},
  { section: '2. Operaciones en tierra', items: [
    { id:'2.1.1', text:'Aforo manual de tanque', type:'check' },
    { id:'2.1.2', text:'ATG (tanque/remoto/ambos)', type:'check' },
    { id:'2.1.3', text:'Medidores', type:'check' },
    { id:'2.1.4.1', text:'Termómetro electrónico portátil', type:'check' },
    { id:'2.1.4.2', text:'Termómetro de copa', type:'check' },
    { id:'2.1.4.3', text:'Dispositivo remoto de temperatura', type:'check' },
    { id:'2.2.1', text:'Muestreador en línea', type:'check' },
    { id:'2.2.2', text:'Muestreo manual de tanques de tierra', type:'check' },
    { id:'2.2.3', text:'Muestra puntual de línea', type:'check' },
    { id:'2.3.1', text:'Método estándar de densidad/API', type:'text' },
    { id:'2.3.2', text:'Método(s) estándar S&W', type:'text' },
    { id:'2.4.1', text:'Línea de tierra — identificación/nombre/número', type:'text' },
    { id:'2.4.2', text:'Línea de tierra — capacidad total', type:'text' },
    { id:'2.4.3', text:'Método de verificación de condición de línea', type:'text' },
  ]},
  { section: '3. Operaciones del buque', items: [
    { id:'3.1.1', text:'Aforo manual', type:'check' },
    { id:'3.1.2', text:'Sistemas cerrados', type:'check' },
    { id:'3.1.3', text:'Medidor electrónico portátil / ATG', type:'check' },
    { id:'3.1.4.1', text:'Termómetro electrónico portátil', type:'check' },
    { id:'3.1.4.2', text:'Termómetro de copa', type:'check' },
    { id:'3.1.4.3', text:'Dispositivo remoto', type:'check' },
    { id:'3.2.1', text:'Muestreador en línea a bordo', type:'check' },
    { id:'3.2.2', text:'Muestras compuestas de tanques', type:'check' },
    { id:'3.2.3', text:'Muestras puntuales del manifold', type:'check' },
    { id:'3.3.1', text:'Método estándar de densidad/API', type:'text' },
    { id:'3.3.2', text:'Método(s) estándar S&W', type:'text' },
    { id:'3.4.1', text:'Línea del buque — identificación/nombre/número', type:'text' },
    { id:'3.4.2', text:'Línea del buque — capacidad total', type:'text' },
    { id:'3.4.3', text:'Método de verificación de condición de línea', type:'text' },
  ]},
  { section: '4. Cálculos y documentación', items: [
    { id:'4.1', text:'Carta de protesta emitida', type:'check' },
    { id:'4.2', text:'Aviso de discrepancia aparente emitido', type:'check' },
    { id:'4.3.1', text:'Tablas VCF usadas a bordo', type:'text' },
    { id:'4.3.2', text:'Tablas VCF usadas en tierra', type:'text' },
    { id:'4.4.1', text:'Calado de arribo', type:'text' },
    { id:'4.4.2', text:'Calado de zarpe', type:'text' },
  ]},
];

function buildHechosCampo(d, ctx) {
  const items = d.items || {};
  const esc = s => String(s==null?'':s).replace(/"/g,'&quot;');
  const cell = (id, col, type) => {
    const val = items[id] ? items[id][col] : '';
    if (type === 'check' && col !== 'obs')
      return `<input type="checkbox" ${val?'checked':''} data-action="hc-set" data-ctx="${ctx}" data-id="${id}" data-col="${col}" style="width:16px;height:16px;cursor:pointer">`;
    return `<input class="tbl-input" value="${esc(val)}" placeholder="—" data-action="hc-set" data-ctx="${ctx}" data-id="${id}" data-col="${col}">`;
  };
  return `
    <div class="module-title">📋 Hechos de Campo</div>
    <div class="module-subtitle">API MPMS Cap. 17.5 · Métodos, equipos y documentación en carga y descarga</div>
    <div class="info-box" style="margin-bottom:12px">Registra qué método/equipo se usó (☑) o su valor en cada puerto. Sirve de respaldo del Análisis de Viaje (VAR).</div>
    ${HECHOS_CAMPO.map(sec => `
      <div class="card">
        <div class="card-title">${sec.section}</div>
        <div style="overflow-x:auto"><table class="data-table" style="min-width:640px">
          <thead><tr><th>Elemento / método / equipo</th><th style="text-align:center;width:70px">Carga</th><th style="text-align:center;width:80px">Descarga</th><th>Observaciones</th></tr></thead>
          <tbody>
            ${sec.items.map(it => `<tr>
              <td style="font-size:12px">${it.text}</td>
              <td style="text-align:center">${cell(it.id,'load',it.type)}</td>
              <td style="text-align:center">${cell(it.id,'disch',it.type)}</td>
              <td>${cell(it.id,'obs','text')}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>
      </div>`).join('')}
    <div class="card">
      <label class="field-label">Notas</label>
      <textarea class="field-input" style="height:60px" placeholder="Observaciones generales de campo…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MOTOR DE REGLAS (validación normativa determinista) =====
// Evalúa la operación contra umbrales de norma. Repetible y auditable —
// separado de la IA. Devuelve hallazgos {status: ok|warn|fail|na}.
function computeRules(op) {
  const mods = op.modules || {};
  const num = v => { const n = parseFloat(v); return (v==='' || v==null || isNaN(n)) ? null : n; };
  const f = [];
  const add = (id, norm, label, status, detail, action) => f.push({ id, norm, label, status, detail, action: action||'' });

  // 1. VEF al arribo (MPMS 17.9)
  const vefMod = mods['vef-comparativo'];
  if (vefMod && vefMod.voyages && vefMod.voyages.length) {
    const s = computeVEFStats(vefMod.voyages);
    if (s.qualCount < 5) add('vef-qual','MPMS 17.9','VEF — viajes calificantes','warn',`${s.qualCount} calificantes (mín. 5 para VEF ≠ 1.0000)`,'Ampliar historial de viajes');
    else add('vef-qual','MPMS 17.9','VEF — viajes calificantes','ok',`${s.qualCount} viajes calificantes`);
    if (Math.abs(s.vef - 1) > 0.01) add('vef-band','MPMS 17.9','VEF alejado de 1.0','warn',`VEF ${s.vef.toFixed(5)} (>1% de 1.0)`,'Revisar dispersión de viajes');
  }

  // 2. Pérdida de custodia (MPMS 17.5) — del VAR
  const varMod = mods['var-175'];
  if (varMod) {
    const r = varMod._snapshot || (typeof computeVAR === 'function' ? computeVAR(op, varMod) : null);
    if (r && r.secI && r.secI.available) {
      const p = r.secI.difPct;
      if (Math.abs(p) > 0.5) add('loss-tol','MPMS 17.5','Pérdida de custodia fuera de tolerancia','fail',`Δ GSV ${p.toFixed(3)}% (límite ±0.5%)`,'Emitir Letter of Protest (LOP)');
      else add('loss-tol','MPMS 17.5','Pérdida de custodia','ok',`Δ GSV ${p.toFixed(3)}% dentro de ±0.5%`);
    } else {
      add('loss-tol','MPMS 17.5','Pérdida de custodia','na','Falta outturn de tierra para evaluar','Completar el VAR');
    }
  }

  // 3. Verificación de termómetros (MPMS 7.1)
  const tm = mods['termometros'];
  if (tm && (tm.vessel || tm.surveyor || tm.aci)) {
    const temps = [tm.vessel && tm.vessel.tempF, tm.surveyor && tm.surveyor.tempF, tm.aci && tm.aci.tempF].map(num).filter(x => x != null);
    if (temps.length >= 2) {
      const disp = Math.max(...temps) - Math.min(...temps);
      if (disp > 0.5) add('temp-disp','MPMS 7.1','Dispersión de termómetros','fail',`${disp.toFixed(1)}°F (límite ≤ 0.5°F)`,'Recalibrar / verificar equipos');
      else add('temp-disp','MPMS 7.1','Verificación de termómetros','ok',`Dispersión ${disp.toFixed(1)}°F ≤ 0.5°F`);
    }
  }

  // 4. Reconciliación de pérdida (VSRR, MPMS 17.5)
  const vsrr = mods['vsrr-175'];
  if (vsrr) {
    const s = vsrr._snapshot || (typeof computeVSRR === 'function' ? computeVSRR(op, vsrr) : null);
    if (s && s.netNsv != null) {
      if (s.reconciled) add('vsrr-rec','MPMS 17.5','Reconciliación de pérdida','ok','Pérdida explicada por causas');
      else add('vsrr-rec','MPMS 17.5','Reconciliación de pérdida','warn',`Residual ${Math.round(s.residual)} sin explicar`,'Completar asignación de causas');
    }
  }

  // 5. Datos base
  const bl = (mods['datos-origen'] && mods['datos-origen'].bl) || {};
  if (num(bl.gsv) == null) add('bl-missing','MPMS 17','B/L sin cantidad','warn','Falta GSV del B/L','Cargar Datos de Origen');

  return f;
}

function buildReglas(op, d, ctx) {
  const f = computeRules(op);
  const counts = { ok:0, warn:0, fail:0, na:0 };
  f.forEach(x => counts[x.status] = (counts[x.status]||0) + 1);
  const needLOP = f.some(x => x.status==='fail' && /LOP|Protest/i.test(x.action));
  const chip = (n, color, label) => `<div style="flex:1;min-width:90px;text-align:center;background:${color}18;border:1px solid ${color}40;border-radius:10px;padding:10px">
    <div style="font-size:22px;font-weight:800;color:${color}">${n}</div>
    <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.4px">${label}</div></div>`;
  const badge = st => {
    const m = { ok:['#2e7d32','Conforme'], warn:['#b8901f','Advertencia'], fail:['#c62828','No conforme'], na:['#888','Pendiente'] }[st];
    return `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;background:${m[0]}18;color:${m[0]};border:1px solid ${m[0]}40;white-space:nowrap">${m[1]}</span>`;
  };
  const order = { fail:0, warn:1, na:2, ok:3 };
  const sorted = [...f].sort((a,b) => order[a.status]-order[b.status]);

  return `
    <div class="module-title">🛡️ Validación Normativa</div>
    <div class="module-subtitle">Motor de reglas determinista · API MPMS · evaluación automática y auditable</div>

    ${needLOP ? `<div class="card" style="background:#c6282810;border:1px solid #c6282850">
      <div style="font-weight:700;color:#c62828">⚠️ Se recomienda emitir Letter of Protest (LOP)</div>
      <div style="font-size:12px;color:var(--muted);margin-top:4px">Una o más comprobaciones superan la tolerancia normativa. Revisa las no conformidades abajo.</div>
    </div>` : ''}

    <div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap">
      ${chip(counts.ok,'#2e7d32','Conformes')}
      ${chip(counts.warn,'#b8901f','Advertencias')}
      ${chip(counts.fail,'#c62828','No conformes')}
      ${chip(counts.na,'#888','Pendientes')}
    </div></div>

    <div class="card">
      <div class="card-title">Comprobaciones (${f.length})</div>
      <div style="overflow-x:auto"><table class="data-table" style="min-width:560px">
        <thead><tr><th>Norma</th><th>Comprobación</th><th>Resultado</th><th>Estado</th><th>Acción</th></tr></thead>
        <tbody>
          ${sorted.length ? sorted.map(x => `<tr>
            <td style="font-size:11px;color:var(--sea);white-space:nowrap">${x.norm}</td>
            <td style="font-size:12px">${x.label}</td>
            <td style="font-size:12px;color:var(--muted)">${x.detail}</td>
            <td>${badge(x.status)}</td>
            <td style="font-size:11px;color:${x.action?'#c62828':'var(--muted2)'}">${x.action||'—'}</td>
          </tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:16px">Sin datos suficientes para evaluar. Completa los módulos de la operación.</td></tr>'}
        </tbody>
      </table></div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">Evaluación determinista según umbrales de norma — repetible y auditable. Independiente del análisis IA.</div>
    </div>`;
}

// ===== MOTOR DE INCERTIDUMBRE (ISO GUM / API MPMS 13) =====
// Propaga las incertidumbres de las fuentes de medición (aforo, temperatura,
// densidad, VCF, agua, tablas) por raíz de la suma de cuadrados (RSS) sobre
// la cantidad, y evalúa si una pérdida observada es significativa o ruido.
function computeUncertainty(op, d) {
  const mods = op.modules || {};
  const N = v => { const n = parseFloat(v); return (v==='' || v==null || isNaN(n)) ? null : n; };
  const c = d.components || {};
  const comps = [
    ['gauging',     'Aforo / gauging del tanque', N(c.gauging)],
    ['temperature', 'Temperatura',                N(c.temperature)],
    ['density',     'Densidad / API',             N(c.density)],
    ['vcf',         'Factor VCF (tablas 11.1)',   N(c.vcf)],
    ['water',       'Agua libre / S&W',           N(c.water)],
    ['tables',      'Tablas de aforo (calibración)', N(c.tables)],
  ];
  const ss = comps.reduce((s, x) => s + (x[2] != null ? x[2]*x[2] : 0), 0);
  const uc = Math.sqrt(ss);                    // incertidumbre combinada estándar relativa (%)
  const k  = N(d.coverageFactor) || 2;
  const U  = k * uc;                           // incertidumbre expandida relativa (%)
  const arr = mods['ullage-arribo'] && mods['ullage-arribo'].totals || {};
  const bl  = mods['datos-origen'] && mods['datos-origen'].bl || {};
  const Q   = N(arr.gsv) != null ? N(arr.gsv) : N(bl.gsv);   // cantidad de referencia
  const Uabs = (Q != null) ? Q * U/100 : null;

  // Significancia de la diferencia de custodia (del VAR)
  const varMod = mods['var-175'];
  const r = varMod ? (varMod._snapshot || (typeof computeVAR === 'function' ? computeVAR(op, varMod) : null)) : null;
  const difPct = (r && r.secI && r.secI.available) ? r.secI.difPct : null;
  const Udiff = U * Math.SQRT2;                // dos mediciones independientes (aprox.)
  const significant = (difPct != null) ? Math.abs(difPct) > Udiff : null;

  return { comps, uc, k, U, Q, Uabs, difPct, Udiff, significant, unit: r ? r.unit : 'BBL' };
}

function buildIncertidumbre(op, d, ctx) {
  const u = computeUncertainty(op, d);
  const esc = s => String(s==null?'':s).replace(/"/g,'&quot;');
  const compRow = (key, label, val) => `<tr>
    <td style="font-size:12px">${label}</td>
    <td style="text-align:right"><input class="tbl-input" type="number" step="0.01" style="width:90px;text-align:right"
      value="${esc(val)}" placeholder="0.00" data-action="unc-set" data-ctx="${ctx}" data-obj="components" data-field="${key}"> %</td>
  </tr>`;
  const sig = u.significant;
  const sigColor = sig === null ? 'var(--muted)' : (sig ? '#c62828' : '#2e7d32');
  const sigText = sig === null ? 'Falta el VAR (Δ de custodia) para evaluar significancia.'
    : (sig ? 'La diferencia observada SUPERA la incertidumbre de medición — es significativa (posible pérdida real).'
           : 'La diferencia observada está DENTRO de la incertidumbre de medición — no es estadísticamente significativa (ruido de medición).');

  return `
    <div class="module-title">📊 Análisis de Incertidumbre</div>
    <div class="module-subtitle">ISO GUM · API MPMS Cap. 13 · Propagación por RSS</div>
    <div class="info-box" style="margin-bottom:12px">Ingresa la incertidumbre estándar relativa (1σ, en %) de cada fuente de medición. El sistema las combina y expande al nivel de confianza elegido, y evalúa si la pérdida observada es significativa.</div>

    <div class="card">
      <div class="card-title">Fuentes de incertidumbre (incertidumbre estándar relativa, 1σ)</div>
      <table class="data-table" style="width:100%">
        <thead><tr><th>Fuente</th><th style="text-align:right">u (%)</th></tr></thead>
        <tbody>
          ${u.comps.map(x => compRow(x[0], x[1], (d.components && d.components[x[0]]) || '')).join('')}
        </tbody>
      </table>
      <div class="form-row" style="margin-top:10px">
        <div class="field" style="max-width:220px">
          <label class="field-label">Factor de cobertura k</label>
          <input class="field-input" type="number" step="0.1" value="${esc(d.coverageFactor||'2')}"
            data-action="unc-set" data-ctx="${ctx}" data-field="coverageFactor">
          <div style="font-size:10px;color:var(--muted);margin-top:2px">k=2 ≈ 95% · k=3 ≈ 99.7%</div>
        </div>
      </div>
    </div>

    <div class="card" style="background:linear-gradient(135deg,var(--paper),var(--line2))">
      <div class="card-title">Resultado</div>
      <table class="data-table" style="width:100%">
        <tbody>
          <tr><td>Incertidumbre combinada estándar (uc)</td><td style="text-align:right;font-family:monospace">${u.uc.toFixed(4)} %</td></tr>
          <tr><td>Incertidumbre expandida (U = k·uc)</td><td style="text-align:right;font-family:monospace;font-weight:700">±${u.U.toFixed(4)} %</td></tr>
          <tr><td>Cantidad de referencia (GSV arribo)</td><td style="text-align:right">${u.Q!=null?Math.round(u.Q).toLocaleString('en-US'):'—'} ${u.unit}</td></tr>
          <tr style="border-top:2px solid var(--line)"><td style="font-weight:700">Incertidumbre absoluta (${(u.k)||2}σ nom.)</td>
            <td style="text-align:right;font-weight:700;color:var(--accent2,#1a2f5a)">${u.Uabs!=null?'± '+Math.round(u.Uabs).toLocaleString('en-US')+' '+u.unit:'—'}</td></tr>
        </tbody>
      </table>
      <div style="font-size:12px;color:var(--muted);margin-top:8px">La cantidad de arribo es ${u.Q!=null?Math.round(u.Q).toLocaleString('en-US'):'—'} ${u.unit} ${u.Uabs!=null?'± '+Math.round(u.Uabs).toLocaleString('en-US')+' '+u.unit:''} al ${u.k>=3?'99.7':'95'}% de confianza.</div>
    </div>

    <div class="card" style="border-left:3px solid ${sigColor}">
      <div class="card-title">Significancia de la diferencia de custodia</div>
      <table class="data-table" style="width:100%">
        <tbody>
          <tr><td>Δ GSV observado (del VAR)</td><td style="text-align:right">${u.difPct!=null?(u.difPct>=0?'+':'')+u.difPct.toFixed(3)+' %':'—'}</td></tr>
          <tr><td>Umbral de incertidumbre de la comparación</td><td style="text-align:right">± ${u.Udiff.toFixed(3)} %</td></tr>
        </tbody>
      </table>
      <div style="margin-top:8px;font-size:13px;font-weight:600;color:${sigColor}">${sig===null?'⏳':(sig?'⚠️':'✓')} ${sigText}</div>
    </div>

    <div class="card">
      <label class="field-label">Notas</label>
      <textarea class="field-input" style="height:60px" placeholder="Fuentes de las incertidumbres, certificados, supuestos…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== AUDITORÍA DOCUMENTAL (coherencia interna de cantidades) =====
// Valida que las cifras de los documentos de la operación sean internamente
// coherentes — detecta errores de transcripción antes de emitir el informe.
function computeDocAudit(op) {
  const mods = op.modules || {};
  const N = v => { const n = parseFloat(v); return (v==='' || v==null || isNaN(n)) ? null : n; };
  const near = (a, b, tol) => a != null && b != null && Math.abs(a - b) <= tol;
  const f = [];
  const add = (id, label, status, detail) => f.push({ id, label, status, detail });

  const checkBlock = (name, q) => {
    if (!q) return;
    const gsv = N(q.gsv), fw = N(q.fw), tcv = N(q.tcv), nsv = N(q.nsv), api = N(q.api), bsw = N(q.bsw), d15 = N(q.densityAt15);
    if (gsv != null && fw != null && tcv != null) {
      const exp = gsv + fw, tol = Math.max(1, gsv * 0.0002);
      add(name+'-tcv', `${name}: TCV = GSV + FW`, near(tcv, exp, tol) ? 'ok' : 'fail', `TCV ${Math.round(tcv).toLocaleString('en-US')} vs GSV+FW ${Math.round(exp).toLocaleString('en-US')}`);
    }
    if (gsv != null && bsw != null && nsv != null) {
      const exp = gsv * (1 - bsw/100), tol = Math.max(1, gsv * 0.0002);
      add(name+'-nsv', `${name}: NSV = GSV × (1 − S&W)`, near(nsv, exp, tol) ? 'ok' : 'fail', `NSV ${Math.round(nsv).toLocaleString('en-US')} vs esperado ${Math.round(exp).toLocaleString('en-US')}`);
    }
    if (api != null && d15 != null) {
      const exp = 141.5 / (api + 131.5) * 999.016;
      add(name+'-den', `${name}: densidad @15°C ↔ API`, near(d15, exp, 1.5) ? 'ok' : 'fail', `ρ15 ${d15} vs esperado ${exp.toFixed(1)} kg/m³`);
    }
  };
  checkBlock('B/L', mods['datos-origen'] && mods['datos-origen'].bl);
  checkBlock('Arribo', mods['ullage-arribo'] && mods['ullage-arribo'].totals);

  // Fechas coherentes
  const blDate = mods['datos-origen'] && mods['datos-origen'].blDate;
  const arrDate = (mods['ullage-arribo'] && mods['ullage-arribo'].date) || (mods['datos-origen'] && mods['datos-origen'].inspectionDate);
  if (blDate && arrDate) add('dates', 'Fecha B/L ≤ fecha de arribo', blDate <= arrDate ? 'ok' : 'fail', `${blDate} → ${arrDate}`);

  // Respaldos adjuntos
  const docs = (mods['ullage-arribo'] && mods['ullage-arribo'].docs) || {};
  const docCount = ['vessel','surveyor','aci'].filter(k => (docs[k] || []).length > 0).length;
  add('docs', 'Documentos de respaldo adjuntos', docCount >= 1 ? 'ok' : 'warn', `${docCount}/3 fuentes con adjuntos (buque/surveyor/ACI)`);

  // Suma de tanques vs total (si hay GSV por tanque en origen)
  const ot = mods['datos-origen'] && mods['datos-origen'].ullageOrigen && mods['datos-origen'].ullageOrigen.tanks;
  if (Array.isArray(ot) && ot.some(t => N(t.gsv) != null)) {
    const sum = ot.reduce((s, t) => s + (N(t.gsv) || 0), 0);
    const blGsv = N(mods['datos-origen'].bl && mods['datos-origen'].bl.gsv);
    if (blGsv != null && sum > 0) add('tanksum', 'Suma de tanques ≈ GSV del B/L', near(sum, blGsv, Math.max(2, blGsv*0.001)) ? 'ok' : 'warn', `Σ tanques ${Math.round(sum).toLocaleString('en-US')} vs B/L ${Math.round(blGsv).toLocaleString('en-US')}`);
  }

  return f;
}

function buildAuditoriaDoc(op, d, ctx) {
  const f = computeDocAudit(op);
  const counts = { ok:0, fail:0, warn:0 };
  f.forEach(x => counts[x.status] = (counts[x.status]||0) + 1);
  const chip = (n, color, label) => `<div style="flex:1;min-width:100px;text-align:center;background:${color}18;border:1px solid ${color}40;border-radius:10px;padding:10px">
    <div style="font-size:22px;font-weight:800;color:${color}">${n}</div>
    <div style="font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.4px">${label}</div></div>`;
  const badge = st => { const m = { ok:['#4fbf7a','Coherente'], fail:['#e46a63','Inconsistente'], warn:['#d4a54a','Revisar'] }[st];
    return `<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:20px;background:${m[0]}18;color:${m[0]};border:1px solid ${m[0]}40;white-space:nowrap">${m[1]}</span>`; };
  const ord = { fail:0, warn:1, ok:2 };
  const sorted = [...f].sort((a,b) => ord[a.status]-ord[b.status]);

  return `
    <div class="module-title">🔎 Auditoría Documental</div>
    <div class="module-subtitle">Coherencia interna de cantidades · detección de errores de transcripción</div>

    ${counts.fail ? `<div class="card" style="background:rgba(228,106,99,.08);border:1px solid rgba(228,106,99,.4)">
      <div style="font-weight:700;color:var(--red)">⚠️ ${counts.fail} inconsistencia(s) detectada(s)</div>
      <div style="font-size:12px;color:var(--muted);margin-top:4px">Las cifras no cuadran entre sí — revisa antes de emitir el informe.</div>
    </div>` : ''}

    <div class="card"><div style="display:flex;gap:10px;flex-wrap:wrap">
      ${chip(counts.ok,'#4fbf7a','Coherentes')}
      ${chip(counts.warn,'#d4a54a','A revisar')}
      ${chip(counts.fail,'#e46a63','Inconsistentes')}
    </div></div>

    <div class="card">
      <div class="card-title">Comprobaciones de coherencia (${f.length})</div>
      <div style="overflow-x:auto"><table class="data-table" style="min-width:560px">
        <thead><tr><th>Comprobación</th><th>Detalle</th><th>Estado</th></tr></thead>
        <tbody>
          ${sorted.length ? sorted.map(x => `<tr>
            <td style="font-size:12px;font-weight:600">${x.label}</td>
            <td style="font-size:12px;color:var(--muted);font-family:ui-monospace,monospace">${x.detail}</td>
            <td>${badge(x.status)}</td>
          </tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:var(--muted);padding:16px">Carga B/L y arribo para auditar la coherencia.</td></tr>'}
        </tbody>
      </table></div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">Verificación determinista de la coherencia entre documentos — independiente del análisis IA.</div>
    </div>`;
}

// ===== MODULE: RESUMEN EJECUTIVO (agregación de toda la operación) =====
function computeResumen(op) {
  const mods = op.modules || {};
  const N = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const bl = (mods['datos-origen'] && mods['datos-origen'].bl) || {};
  const arr = (mods['ullage-arribo'] && mods['ullage-arribo'].totals) || {};
  const blGsv = N(bl.gsv), arrGsv = N(arr.gsv);
  const deltaAbs = (blGsv != null && arrGsv != null) ? arrGsv - blGsv : null;
  const deltaPct = (blGsv && arrGsv != null) ? (arrGsv - blGsv) / blGsv * 100 : null;
  const vefO = (mods['datos-origen'] && mods['datos-origen'].vefOrigen && mods['datos-origen'].vefOrigen.voyages && mods['datos-origen'].vefOrigen.voyages.length) ? computeVEFStats(mods['datos-origen'].vefOrigen.voyages).vef : null;
  const vefA = (mods['vef-comparativo'] && mods['vef-comparativo'].voyages && mods['vef-comparativo'].voyages.length) ? computeVEFStats(mods['vef-comparativo'].voyages).vef : null;
  const varR = mods['var-175'] ? (mods['var-175']._snapshot || (typeof computeVAR === 'function' ? computeVAR(op, mods['var-175']) : null)) : null;
  const unc = mods['incertidumbre'] ? computeUncertainty(op, mods['incertidumbre']) : null;
  const rules = computeRules(op), audit = computeDocAudit(op);
  const rulesFail = rules.filter(x => x.status === 'fail').length;
  const rulesWarn = rules.filter(x => x.status === 'warn').length;
  const auditFail = audit.filter(x => x.status === 'fail').length;
  const needLOP = rules.some(x => x.status === 'fail' && /LOP|Protest/i.test(x.action || ''));
  const significant = unc ? unc.significant : null;
  let status = 'ok', statusText = 'Operación conforme';
  if (rulesFail || auditFail) { status = 'fail'; statusText = 'Requiere atención'; }
  else if (rulesWarn) { status = 'warn'; statusText = 'Con advertencias'; }
  return { blGsv, arrGsv, deltaAbs, deltaPct, vefO, vefA, varR, unc, rulesFail, rulesWarn, auditFail, needLOP, significant, status, statusText };
}

function buildResumen(op, d, ctx) {
  const r = computeResumen(op);
  const nf = v => v == null ? '—' : Math.round(v).toLocaleString('en-US');
  const pf = v => v == null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(3) + '%';
  const dc = v => v == null ? 'var(--muted)' : (v < -0.5 ? '#e46a63' : v > 0.1 ? '#5b8fd6' : '#4fbf7a');
  const stCol = { ok:'#4fbf7a', warn:'#d4a54a', fail:'#e46a63' }[r.status];
  const well = (val, label, color) => `<div style="background:var(--well);border:1px solid var(--line2);border-radius:10px;padding:14px;text-align:center;box-shadow:inset 0 2px 6px rgba(0,0,0,.5)">
    <div style="font-family:ui-monospace,monospace;font-size:22px;font-weight:700;color:${color||'var(--amber-lt)'};text-shadow:0 0 8px rgba(238,199,120,.25)">${val}</div>
    <div style="font-size:10px;color:var(--dim);text-transform:uppercase;letter-spacing:.06em;margin-top:3px">${label}</div></div>`;

  return `
    <div class="module-title">📋 Resumen Ejecutivo</div>
    <div class="module-subtitle">Estado consolidado de la operación · ${op.code||''}</div>

    <div class="card" style="border-left:3px solid ${stCol};display:flex;align-items:center;gap:14px">
      <div style="font-size:30px">${r.status==='ok'?'✅':r.status==='warn'?'⚠️':'⛔'}</div>
      <div style="flex:1">
        <div style="font-size:18px;font-weight:800;color:${stCol}">${r.statusText}</div>
        <div style="font-size:12px;color:var(--muted)">${r.rulesFail} no conformidad(es) · ${r.rulesWarn} advertencia(s) · ${r.auditFail} inconsistencia(s) documental(es)</div>
      </div>
      ${r.needLOP ? '<div style="font-family:ui-monospace,monospace;font-size:11px;font-weight:700;color:#e46a63;border:1px solid #e46a63;border-radius:8px;padding:6px 12px">LOP recomendada</div>' : ''}
    </div>

    <div class="card">
      <div class="card-title">Balance de cantidades</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px">
        ${well(nf(r.blGsv)+'<span style="font-size:12px;color:var(--dim)"> BBL</span>','GSV B/L (origen)')}
        ${well(nf(r.arrGsv)+'<span style="font-size:12px;color:var(--dim)"> BBL</span>','GSV Arribo')}
        ${well((r.deltaAbs!=null?(r.deltaAbs>=0?'+':'')+nf(r.deltaAbs):'—'),'Δ GSV (BBL)', dc(r.deltaPct))}
        ${well(pf(r.deltaPct),'Δ GSV (%)', dc(r.deltaPct))}
      </div>
    </div>

    <div class="card">
      <div class="card-title">Indicadores clave</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px">
        ${well(r.vefO!=null?r.vefO.toFixed(5):'—','VEF origen', '#43b8a6')}
        ${well(r.vefA!=null?r.vefA.toFixed(5):'—','VEF arribo', '#43b8a6')}
        ${well(r.unc!=null?'±'+r.unc.U.toFixed(3)+'%':'—','Incertidumbre (95%)')}
        ${well(r.significant===null?'—':(r.significant?'Significativa':'No signif.'), 'Δ vs incertidumbre', r.significant===null?'var(--muted)':(r.significant?'#e46a63':'#4fbf7a'))}
      </div>
      ${r.significant!==null ? `<div style="margin-top:10px;font-size:12px;color:var(--muted)">${r.significant?'La diferencia observada supera la incertidumbre de medición — posible pérdida real.':'La diferencia observada está dentro de la incertidumbre — ruido de medición, no pérdida real.'}</div>` : ''}
    </div>

    <div class="card">
      <div class="card-title">Verificaciones</div>
      <table class="data-table" style="width:100%"><tbody>
        <tr><td>Validación normativa (motor de reglas)</td><td style="text-align:right">${r.rulesFail?`<span style="color:#e46a63;font-weight:700">${r.rulesFail} no conforme(s)</span>`:r.rulesWarn?`<span style="color:#d4a54a;font-weight:700">${r.rulesWarn} advertencia(s)</span>`:'<span style="color:#4fbf7a;font-weight:700">Conforme</span>'}</td></tr>
        <tr><td>Auditoría documental (coherencia)</td><td style="text-align:right">${r.auditFail?`<span style="color:#e46a63;font-weight:700">${r.auditFail} inconsistencia(s)</span>`:'<span style="color:#4fbf7a;font-weight:700">Coherente</span>'}</td></tr>
        <tr><td>Análisis de viaje (VAR)</td><td style="text-align:right">${r.varR?(r.varR.completeness+'% completo'):'<span style="color:var(--muted)">Sin datos</span>'}</td></tr>
      </tbody></table>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">Vista consolidada — refleja en vivo el estado de los demás módulos.</div>
    </div>`;
}

// ===== MODULE: LOP / NOAD (Cartas de Protesta y Avisos) =====
function buildLopNoad(op, d, ctx) {
  const esc = s => String(s==null?'':s).replace(/"/g,'&quot;');
  const letters = d.letters || [];
  const stColor = s => s==='reconocida'?'#4fbf7a':s==='rechazada'?'#e46a63':'#d4a54a';
  const letterCard = (l, i) => `
    <div class="card" style="border-left:3px solid ${l.type==='NOAD'?'#5b8fd6':'#e46a63'}">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <select class="field-input" style="width:auto" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="type">
          <option value="LOP" ${l.type!=='NOAD'?'selected':''}>Letter of Protest (LOP)</option>
          <option value="NOAD" ${l.type==='NOAD'?'selected':''}>Aviso de Discrepancia (NOAD)</option>
        </select>
        <select class="field-input" style="width:auto" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="status">
          ${['emitida','recibida','reconocida','rechazada'].map(s=>`<option value="${s}" ${l.status===s?'selected':''}>${s.charAt(0).toUpperCase()+s.slice(1)}</option>`).join('')}
        </select>
        <span style="flex:1"></span>
        <button class="btn btn-ghost btn-sm" data-action="lop-rm" data-ctx="${ctx}" data-idx="${i}">✕ Quitar</button>
      </div>
      <div class="form-row form-row-3">
        <div class="field"><label class="field-label">Fecha</label><input class="field-input" type="date" value="${esc(l.date)}" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="date"></div>
        <div class="field"><label class="field-label">Emitida por</label><input class="field-input" value="${esc(l.by)}" placeholder="ACI Loss Control" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="by"></div>
        <div class="field"><label class="field-label">Dirigida a</label><input class="field-input" value="${esc(l.to)}" placeholder="Master / Terminal / Cliente" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="to"></div>
      </div>
      <div class="field" style="margin-top:10px"><label class="field-label">Motivo / discrepancia</label>
        <input class="field-input" value="${esc(l.subject)}" placeholder="Ej: diferencia volumétrica fuera de tolerancia, sea valve sin precinto…" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="subject"></div>
      <div class="field" style="margin-top:10px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px">
          <label class="field-label" style="margin:0">Cuerpo de la carta</label>
          <button class="btn btn-secondary btn-sm" data-action="lop-ai" data-ctx="${ctx}" data-idx="${i}">✍️ Redactar con IA</button>
        </div>
        <textarea class="field-input" style="height:180px;font-family:ui-monospace,monospace;font-size:12px;line-height:1.6" placeholder="Redacta manualmente o genera con IA…" data-action="lop-set" data-ctx="${ctx}" data-idx="${i}" data-field="body">${esc(l.body)}</textarea>
      </div>
      <div style="margin-top:8px"><span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px;background:${stColor(l.status)}20;color:${stColor(l.status)};border:1px solid ${stColor(l.status)}40">${(l.status||'emitida').toUpperCase()}</span></div>
    </div>`;

  return `
    <div class="module-title">📝 Cartas de Protesta / NOAD</div>
    <div class="module-subtitle">Gestión de Letters of Protest y Avisos de Discrepancia · redacción asistida por IA</div>
    <div class="info-box" style="margin-bottom:12px">Registra cada LOP/NOAD de la operación. La IA redacta un borrador formal a partir del motivo y el contexto — revísalo y ajústalo antes de emitir.</div>
    ${letters.length ? letters.map((l,i) => letterCard(l,i)).join('') : '<div class="card" style="text-align:center;color:var(--muted);padding:24px">Sin cartas registradas. Agrega una para comenzar.</div>'}
    <button class="btn btn-primary btn-sm" data-action="lop-add" data-ctx="${ctx}" style="margin-bottom:16px">＋ Agregar carta</button>
    <div class="card">
      <label class="field-label">Notas</label>
      <textarea class="field-input" style="height:60px" placeholder="Distribución, acuses de recibo, seguimiento…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${esc(d.notes)}</textarea>
    </div>`;
}

// ===== MODULE: MUESTREO (API MPMS Cap. 8) =====
function buildMuestreo(d, ctx) {
  const esc = s => String(s==null?'':s).replace(/"/g,'&quot;');
  const samples = d.samples || [];
  const sel = (field, val, opts) => `<select class="field-input" data-action="save-field" data-ctx="${ctx}" data-field="${field}">
    <option value="">— Seleccionar —</option>
    ${opts.map(o => `<option value="${o}" ${val===o?'selected':''}>${o}</option>`).join('')}</select>`;
  const sRow = (s, i) => `<tr>
    <td style="text-align:center"><input type="checkbox" ${s.taken?'checked':''} style="width:16px;height:16px;cursor:pointer" data-action="ms-set" data-ctx="${ctx}" data-idx="${i}" data-field="taken"></td>
    <td><input class="tbl-input" style="text-align:left" value="${esc(s.type)}" placeholder="Tipo" data-action="ms-set" data-ctx="${ctx}" data-idx="${i}" data-field="type"></td>
    <td><input class="tbl-input" style="text-align:left" value="${esc(s.seal)}" placeholder="N° sello" data-action="ms-set" data-ctx="${ctx}" data-idx="${i}" data-field="seal"></td>
    <td><input class="tbl-input" style="text-align:left" value="${esc(s.custodian)}" placeholder="Custodio" data-action="ms-set" data-ctx="${ctx}" data-idx="${i}" data-field="custodian"></td>
    <td><input class="tbl-input" style="text-align:left" value="${esc(s.obs)}" placeholder="Obs." data-action="ms-set" data-ctx="${ctx}" data-idx="${i}" data-field="obs"></td>
    <td style="width:28px"><button class="btn-icon-sm" data-action="ms-rm" data-ctx="${ctx}" data-idx="${i}" title="Quitar">✕</button></td>
  </tr>`;
  return `
    <div class="module-title">🧪 Muestreo</div>
    <div class="module-subtitle">API MPMS Cap. 8 · Toma, sellado y cadena de custodia de muestras</div>

    <div class="card">
      <div class="card-title">Método y punto</div>
      <div class="form-row">
        <div class="field"><label class="field-label">Método de muestreo</label>
          ${sel('method', d.method, ['Manual (thief/beaker)','Continuo (running)','Automático (in-line)','UTI integrado'])}</div>
        <div class="field"><label class="field-label">Punto de muestreo</label>
          ${sel('point', d.point, ['Manifold del buque','Línea de shore','Tanque individual'])}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Sets de muestra y sellos</div>
      <div style="overflow-x:auto"><table class="data-table" style="min-width:640px">
        <thead><tr><th style="width:60px">Tomada</th><th>Tipo</th><th>N° Sello</th><th>Custodio</th><th>Observación</th><th></th></tr></thead>
        <tbody>${samples.map((s,i) => sRow(s,i)).join('')}</tbody>
      </table></div>
      <button class="btn btn-secondary btn-sm" data-action="ms-add" data-ctx="${ctx}" style="margin-top:12px">＋ Agregar set</button>
    </div>

    <div class="card">
      <div class="card-title">Ensayos y retención</div>
      <div class="form-row form-row-3">
        <div class="field"><label class="field-label">Método densidad/API</label>
          <input class="field-input" value="${esc(d.densityMethod)}" placeholder="Ej: ASTM D1298 / MPMS 9.1" data-action="save-field" data-ctx="${ctx}" data-field="densityMethod"></div>
        <div class="field"><label class="field-label">Método S&W</label>
          <input class="field-input" value="${esc(d.swMethod)}" placeholder="Ej: Centrífuga / Karl Fischer" data-action="save-field" data-ctx="${ctx}" data-field="swMethod"></div>
        <div class="field"><label class="field-label">Retención (días)</label>
          <input class="field-input" type="number" value="${esc(d.retentionDays)}" placeholder="90" data-action="save-field" data-ctx="${ctx}" data-field="retentionDays"></div>
      </div>
      <div style="display:flex;gap:24px;margin-top:12px">
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer"><input type="checkbox" ${d.firstFoot?'checked':''} style="width:16px;height:16px" data-action="ms-flag" data-ctx="${ctx}" data-field="firstFoot"> First foot sample (inicio carga)</label>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer"><input type="checkbox" ${d.lineSample?'checked':''} style="width:16px;height:16px" data-action="ms-flag" data-ctx="${ctx}" data-field="lineSample"> Line sample (inicio descarga)</label>
      </div>
    </div>

    <div class="card">
      <label class="field-label">Notas / cadena de custodia</label>
      <textarea class="field-input" style="height:60px" placeholder="Etiquetado, almacenamiento, entrega…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${esc(d.notes)}</textarea>
    </div>`;
}

// ===== MODULE: DRAFT SURVEY (API MPMS 17.14) — medición por calado =====
function computeDraftSurvey(d) {
  const N = v => { const n = parseFloat(v); return (v==='' || v==null || isNaN(n)) ? null : n; };
  const survey = s => {
    if (!s) return { disp:null, dispCorr:null, deduct:0, net:null, trim:null };
    const disp = N(s.displacement), dens = N(s.density);
    const dispCorr = (disp != null) ? (dens != null ? disp * dens / 1.025 : disp) : null;
    const dk = ['ballast','freshWater','fuelOil','dieselOil','lubeOil','others'];
    const deduct = dk.reduce((a, k) => a + (N(s.deduct && s.deduct[k]) || 0), 0);
    const net = (dispCorr != null) ? dispCorr - deduct : null;
    const trim = (N(s.aft) != null && N(s.fwd) != null) ? N(s.aft) - N(s.fwd) : null;
    return { disp, dispCorr, deduct, net, trim };
  };
  const ini = survey(d.initial), fin = survey(d.final);
  let cargo = null;
  if (ini.net != null && fin.net != null) cargo = (d.opType === 'carga') ? fin.net - ini.net : ini.net - fin.net;
  return { ini, fin, cargo, opType: d.opType || 'descarga' };
}

function buildDraftSurvey(d, ctx) {
  const r = computeDraftSurvey(d);
  const fmt = v => v == null ? '—' : v.toLocaleString('en-US', { maximumFractionDigits: 3 });
  const inp = (path, val, step='0.001') => `<input class="tbl-input" type="number" step="${step}" style="text-align:right"
    value="${val || ''}" placeholder="0" data-action="ds-set" data-ctx="${ctx}" data-path="${path}">`;
  const dedRows = (which) => [['ballast','Lastre'],['freshWater','Agua dulce'],['fuelOil','Fuel oil'],['dieselOil','Diesel'],['lubeOil','Lubricantes'],['others','Otros / constante']]
    .map(([k,l]) => `<tr><td style="font-size:12px">${l}</td><td>${inp(which+'.deduct.'+k, d[which] && d[which].deduct && d[which].deduct[k])}</td></tr>`).join('');
  const surveyCard = (which, title) => {
    const s = d[which] || {}; const c = which === 'initial' ? r.ini : r.fin;
    return `<div class="card">
      <div class="card-title">${title}</div>
      <div class="form-row form-row-3">
        <div class="field"><label class="field-label">Calado proa (m)</label>${inp(which+'.fwd', s.fwd, '0.01')}</div>
        <div class="field"><label class="field-label">Calado popa (m)</label>${inp(which+'.aft', s.aft, '0.01')}</div>
        <div class="field"><label class="field-label">Calado medio (m)</label>${inp(which+'.mid', s.mid, '0.01')}</div>
      </div>
      <div class="form-row">
        <div class="field"><label class="field-label">Desplazamiento (MT, de tablas)</label>${inp(which+'.displacement', s.displacement, '0.001')}</div>
        <div class="field"><label class="field-label">Densidad agua (t/m³)</label>${inp(which+'.density', s.density, '0.0001')}</div>
      </div>
      <div class="card-title" style="margin-top:12px">Deducibles (MT)</div>
      <table class="data-table" style="width:100%"><tbody>${dedRows(which)}</tbody></table>
      <div style="margin-top:10px;padding:10px 12px;background:var(--well);border:1px solid var(--line2);border-radius:8px;box-shadow:inset 0 2px 6px rgba(0,0,0,.5)">
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)"><span>Desplaz. corregido</span><span style="font-family:monospace;color:var(--ink)">${fmt(c.dispCorr)} MT</span></div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)"><span>Total deducibles</span><span style="font-family:monospace;color:var(--ink)">${fmt(c.deduct)} MT</span></div>
        <div style="display:flex;justify-content:space-between;font-size:14px;font-weight:700;margin-top:4px;border-top:1px solid var(--line2);padding-top:6px"><span>Neto (light + cargo)</span><span style="font-family:monospace;color:var(--amber-lt)">${fmt(c.net)} MT</span></div>
      </div>
    </div>`;
  };

  return `
    <div class="module-title">⚓ Draft Survey</div>
    <div class="module-subtitle">API MPMS 17.14 · Medición de carga por desplazamiento (calado)</div>
    <div class="info-box" style="margin-bottom:12px">El desplazamiento se lee de las tablas hidrostáticas del buque a cada calado corregido; el sistema aplica corrección por densidad, resta deducibles y calcula la carga por diferencia.</div>

    <div class="card" style="display:flex;align-items:center;gap:12px">
      <label class="field-label" style="margin:0">Tipo de operación</label>
      <select class="field-input" style="width:auto" data-action="ds-set" data-path="opType" data-ctx="${ctx}">
        <option value="descarga" ${r.opType==='descarga'?'selected':''}>Descarga (inicial − final)</option>
        <option value="carga" ${r.opType==='carga'?'selected':''}>Carga (final − inicial)</option>
      </select>
    </div>

    <div class="slops-grid">
      ${surveyCard('initial', '① Survey Inicial')}
      ${surveyCard('final', '② Survey Final')}
    </div>

    <div class="card" style="background:linear-gradient(135deg,var(--panel2),var(--white))">
      <div class="card-title">Carga por Draft Survey</div>
      <div style="text-align:center;padding:10px 0">
        <div style="font-family:ui-monospace,monospace;font-size:34px;font-weight:700;color:var(--amber-lt);text-shadow:var(--glow-gold)">${r.cargo!=null?fmt(Math.abs(r.cargo)):'—'} <span style="font-size:18px">MT</span></div>
        <div style="font-size:12px;color:var(--muted);margin-top:4px">${r.opType==='carga'?'Cargado':'Descargado'} = |Neto final − Neto inicial|</div>
      </div>
    </div>

    <div class="card">
      <label class="field-label">Notas</label>
      <textarea class="field-input" style="height:60px" placeholder="Condiciones, correcciones aplicadas, observaciones…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: TERMÓMETROS =====
function buildTermometros(d, ctx) {
  const tV = parseFloat(d.vessel?.tempF) || null;
  const tS = parseFloat(d.surveyor?.tempF) || null;
  const tA = parseFloat(d.aci?.tempF) || null;
  const diffVS = (tV !== null && tS !== null) ? Math.abs(tV - tS).toFixed(2) : null;
  const limitF = 0.5, limitC = 0.25;
  const vsOK = diffVS !== null ? parseFloat(diffVS) <= limitF : null;

  const eqBlock = (key, label, ed) => `
    <div style="border:1px solid var(--line);border-radius:10px;padding:14px">
      <div style="font-size:12px;font-weight:700;color:var(--muted);margin-bottom:10px">${label}</div>
      <div class="form-row form-row-2">
        <div class="field"><label class="field-label">ID / Serie</label>
          <input class="field-input" value="${ed?.id||''}" placeholder="Nº equipo"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${key}" data-field="id"></div>
        <div class="field"><label class="field-label">Fecha calibración</label>
          <input class="field-input" type="date" value="${ed?.calibDate||''}"
            data-action="save-nested" data-ctx="${ctx}" data-obj="${key}" data-field="calibDate"></div>
      </div>
      <div class="field" style="margin-top:8px"><label class="field-label">Temperatura (°F)</label>
        <input class="field-input" type="number" step="0.1" value="${ed?.tempF||''}" placeholder="—"
          data-action="save-nested" data-ctx="${ctx}" data-obj="${key}" data-field="tempF"></div>
    </div>`;

  return `
    <div class="module-title">🌡️ Comparativo de Termómetros</div>
    <div class="module-subtitle">API MPMS Cap. 7.1 §8.2.1 · Verificación de equipos</div>

    <div class="card">
      <div class="card-title">Datos de la Verificación</div>
      <div class="form-row form-row-3">
        <div class="field"><label class="field-label">Fecha</label>
          <input class="field-input" type="date" value="${d.date||''}"
            data-action="save-field" data-ctx="${ctx}" data-field="date"></div>
        <div class="field"><label class="field-label">Hora inicio</label>
          <input class="field-input" type="time" value="${d.startTime||''}"
            data-action="save-field" data-ctx="${ctx}" data-field="startTime"></div>
        <div class="field"><label class="field-label">Hora fin</label>
          <input class="field-input" type="time" value="${d.endTime||''}"
            data-action="save-field" data-ctx="${ctx}" data-field="endTime"></div>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Equipos Comparados</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
        ${eqBlock('vessel',   '🚢 Buque (UTI/MMC)',   d.vessel)}
        ${eqBlock('surveyor', '🔬 Surveyor',          d.surveyor)}
        ${eqBlock('aci',      '🏢 ACI Loss Control',  d.aci)}
      </div>
    </div>

    ${diffVS !== null ? `
    <div class="card" style="border-color:${vsOK?'#66bb6a':'#e57373'}">
      <div class="card-title">Resultado API MPMS 7.1</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div style="text-align:center;padding:16px;border-radius:8px;background:${vsOK?'rgba(79,191,122,.1)':'rgba(228,106,99,.12)'}">
          <div style="font-size:11px;color:var(--muted);margin-bottom:4px">Diferencia Buque vs Surveyor</div>
          <div style="font-size:28px;font-weight:700;color:${vsOK?'#2e7d32':'#c62828'}">${diffVS}°F</div>
          <div style="font-size:12px;margin-top:6px;color:${vsOK?'#2e7d32':'#c62828'};font-weight:600">
            ${vsOK ? '✓ Dentro de tolerancia (≤ 0.5°F)' : '⚠ EXCEDE tolerancia (> 0.5°F / 0.25°C)'}
          </div>
        </div>
        <div style="padding:12px;background:var(--paper);border-radius:8px;font-size:12px">
          <div style="font-weight:600;margin-bottom:8px">Tolerancias API MPMS 7.1 §8.2.1</div>
          <div>• Máximo: <strong>0.5°F</strong> ó <strong>0.25°C</strong></div>
          <div style="margin-top:6px;color:var(--muted)">Si excede: probar equipo de respaldo. Si diferencias son aceptables, usar equipo respaldo. Si no, notificar supervisor inmediatamente.</div>
        </div>
      </div>
    </div>` : ''}

    <div class="card">
      <label class="field-label">Observaciones generales</label>
      <textarea class="field-input" style="height:70px" placeholder="Observaciones…"
        data-action="save-field" data-ctx="${ctx}" data-field="generalRemarks">${d.generalRemarks||''}</textarea>
    </div>

    <div class="card">
      <div class="card-title">Firmantes</div>
      <div class="form-row form-row-2">
        <div class="field"><label class="field-label">Inspector / Surveyor</label>
          <input class="field-input" value="${d.sigInspector||''}" placeholder="Nombre"
            data-action="save-field" data-ctx="${ctx}" data-field="sigInspector"></div>
        <div class="field"><label class="field-label">Representante del Buque</label>
          <input class="field-input" value="${d.sigVesselRep||''}" placeholder="Nombre"
            data-action="save-field" data-ctx="${ctx}" data-field="sigVesselRep"></div>
      </div>
    </div>`;
}

// ===== MODULE: REPORTE EVOLUTIVO =====
// ===== ANÁLISIS TÉRMICO — alturas y temperaturas origen vs arribo =====
// Compara, tanque por tanque, la temperatura y la altura medida en el puerto
// de carga contra las de arribo (Talcahuano), estima la contracción esperada
// por enfriamiento (vía VCF) y evalúa la plausibilidad de la temperatura del
// cargo frente a la del mar y el ambiente. API MPMS Cap. 7 y 11.1.
function buildThermalAnalysis(op, ctx) {
  const mods = op.modules || {};
  const origen = mods['datos-origen'] || {};
  const bl = origen.bl || {};
  const originTanks = (origen.ullageOrigen && origen.ullageOrigen.tanks) || [];
  const arrKeys = (op.moduleOrder || []).filter(k => k === 'ullage-arribo' || k.startsWith('ullage-ini') || k.startsWith('ullage-fin'));
  const arrMod = arrKeys.map(k => mods[k]).find(m => m && Array.isArray(m.tanks) && m.tanks.some(t => t && (t.temp !== '' || t.measured !== ''))) || {};
  const arrTanks = arrMod.tanks || [];
  const re = mods['reporte-evolutivo'] || {};
  const sea = parseFloat(re.seaTemp);
  const amb = parseFloat(re.ambTemp);
  const loadRef = parseFloat(bl.temp);
  const norm = s => String(s || '').trim().toUpperCase();
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const f = (v, d = 2) => v == null ? '—' : (v > 0 && d === 2 ? '' : '') + v.toFixed(d);
  const oriByName = {};
  originTanks.forEach(t => { if (t && t.name) oriByName[norm(t.name)] = t; });

  const rows = arrTanks
    .filter(t => t && (norm(t.name) || t.temp !== '' || t.measured !== ''))
    .map(t => {
      const o = oriByName[norm(t.name)] || {};
      const tArr = num(t.temp);
      let tOri = num(o.temp);
      let oriFromBL = false;
      if (tOri == null && !isNaN(loadRef)) { tOri = loadRef; oriFromBL = true; }
      const dT = (tArr != null && tOri != null) ? (tArr - tOri) : null;
      const hArr = num(t.measured), hOri = num(o.measured);
      const dH = (hArr != null && hOri != null) ? (hArr - hOri) : null;
      const vArr = num(t.vcf), vOri = num(o.vcf);
      const contr = (vArr && vOri) ? (1 - vOri / vArr) * 100 : null; // % contracción observada esperada por enfriamiento
      let plaus = { txt: '—', color: 'var(--muted)', bg: 'transparent' };
      if (tArr != null && !isNaN(sea) && !isNaN(amb)) {
        if (tArr < sea - 1.5) plaus = { txt: '⚠ menor que mar', color: '#e57373', bg: 'rgba(228,106,99,.14)' };
        else if (tArr > amb + 8) plaus = { txt: '⚠ muy sobre amb.', color: '#d4a54a', bg: 'rgba(212,165,74,.16)' };
        else plaus = { txt: '✓ plausible', color: '#66bb6a', bg: 'rgba(79,191,122,.12)' };
      }
      return { name: t.name || '—', tOri, tArr, dT, oriFromBL, hOri, hArr, dH, contr, plaus };
    });

  if (!rows.length) {
    return `<div class="card">
      <div class="card-title">🌡️ Análisis Térmico — Alturas y Temperaturas (Origen vs Arribo)</div>
      <div class="info-box">Carga los tanques en <b>Datos de Origen → Ullage de Origen</b> y en <b>Ullage al Arribo</b> (altura y temperatura) para ver la comparación térmica automática.</div>
    </div>`;
  }

  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
  const tOriAvg = avg(rows.map(r => r.tOri).filter(v => v != null));
  const tArrAvg = avg(rows.map(r => r.tArr).filter(v => v != null));
  const dTAvg = (tOriAvg != null && tArrAvg != null) ? tArrAvg - tOriAvg : null;
  const contrAvg = avg(rows.map(r => r.contr).filter(v => v != null));
  const usedBL = rows.some(r => r.oriFromBL);

  const dTColor = d => d == null ? '' : (d < 0 ? 'color:#e57373' : 'color:#66bb6a');
  const sign = d => d > 0 ? '+' : '';

  const rowsHtml = rows.map(r => `
    <tr>
      <td style="font-weight:700;color:var(--amber);text-align:center">${r.name}</td>
      <td style="text-align:right">${r.tOri == null ? '—' : r.tOri.toFixed(1) + (r.oriFromBL ? '*' : '')}</td>
      <td style="text-align:right">${r.tArr == null ? '—' : r.tArr.toFixed(1)}</td>
      <td style="text-align:right;font-weight:700;${dTColor(r.dT)}">${r.dT == null ? '—' : sign(r.dT) + r.dT.toFixed(1)}</td>
      <td style="text-align:right">${r.hOri == null ? '—' : r.hOri.toFixed(3)}</td>
      <td style="text-align:right">${r.hArr == null ? '—' : r.hArr.toFixed(3)}</td>
      <td style="text-align:right;${dTColor(r.dH)}">${r.dH == null ? '—' : sign(r.dH) + r.dH.toFixed(3)}</td>
      <td style="text-align:right">${r.contr == null ? '—' : r.contr.toFixed(3) + '%'}</td>
      <td style="text-align:center;color:${r.plaus.color};background:${r.plaus.bg};font-size:11px;font-weight:600">${r.plaus.txt}</td>
    </tr>`).join('');

  return `
    <div class="card">
      <div class="card-title">🌡️ Análisis Térmico — Alturas y Temperaturas (Origen vs Arribo)</div>
      <div style="font-size:11px;color:var(--muted);margin-bottom:10px">Usa la temperatura de mar (${sea == null || isNaN(sea) ? '—' : sea + '°C'}) y ambiente (${amb == null || isNaN(amb) ? '—' : amb + '°C'}) al arribo cargadas arriba en <b>Condiciones Ambientales</b>.</div>
      <div style="overflow-x:auto">
        <table class="data-table" style="width:100%;min-width:760px;font-size:12px">
          <thead><tr>
            <th style="text-align:center">Tanque</th>
            <th style="text-align:right">T° Origen<br><span style="font-weight:400;font-size:10px">(°C)</span></th>
            <th style="text-align:right">T° Arribo<br><span style="font-weight:400;font-size:10px">(°C)</span></th>
            <th style="text-align:right">ΔT°</th>
            <th style="text-align:right">Alt. Origen<br><span style="font-weight:400;font-size:10px">(m)</span></th>
            <th style="text-align:right">Alt. Arribo<br><span style="font-weight:400;font-size:10px">(m)</span></th>
            <th style="text-align:right">Δ Altura</th>
            <th style="text-align:right">Contracción<br><span style="font-weight:400;font-size:10px">esperada (VCF)</span></th>
            <th style="text-align:center">Plausib.<br><span style="font-weight:400;font-size:10px">vs mar/amb</span></th>
          </tr></thead>
          <tbody>
            ${rowsHtml}
            <tr class="total-row" style="border-top:2px solid var(--line)">
              <td style="font-weight:700">PROMEDIO</td>
              <td style="text-align:right;font-weight:700">${tOriAvg == null ? '—' : tOriAvg.toFixed(1)}</td>
              <td style="text-align:right;font-weight:700">${tArrAvg == null ? '—' : tArrAvg.toFixed(1)}</td>
              <td style="text-align:right;font-weight:700;${dTColor(dTAvg)}">${dTAvg == null ? '—' : sign(dTAvg) + dTAvg.toFixed(1)}</td>
              <td></td><td></td><td></td>
              <td style="text-align:right;font-weight:700">${contrAvg == null ? '—' : contrAvg.toFixed(3) + '%'}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div style="font-size:11px;color:var(--muted);line-height:1.6;margin-top:10px">
        ${usedBL ? '<b>*</b> Temp. de origen tomada del B/L (no había temperatura por tanque en Ullage de Origen).<br>' : ''}
        <b>Contracción esperada (VCF):</b> caída de volumen observado que el enfriamiento ΔT° justifica por sí solo — el VCF ya la corrige, por lo que <b>no es pérdida</b>. La pérdida real es el residual del balance GSV @60°F (arriba).<br>
        <b>Plausibilidad:</b> ✓ el cargo está entre la temperatura del mar y el ambiente (enfriamiento coherente); <span style="color:#e57373">⚠ menor que mar</span> = por debajo del agua, revisar termómetro; <span style="color:#d4a54a">⚠ muy sobre amb.</span> = &gt;8°C sobre ambiente sin calefacción declarada → posible calefacción no reportada o error de medición (Cap. 7).
      </div>
    </div>`;
}

// Versión estática (para PDF) del análisis térmico — mismas reglas que el panel.
function thermalPdfSection(op) {
  const mods = op.modules || {};
  const origen = mods['datos-origen'] || {};
  const bl = origen.bl || {};
  const originTanks = (origen.ullageOrigen && origen.ullageOrigen.tanks) || [];
  const arrKeys = (op.moduleOrder || []).filter(k => k === 'ullage-arribo' || k.startsWith('ullage-ini') || k.startsWith('ullage-fin'));
  const arrMod = arrKeys.map(k => mods[k]).find(m => m && Array.isArray(m.tanks) && m.tanks.some(t => t && (t.temp !== '' || t.measured !== ''))) || {};
  const arrTanks = arrMod.tanks || [];
  const re = mods['reporte-evolutivo'] || {};
  const sea = parseFloat(re.seaTemp), amb = parseFloat(re.ambTemp), loadRef = parseFloat(bl.temp);
  const norm = s => String(s || '').trim().toUpperCase();
  const num = v => { const n = parseFloat(v); return isNaN(n) ? null : n; };
  const oriByName = {};
  originTanks.forEach(t => { if (t && t.name) oriByName[norm(t.name)] = t; });
  const rows = arrTanks.filter(t => t && (norm(t.name) || t.temp !== '' || t.measured !== '')).map(t => {
    const o = oriByName[norm(t.name)] || {};
    const tArr = num(t.temp); let tOri = num(o.temp), oriBL = false;
    if (tOri == null && !isNaN(loadRef)) { tOri = loadRef; oriBL = true; }
    const dT = (tArr != null && tOri != null) ? tArr - tOri : null;
    const hOri = num(o.measured), hArr = num(t.measured);
    const dH = (hArr != null && hOri != null) ? hArr - hOri : null;
    const vArr = num(t.vcf), vOri = num(o.vcf);
    const contr = (vArr && vOri) ? (1 - vOri / vArr) * 100 : null;
    let pl = '—';
    if (tArr != null && !isNaN(sea) && !isNaN(amb)) pl = tArr < sea - 1.5 ? '⚠ < mar' : (tArr > amb + 8 ? '⚠ >> amb' : '✓ plausible');
    return { name: t.name || '—', tOri, tArr, dT, oriBL, hOri, hArr, dH, contr, pl };
  });
  if (!rows.length) return '';
  const s = d => d > 0 ? '+' : '';
  const body = rows.map(r => `<tr${r.pl.startsWith('⚠') ? ' class="warning"' : ''}>
    <td>${r.name}</td><td>${r.tOri == null ? '—' : r.tOri.toFixed(1) + (r.oriBL ? '*' : '')}</td>
    <td>${r.tArr == null ? '—' : r.tArr.toFixed(1)}</td><td>${r.dT == null ? '—' : s(r.dT) + r.dT.toFixed(1)}</td>
    <td>${r.hOri == null ? '—' : r.hOri.toFixed(3)}</td><td>${r.hArr == null ? '—' : r.hArr.toFixed(3)}</td>
    <td>${r.dH == null ? '—' : s(r.dH) + r.dH.toFixed(3)}</td><td>${r.contr == null ? '—' : r.contr.toFixed(3) + '%'}</td>
    <td>${r.pl}</td></tr>`).join('');
  return `<div class="page-break"></div><h3>Análisis Térmico — Alturas y Temperaturas (Origen vs Arribo)</h3>
    <p style="font-size:11px">Temp. mar arribo: <b>${isNaN(sea) ? '—' : sea.toFixed(1) + '°C'}</b> · Temp. ambiente arribo: <b>${isNaN(amb) ? '—' : amb.toFixed(1) + '°C'}</b></p>
    <table>
      <thead><tr><th>Tanque</th><th>T° Origen</th><th>T° Arribo</th><th>ΔT°</th><th>Alt. Origen (m)</th><th>Alt. Arribo (m)</th><th>Δ Altura</th><th>Contracción esp. (VCF)</th><th>Plausib.</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
    <p style="font-size:10px;color:#555">La contracción esperada es la caída de volumen que el enfriamiento justifica (ya corregida por el VCF, no es pérdida). Plausibilidad térmica del cargo frente a mar/ambiente según API MPMS Cap. 7.</p>`;
}

function buildReporteEvolutivo(op, ctx) {
  const mods = op.modules || {};
  const re = mods['reporte-evolutivo'] || {};
  const origen = mods['datos-origen'] || {};
  const bl = origen.bl || {};
  const origenVEFStats = origen.vefOrigen?.voyages?.length ? computeVEFStats(origen.vefOrigen.voyages) : null;
  const vefO = origenVEFStats?.vef || null;
  const arriboVEFStats = mods['vef-comparativo']?.voyages?.length ? computeVEFStats(mods['vef-comparativo'].voyages) : null;
  const vefA = arriboVEFStats?.vef || null;

  // Collect arrival ullage modules
  const arriboKeys = (op.moduleOrder||[]).filter(k => k === 'ullage-arribo' || k.startsWith('ullage-ini') || k.startsWith('ullage-fin'));
  const firstArribo = arriboKeys.map(k => mods[k]).find(m => m?.totals?.gsv);
  const tot = firstArribo?.totals || {};

  // Volume comparison rows
  const fmtN = v => v ? parseFloat(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}) : '—';
  const diffRow = (label, blVal, arrVal, unit) => {
    const b = parseFloat(blVal)||null, a = parseFloat(arrVal)||null;
    const d = (b&&a) ? a-b : null;
    const p = (b&&d) ? ((d/b)*100).toFixed(3) : null;
    const color = d===null?'':d<0?'color:#c62828':'color:#2e7d32';
    return `<tr>
      <td style="font-weight:600;font-size:12px">${label}</td>
      <td style="text-align:right">${fmtN(blVal)}</td>
      <td style="text-align:right">${fmtN(arrVal)}</td>
      <td style="text-align:right;font-weight:700;${color}">${d!==null?(d>0?'+':'')+fmtN(d):'—'}</td>
      <td style="text-align:right;${color};font-size:11px">${p!==null?(parseFloat(p)>0?'+':'')+p+'%':'—'}</td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
    </tr>`;
  };

  // ── Comparativo integral: B/L Origen · Buque Origen (zarpe) · Buque Arribo (Chile) ──
  const ullO = (origen.ullageOrigen && origen.ullageOrigen.summary) || {};
  const arrSum = (firstArribo && firstArribo.summary) || {};
  const _N = v => { const x = parseFloat(v); return isNaN(x) ? null : x; };
  const _bsw = _N(bl.bsw) || 0;
  const _nsvFrom = gsv => gsv != null ? gsv * (1 - _bsw / 100) : null;
  const _divVef = (val, vef) => (val != null && vef) ? val / vef : val;   // API 17.9: tierra teórica = buque ÷ VEF
  const nf = (v, dd = 2) => v == null ? '—' : parseFloat(v).toLocaleString('en-US', { minimumFractionDigits: dd, maximumFractionDigits: dd });
  // [label, unidad, B/L, Buque Origen, Buque Arribo, aplicaVEF]
  const CMP = [
    ['GSV @60°F', 'BBL', _N(bl.gsv), _N(ullO.gsv60), _N(arrSum.gsv60), true],
    ['NSV @60°F', 'BBL', _N(bl.nsv), _nsvFrom(_N(ullO.gsv60)), _nsvFrom(_N(arrSum.gsv60)), true],
    ['Free Water', 'BBL', _N(bl.fw), _N(ullO.lessFW), _N(arrSum.lessFW), false],
    ['API @60°F', '°API', _N(bl.api), _N(ullO.api), _N(arrSum.api), false],
    ['BS&W', '%', _N(bl.bsw), (_bsw || null), (_bsw || null), false],
    ['Metric Tons (Air)', 'MT', _N(bl.metricTons), _N(ullO.mt), _N(arrSum.mt), true],
    ['US Gallons @60°F', 'gal', _N(bl.usGal_g), _N(ullO.usGal60), _N(arrSum.usGal60), true],
  ];
  const cmpRows = CMP.map(([lbl, unit, blv, ov, av, aVef]) => {
    const ovv = aVef ? _divVef(ov, vefO) : ov;
    const avv = aVef ? _divVef(av, vefA) : av;
    return `<tr>
      <td style="font-weight:600;font-size:12px">${lbl}</td>
      <td style="text-align:right">${nf(blv)}</td>
      <td style="text-align:right">${nf(ov)}</td>
      <td style="text-align:right;color:var(--sea)">${aVef ? nf(ovv) : '—'}</td>
      <td style="text-align:right">${nf(av)}</td>
      <td style="text-align:right;color:var(--sea)">${aVef ? nf(avv) : '—'}</td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
    </tr>`;
  }).join('');
  const mermaRows = CMP.filter(r => r[5]).map(([lbl, unit, blv, ov, av]) => {
    const dSin = (blv != null && av != null) ? av - blv : null;
    const pSin = (blv && dSin != null) ? (dSin / blv * 100) : null;
    const avv = _divVef(av, vefA);
    const dCon = (blv != null && avv != null) ? avv - blv : null;
    const pCon = (blv && dCon != null) ? (dCon / blv * 100) : null;
    const col = v => v == null ? '' : v < 0 ? 'color:#c62828' : 'color:#2e7d32';
    return `<tr>
      <td style="font-weight:600;font-size:12px">${lbl}</td>
      <td style="text-align:right;${col(dSin)}">${dSin != null ? (dSin > 0 ? '+' : '') + nf(dSin) : '—'}</td>
      <td style="text-align:right;${col(dSin)};font-size:11px">${pSin != null ? (pSin > 0 ? '+' : '') + pSin.toFixed(3) + '%' : '—'}</td>
      <td style="text-align:right;${col(dCon)}">${dCon != null ? (dCon > 0 ? '+' : '') + nf(dCon) : '—'}</td>
      <td style="text-align:right;${col(dCon)};font-size:11px">${pCon != null ? (pCon > 0 ? '+' : '') + pCon.toFixed(3) + '%' : '—'}</td>
      <td style="color:var(--muted);font-size:11px">${unit}</td>
    </tr>`;
  }).join('');

  // Collect all IA analyses flagged for inclusion in the report
  const analyses = (op.moduleOrder||[]).map(k => {
    const m = mods[k];
    if (!m) return null;
    const mmeta = MODULE_META[k] || {};
    // Key Meeting acta always included (has its own include logic)
    if (k === 'key-meeting' && m.acta) return { key: k, label: '🤝 Key Meeting — Acta Formal', date: m.date, content: m.acta };
    // Module IA — only if flagged for report (default: included)
    if (m.iaAnalysis && m.iaIncludeInReport !== false)
      return { key: k, label: `${mmeta.icon||''}${mmeta.label||k} — Análisis IA`, date: m.iaDate, content: m.iaAnalysis };
    return null;
  }).filter(Boolean);

  // Build text for email/PDF
  const now = new Date().toLocaleDateString('es-CL');
  const vesselName = op.vessel?.name || '';
  const opCode = op.code || '';
  const product = op.product?.crudeName || op.product?.type || '';

  const opId = op.id;

  return `
    <div class="module-title">📊 Reporte Evolutivo</div>
    <div class="module-subtitle">${opCode} · ${vesselName} · ${product} · Generado: ${now}</div>

    <div class="card">
      <div class="card-title">Comparativo de Cantidades — B/L Origen · Buque Origen (zarpe) · Buque Arribo (Chile)</div>
      ${(bl.gsv || ullO.gsv60 || arrSum.gsv60) ? `
      <div style="overflow-x:auto">
        <table class="data-table" style="width:100%;min-width:760px;font-size:12px">
          <thead><tr>
            <th>Parámetro</th>
            <th style="text-align:right">B/L Origen</th>
            <th style="text-align:right">Buque Origen</th>
            <th style="text-align:right;color:var(--sea)">Origen ÷VEF</th>
            <th style="text-align:right">Buque Arribo</th>
            <th style="text-align:right;color:var(--sea)">Arribo ÷VEF</th>
            <th>Unidad</th>
          </tr></thead>
          <tbody>${cmpRows}</tbody>
        </table>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:6px">VEF Origen = ${vefO ? vefO.toFixed(5) : '—'} · VEF Arribo = ${vefA ? vefA.toFixed(5) : '—'} · "÷VEF" = figura de tierra teórica (API 17.9). El VEF NO aplica al Free Water, API ni BS&W.</div>
      <div style="font-size:12px;font-weight:700;color:var(--ink);margin:16px 0 8px">Merma vs B/L Origen — con VEF y sin VEF</div>
      <div style="overflow-x:auto">
        <table class="data-table" style="width:100%;min-width:620px;font-size:12px">
          <thead><tr>
            <th>Parámetro</th>
            <th style="text-align:right">Δ sin VEF</th>
            <th style="text-align:right">%</th>
            <th style="text-align:right">Δ con VEF</th>
            <th style="text-align:right">%</th>
            <th>Unidad</th>
          </tr></thead>
          <tbody>${mermaRows}</tbody>
        </table>
      </div>` : `<div class="info-box">Completá el B/L en Datos de Origen y el Ullage al Arribo para ver el comparativo.</div>`}
    </div>

    ${(vefO || vefA) ? `
    <div class="card">
      <div class="card-title">VEF Comparativo</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px">
        <div style="text-align:center;padding:12px;border-radius:8px;background:var(--paper)">
          <div style="font-size:11px;color:var(--muted)">VEF Origen</div>
          <div style="font-size:22px;font-weight:700">${vefO?.toFixed(4)||'—'}</div>
        </div>
        <div style="text-align:center;padding:12px;border-radius:8px;background:var(--paper)">
          <div style="font-size:11px;color:var(--muted)">VEF Arribo</div>
          <div style="font-size:22px;font-weight:700">${vefA?.toFixed(4)||'—'}</div>
        </div>
        <div style="text-align:center;padding:12px;border-radius:8px;background:${(vefO&&vefA&&vefA-vefO<0)?'rgba(228,106,99,.12)':'rgba(79,191,122,.1)'}">
          <div style="font-size:11px;color:var(--muted)">Δ VEF</div>
          <div style="font-size:22px;font-weight:700;color:${(vefO&&vefA)?(vefA-vefO<0?'#c62828':'#2e7d32'):'var(--ink)'}">
            ${(vefO&&vefA)?((vefA-vefO>0?'+':'')+(vefA-vefO).toFixed(5)):'—'}
          </div>
        </div>
      </div>
    </div>` : ''}

    <div class="card">
      <div class="card-title">🌡️ Condiciones Ambientales — Carga · Arribo · Medición</div>
      <div style="overflow-x:auto">
        <table class="data-table" style="width:100%;min-width:520px">
          <thead><tr><th>Momento / Lugar</th><th style="text-align:center">Temp. Mar (°C)</th><th style="text-align:center">Temp. Ambiente (°C)</th></tr></thead>
          <tbody>
            <tr><td style="font-weight:600">Puerto de carga</td>
              <td><input class="tbl-input" type="number" step="0.1" value="${re.loadSeaTemp||''}" data-action="save-field" data-ctx="${ctx}" data-field="loadSeaTemp" placeholder="—"></td>
              <td><input class="tbl-input" type="number" step="0.1" value="${re.loadAmbTemp||''}" data-action="save-field" data-ctx="${ctx}" data-field="loadAmbTemp" placeholder="—"></td></tr>
            <tr><td style="font-weight:600">Arribo a Chile</td>
              <td><input class="tbl-input" type="number" step="0.1" value="${re.seaTemp||''}" data-action="save-field" data-ctx="${ctx}" data-field="seaTemp" placeholder="—"></td>
              <td><input class="tbl-input" type="number" step="0.1" value="${re.ambTemp||''}" data-action="save-field" data-ctx="${ctx}" data-field="ambTemp" placeholder="—"></td></tr>
            <tr><td style="font-weight:600">Al momento de la medición</td>
              <td><input class="tbl-input" type="number" step="0.1" value="${re.measSeaTemp||''}" data-action="save-field" data-ctx="${ctx}" data-field="measSeaTemp" placeholder="—"></td>
              <td><input class="tbl-input" type="number" step="0.1" value="${re.measAmbTemp||''}" data-action="save-field" data-ctx="${ctx}" data-field="measAmbTemp" placeholder="—"></td></tr>
          </tbody>
        </table>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:6px">Cargá las temperaturas para que el Análisis Térmico y el Análisis Integral IA comparen carga vs arribo vs medición y estimen la afectación volumétrica.</div>
    </div>

    ${buildThermalAnalysis(op, ctx)}

    <div class="card" style="background:linear-gradient(135deg,var(--paper),var(--line2))">
      <div class="card-title">🧠 Análisis Integral de la Operación (IA)</div>
      <div class="info-box" style="margin-bottom:12px">El Consultor IA analiza <b>toda la operación</b> con la base de conocimiento normativa: B/L ↔ ullage origen ↔ ullage arribo (con y sin VEF), cumplimiento <b>API MPMS 17.9</b> del VEF, temperaturas de <b>carga · arribo · medición</b> y su afectación volumétrica, comparativa de <b>termómetros</b>, alturas origen/destino y errores sistemáticos según norma.</div>
      ${re.integralIA ? `
        <div style="background:var(--white);border:1px solid var(--line);border-radius:8px;padding:16px;font-size:13px;white-space:pre-wrap;line-height:1.7;margin-bottom:12px;max-height:520px;overflow-y:auto">${re.integralIA}</div>
        ${re.integralIADate ? `<div style="font-size:11px;color:var(--muted);margin-bottom:8px">Generado: ${new Date(re.integralIADate).toLocaleString('es-CL')}</div>` : ''}
        <button class="btn btn-secondary" style="width:100%" data-action="re-integral-ia" data-ctx="${ctx}">🔄 Regenerar análisis integral</button>
      ` : `<button class="btn btn-primary" style="width:100%" data-action="re-integral-ia" data-ctx="${ctx}">🔍 Generar análisis integral</button>`}
    </div>

    ${analyses.length ? `
    <div class="card">
      <div class="card-title">Análisis IA — Registro Cronológico</div>
      ${analyses.map(a => `
        <div style="border-left:3px solid var(--accent);padding:12px 16px;margin-bottom:16px;background:var(--paper);border-radius:0 8px 8px 0">
          <div style="font-size:12px;font-weight:700;color:var(--accent);margin-bottom:4px">${a.label}</div>
          ${a.date ? `<div style="font-size:11px;color:var(--muted);margin-bottom:8px">${new Date(a.date).toLocaleString('es-CL')}</div>` : ''}
          <div style="font-size:13px;white-space:pre-wrap;line-height:1.65;max-height:300px;overflow-y:auto">${a.content}</div>
        </div>`).join('')}
    </div>` : `
    <div class="card">
      <div class="card-title">Análisis IA — Registro Cronológico</div>
      <div class="info-box">Los análisis del Consultor IA aparecerán aquí a medida que se completen los módulos (Key Meeting, Ullage Arribo, etc.).</div>
    </div>`}

    <div class="card">
      <div class="card-title">Conclusión Final del Inspector</div>
      <textarea class="field-input" style="height:150px" placeholder="Análisis final, explicación de desvíos, causas identificadas, recomendaciones al cliente…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${re.notes||''}</textarea>
    </div>

    <div class="card" style="background:var(--line2)">
      <div class="card-title">Exportar Reporte</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        <button class="btn btn-primary" style="flex:1;min-width:160px" data-action="print-full-report" data-opid="${opId}">
          📄 Descargar PDF Completo
        </button>
        <button class="btn btn-secondary" style="flex:1;min-width:160px" data-action="re-send-email" data-ctx="${ctx}" data-opid="${opId}">
          ✉️ Enviar por Correo
        </button>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">El PDF incluye balance de cantidades, todos los análisis IA y la conclusión final. El correo abre tu cliente de email con el reporte completo.</div>
    </div>`;
}

// ===== PDF MODULE SELECTOR =====
function showPDFSelector(opId) {
  const op = getOp(opId);
  if (!op) return;
  const mods = op.modules || {};
  const order = op.moduleOrder || Object.keys(mods);

  // Labels for all known modules
  const modLabels = {
    'resumen-ejec': '0. Resumen Ejecutivo',
    'datos-origen': '1. Datos de Origen — Bill of Lading',
    'key-meeting': '2. Key Meeting',
    'ullage-arribo': '3. Ullage al Arribo',
    'vef-comparativo': '4. VEF al Arribo',
    'discharge-record': '5. Discharge Record',
    'time-log': '6. Time Log / SOF',
    'termometros': '7. Verificación de Termómetros',
    'checklist': '8. Checklist de Inspección',
    'checklist-inspeccion': '8. Checklist de Inspección',
    'checklist-madre': '8. Checklist de Inspección',
    'checklist-buque': '8. Checklist de Inspección',
    'checklist-terminal': '8. Checklist de Inspección',
    'var-175': '9. Análisis de Viaje (VAR)',
    'vsrr-175': '10. Reconciliación (VSRR)',
    'hechos-campo': '11. Hechos de Campo',
    'reglas': '12. Validación Normativa',
    'incertidumbre': '13. Análisis de Incertidumbre',
    'auditoria-doc': '14. Auditoría Documental',
    'draft-survey': '15. Draft Survey',
    'muestreo': '16. Muestreo',
    'lop-noad': '17. Cartas de Protesta / NOAD',
    'reporte-evolutivo': '18. Reporte Evolutivo — Conclusión',
  };

  // Modules the user can toggle — reporte-evolutivo is always included and fixed
  const toggleable = order.filter(k => k !== 'reporte-evolutivo' && (modLabels[k] || MODULE_META[k]));

  const rows = toggleable.map(k => {
    const label = modLabels[k] || (MODULE_META[k]?.icon||'') + ' ' + (MODULE_META[k]?.label||k);
    return `<label style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #eee;cursor:pointer">
      <input type="checkbox" value="${k}" checked style="width:16px;height:16px;accent-color:var(--ink)">
      <span style="font-size:13px">${label}</span>
    </label>`;
  }).join('');

  const overlay = document.createElement('div');
  overlay.id = 'pdf-selector-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9999;display:flex;align-items:center;justify-content:center';
  overlay.innerHTML = `
    <div style="background:var(--white);border-radius:12px;padding:28px 32px;max-width:480px;width:90%;box-shadow:0 20px 60px rgba(0,0,0,.3)">
      <div style="font-size:18px;font-weight:800;color:var(--ink);margin-bottom:4px">📄 Configurar PDF</div>
      <div style="font-size:12px;color:#888;margin-bottom:16px">Selecciona los módulos a incluir. El Reporte Evolutivo siempre se agrega al final.</div>
      <div style="margin-bottom:12px">${rows}</div>
      <div style="display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--panel2);border-radius:8px;margin-bottom:20px">
        <span style="font-size:16px">📊</span>
        <span style="font-size:13px;font-weight:600;color:var(--ink)">Reporte Evolutivo — siempre incluido al final</span>
        <span style="margin-left:auto;font-size:18px;color:var(--ink)">✓</span>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button class="btn btn-ghost" data-action="pdf-cancel" style="padding:8px 20px">Cancelar</button>
        <button class="btn btn-primary" data-action="pdf-confirm-modules" data-opid="${opId}" style="padding:8px 24px">
          📄 Generar PDF
        </button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
}

// ===== PDF FULL REPORT =====
function printFullReport(opId, selectedMods) {
  const op = getOp(opId);
  if (!op) return;
  const mods = op.modules || {};
  const incl = selectedMods ? new Set(selectedMods) : null; // null = include all
  const has = (k) => !incl || incl.has(k);
  const now = new Date().toLocaleDateString('es-CL', {day:'2-digit',month:'long',year:'numeric'});
  const fmtN = (v,d=2) => v ? parseFloat(v).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}) : '—';
  const fmtD = v => v ? new Date(v+'T12:00:00').toLocaleDateString('es-CL') : '—';
  const sec = (title, content) => `<div class="section"><h2>${title}</h2>${content}</div>`;
  const tbl = (headers, rows) => `<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
  const kv = (label, val) => `<tr><td class="label">${label}</td><td>${val||'—'}</td></tr>`;
  const iaBlock = (text) => text ? `<h3>Análisis — Consultor IA</h3><div class="ia-block">${text.replace(/\n/g,'<br>')}</div>` : '';

  // ── COVER ──────────────────────────────────────────────────────────────
  const cover = `
    <div class="cover">
      <div class="cover-logo">ACI <span>Loss Control</span></div>
      <div class="cover-title">REPORTE OPERACIONAL</div>
      <div class="cover-code">${op.code||''}</div>
      <table class="cover-tbl">
        <tr><td>Buque</td><td><strong>${op.vessel?.name||'—'}</strong></td></tr>
        <tr><td>IMO</td><td>${op.vessel?.imo||'—'}</td></tr>
        <tr><td>Viaje</td><td>${op.vessel?.voyage||'—'}</td></tr>
        <tr><td>Producto</td><td>${op.product?.crudeName||op.product?.type||'—'}</td></tr>
        <tr><td>Puerto</td><td>${op.port||'—'}</td></tr>
        <tr><td>Cliente</td><td>${op.client||'—'}</td></tr>
        <tr><td>Tipo de Operación</td><td>${OP_TYPES[op.type]?.label||op.type||'—'}</td></tr>
        <tr><td>Fecha del Reporte</td><td>${now}</td></tr>
      </table>
      <div class="cover-footer">Documento confidencial — Uso exclusivo del cliente · ACI Loss Control SpA</div>
    </div>
    <div class="page-break"></div>`;

  // ── DATOS DE ORIGEN ────────────────────────────────────────────────────
  const origen = mods['datos-origen'] || {};
  const bl = origen.bl || {};
  const vefOStats = origen.vefOrigen?.voyages?.length ? computeVEFStats(origen.vefOrigen.voyages) : null;
  const ullO = origen.ullageOrigen || {};

  const origenSec = sec('1. Datos de Origen — Bill of Lading', `
    <table class="kv">
      ${kv('N° Bill of Lading', (origen.bl&&origen.bl.blNumber)||origen.blNumber)}
      ${kv('Fecha BL', fmtD((origen.bl&&origen.bl.blDate)||origen.blDate))}
      ${kv('Puerto de Carga', (origen.bl&&origen.bl.loadPort)||origen.loadPort)}
      ${kv('Terminal', (origen.bl&&origen.bl.loadTerminal)||origen.loadTerminal)}
      ${kv('Berth / Muelle', origen.loadBerth)}
    </table>
    <h3>Cantidades BL</h3>
    <table>
      <thead><tr><th>Parámetro</th><th>Valor</th><th>Unidad</th></tr></thead>
      <tbody>
        <tr><td>GSV @60°F</td><td>${fmtN(bl.gsv)}</td><td>BBL</td></tr>
        <tr><td>TCV (GSV+FW)</td><td>${fmtN(bl.tcv)}</td><td>BBL</td></tr>
        <tr><td>Free Water</td><td>${fmtN(bl.fw)}</td><td>BBL</td></tr>
        <tr><td>API Gravity @60°F</td><td>${fmtN(bl.api,1)}</td><td>°API</td></tr>
        <tr><td>BS&W</td><td>${fmtN(bl.bsw,3)}</td><td>%</td></tr>
        <tr><td>Densidad @15°C</td><td>${fmtN(bl.densityAt15,1)}</td><td>kg/m³</td></tr>
        <tr><td>GSV m³ @15°C</td><td>${fmtN(bl.m3At15)}</td><td>m³</td></tr>
        <tr><td>Toneladas Largas</td><td>${fmtN(bl.longTons)}</td><td>LT</td></tr>
        <tr><td>Toneladas Métricas</td><td>${fmtN(bl.metricTons)}</td><td>MT</td></tr>
      </tbody>
    </table>
    ${vefOStats ? `<h3>VEF de Origen — Resultado</h3>
    <table class="kv">
      ${kv('VEF Calculado', '<strong>'+vefOStats.vef.toFixed(4)+'</strong>')}
      ${kv('Viajes Calificantes', vefOStats.qualCount + (vefOStats.qualCount<5?' (< 5 mínimos requeridos)':''))}
      ${kv('Ratio Medio V/S', vefOStats.meanRatio?.toFixed(5)||'—')}
      ${kv('Banda ±0.30%', vefOStats.lo?.toFixed(5)+' – '+vefOStats.hi?.toFixed(5))}
    </table>
    <h3>Historial de Viajes VEF Origen</h3>
    ${tbl(['#','Viaje','Producto','Puerto/Terminal','Fecha','TCV Nave','TCV Shore','Ratio','Rechaz.'],
      (origen.vefOrigen?.voyages||[]).map((v,i)=>{
        const r = vefOStats.rows[i];
        return `<tr${r.isRejected?' class="rejected"':r.qualifying?' class="qualifying"':''}>
          <td>${i+1}</td><td>${v.voyageNum}</td><td>${v.product}</td><td>${v.terminal}</td>
          <td>${fmtD(v.date)}</td><td>${fmtN(v.vesselTCV,0)}</td><td>${fmtN(v.shoreTCV,0)}</td>
          <td>${r.ratio?r.ratio.toFixed(5):'—'}</td>
          <td>${r.isRejected?'SÍ*':'No'}</td>
        </tr>`;
      }).join('')
    )}
    <p style="font-size:9px;color:var(--muted)">* Rechazado automáticamente (BUQUE_CON_VEF / Gross Error / Dique / Modif. Tabla)</p>` : ''}
    ${(ullO.tanks||[]).some(t=>t.measured) ? `<h3>Ullage de Origen — por Tanque</h3>
    ${tbl(['Tanque','Alt.Ref.(m)','Alt.Med.(m)','API @60°F','Temp(°C)','VCF','GSV(BBL)','TCV(BBL)'],
      ullO.tanks.filter(t=>t.measured).map(t=>`<tr>
        <td>${t.name}</td><td>${t.refHeight||'—'}</td><td>${t.measured}</td>
        <td>${t.api||'—'}</td><td>${t.temp||'—'}</td><td>${t.vcf||'—'}</td>
        <td>${fmtN(t.gsv)}</td><td>${fmtN(t.tcv)}</td>
      </tr>`).join('')
    )}
    <p class="note">${ullO.notes||''}</p>` : ''}
    ${origen.notes ? `<p class="note">${origen.notes}</p>` : ''}
  `);

  // ── KEY MEETING ─────────────────────────────────────────────────────────
  const km = mods['key-meeting'] || {};
  const kmAnswers = km.answers || {};
  const kmSec = sec('2. Key Meeting', `
    <table class="kv">
      ${kv('Fecha', fmtD(km.date))}
      ${kv('Hora', km.time||'—')}
      ${kv('Lugar', km.location||'—')}
      ${kv('Asistentes', (km.attendees||[]).join(' · ')||'—')}
    </table>
    ${Object.keys(kmAnswers).length ? `
    <h3>Cuestionario API MPMS 17.1 — Respuestas</h3>
    ${(typeof KM_BLOCKS !== 'undefined' ? KM_BLOCKS : []).map(block=>{
      const kmDis = km.kmDisabled || {};
      const activeQs = block.questions.filter(q => !kmDis[q.id]);
      if (!activeQs.length) return '';
      return `
      <h4>Bloque ${block.id}: ${block.title}</h4>
      <table>
        <thead><tr><th style="width:30px">#</th><th>Pregunta</th><th>Respuesta</th></tr></thead>
        <tbody>${activeQs.map(q=>`<tr>
          <td>${q.id.replace('q','')}</td>
          <td>${q.text}</td>
          <td>${kmAnswers[q.id]||'—'}</td>
        </tr>`).join('')}</tbody>
      </table>`;
    }).join('')}` : '<p class="note">Cuestionario no completado.</p>'}
    ${km.acta ? `<h3>Acta Formal — Consultor IA</h3><div class="ia-block">${km.acta.replace(/\n/g,'<br>')}</div>` : ''}
    ${km.notes ? `<p class="note">${km.notes}</p>` : ''}
  `);

  // ── ULLAGE ARRIBO ────────────────────────────────────────────────────────
  const arribo = mods['ullage-arribo'] || {};
  const tot = arribo.totals || {};
  const gsv_bl = parseFloat(bl.gsv)||0;
  const gsv_arr = parseFloat(tot.gsv)||0;
  const dGSV = gsv_bl && gsv_arr ? gsv_arr - gsv_bl : null;
  const pGSV = gsv_bl && dGSV !== null ? (dGSV/gsv_bl*100).toFixed(3) : null;

  const arriboSec = sec('3. Ullage al Arribo', `
    <table class="kv">
      ${kv('Fecha', fmtD(arribo.date))}
      ${kv('Hora', arribo.time||'—')}
      ${kv('Trim', arribo.trim ? arribo.trim+' m' : '—')}
      ${kv('Lista', arribo.list !== undefined ? arribo.list+'°' : '—')}
    </table>
    ${(arribo.tanks||[]).some(t=>t.measured) ? `
    <h3>Medición por Tanque</h3>
    ${tbl(['Tanque','Alt.Ref.(m)','Alt.Med.(m)','API @60°F','Temp(°C)','VCF'],
      (arribo.tanks||[]).filter(t=>t.measured).map(t=>`<tr>
        <td>${t.name}</td><td>${t.refHeight||'—'}</td><td>${t.measured}</td>
        <td>${t.api||'—'}</td><td>${t.temp||'—'}</td><td>${t.vcf||'—'}</td>
      </tr>`).join('')
    )}` : ''}
    <h3>Totales Calculados</h3>
    <table>
      <thead><tr><th>Parámetro</th><th>Origen (BL)</th><th>Arribo</th><th>Δ</th><th>%</th><th>Unidad</th></tr></thead>
      <tbody>
        ${[['GSV @60°F','gsv','BBL',3],['TCV','tcv','BBL',3],['Free Water','fw','BBL',3],
           ['API @60°F','api','°API',1],['BS&W','bsw','%',3],
           ['GSV m³ @15°C','m3At15','m³',3],['Ton. Métricas','metricTons','MT',3]
        ].map(([lbl,fld,unit,dec])=>{
          const bv=parseFloat(bl[fld])||null, av=parseFloat(tot[fld])||null;
          const dv=bv&&av?av-bv:null, pv=bv&&dv?(dv/bv*100).toFixed(3):null;
          return `<tr${dv&&Math.abs(dv/bv)>0.005?' class="warning"':''}>
            <td>${lbl}</td><td>${fmtN(bl[fld],dec)}</td><td>${fmtN(tot[fld],dec)}</td>
            <td>${dv!==null?(dv>0?'+':'')+fmtN(dv,dec):'—'}</td>
            <td>${pv!==null?(parseFloat(pv)>0?'+':'')+pv+'%':'—'}</td>
            <td>${unit}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
    ${arribo.notes ? `<p class="note">${arribo.notes}</p>` : ''}
    ${arribo.iaAnalysis ? `<h3>Análisis Comparativo — Consultor IA</h3><div class="ia-block">${arribo.iaAnalysis.replace(/\n/g,'<br>')}</div>` : ''}
  `);

  // ── VEF AL ARRIBO ──────────────────────────────────────────────────────
  const vefComp = mods['vef-comparativo'] || {};
  const vefAStats = vefComp.voyages?.length ? computeVEFStats(vefComp.voyages) : null;
  const vefSec = vefAStats ? sec('4. VEF al Arribo', `
    <table class="kv">
      ${kv('VEF al Arribo', '<strong>'+vefAStats.vef.toFixed(4)+'</strong>')}
      ${kv('VEF de Origen', vefOStats ? vefOStats.vef.toFixed(4) : '—')}
      ${vefOStats && vefAStats ? kv('Δ VEF', (vefAStats.vef-vefOStats.vef>0?'+':'')+(vefAStats.vef-vefOStats.vef).toFixed(5)) : ''}
      ${kv('Viajes Calificantes', vefAStats.qualCount)}
      ${kv('Ratio Medio V/S', vefAStats.meanRatio?.toFixed(5)||'—')}
      ${kv('Banda ±0.30%', vefAStats.lo?.toFixed(5)+' – '+vefAStats.hi?.toFixed(5))}
    </table>
    <h3>Historial de Viajes VEF al Arribo</h3>
    ${tbl(['#','Viaje','Producto','Puerto/Terminal','Fecha','TCV Nave','TCV Shore','Ratio','Qual.','Rechaz.'],
      (vefComp.voyages||[]).map((v,i)=>{
        const r=vefAStats.rows[i];
        return `<tr${r.isRejected?' class="rejected"':r.qualifying?' class="qualifying"':''}>
          <td>${i+1}</td><td>${v.voyageNum}</td><td>${v.product}</td><td>${v.terminal}</td>
          <td>${fmtD(v.date)}</td><td>${fmtN(v.vesselTCV,0)}</td><td>${fmtN(v.shoreTCV,0)}</td>
          <td>${r.ratio?r.ratio.toFixed(5):'—'}</td>
          <td>${r.qualifying?'SÍ':'No'}</td><td>${r.isRejected?'SÍ*':'No'}</td>
        </tr>`;
      }).join('')
    )}
    ${vefComp.notes?`<p class="note">${vefComp.notes}</p>`:''}
  `) : '';

  // ── DISCHARGE RECORD ──────────────────────────────────────────────────
  const dr = mods['discharge-record'] || {};
  const drSec = has('discharge-record') && dr.enabled && (dr.records||[]).length ? sec('5. Discharge Record — Registro Horario', `
    <table class="kv">
      ${kv('Fecha de inicio', fmtD(dr.startDate))}
      ${kv('Hora de inicio', dr.startTime||'—')}
    </table>
    ${tbl(['Hora','Vol. Bombeado (BBL)','Presión (psi)','Observaciones'],
      dr.records.map(r=>`<tr>
        <td>${r.time}</td>
        <td>${r.volPumped?parseFloat(r.volPumped).toLocaleString('en-US'):'—'}</td>
        <td>${r.pressure||'—'}</td>
        <td>${r.observations||''}</td>
      </tr>`).join('')
    )}
    ${dr.notes?`<p class="note">${dr.notes}</p>`:''}
    ${iaBlock(dr.iaAnalysis)}
  `) : '';

  // ── TIME LOG / SOF ────────────────────────────────────────────────────
  const tl = mods['time-log'] || {};
  const tlEvents = (tl.events || []).filter(e => e.initial !== undefined ? (e.date||e.initial||e.event) : (e.datetime||e.desc));
  const tlSec = has('time-log') && tlEvents.length ? sec('6. Time Log / Statement of Facts', `
    ${tbl(['Fecha','Hora Ini','Hora Fin','Evento','Comentarios ACI Loss Control'],
      tlEvents.map(e => {
        if (e.initial !== undefined) {
          return `<tr>
            <td>${e.date ? new Date(e.date+'T12:00:00').toLocaleDateString('es-CL') : '—'}</td>
            <td style="font-family:monospace;text-align:center;font-weight:600">${e.initial||'—'}</td>
            <td style="font-family:monospace;text-align:center;font-weight:600">${e.final||'—'}</td>
            <td>${e.event||''}</td>
            <td style="color:var(--ink);font-style:italic">${e.comment||''}</td>
          </tr>`;
        } else {
          // legacy format
          const dt = e.datetime ? new Date(e.datetime) : null;
          return `<tr>
            <td>${dt ? dt.toLocaleDateString('es-CL') : '—'}</td>
            <td style="font-family:monospace;text-align:center;font-weight:600">${dt ? String(dt.getHours()).padStart(2,'0')+String(dt.getMinutes()).padStart(2,'0') : '—'}</td>
            <td style="font-family:monospace;text-align:center">—</td>
            <td>${e.desc||''}</td>
            <td style="color:var(--ink);font-style:italic">${e.rate ? 'Caudal: '+e.rate+' m³/h' : ''}</td>
          </tr>`;
        }
      }).join('')
    )}
    ${tl.notes ? `<p class="note">${tl.notes}</p>` : ''}
    ${iaBlock(tl.iaAnalysis)}
  `) : '';

  // ── TERMÓMETROS ────────────────────────────────────────────────────────
  const term = mods['termometros'] || {};
  const tV=parseFloat(term.vessel?.tempF)||null, tS=parseFloat(term.surveyor?.tempF)||null, tA=parseFloat(term.aci?.tempF)||null;
  const termSec = term.enabled !== false ? sec('6. Verificación de Termómetros — API MPMS 7.1 §8.2.1', `
    <table>
      <thead><tr><th>Termómetro</th><th>ID / Serie</th><th>Fecha Calibración</th><th>Lectura (°F)</th><th>Lectura (°C)</th></tr></thead>
      <tbody>
        <tr><td>Buque</td><td>${term.vessel?.id||'—'}</td><td>${fmtD(term.vessel?.calibDate)}</td>
          <td>${tV?.toFixed(1)||'—'}</td><td>${tV?((tV-32)*5/9).toFixed(1):'—'}</td></tr>
        <tr><td>Surveyor</td><td>${term.surveyor?.id||'—'}</td><td>${fmtD(term.surveyor?.calibDate)}</td>
          <td>${tS?.toFixed(1)||'—'}</td><td>${tS?((tS-32)*5/9).toFixed(1):'—'}</td></tr>
        <tr><td>ACI Loss Control</td><td>${term.aci?.id||'—'}</td><td>${fmtD(term.aci?.calibDate)}</td>
          <td>${tA?.toFixed(1)||'—'}</td><td>${tA?((tA-32)*5/9).toFixed(1):'—'}</td></tr>
      </tbody>
    </table>
    ${tV&&tS?`<table class="kv">
      ${kv('Diferencia Buque vs Surveyor', Math.abs(tV-tS).toFixed(2)+'°F / '+((Math.abs(tV-tS))*5/9).toFixed(2)+'°C')}
      ${kv('Tolerancia API MPMS 7.1', '±0.5°F / ±0.25°C')}
      ${kv('Resultado', Math.abs(tV-tS)<=0.5?'✓ DENTRO DE TOLERANCIA':'✗ FUERA DE TOLERANCIA')}
    </table>`:''}
    ${term.generalRemarks?`<p class="note">${term.generalRemarks}</p>`:''}
  `) : '';

  // ── CHECKLIST ─────────────────────────────────────────────────────────
  const chkKey = (op.moduleOrder||[]).find(k=>k.startsWith('checklist'));
  const chk = chkKey ? (mods[chkKey]||{}) : {};
  const chkTemplate = CHECKLIST_VESSEL;
  const chkSections = (chk.items && chk.items.length) ? chk.items : makeChecklistData(chkTemplate);
  let totPts=0,totMax=0,cCt=0,pCt=0,nCt=0,naCt=0;
  chkSections.forEach(s=>s.items.forEach(it=>{
    if(it.val==='c'){totPts+=2;totMax+=2;cCt++;}
    else if(it.val==='p'){totPts+=1;totMax+=2;pCt++;}
    else if(it.val==='n'){totMax+=2;nCt++;}
    else if(it.val==='na'){naCt++;}
  }));
  const pct=totMax>0?Math.round(totPts/totMax*100):null;
  const verdict=pct===null?'Sin Evaluar':pct>=80?'SATISFACTORIO':pct>=60?'REGULAR':'DEFICIENTE';
  const chkSec = has('checklist-inspeccion') || has(chkKey) ? sec('7. Checklist de Inspección', `
    <table class="kv">
      ${kv('Inspector Auditado', chk.inspector||'—')}
      ${kv('Auditor Loss Control', chk.auditor||'—')}
      ${kv('Fecha', fmtD(chk.date))}
      ${kv('Resultado Global', (pct!==null?pct+'% — ':'')+'<strong>'+verdict+'</strong>')}
      ${kv('Puntuación', totPts+'/'+totMax+' pts  (C='+cCt+'  P='+pCt+'  N='+nCt+'  NA='+naCt+')')}
    </table>
    ${chkSections.map(sec2=>`
      <h4>${sec2.title||sec2.name}</h4>
      ${sec2.intro?`<p class="note">${sec2.intro}</p>`:''}
      <table>
        <thead><tr><th style="width:60%">Item</th><th>Ref.</th><th>Estado</th><th>Observación</th></tr></thead>
        <tbody>${sec2.items.map(it=>`<tr${it.val==='n'?' class="warning"':it.val==='c'?' class="ok"':''}>
          <td>${it.text}</td><td style="font-size:9px">${it.norm||''}</td>
          <td style="text-align:center;font-weight:700">${it.val==='c'?'C':it.val==='p'?'P':it.val==='n'?'N':it.val==='na'?'NA':'—'}</td>
          <td style="font-size:10px">${it.comment||''}</td>
        </tr>`).join('')}</tbody>
      </table>`).join('')}
    ${iaBlock(chk.iaAnalysis)}
  `) : '';

  // ── REPORTE EVOLUTIVO / CONCLUSIÓN ─────────────────────────────────────
  const re = mods['reporte-evolutivo'] || {};
  const allAnalyses = (op.moduleOrder||[]).map(k=>{
    const m=mods[k]; if(!m) return null;
    const modMeta = MODULE_META[k] || {};
    if(k==='key-meeting'&&m.acta) return {label:'Key Meeting — Acta Formal',content:m.acta,date:m.date};
    // Only include module IA analyses flagged for the report (default true if not set)
    if(m.iaAnalysis && m.iaIncludeInReport !== false)
      return {label:(modMeta.icon||'')+(modMeta.label||k)+' — Análisis IA',content:m.iaAnalysis,date:m.iaDate};
    return null;
  }).filter(Boolean);

  const reSec = sec('8. Reporte Evolutivo — Balance y Conclusión', `
    <h3>Balance de Cantidades — Origen vs Arribo</h3>
    <table>
      <thead><tr><th>Parámetro</th><th>Origen (BL)</th><th>Arribo</th><th>Δ</th><th>%</th><th>Unidad</th></tr></thead>
      <tbody>
        ${[['GSV @60°F','gsv','BBL',3],['TCV','tcv','BBL',3],['Free Water','fw','BBL',3],
           ['API @60°F','api','°API',1],['BS&W','bsw','%',3],
           ['GSV m³ @15°C','m3At15','m³',3],['Ton. Métricas','metricTons','MT',3]
        ].map(([lbl,fld,unit,dec])=>{
          const bv=parseFloat(bl[fld])||null,av=parseFloat(tot[fld])||null;
          const dv=bv&&av?av-bv:null,pv=bv&&dv?(dv/bv*100).toFixed(3):null;
          return `<tr${dv&&Math.abs(dv/bv)>0.005?' class="warning"':''}>
            <td>${lbl}</td><td>${fmtN(bl[fld],dec)}</td><td>${fmtN(tot[fld],dec)}</td>
            <td>${dv!==null?(dv>0?'+':'')+fmtN(dv,dec):'—'}</td>
            <td>${pv!==null?(parseFloat(pv)>0?'+':'')+pv+'%':'—'}</td>
            <td>${unit}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
    ${vefOStats||vefAStats?`<table class="kv">
      ${kv('VEF Origen', vefOStats?vefOStats.vef.toFixed(4):'—')}
      ${kv('VEF Arribo', vefAStats?vefAStats.vef.toFixed(4):'—')}
      ${vefOStats&&vefAStats?kv('Δ VEF',(vefAStats.vef-vefOStats.vef>0?'+':'')+(vefAStats.vef-vefOStats.vef).toFixed(5)):''}
    </table>`:''}
    ${thermalPdfSection(op)}
    ${allAnalyses.length?`<div class="page-break"></div><h3>Análisis del Consultor IA</h3>${allAnalyses.map(a=>`
      <h4>${a.label}${a.date?' — '+fmtD(a.date):''}</h4>
      <div class="ia-block">${a.content.replace(/\n/g,'<br>')}</div>`).join('')}`:''}
    ${re.notes?`<div class="page-break"></div><h3>Conclusión Final del Inspector</h3><div class="conclusion">${re.notes.replace(/\n/g,'<br>')}</div>`:''}
    ${(() => {
      // Fotos por tanque — solo tanques con al menos una foto
      const arriboMod = mods['ullage-arribo'] || {};
      const tankMedia = arriboMod.tankMedia || {};
      const tankNames = TANK_NAMES;
      const tanksWithPhotos = Object.entries(tankMedia).filter(([idx, slots]) =>
        (slots.producto||[]).length > 0 || (slots.agua||[]).length > 0
      );
      if (!tanksWithPhotos.length) return '';
      return `<div class="page-break"></div>
        <h3>Evidencia Fotográfica por Tanque</h3>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:16px;margin-top:12px">
          ${tanksWithPhotos.map(([idx, slots]) => {
            const tName = tankNames[parseInt(idx)] || ('T'+(parseInt(idx)+1));
            const photoBlock = (photos, label, color) => photos && photos.length ? `
              <div style="margin-bottom:8px">
                <div style="font-size:10px;font-weight:700;color:${color};text-transform:uppercase;letter-spacing:.5px;margin-bottom:4px">${label}</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  ${photos.map(p => `<img src="${photoSrc(p)}" style="width:120px;height:120px;object-fit:cover;border-radius:6px;border:1px solid #ddd">`).join('')}
                </div>
              </div>` : '';
            return `
            <div style="border:1px solid #ddd;border-radius:8px;padding:12px;break-inside:avoid">
              <div style="font-size:13px;font-weight:700;color:var(--ink);margin-bottom:8px;border-bottom:1px solid #eee;padding-bottom:4px">Tanque ${tName}</div>
              ${photoBlock(slots.producto,'🛢 Medición Producto','#2563eb')}
              ${photoBlock(slots.agua,'💧 Medición Agua','#0891b2')}
            </div>`;
          }).join('')}
        </div>`;
    })()}
    <div class="signatures">
      <div class="sig-box"><div class="sig-line"></div><div>Inspector ACI Loss Control</div></div>
      <div class="sig-box"><div class="sig-line"></div><div>Representante del Buque</div></div>
      <div class="sig-box"><div class="sig-line"></div><div>Representante del Cliente</div></div>
    </div>
  `);

  // ── CSS + ASSEMBLE ──────────────────────────────────────────────────────
  const css = `
    *{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Arial,sans-serif;font-size:11px;color:var(--ink);background:var(--white);line-height:1.4}
    .cover{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px;border:3px solid #1a2f5a;margin:20px}
    .cover-logo{font-size:36px;font-weight:900;color:var(--ink);letter-spacing:2px;margin-bottom:8px}
    .cover-logo span{color:#c8a415}
    .cover-title{font-size:18px;font-weight:700;color:var(--muted);margin:20px 0 4px;text-transform:uppercase;letter-spacing:3px}
    .cover-code{font-size:32px;font-weight:900;color:var(--ink);margin:8px 0 32px}
    .cover-tbl{margin:0 auto;border-collapse:collapse;min-width:400px}
    .cover-tbl td{padding:6px 16px;border-bottom:1px solid #ddd;text-align:left}
    .cover-tbl td:first-child{font-weight:700;color:var(--muted);width:160px}
    .cover-footer{margin-top:40px;font-size:9px;color:#888;border-top:1px solid #ddd;padding-top:12px}
    .page-break{page-break-after:always;height:0}
    .section{padding:16px 24px;border-bottom:2px solid #e8e8e8;margin-bottom:8px}
    h2{font-size:14px;font-weight:700;color:var(--ink);border-bottom:2px solid #1a2f5a;padding-bottom:4px;margin-bottom:12px;text-transform:uppercase;letter-spacing:.5px}
    h3{font-size:12px;font-weight:700;color:var(--muted);margin:14px 0 6px;border-left:3px solid #c8a415;padding-left:8px}
    h4{font-size:11px;font-weight:700;color:var(--muted);margin:10px 0 4px}
    table{width:100%;border-collapse:collapse;margin-bottom:10px;font-size:10px}
    th{background:#1a2f5a;color:#fff;padding:5px 8px;text-align:left;font-weight:600;font-size:9px}
    td{padding:4px 8px;border-bottom:1px solid #eee;vertical-align:top}
    tr:nth-child(even) td{background:var(--panel2)}
    tr.rejected td{color:#999;text-decoration:line-through}
    tr.qualifying td{background:rgba(79,191,122,.1)}
    tr.warning td{background:rgba(212,165,74,.1)}
    tr.ok td{background:rgba(79,191,122,.1)}
    table.kv td{border:none;padding:3px 8px}
    table.kv td.label{font-weight:700;color:var(--muted);width:200px}
    .ia-block{background:var(--panel2);border-left:3px solid #1a2f5a;padding:10px 14px;font-size:10px;line-height:1.6;white-space:pre-wrap;margin-bottom:10px}
    .conclusion{background:rgba(212,165,74,.1);border:1px solid #c8a415;padding:12px 16px;font-size:11px;line-height:1.7;border-radius:4px}
    .note{font-size:9px;color:var(--muted);font-style:italic;margin:4px 0 8px;padding:4px 8px;background:var(--panel2);border-radius:2px}
    .signatures{display:flex;gap:40px;margin-top:40px;padding-top:20px;border-top:1px solid #ddd}
    .sig-box{flex:1;text-align:center;font-size:10px;color:var(--muted)}
    .sig-line{border-top:1px solid #333;margin:0 20px 6px}
    @page{size:letter;margin:14mm 12mm}
    @media print{
      body{font-size:10px}
      .cover{min-height:auto;height:calc(100vh - 60px);margin:0}
      .page-break{page-break-after:always}
      .section{page-break-inside:avoid}
      table{page-break-inside:auto}
      tr{page-break-inside:avoid}
    }
  `;

  const varSec = (() => {
    const vd = mods['var-175']; if (!vd) return '';
    const r = computeVAR(op, vd);
    const n = v => v==null ? '—' : Math.round(v).toLocaleString('en-US');
    const p = v => v==null ? '—' : (v>=0?'+':'')+v.toFixed(3)+'%';
    const row = (l,val,pct,ref) => `<tr><td>${l}</td><td style="text-align:right">${n(val)}</td><td style="text-align:right">${pct!==undefined?p(pct):''}</td><td>${ref||''}</td></tr>`;
    const na = reason => `<tr><td colspan="4" style="color:#999">Pendiente — ${reason||'datos insuficientes'}</td></tr>`;
    const th = `<thead><tr><th>Concepto</th><th style="text-align:right">${r.unit}</th><th style="text-align:right">%</th><th>Ref</th></tr></thead>`;
    return sec('9. Análisis de Viaje (VAR) — API MPMS 17.5', `
      <table class="kv">
        ${kv('Completitud', r.completeness+'%')}
        ${kv('B/L GSV', n(r.bl.gsv)+' '+r.unit)}
        ${kv('VEF carga', r.vefLoad!=null?r.vefLoad.toFixed(5):'—')}
        ${kv('VEF descarga', r.vefDisch!=null?r.vefDisch.toFixed(5):'—')}
      </table>
      <h3>I. Comparación tierra-tierra (custody transfer)</h3>
      <table>${th}<tbody>${r.secI.available ? row('Δ GSV (Outturn − B/L)', r.secI.difGsv, r.secI.difPct,'2−1')+row('Δ NSV', r.secI.difNsv, undefined,'') : na(r.secI.reason)}</tbody></table>
      <h3>II. Buque/tierra en carga</h3>
      <table>${th}<tbody>${r.secII.available ? row('Buque cargado (C=A−B)', r.secII.loaded, undefined,'C')+row('Diferencia vs B/L', r.secII.dif, r.secII.difPct,'D')+(r.secII.theo!=null?row('Tierra teórica por VEF (H=C/G)', r.secII.theo, r.secII.theoPct,'H'):'') : na(r.secII.reason)}</tbody></table>
      <h3>III. Buque/tierra en descarga</h3>
      <table>${th}<tbody>${r.secIII.available ? row('Buque descargado (M=K−L)', r.secIII.discharged, undefined,'M')+row('Diferencia vs Outturn', r.secIII.dif, r.secIII.difPct,'N')+(r.secIII.theo!=null?row('Tierra teórica por VEF (R=M/Q)', r.secIII.theo, r.secIII.theoPct,'R'):'') : na(r.secIII.reason)}</tbody></table>
      <h3>IV. Buque en tránsito (carga → descarga)</h3>
      <table>${th}<tbody>${r.secIV.available ? row('Diferencia en tránsito (U=K−A)', r.secIV.transit, r.secIV.transitPct,'U')+(r.secIV.obqRob!=null?row('Diferencia OBQ/ROB (W=B−L)', r.secIV.obqRob, undefined,'W'):'') : na(r.secIV.reason)}</tbody></table>
      ${vd.iaAnalysis?`<h3>Análisis Consultor IA</h3><div class="ia-block">${vd.iaAnalysis.replace(/\n/g,'<br>')}</div>`:''}
      ${vd.notes?`<div class="note">${vd.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const vsrrSec = (() => {
    const sd = mods['vsrr-175']; if (!sd) return '';
    const s = computeVSRR(op, sd);
    if (!s.hasVar || s.netNsv==null) return '';
    const n = v => v==null ? '—' : Math.round(v).toLocaleString('en-US');
    const c = sd.causes || {};
    const cr = (l,val) => `<tr><td>${l}</td><td style="text-align:right">${n(parseFloat(val)||0)}</td></tr>`;
    const resColor = s.reconciled ? '#2e7d32' : '#c62828';
    return sec('10. Reconciliación de Viaje (VSRR) — API MPMS 17.5', `
      <table class="kv">
        ${kv('Total a explicar (NSV neto)', n(s.netNsv)+' '+s.unit)}
        ${kv('Total explicado', n(s.explained)+' '+s.unit)}
        ${kv('Residual', `<strong style="color:${resColor}">${n(s.residual)} ${s.unit}</strong> — ${s.reconciled?'Reconciliado':'Sin reconciliar'}`)}
      </table>
      <h3>Asignación de pérdida por causa</h3>
      <table><thead><tr><th>Causa</th><th style="text-align:right">${s.unit}</th></tr></thead><tbody>
        ${cr('Pérdida por evaporación', c.evaporation)}
        ${cr('Pérdida a bordo (clingage/líneas)', c.onboard)}
        ${cr('Contracción volumétrica', c.contraction)}
        ${cr('ROB no detectado', c.robUndetected)}
        ${cr('Error de llenado de línea', c.lineFill)}
        ${cr('Error de medición', c.measurement)}
        ${cr('Otras diferencias', sd.otherDiff)}
      </tbody></table>
      ${sd.iaAnalysis?`<h3>Análisis Consultor IA</h3><div class="ia-block">${sd.iaAnalysis.replace(/\n/g,'<br>')}</div>`:''}
      ${sd.notes?`<div class="note">${sd.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const hcSec = (() => {
    const hd = mods['hechos-campo']; if (!hd) return '';
    const items = hd.items || {};
    const mark = v => v===true ? '✓' : (v ? String(v) : '—');
    return sec('11. Hechos de Campo — API MPMS 17.5', `
      ${HECHOS_CAMPO.map(s => `
        <h3>${s.section}</h3>
        <table><thead><tr><th>Elemento</th><th style="text-align:center">Carga</th><th style="text-align:center">Descarga</th><th>Obs.</th></tr></thead><tbody>
          ${s.items.map(it => { const r = items[it.id]||{}; return `<tr><td>${it.text}</td><td style="text-align:center">${mark(r.load)}</td><td style="text-align:center">${mark(r.disch)}</td><td>${r.obs||''}</td></tr>`; }).join('')}
        </tbody></table>`).join('')}
      ${hd.iaAnalysis?`<h3>Análisis Consultor IA</h3><div class="ia-block">${hd.iaAnalysis.replace(/\n/g,'<br>')}</div>`:''}
      ${hd.notes?`<div class="note">${hd.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const reglasSec = (() => {
    if (!mods['reglas']) return '';
    const f = computeRules(op);
    if (!f.length) return '';
    const lbl = { ok:'Conforme', warn:'Advertencia', fail:'No conforme', na:'Pendiente' };
    const col = { ok:'#2e7d32', warn:'#b8901f', fail:'#c62828', na:'#888' };
    const ord = { fail:0, warn:1, na:2, ok:3 };
    const sorted = [...f].sort((a,b)=>ord[a.status]-ord[b.status]);
    const needLOP = f.some(x => x.status==='fail' && /LOP|Protest/i.test(x.action));
    return sec('12. Validación Normativa — Motor de Reglas', `
      ${needLOP?'<div class="conclusion" style="border-color:#c62828;background:#c6282810"><strong>Se recomienda emitir Letter of Protest (LOP)</strong> — una o más comprobaciones superan la tolerancia normativa.</div>':''}
      <table><thead><tr><th>Norma</th><th>Comprobación</th><th>Resultado</th><th>Estado</th><th>Acción</th></tr></thead><tbody>
        ${sorted.map(x=>`<tr><td>${x.norm}</td><td>${x.label}</td><td>${x.detail}</td><td style="color:${col[x.status]};font-weight:700">${lbl[x.status]}</td><td>${x.action||'—'}</td></tr>`).join('')}
      </tbody></table>
      <div class="note">Evaluación determinista según umbrales de norma — repetible y auditable, independiente del análisis IA.</div>
    `);
  })();

  const uncSec = (() => {
    const ud = mods['incertidumbre']; if (!ud) return '';
    const u = computeUncertainty(op, ud);
    const sig = u.significant;
    const sigTxt = sig===null ? 'Falta el VAR para evaluar significancia.'
      : (sig ? 'La diferencia observada SUPERA la incertidumbre — significativa (posible pérdida real).'
             : 'La diferencia observada está DENTRO de la incertidumbre — ruido de medición, no significativa.');
    return sec('13. Análisis de Incertidumbre — ISO GUM / MPMS 13', `
      <table class="kv">
        ${kv('Incertidumbre combinada (uc)', u.uc.toFixed(4)+' %')}
        ${kv('Incertidumbre expandida (k='+((u.k)||2)+')', '±'+u.U.toFixed(4)+' %')}
        ${kv('Cantidad de arribo', (u.Q!=null?Math.round(u.Q).toLocaleString('en-US'):'—')+' '+u.unit+(u.Uabs!=null?' ± '+Math.round(u.Uabs).toLocaleString('en-US')+' '+u.unit:''))}
      </table>
      <h3>Fuentes de incertidumbre (1σ relativa)</h3>
      <table><thead><tr><th>Fuente</th><th style="text-align:right">u (%)</th></tr></thead><tbody>
        ${u.comps.map(x=>`<tr><td>${x[1]}</td><td style="text-align:right">${x[2]!=null?x[2].toFixed(2):'—'}</td></tr>`).join('')}
      </tbody></table>
      <h3>Significancia de la diferencia de custodia</h3>
      <table class="kv">
        ${kv('Δ GSV observado', u.difPct!=null?(u.difPct>=0?'+':'')+u.difPct.toFixed(3)+' %':'—')}
        ${kv('Umbral de incertidumbre', '± '+u.Udiff.toFixed(3)+' %')}
      </table>
      <div class="conclusion" style="border-color:${sig?'#c62828':'#2e7d32'}">${sigTxt}</div>
      ${ud.iaAnalysis?`<h3>Análisis Consultor IA</h3><div class="ia-block">${ud.iaAnalysis.replace(/\n/g,'<br>')}</div>`:''}
      ${ud.notes?`<div class="note">${ud.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const auditSec = (() => {
    if (!mods['auditoria-doc']) return '';
    const f = computeDocAudit(op);
    if (!f.length) return '';
    const lbl = { ok:'Coherente', fail:'Inconsistente', warn:'Revisar' };
    const col = { ok:'#2e7d32', fail:'#c62828', warn:'#b8901f' };
    const ord = { fail:0, warn:1, ok:2 };
    const sorted = [...f].sort((a,b)=>ord[a.status]-ord[b.status]);
    const nFail = f.filter(x=>x.status==='fail').length;
    return sec('14. Auditoría Documental — Coherencia de Cantidades', `
      ${nFail?`<div class="conclusion" style="border-color:#c62828;background:#c6282810"><strong>${nFail} inconsistencia(s) detectada(s)</strong> — las cifras no cuadran entre sí; revisar antes de emitir.</div>`:''}
      <table><thead><tr><th>Comprobación</th><th>Detalle</th><th>Estado</th></tr></thead><tbody>
        ${sorted.map(x=>`<tr><td>${x.label}</td><td>${x.detail}</td><td style="color:${col[x.status]};font-weight:700">${lbl[x.status]}</td></tr>`).join('')}
      </tbody></table>
      <div class="note">Verificación determinista de coherencia interna entre documentos (TCV=GSV+FW, NSV, densidad↔API, fechas, respaldos).</div>
    `);
  })();

  const draftSec = (() => {
    const dd = mods['draft-survey']; if (!dd) return '';
    const r = computeDraftSurvey(dd);
    const n = v => v == null ? '—' : v.toLocaleString('en-US', { maximumFractionDigits: 3 });
    const svy = (c, s) => `${kv('Desplazamiento corregido', n(c.dispCorr)+' MT')}${kv('Total deducibles', n(c.deduct)+' MT')}${kv('Neto', '<strong>'+n(c.net)+' MT</strong>')}`;
    return sec('15. Draft Survey — API MPMS 17.14', `
      <div style="display:flex;gap:20px;flex-wrap:wrap">
        <div style="flex:1;min-width:200px"><h3>Survey Inicial</h3><table class="kv">${svy(r.ini, dd.initial)}</table></div>
        <div style="flex:1;min-width:200px"><h3>Survey Final</h3><table class="kv">${svy(r.fin, dd.final)}</table></div>
      </div>
      <div class="conclusion" style="text-align:center;margin-top:12px"><strong>Carga ${r.opType==='carga'?'cargada':'descargada'}: ${r.cargo!=null?n(Math.abs(r.cargo)):'—'} MT</strong></div>
      ${dd.iaAnalysis?`<h3>Análisis Consultor IA</h3><div class="ia-block">${dd.iaAnalysis.replace(/\n/g,'<br>')}</div>`:''}
      ${dd.notes?`<div class="note">${dd.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const muestreoSec = (() => {
    const md = mods['muestreo']; if (!md) return '';
    const s = md.samples || [];
    return sec('16. Muestreo — API MPMS Cap. 8', `
      <table class="kv">
        ${kv('Método', md.method)}
        ${kv('Punto', md.point)}
        ${kv('Método densidad/API', md.densityMethod)}
        ${kv('Método S&W', md.swMethod)}
        ${kv('Retención', (md.retentionDays||'—')+' días')}
        ${kv('First foot / Line sample', (md.firstFoot?'First foot ✓ ':'')+(md.lineSample?'Line sample ✓':'')||'—')}
      </table>
      ${s.length?`<h3>Sets de muestra</h3><table><thead><tr><th>Tomada</th><th>Tipo</th><th>N° Sello</th><th>Custodio</th><th>Obs.</th></tr></thead><tbody>
        ${s.map(x=>`<tr><td>${x.taken?'✓':'—'}</td><td>${x.type||''}</td><td>${x.seal||''}</td><td>${x.custodian||''}</td><td>${x.obs||''}</td></tr>`).join('')}
      </tbody></table>`:''}
      ${md.iaAnalysis?`<h3>Análisis Consultor IA</h3><div class="ia-block">${md.iaAnalysis.replace(/\n/g,'<br>')}</div>`:''}
      ${md.notes?`<div class="note">${md.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const lopSecPdf = (() => {
    const ld = mods['lop-noad']; if (!ld || !(ld.letters||[]).length) return '';
    return sec('17. Cartas de Protesta / NOAD', `
      ${ld.letters.map(l => `
        <div style="border:1px solid #ccc;border-radius:6px;padding:12px;margin-bottom:12px;break-inside:avoid">
          <div style="font-size:11px;color:#1a2f5a;font-weight:700">${l.type==='NOAD'?'Aviso de Discrepancia (NOAD)':'Letter of Protest (LOP)'} · ${l.date||''} · ${(l.status||'emitida').toUpperCase()}</div>
          <table class="kv" style="margin:6px 0">${kv('Emitida por', l.by)}${kv('Dirigida a', l.to)}${kv('Motivo', l.subject)}</table>
          ${l.body?`<div style="white-space:pre-wrap;font-size:10.5px;line-height:1.6;background:#fafafa;border-left:3px solid #1a2f5a;padding:8px 12px">${l.body.replace(/</g,'&lt;')}</div>`:''}
        </div>`).join('')}
      ${ld.notes?`<div class="note">${ld.notes.replace(/\n/g,'<br>')}</div>`:''}
    `);
  })();

  const resumenSec = (() => {
    if (!mods['resumen-ejec']) return '';
    const r = computeResumen(op);
    const nf = v => v == null ? '—' : Math.round(v).toLocaleString('en-US');
    const pf = v => v == null ? '—' : (v >= 0 ? '+' : '') + v.toFixed(3) + '%';
    const stTxt = { ok:'Operación conforme', warn:'Con advertencias', fail:'Requiere atención' }[r.status];
    const stCol = { ok:'#2e7d32', warn:'#b8901f', fail:'#c62828' }[r.status];
    return sec('0. Resumen Ejecutivo', `
      <div class="conclusion" style="border-color:${stCol};background:${stCol}12"><strong style="color:${stCol}">${stTxt}</strong> — ${r.rulesFail} no conformidad(es), ${r.rulesWarn} advertencia(s), ${r.auditFail} inconsistencia(s) documental(es).${r.needLOP?' <strong>Se recomienda LOP.</strong>':''}</div>
      <table class="kv">
        ${kv('GSV B/L (origen)', nf(r.blGsv)+' BBL')}
        ${kv('GSV Arribo', nf(r.arrGsv)+' BBL')}
        ${kv('Δ GSV', (r.deltaAbs!=null?(r.deltaAbs>=0?'+':'')+nf(r.deltaAbs)+' BBL':'—')+' ('+pf(r.deltaPct)+')')}
        ${kv('VEF origen / arribo', (r.vefO!=null?r.vefO.toFixed(5):'—')+' / '+(r.vefA!=null?r.vefA.toFixed(5):'—'))}
        ${kv('Incertidumbre (95%)', r.unc!=null?'±'+r.unc.U.toFixed(3)+'%':'—')}
        ${kv('Δ vs incertidumbre', r.significant===null?'—':(r.significant?'Significativa (posible pérdida real)':'No significativa (ruido de medición)'))}
      </table>
    `);
  })();

  const html = `<!DOCTYPE html><html lang="es"><head>
    <meta charset="UTF-8">
    <title>${op.code} — Reporte Operacional — ACI Loss Control</title>
    <style>${css}</style>
  </head><body>
    ${cover}
    ${has('resumen-ejec') ? resumenSec+'<div class="page-break"></div>' : ''}
    ${has('datos-origen') ? origenSec+'<div class="page-break"></div>' : ''}
    ${has('key-meeting') ? kmSec+'<div class="page-break"></div>' : ''}
    ${has('ullage-arribo') ? arriboSec : ''}
    ${has('vef-comparativo') ? vefSec+'<div class="page-break"></div>' : ''}
    ${drSec}
    ${tlSec}
    ${has('termometros') ? termSec+'<div class="page-break"></div>' : ''}
    ${chkSec}
    ${has('var-175') ? '<div class="page-break"></div>'+varSec : ''}
    ${has('vsrr-175') ? '<div class="page-break"></div>'+vsrrSec : ''}
    ${has('hechos-campo') ? '<div class="page-break"></div>'+hcSec : ''}
    ${has('reglas') ? '<div class="page-break"></div>'+reglasSec : ''}
    ${has('incertidumbre') ? '<div class="page-break"></div>'+uncSec : ''}
    ${has('auditoria-doc') ? '<div class="page-break"></div>'+auditSec : ''}
    ${has('draft-survey') ? '<div class="page-break"></div>'+draftSec : ''}
    ${has('muestreo') ? '<div class="page-break"></div>'+muestreoSec : ''}
    ${has('lop-noad') ? '<div class="page-break"></div>'+lopSecPdf : ''}
    ${has('reporte-evolutivo') ? '<div class="page-break"></div>'+reSec : ''}
  </body></html>`;

  const win = window.open('', '_blank');
  if (!win) { alert('Permite ventanas emergentes para este sitio para generar el PDF.'); return; }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 800);
}

// ===== KEY MEETING QUESTION BLOCKS (API MPMS 17.1 / 17.11) =====
const KM_BLOCKS = [
  { id:'OP', title:'Acuerdos Clave de la Operación', questions:[
    { id:'k_producto',   text:'Producto / grado a descargar', type:'text' },
    { id:'k_cantidad',   text:'Cantidad a descargar (BBL / MT)', type:'text' },
    { id:'k_stop',       text:'Quién para la operación (responsable de dar la orden de parada)', type:'text' },
    { id:'k_rate_nave',  text:'Rate ofrecido por la nave (BBL/h)', type:'text' },
    { id:'k_rate_term',  text:'Rate que el terminal puede recibir (BBL/h)', type:'text' },
    { id:'k_tanques',    text:'Tanques a utilizar para la descarga', type:'textarea' },
    { id:'k_lineas_ini', text:'Líneas antes de comenzar', type:'check', options:['Llenas','Vacías'] },
    { id:'k_lineas_fin', text:'Líneas al finalizar', type:'check', options:['Llenas','Vacías'] },
    { id:'k_equipo_med', text:'Equipo de medición a utilizar', type:'check', options:['UTI','ATG','Ullage manual','Metering / LACT'] },
    { id:'k_temp_mar',   text:'Temperatura del agua de mar (°C)', type:'number' },
    { id:'k_temp_amb',   text:'Temperatura ambiente (°C)', type:'number' },
  ]},
];

// ===== MODULE: KEY MEETING =====
function buildKeyMeeting(d, ctx) {
  const att = d.attendees || [];
  const topics = d.topics || [];
  return `
    <div class="module-title">🤝 Key Meeting / Pre-Transfer Conference</div>
    <div class="module-subtitle">API MPMS Cap. 17.1 (7ª Ed. 2022) · Cap. 17.11 / EI HM 52 · ${d.date||''} ${d.time||''}</div>

    <div class="card">
      <div class="card-title">Datos de la Reunión</div>
      <div class="form-row form-row-3" style="margin-bottom:12px">
        <div class="field"><label class="field-label">Fecha</label>
          <input class="field-input" type="date" value="${d.date||''}" data-action="save-field" data-ctx="${ctx}" data-field="date"></div>
        <div class="field"><label class="field-label">Hora</label>
          <input class="field-input" type="time" value="${d.time||''}" data-action="save-field" data-ctx="${ctx}" data-field="time"></div>
        <div class="field"><label class="field-label">Lugar</label>
          <input class="field-input" value="${d.location||''}" placeholder="Ej: Chart Room" data-action="save-field" data-ctx="${ctx}" data-field="location"></div>
      </div>
      <div class="card-title" style="margin-top:8px">Asistentes</div>
      <div id="km-att-list" style="margin-bottom:10px">
        ${att.map((a,i) => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line2);font-size:13px">
            <span><strong>${a.name}</strong>${a.company?' — '+a.company:''} ${a.role?'<span style="color:var(--muted)">('+a.role+')</span>':''}</span>
            <button class="btn btn-ghost btn-sm" data-action="km-rm-att" data-ctx="${ctx}" data-idx="${i}">✕</button>
          </div>`).join('')}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:8px;align-items:end">
        <div class="field"><label class="field-label">Nombre</label><input class="field-input" id="km-att-name" placeholder="Nombre completo"></div>
        <div class="field"><label class="field-label">Empresa</label><input class="field-input" id="km-att-company" placeholder="Empresa"></div>
        <div class="field"><label class="field-label">Cargo / Rol</label><input class="field-input" id="km-att-role" placeholder="Cargo"></div>
        <button class="btn btn-secondary" data-action="km-add-att" data-ctx="${ctx}" style="margin-bottom:0">＋</button>
      </div>
    </div>

    ${KM_BLOCKS.map(block => {
      const ans = d.answers || {};
      const dis = d.kmDisabled || {};
      const questions = block.questions.map(q => {
        const val = ans[q.id] || '';
        const isNA = !!dis[q.id];
        let input = '';
        if (q.type === 'text' || q.type === 'number') {
          input = `<input class="field-input" type="${q.type==='number'?'number':'text'}" step="any" value="${val}"
            data-action="save-km-answer" data-ctx="${ctx}" data-qid="${q.id}" placeholder="—" style="margin:0"
            ${isNA?'disabled':''}">`;
        } else if (q.type === 'textarea') {
          input = `<textarea class="field-input" rows="2" style="resize:vertical"
            data-action="save-km-answer" data-ctx="${ctx}" data-qid="${q.id}" placeholder="—"
            ${isNA?'disabled':''}>${val}</textarea>`;
        } else if (q.type === 'yesno') {
          input = `<div style="display:flex;gap:8px">
            ${['Sí','No','N/A'].map(opt => `
              <label style="display:flex;align-items:center;gap:4px;font-size:12px;cursor:pointer;${isNA?'opacity:.4;pointer-events:none':''}">
                <input type="radio" name="km-${q.id}-${ctx}" value="${opt}" ${val===opt?'checked':''}
                  data-action="save-km-answer" data-ctx="${ctx}" data-qid="${q.id}" ${isNA?'disabled':''}> ${opt}
              </label>`).join('')}
          </div>`;
        } else if (q.type === 'check') {
          const selected = val ? val.split('||') : [];
          input = `<div style="display:flex;flex-wrap:wrap;gap:8px">
            ${(q.options||[]).map(opt => `
              <label style="display:flex;align-items:center;gap:4px;font-size:12px;cursor:pointer;${isNA?'opacity:.4;pointer-events:none':''}">
                <input type="checkbox" value="${opt}" ${selected.includes(opt)?'checked':''}
                  data-action="save-km-check" data-ctx="${ctx}" data-qid="${q.id}" ${isNA?'disabled':''}> ${opt}
              </label>`).join('')}
          </div>`;
        }
        return `
          <div style="padding:10px 0;border-bottom:1px solid var(--line2);${isNA?'opacity:.45;background:var(--line2);margin:0 -16px;padding:10px 16px;':''}">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px">
              <div style="font-size:12px;font-weight:600;color:${isNA?'var(--muted)':'var(--ink)'};flex:1">
                <span style="color:${isNA?'var(--muted)':'var(--accent)'};margin-right:6px">${q.id.replace('q','')}</span>
                ${isNA?`<s>${q.text}</s>`:q.text}
              </div>
              <button class="btn-na-toggle ${isNA?'active':''}"
                data-action="km-toggle-na" data-ctx="${ctx}" data-qid="${q.id}"
                title="${isNA?'Habilitar pregunta':'Marcar como No Aplica'}"
                style="flex-shrink:0;font-size:10px;padding:2px 8px;border-radius:10px;border:1px solid ${isNA?'#c0392b':'var(--line)'};background:${isNA?'rgba(228,106,99,.12)':'var(--white)'};color:${isNA?'#c0392b':'var(--muted)'};cursor:pointer;white-space:nowrap">
                ${isNA?'✕ No Aplica':'N/A'}
              </button>
            </div>
            ${isNA ? '<div style="font-size:11px;color:var(--muted);font-style:italic">Pregunta deshabilitada — no se considerará en la reunión ni en el reporte</div>' : input}
          </div>`;
      }).join('');
      const naCount = block.questions.filter(q => dis[q.id]).length;
      return `
        <div class="card">
          <div class="card-title" style="display:flex;align-items:center;gap:8px">
            <span style="background:var(--accent);color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:12px">Bloque ${block.id}</span>
            ${block.title}
            ${block.stsOnly ? '<span style="font-size:10px;color:var(--muted);font-style:italic">(solo STS)</span>' : ''}
            ${naCount ? `<span style="margin-left:auto;font-size:10px;color:var(--muted)">${naCount} no aplica${naCount>1?'n':''}</span>` : ''}
          </div>
          ${questions}
        </div>`;
    }).join('')}

    <div class="card" style="background:linear-gradient(135deg,var(--paper),var(--line2))">
      <div class="card-title">📄 Acta de Key Meeting</div>
      <div class="info-box" style="margin-bottom:12px">Genera el <b>documento formal</b> del acta (encabezado, asistentes, tabla de acuerdos y firmas) listo para imprimir o guardar como PDF. Opcionalmente, la IA redacta observaciones de conformidad normativa que se incluyen en el documento.</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-primary" data-action="km-print-acta" data-ctx="${ctx}" style="flex:1;min-width:200px">🖨️ Descargar Acta (documento)</button>
        <button class="btn btn-secondary" data-action="km-gen-acta" data-ctx="${ctx}" style="flex:1;min-width:200px">${d.acta ? '🔄 Regenerar observaciones IA' : '✍️ Redactar observaciones con IA'}</button>
      </div>
      ${d.acta ? `
        <div style="font-size:11px;color:var(--muted);margin:12px 0 4px">Observaciones IA (se incluyen en el documento):</div>
        <div style="background:var(--white);border:1px solid var(--line);border-radius:8px;padding:14px;font-size:12px;white-space:pre-wrap;line-height:1.6;max-height:320px;overflow-y:auto">${d.acta}</div>
      ` : ''}
    </div>

    <div class="card">
      <label class="field-label">Notas adicionales</label>
      <textarea class="field-input" style="height:70px" placeholder="Observaciones…"
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// Genera el documento formal del Acta de Key Meeting (imprimible / PDF).
function printKMActa(opId, mod) {
  const op = getOp(opId); if (!op) return;
  const d = op.modules[mod] || {};
  const ans = d.answers || {}, dis = d.kmDisabled || {}, att = d.attendees || [];
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rows = [];
  KM_BLOCKS.forEach(b => b.questions.forEach(q => { if (dis[q.id]) return; rows.push(`<tr><td>${esc(q.text)}</td><td>${esc(ans[q.id] || '—')}</td></tr>`); }));
  const attRows = att.length ? att.map(a => `<tr><td>${esc(a.name)}</td><td>${esc(a.company || '')}</td><td>${esc(a.role || '')}</td></tr>`).join('') : '<tr><td colspan="3" style="text-align:center;color:#888">—</td></tr>';
  const narr = d.acta ? `<h3>Observaciones y conformidad normativa</h3><div style="white-space:pre-wrap;font-size:12px;line-height:1.6">${esc(d.acta)}</div>` : '';
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Acta Key Meeting — ${esc(op.code || '')}</title>
  <style>
    *{box-sizing:border-box} body{font-family:'Segoe UI',Arial,sans-serif;color:#111;max-width:820px;margin:0 auto;padding:32px}
    h1{font-size:19px;text-align:center;margin:0 0 4px} .sub{text-align:center;color:#555;font-size:12px;margin-bottom:20px}
    table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:12px}
    .meta td{padding:5px 8px;border:1px solid #ccc} .meta td:first-child{font-weight:700;background:#f4f4f4;width:150px}
    table.data th,table.data td{border:1px solid #ccc;padding:6px 8px;text-align:left;vertical-align:top}
    table.data th{background:#0B0B0D;color:#C68B3C}
    h3{font-size:14px;margin:18px 0 8px;border-bottom:2px solid #C68B3C;padding-bottom:4px}
    .sign{display:flex;justify-content:space-between;margin-top:56px}
    .sign div{width:44%;text-align:center;border-top:1px solid #333;padding-top:6px;font-size:12px}
    @media print{body{padding:0}}
  </style></head><body>
    <h1>ACTA DE KEY MEETING / PRE-TRANSFER CONFERENCE</h1>
    <div class="sub">ACI LATAM · API MPMS Cap. 17.1 (7ª Ed. 2022) / Cap. 17.11</div>
    <table class="meta">
      <tr><td>Operación</td><td>${esc(op.code || '')}</td></tr>
      <tr><td>Buque</td><td>${esc(op.vessel && op.vessel.name || '')} — IMO ${esc(op.vessel && op.vessel.imo || '')}</td></tr>
      <tr><td>Puerto / Terminal</td><td>${esc(op.port || '')}${op.terminal ? ' / ' + esc(op.terminal) : ''}</td></tr>
      <tr><td>Producto</td><td>${esc(op.product && (op.product.crudeName || op.product.type) || '')}</td></tr>
      <tr><td>Fecha / Hora</td><td>${esc(d.date || '—')} ${esc(d.time || '')}</td></tr>
      <tr><td>Lugar</td><td>${esc(d.location || '—')}</td></tr>
    </table>
    <h3>Partes presentes</h3>
    <table class="data"><thead><tr><th>Nombre</th><th>Empresa</th><th>Cargo / Rol</th></tr></thead><tbody>${attRows}</tbody></table>
    <h3>Acuerdos alcanzados</h3>
    <table class="data"><thead><tr><th style="width:55%">Punto</th><th>Acordado</th></tr></thead><tbody>${rows.join('') || '<tr><td colspan="2">—</td></tr>'}</tbody></table>
    ${narr}
    <div class="sign"><div>Inspector ACI</div><div>Representante del Buque</div></div>
    <script>window.onload=function(){setTimeout(function(){window.print();},250);}</script>
  </body></html>`;
  const w = window.open('', '_blank');
  if (!w) { alert('Permití las ventanas emergentes para descargar el acta.'); return; }
  w.document.write(html); w.document.close();
}

// ===== MODULE: ULLAGE =====
function buildUllage(d, mod, ctx) {
  const tanks = d.tanks || TANK_NAMES.map(n => ({ name: n }));
  const isIni = mod.includes('inicial');
  const isFin = mod.includes('final');
  const roleIcon = isFin ? '📏' : '📐';
  const defaultTitle = isIni ? 'Ullage Inicial (Before)' : isFin ? 'Ullage Final (After)' : `Ullage ${parseInt(mod.split('-').pop()||'0',10)+1}`;
  const title = d._label || defaultTitle;
  const vcfTabla  = d.vcfTabla  || '6A';
  const tempUnit  = d.tempUnit  || 'F';   // 'C' = Celsius input, 'F' = Fahrenheit input
  const toF = tObs => tempUnit === 'C' ? tObs * 1.8 + 32 : tObs;
  const totalTOV = ullageTotal(tanks, 'tov');
  const totalGOV = ullageTotal(tanks, 'gov');
  const totalGSV = ullageTotal(tanks, 'gsv');
  const totalFW  = ullageTotal(tanks, 'fw');

  // Weighted averages for summary calculations (temps converted to °F internally)
  const govTanks = tanks.filter(t => parseFloat(t.gov) > 0);
  const wAvgTemp = govTanks.length
    ? govTanks.reduce((s,t) => s + toF(parseFloat(t.temp)||0)*(parseFloat(t.gov)||0), 0) / totalGOV
    : 0;
  const wAvgApi = govTanks.length
    ? govTanks.reduce((s,t) => s + (parseFloat(t.api)||0)*(parseFloat(t.gov)||0), 0) / totalGOV
    : 0;
  const wAvgBsw = govTanks.length
    ? govTanks.reduce((s,t) => s + (parseFloat(t.bsw)||0)*(parseFloat(t.gov)||0), 0) / totalGOV
    : 0;

  // Override with manual inputs if provided (avgTemp stored in selected unit → convert to °F)
  const avgTempF = d.avgTemp !== '' && d.avgTemp != null ? toF(parseFloat(d.avgTemp)) : wAvgTemp;
  const avgApi  = parseFloat(d.avgApi)  || wAvgApi;
  const avgBsw  = parseFloat(d.avgBsw)  !== undefined && d.avgBsw !== '' ? parseFloat(d.avgBsw) : wAvgBsw;

  const q = calcAllQuantities(totalGOV, avgTempF, avgApi, avgBsw, vcfTabla);

  const vesselNameField = d._vesselName !== undefined ? `
    <div class="card" style="padding:10px 14px;display:flex;align-items:center;gap:10px">
      <span style="font-size:12px;font-weight:600;color:var(--muted);white-space:nowrap">🚢 Buque</span>
      <input class="field-input" style="flex:1;margin:0" value="${d._vesselName||''}" placeholder="Nombre del buque…"
        data-action="save-field" data-ctx="${ctx}" data-field="_vesselName">
    </div>` : '';

  return `
    <div class="module-title">${roleIcon} ${title}</div>
    <div class="module-subtitle">Medición de tanques — API MPMS 12.1.1 &nbsp;|&nbsp; 14 tanques</div>
    ${vesselNameField}

    <div class="card" style="padding:12px">
      <div class="form-row form-row-3" style="margin-bottom:0">
        <div class="field">
          <label class="field-label">Trim (m)</label>
          <input class="field-input" type="number" step="0.01" value="${d.trim||''}" placeholder="0.00" data-action="save-field" data-ctx="${ctx}" data-field="trim">
        </div>
        <div class="field">
          <label class="field-label">Escora (°)</label>
          <input class="field-input" type="number" step="0.1" value="${d.list||''}" placeholder="0.0" data-action="save-field" data-ctx="${ctx}" data-field="list">
        </div>
        <div class="field">
          <label class="field-label" style="color:var(--muted)">Fecha / Hora medición</label>
          <input class="field-input" type="datetime-local" value="${d.datetime||''}" data-action="save-field" data-ctx="${ctx}" data-field="datetime">
        </div>
      </div>
    </div>

    <div class="card" style="padding:10px 14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
      <span style="font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">Tabla VCF MPMS 11.1</span>
      ${['6A','6B','6C','6D'].map(t => {
        const labels = {'6A':'6A — Crudos','6B':'6B — Refinados','6C':'6C — MTBE','6D':'6D — Lubricantes'};
        const active = vcfTabla === t;
        return `<button class="btn${active?' btn-primary':''}" style="font-size:12px;padding:4px 12px;${active?'':'background:var(--paper);color:var(--text);border:1px solid var(--line)'}"
          data-action="set-vcf-tabla" data-ctx="${ctx}" data-tabla="${t}">${labels[t]}</button>`;
      }).join('')}
      <span style="width:1px;height:20px;background:var(--line);margin:0 4px"></span>
      <span style="font-size:12px;font-weight:600;color:var(--muted);text-transform:uppercase;letter-spacing:.06em">Temp.</span>
      ${['C','F'].map(u => {
        const active = tempUnit === u;
        return `<button class="btn${active?' btn-primary':''}" style="font-size:12px;padding:4px 12px;${active?'':'background:var(--paper);color:var(--text);border:1px solid var(--line)'}"
          data-action="set-temp-unit" data-ctx="${ctx}" data-unit="${u}">°${u}</button>`;
      }).join('')}
    </div>

    <div class="card" style="padding:0;overflow:hidden">
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th style="width:44px;font-size:11px">Tq.</th>
              <th style="font-size:11px">Ullage<br><span style="font-weight:400;color:var(--muted)">(m)</span></th>
              <th style="font-size:11px">TOV<br><span style="font-weight:400;color:var(--muted)">(m³)</span></th>
              <th style="font-size:11px">FW<br><span style="font-weight:400;color:var(--muted)">(m)</span></th>
              <th style="font-size:11px">FW<br><span style="font-weight:400;color:var(--muted)">(m³)</span></th>
              <th style="font-size:11px;background:rgba(67,184,166,.1)">GOV<br><span style="font-weight:400;color:var(--muted)">(m³)</span></th>
              <th style="font-size:11px;background:#d4ecf7">GOV<br><span style="font-weight:400;color:var(--muted)">(BBL)</span></th>
              <th style="font-size:11px">Temp<br><span style="font-weight:400;color:var(--muted)">(°${tempUnit})</span></th>
              <th style="font-size:11px">API<br><span style="font-weight:400;color:var(--muted)">@60°F</span></th>
              <th style="font-size:11px">BS&W<br><span style="font-weight:400;color:var(--muted)">(%)</span></th>
              <th style="font-size:11px;background:rgba(79,191,122,.12)">VCF<br><span style="font-weight:400;color:var(--muted)">Tabla ${vcfTabla}</span></th>
              <th style="font-size:11px;background:rgba(79,191,122,.12)">GSV<br><span style="font-weight:400;color:var(--muted)">(m³)</span></th>
              <th style="font-size:11px;background:#d4edd4">GSV<br><span style="font-weight:400;color:var(--muted)">(BBL)</span></th>
            </tr>
          </thead>
          <tbody>
            ${tanks.map((t, i) => {
              const tov = parseFloat(t.tov) || 0;
              const fw  = parseFloat(t.fw)  || 0;
              const gov = tov > 0 ? Math.max(0, tov - fw) : 0;
              const govBbl = gov * 6.289812;
              const tempRaw = parseFloat(t.temp);
              const tempF = isNaN(tempRaw) ? NaN : toF(tempRaw);
              const vcf = (t.api && !isNaN(tempF)) ? vcfCalc(parseFloat(t.api), tempF, vcfTabla) : null;
              const gsv = vcf && gov > 0 ? gov * vcf : 0;
              const gsvBbl = gsv * 6.289812;
              const fmtC = (v, d=3) => v > 0 ? v.toFixed(d) : (v===0&&tov>0?'0.000':'—');
              return `
              <tr>
                <td style="font-weight:700;font-size:12px">${t.name || TANK_NAMES[i]}</td>
                <td><input class="tbl-input" type="number" step="0.001" value="${t.ullage||''}" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="ullage"></td>
                <td><input class="tbl-input" type="number" step="0.001" value="${t.tov||''}" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="tov"></td>
                <td><input class="tbl-input" type="number" step="0.001" value="${t.fwM||''}" placeholder="0.000" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="fwM"></td>
                <td><input class="tbl-input" type="number" step="0.001" value="${t.fw||''}" placeholder="0.000" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="fw"></td>
                <td style="background:rgba(67,184,166,.1)"><span id="gov-${i}" class="calc-cell" style="display:block;min-width:72px;text-align:right;padding:3px 6px;font-size:12px;font-family:monospace">${gov>0?gov.toFixed(3):'—'}</span></td>
                <td style="background:#d4ecf7"><span id="govbbl-${i}" class="calc-cell" style="display:block;min-width:80px;text-align:right;padding:3px 6px;font-size:12px;font-family:monospace;font-weight:700;color:var(--sea)">${gov>0?govBbl.toFixed(2):'—'}</span></td>
                <td><input class="tbl-input" type="number" step="0.1" value="${t.temp||''}" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="temp"></td>
                <td><input class="tbl-input" type="number" step="0.1" value="${t.api||''}" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="api"></td>
                <td><input class="tbl-input" type="number" step="0.01" value="${t.bsw||''}" placeholder="0.00" data-action="save-tank" data-ctx="${ctx}" data-tank="${i}" data-field="bsw"></td>
                <td style="background:rgba(79,191,122,.12)"><span id="vcf-${i}" class="calc-cell" style="display:block;min-width:78px;text-align:right;padding:3px 6px;font-size:11px;font-family:monospace;color:var(--green)">${vcf?vcf.toFixed(6):'—'}</span></td>
                <td style="background:rgba(79,191,122,.12)"><span id="gsv-${i}" class="calc-cell" style="display:block;min-width:72px;text-align:right;padding:3px 6px;font-size:12px;font-family:monospace">${gsv>0?gsv.toFixed(3):'—'}</span></td>
                <td style="background:#d4edd4"><span id="gsvbbl-${i}" class="calc-cell" style="display:block;min-width:80px;text-align:right;padding:3px 6px;font-size:12px;font-family:monospace;font-weight:700;color:var(--green)">${gsv>0?gsvBbl.toFixed(2):'—'}</span></td>
              </tr>`;}).join('')}
            <tr class="total-row">
              <td>TOTAL</td>
              <td></td><td></td>
              <td><span id="total-tov">${fmt(totalTOV)}</span></td>
              <td></td>
              <td><span id="total-fw">${fmt(totalFW)}</span></td>
              <td style="background:rgba(67,184,166,.1)"><span id="total-gov">${fmt(totalGOV)}</span></td>
              <td style="background:#d4ecf7;font-weight:700;color:var(--sea)"><span id="total-govbbl">${totalGOV>0?fmt(totalGOV*6.289812):''}</span></td>
              <td></td><td></td><td></td>
              <td style="background:rgba(79,191,122,.12)"></td>
              <td style="background:rgba(79,191,122,.12)"><span id="total-gsv">${fmt(totalGSV)}</span></td>
              <td style="background:#d4edd4;font-weight:700;color:var(--green)"><span id="total-gsvbbl">${totalGSV>0?fmt(totalGSV*6.289812):''}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- PROPIEDADES PARA CONVERSIÓN -->
    <div class="card">
      <div class="card-title">Propiedades para Conversión de Cantidades</div>
      <div class="info-box" style="margin-bottom:12px">
        Los valores API, temperatura y BS&W se calculan automáticamente como promedio ponderado por GOV de los tanques.
        Puede sobreescribirlos manualmente si el laboratorio reporta valores distintos.
      </div>
      <div class="form-row form-row-3">
        <div class="field">
          <label class="field-label">Temp. promedio observada (°${tempUnit})</label>
          <input class="field-input" type="number" step="0.01"
            value="${d.avgTemp !== undefined && d.avgTemp !== '' ? d.avgTemp : (tempUnit==='C'?(wAvgTemp-32)/1.8:wAvgTemp).toFixed(2)}"
            placeholder="${(tempUnit==='C'?(wAvgTemp-32)/1.8:wAvgTemp).toFixed(2)}"
            data-action="save-field" data-ctx="${ctx}" data-field="avgTemp">
          <span class="field-hint">Prom. ponderado: ${(tempUnit==='C'?(wAvgTemp-32)/1.8:wAvgTemp).toFixed(3)} °${tempUnit} → ${wAvgTemp.toFixed(2)} °F</span>
        </div>
        <div class="field">
          <label class="field-label">API Gravity @60°F</label>
          <input class="field-input" type="number" step="0.1"
            value="${d.avgApi !== undefined && d.avgApi !== '' ? d.avgApi : wAvgApi.toFixed(1)}"
            placeholder="${wAvgApi.toFixed(1)}"
            data-action="save-field" data-ctx="${ctx}" data-field="avgApi">
          <span class="field-hint">Prom. ponderado: ${wAvgApi.toFixed(2)} °API</span>
        </div>
        <div class="field">
          <label class="field-label">BS&W promedio (%)</label>
          <input class="field-input" type="number" step="0.01"
            value="${d.avgBsw !== undefined && d.avgBsw !== '' ? d.avgBsw : wAvgBsw.toFixed(3)}"
            placeholder="${wAvgBsw.toFixed(3)}"
            data-action="save-field" data-ctx="${ctx}" data-field="avgBsw">
          <span class="field-hint">Prom. ponderado: ${wAvgBsw.toFixed(4)} %</span>
        </div>
      </div>
      ${q ? `
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:8px">
        <div style="background:var(--paper);border:1px solid var(--line);border-radius:var(--r);padding:10px;text-align:center">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">VCF @60°F</div>
          <div style="font-size:14px;font-weight:700;font-family:monospace;color:var(--sea)">${q.vcf60F.toFixed(7)}</div>
        </div>
        <div style="background:var(--paper);border:1px solid var(--line);border-radius:var(--r);padding:10px;text-align:center">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">VCF @15°C</div>
          <div style="font-size:14px;font-weight:700;font-family:monospace;color:var(--sea)">${q.vcf15C.toFixed(7)}</div>
        </div>
        <div style="background:var(--paper);border:1px solid var(--line);border-radius:var(--r);padding:10px;text-align:center">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">VCF @20°C</div>
          <div style="font-size:14px;font-weight:700;font-family:monospace;color:var(--sea)">${q.vcf20C.toFixed(7)}</div>
        </div>
        <div style="background:var(--paper);border:1px solid var(--line);border-radius:var(--r);padding:10px;text-align:center">
          <div style="font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">Densidad @15°C</div>
          <div style="font-size:14px;font-weight:700;font-family:monospace;color:var(--sea)">${q.rho15.toFixed(4)} kg/m³</div>
        </div>
      </div>` : ''}
    </div>

    <!-- RESUMEN DE CANTIDADES ENTREGADAS -->
    <div class="card" style="padding:0;overflow:hidden">
      <div style="background:var(--panel);color:var(--amber);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.08)">
        📊 Resumen de Cantidades — ${title}
      </div>
      ${!q ? `<div class="warn-box" style="margin:12px 16px">Ingrese API, temperatura y BS&W (en los tanques o en "Propiedades para Conversión") para calcular todas las cantidades.</div>` : ''}
      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th style="text-align:left;min-width:260px">Cantidad</th>
              <th style="min-width:110px">Valor</th>
              <th style="min-width:70px">Unidad</th>
              <th style="text-align:left;font-size:10px;color:var(--muted)">Norma / Fórmula</th>
            </tr>
          </thead>
          <tbody>
            <!-- Bloque GOV -->
            <tr style="background:var(--panel2)">
              <td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:5px 10px;text-transform:uppercase;letter-spacing:.06em">Volumen Observado — API MPMS 12.1</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--ink)">TOV — Total Observed Volume</td>
              <td class="calc-cell">${fmt(totalTOV)}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">Suma directa de tanques</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--ink)">Free Water (FW)</td>
              <td class="calc-cell">${fmt(totalFW)}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">Agua libre total en fondos</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--ink)">GOV — Gross Observed Volume</td>
              <td class="calc-cell">${fmt(totalGOV)}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">TOV − FW</td>
            </tr>

            <!-- Factores de conversión -->
            <tr style="background:var(--panel2)">
              <td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:5px 10px;text-transform:uppercase;letter-spacing:.06em">Factores de Corrección — API MPMS 11.1 (Tabla 6A Crudo)</td>
            </tr>
            <tr style="background:rgba(67,184,166,.1)">
              <td style="font-weight:700;color:var(--sea)">Densidad @15°C (ρ₁₅)</td>
              <td class="calc-cell" style="color:var(--sea)">${q ? fmt(q.rho15, 4) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">kg/m³</td>
              <td style="color:var(--muted);font-size:11px">141.5 / (API + 131.5) × 999.016</td>
            </tr>
            <tr style="background:rgba(67,184,166,.1)">
              <td style="font-weight:700;color:var(--sea)">CTL Tabla 11 / VCF @60°F (15.556°C)</td>
              <td class="calc-cell" style="color:var(--sea);font-family:monospace">${q ? q.vcf60F.toFixed(7) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">—</td>
              <td style="color:var(--muted);font-size:11px">API MPMS 11.1 Tabla 6A — ref. 60°F</td>
            </tr>
            <tr style="background:rgba(67,184,166,.1)">
              <td style="font-weight:700;color:var(--sea)">CTL Tabla 13 / VCF @15°C</td>
              <td class="calc-cell" style="color:var(--sea);font-family:monospace">${q ? q.vcf15C.toFixed(7) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">—</td>
              <td style="color:var(--muted);font-size:11px">API MPMS 11.1 Tabla 6A — ref. 15°C</td>
            </tr>
            <tr style="background:rgba(67,184,166,.1)">
              <td style="font-weight:700;color:var(--sea)">VCF @20°C</td>
              <td class="calc-cell" style="color:var(--sea);font-family:monospace">${q ? q.vcf20C.toFixed(7) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">—</td>
              <td style="color:var(--muted);font-size:11px">API MPMS 11.1 Tabla 6A — ref. 20°C</td>
            </tr>

            <!-- GSV -->
            <tr style="background:var(--panel2)">
              <td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:5px 10px;text-transform:uppercase;letter-spacing:.06em">Volumen Estándar (GSV / NSV)</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--sea)">GSV @60°F — Gross Standard Volume</td>
              <td class="calc-cell" style="color:var(--sea)">${q ? fmt(q.gsv60F) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">GOV × CTL(T11)</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--sea)">GSV @60°F en Barriles</td>
              <td class="calc-cell" style="color:var(--sea)">${q ? fmt(q.bbl60F) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">BBL</td>
              <td style="color:var(--muted);font-size:11px">GSV(m³) × 6.289811</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--sea)">m³ @15°C — GSV Tabla 13</td>
              <td class="calc-cell" style="color:var(--sea)">${q ? fmt(q.gsv15C) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">GOV × CTL(T13)</td>
            </tr>
            <tr>
              <td style="font-weight:700;color:var(--sea)">m³ @20°C</td>
              <td class="calc-cell" style="color:var(--sea)">${q ? fmt(q.gsv20C) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">GOV × VCF(20°C)</td>
            </tr>
            <tr>
              <td style="font-weight:600;color:var(--ink)">NSV @60°F — Net Standard Volume</td>
              <td class="calc-cell">${q ? fmt(q.nsv60F) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">GSV@60°F × (1 − BS&W%)</td>
            </tr>
            <tr>
              <td style="font-weight:600;color:var(--ink)">NSV @15°C</td>
              <td class="calc-cell">${q ? fmt(q.nsv15C) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">m³</td>
              <td style="color:var(--muted);font-size:11px">GSV@15°C × (1 − BS&W%)</td>
            </tr>

            <!-- Masa -->
            <tr style="background:var(--panel2)">
              <td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:5px 10px;text-transform:uppercase;letter-spacing:.06em">Masa — API MPMS 11.1 / ASTM D1250</td>
            </tr>
            <tr style="background:var(--panel)">
              <td style="color:var(--amber);font-weight:700">TM Vacío — Metric Tons (vacuum)</td>
              <td class="calc-cell" style="color:var(--amber)">${q ? fmt(q.tmVac) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">MT</td>
              <td style="color:var(--muted);font-size:11px">NSV@15°C × ρ₁₅ / 1000</td>
            </tr>
            <tr style="background:var(--panel)">
              <td style="color:var(--amber);font-weight:700">TM Aire — Metric Tons (air)</td>
              <td class="calc-cell" style="color:var(--amber)">${q ? fmt(q.tmAir) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">MT</td>
              <td style="color:var(--muted);font-size:11px">TM Vac − 0.0011 × NSV@15°C</td>
            </tr>
            <tr style="background:var(--panel)">
              <td style="color:#a0b4c0;font-weight:700">Long Tons</td>
              <td class="calc-cell" style="color:#a0b4c0">${q ? fmt(q.longTons) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">LT</td>
              <td style="color:var(--muted);font-size:11px">TM Aire ÷ 1.016047</td>
            </tr>
            <tr style="background:var(--panel)">
              <td style="color:#a0b4c0;font-weight:700">Short Tons</td>
              <td class="calc-cell" style="color:#a0b4c0">${q ? fmt(q.shortTons) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">ST</td>
              <td style="color:var(--muted);font-size:11px">TM Aire ÷ 0.90718474</td>
            </tr>
            <tr style="background:var(--panel)">
              <td style="color:#a0b4c0;font-weight:700">US Gallons @60°F</td>
              <td class="calc-cell" style="color:#a0b4c0">${q ? fmt(q.gallons, 0) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">US gal</td>
              <td style="color:var(--muted);font-size:11px">BBL × 42</td>
            </tr>
            <tr style="background:var(--panel)">
              <td style="color:#a0b4c0;font-weight:700">Factor BBL / TM Aire</td>
              <td class="calc-cell" style="color:#a0b4c0;font-family:monospace">${q && q.tmAir ? fmt(q.bbl60F / q.tmAir, 6) : '—'}</td>
              <td style="color:var(--muted);font-size:11px">BBL/MT</td>
              <td style="color:var(--muted);font-size:11px">Factor de conversión operacional</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Notas</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px" placeholder="Observaciones de medición..." data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>
    ${isFin ? buildUllageDelta(d, mod, ctx, tanks, vcfTabla) : ''}`;
}

function buildUllageDelta(d, mod, ctx, finTanks, vcfTabla) {
  const ctxObj = JSON.parse(decodeURIComponent(ctx));
  const op = getOp(ctxObj.opId);
  if (!op) return '';
  const order = resolveModuleOrder(op);
  const inicialKeys = order.filter(k => k === 'ullage-inicial' || moduleType(k) === 'ullage-inicial');
  if (!inicialKeys.length) return `
    <div class="card" style="background:rgba(255,193,7,.07);border:1px dashed rgba(255,193,7,.3);padding:14px 18px;color:var(--muted);font-size:13px">
      ℹ️ Agrega un módulo <strong>Ullage Inicial</strong> a esta operación para calcular el Δ transferido.
    </div>`;

  const pairedKey = d.pairedWith || '';
  const mods = op.modules || {};
  const iniD = pairedKey
    ? (mods[pairedKey] || (op.type ? (initModuleData(op.type)[pairedKey] || null) : null))
    : null;

  // Helper: compute totals from a set of tanks + module data
  function ullageQuantities(tankList, modData) {
    const tanks = tankList || [];
    const totalTOV = ullageTotal(tanks, 'tov');
    const totalFW  = ullageTotal(tanks, 'fw');
    const totalGOV = Math.max(0, totalTOV - totalFW);
    const govTanks = tanks.filter(t => parseFloat(t.gov || (parseFloat(t.tov||0) - parseFloat(t.fw||0))) > 0 || parseFloat(t.tov||0) > 0);
    const govForAvg = govTanks.reduce((s,t) => s + Math.max(0, (parseFloat(t.tov)||0)-(parseFloat(t.fw)||0)), 0) || 1;
    const tUnit = modData?.tempUnit || 'F';
    const toFu = v => tUnit === 'C' ? v * 1.8 + 32 : v;
    const wAvgTemp = govTanks.reduce((s,t) => s + toFu(parseFloat(t.temp)||0)*Math.max(0,(parseFloat(t.tov)||0)-(parseFloat(t.fw)||0)), 0) / govForAvg;
    const wAvgApi  = govTanks.reduce((s,t) => s + (parseFloat(t.api)||0)*Math.max(0,(parseFloat(t.tov)||0)-(parseFloat(t.fw)||0)), 0) / govForAvg;
    const wAvgBsw  = govTanks.reduce((s,t) => s + (parseFloat(t.bsw)||0)*Math.max(0,(parseFloat(t.tov)||0)-(parseFloat(t.fw)||0)), 0) / govForAvg;
    const avgTempF = modData?.avgTemp != null && modData?.avgTemp !== '' ? toFu(parseFloat(modData.avgTemp)) : wAvgTemp;
    const avgApi   = parseFloat(modData?.avgApi)  || wAvgApi;
    const avgBsw   = (modData?.avgBsw !== '' && modData?.avgBsw != null) ? parseFloat(modData.avgBsw) : wAvgBsw;
    const tabla    = modData?.vcfTabla || vcfTabla || '6A';
    const q = calcAllQuantities(totalGOV, avgTempF, avgApi, avgBsw, tabla);
    return { totalTOV, totalFW, totalGOV, avgApi, avgTempF, avgBsw, q };
  }

  const ini = iniD ? ullageQuantities(iniD.tanks, iniD) : null;
  const fin = ullageQuantities(finTanks, d);

  const sel = `
    <div class="card" style="padding:12px 16px">
      <div class="card-title" style="margin-bottom:10px">🔗 Comparar con Ullage Inicial</div>
      <select data-action="save-field" data-ctx="${ctx}" data-field="pairedWith"
        style="width:300px;padding:7px 10px;border:1px solid var(--line);border-radius:var(--r);background:var(--bg);color:var(--fg);font-size:13px">
        <option value="">— Seleccionar ullage inicial —</option>
        ${inicialKeys.map(k => {
          const lbl = MODULE_META[k]?.label || moduleLabel(op, k);
          return `<option value="${k}" ${pairedKey===k?'selected':''}>${lbl}</option>`;
        }).join('')}
      </select>
    </div>`;

  if (!pairedKey || !iniD) return sel;

  // Direction: delivery = buque madre entrega (Ini − Fin), reception = receptor recibe (Fin − Ini)
  const isReception = d._direction === 'reception';
  const sign = isReception ? -1 : 1;
  const dGOV   = sign * (ini.totalGOV - fin.totalGOV);
  const dGSV60 = ini.q && fin.q ? sign * (ini.q.gsv60F - fin.q.gsv60F) : null;
  const dBBL   = ini.q && fin.q ? sign * (ini.q.bbl60F - fin.q.bbl60F) : null;
  const dNSV   = ini.q && fin.q ? sign * (ini.q.nsv60F - fin.q.nsv60F) : null;
  const dTM    = ini.q && fin.q ? sign * (ini.q.tmAir  - fin.q.tmAir)  : null;

  const fv = (v, dec=3) => v != null ? (v >= 0 ? v.toFixed(dec) : `(${Math.abs(v).toFixed(dec)})`) : '—';
  const fc = (v, dec=3) => v != null && v > 0 ? `<strong style="color:var(--green)">${v.toFixed(dec)}</strong>` : fv(v, dec);
  const hdr = (txt, sub='') => `<th style="font-size:11px;text-align:right;padding:8px 12px">${txt}${sub?`<br><span style="font-weight:400;color:var(--muted);font-size:10px">${sub}</span>`:''}`;
  const row = (label, ini_v, fin_v, delta, dec=3, highlight=false) => `
    <tr${highlight?' style="background:rgba(76,175,61,.07)"':''}>
      <td style="font-weight:600;color:var(--ink);font-size:12px;padding:6px 12px">${label}</td>
      <td style="text-align:right;font-family:monospace;font-size:12px;padding:6px 12px">${fv(ini_v,dec)}</td>
      <td style="text-align:right;font-family:monospace;font-size:12px;padding:6px 12px">${fv(fin_v,dec)}</td>
      <td style="text-align:right;font-family:monospace;font-size:12px;padding:6px 12px;${highlight?'font-weight:700;font-size:13px':''}">${fc(delta,dec)}</td>
    </tr>`;

  const iniLbl = MODULE_META[pairedKey]?.label || moduleLabel(op, pairedKey);
  const deltaIcon  = isReception ? '⇧' : '⇩';
  const deltaTitle = isReception ? 'Recibido por buque receptor' : 'Entregado por buque madre';
  const deltaFormula = isReception ? 'Fin − Ini' : 'Ini − Fin';

  return sel + `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="background:${isReception?'#0d1e2e':'#0d2e1a'};color:${isReception?'#4c9faf':'#4caf7d'};font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:10px 16px;border-bottom:1px solid rgba(255,255,255,.08)">
        ${deltaIcon} Δ ${deltaTitle} — ${iniLbl} → ${d._label || 'Ullage Final'}
      </div>
      <table style="width:100%;border-collapse:collapse">
        <thead>
          <tr style="background:var(--panel)">
            <th style="text-align:left;font-size:11px;padding:8px 12px;min-width:220px">Cantidad</th>
            ${hdr(iniLbl,'Antes')}</th>
            ${hdr('Ullage Final','Después')}</th>
            ${hdr('Δ ' + (isReception ? 'Recibido' : 'Entregado'), deltaFormula)}</th>
          </tr>
        </thead>
        <tbody>
          <tr style="background:var(--panel2)"><td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:4px 12px;text-transform:uppercase;letter-spacing:.06em">Volumen Observado</td></tr>
          ${row('GOV (m³ observado)', ini.totalGOV||0, fin.totalGOV||0, dGOV)}
          <tr style="background:var(--panel2)"><td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:4px 12px;text-transform:uppercase;letter-spacing:.06em">Volumen Estándar — GSV</td></tr>
          ${row('GSV @60°F (m³)', ini.q?.gsv60F, fin.q?.gsv60F, dGSV60, 3, true)}
          ${row('GSV @60°F (BBL)', ini.q?.bbl60F, fin.q?.bbl60F, dBBL, 2, true)}
          <tr style="background:var(--panel2)"><td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:4px 12px;text-transform:uppercase;letter-spacing:.06em">Net Standard Volume — NSV @60°F</td></tr>
          ${row('NSV @60°F (m³) — neto BS&W', ini.q?.nsv60F, fin.q?.nsv60F, dNSV, 3, true)}
          <tr style="background:var(--panel2)"><td colspan="4" style="font-size:10px;font-weight:700;color:var(--muted);padding:4px 12px;text-transform:uppercase;letter-spacing:.06em">Masa</td></tr>
          ${row('TM Aire (MT)', ini.q?.tmAir, fin.q?.tmAir, dTM, 3)}
        </tbody>
      </table>
      ${(!ini.q || !fin.q) ? `<div class="warn-box" style="margin:10px 14px">Ingrese API y temperatura en ambos ullages para calcular GSV.</div>` : ''}
    </div>`;
}

// ===== MODULE: VEF =====
function buildVEF(d, ctx) {
  const vefVal = calcVEF(d.shoreGSV, d.vesselGSV);
  const vefNum = parseFloat(vefVal);
  let criteria = '', criteriaClass = '';
  if (vefVal) {
    if (vefNum >= 0.998 && vefNum <= 1.002) { criteria = '✔ Dentro de criterio MPMS 17.9 (±0.2%)'; criteriaClass = 'ok'; }
    else { criteria = '⚠ Fuera de criterio MPMS 17.9 (±0.2%) — revisar'; criteriaClass = 'warn'; }
  }
  const voyages = d.voyages || [];

  return `
    <div class="module-title">⚖️ VEF — Vessel Experience Factor</div>
    <div class="module-subtitle">MPMS 17.9 — Factor de experiencia del buque para reconciliación de figuras</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">
      <div>
        <div class="card">
          <div class="card-title">Figuras del Viaje</div>
          <div class="vef-grid" style="grid-template-columns:1fr 1fr">
            <div class="vef-figure">
              <div class="vef-figure-lbl">GSV Tierra (m³)</div>
              <input class="tbl-input" style="font-size:18px;font-weight:700;text-align:center" type="number" step="0.001" value="${d.shoreGSV||''}" placeholder="0.000" data-action="save-field" data-ctx="${ctx}" data-field="shoreGSV" id="vef-shore">
            </div>
            <div class="vef-figure">
              <div class="vef-figure-lbl">GSV Buque (m³)</div>
              <input class="tbl-input" style="font-size:18px;font-weight:700;text-align:center" type="number" step="0.001" value="${d.vesselGSV||''}" placeholder="0.000" data-action="save-field" data-ctx="${ctx}" data-field="vesselGSV" id="vef-vessel">
            </div>
          </div>
          <div class="vef-summary" style="margin-top:12px">
            <div class="vef-label">VEF Calculado</div>
            <div class="vef-result" id="vef-result">${vefVal || '—'}</div>
            ${criteria ? `<div class="vef-criteria ${criteriaClass}">${criteria}</div>` : ''}
          </div>
        </div>
        <div class="card">
          <div class="card-title">Notas</div>
          <textarea class="field-textarea" style="width:100%;min-height:80px" placeholder="Observaciones VEF..." data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
        </div>
      </div>
      <div class="card">
        <div class="card-title">Histórico de Viajes</div>
        <div style="margin-bottom:10px;display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:8px;align-items:end">
          <div class="field"><label class="field-label">Viaje</label><input class="field-input" id="vef-h-voyage" placeholder="Ej: V-001"></div>
          <div class="field"><label class="field-label">GSV Tierra</label><input class="field-input" id="vef-h-shore" type="number" step="0.001"></div>
          <div class="field"><label class="field-label">GSV Buque</label><input class="field-input" id="vef-h-vessel" type="number" step="0.001"></div>
          <button class="btn btn-secondary" data-action="vef-add-voyage" data-ctx="${ctx}">+</button>
        </div>
        <div class="tbl-wrap vef-history">
          <table>
            <thead><tr><th>Viaje</th><th>GSV Tierra</th><th>GSV Buque</th><th>VEF</th><th></th></tr></thead>
            <tbody>
              ${voyages.length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:16px">Sin viajes previos</td></tr>' : ''}
              ${voyages.map((v,i) => {
                const vf = calcVEF(v.shore, v.vessel);
                return `<tr>
                  <td>${v.voyage}</td>
                  <td class="calc-cell">${parseFloat(v.shore).toFixed(3)}</td>
                  <td class="calc-cell">${parseFloat(v.vessel).toFixed(3)}</td>
                  <td class="calc-cell">${vf}</td>
                  <td><button class="btn btn-ghost btn-icon" data-action="vef-rm-voyage" data-ctx="${ctx}" data-idx="${i}">✕</button></td>
                </tr>`;
              }).join('')}
              ${voyages.length > 1 ? `<tr class="total-row"><td>PROMEDIO</td><td></td><td></td><td>${(voyages.reduce((s,v)=>s+(parseFloat(calcVEF(v.shore,v.vessel))||0),0)/voyages.length).toFixed(4)}</td><td></td></tr>` : ''}
            </tbody>
          </table>
        </div>
      </div>
    </div>`;
}

// ===== MODULE: TIME LOG =====
function emptyTLEvent() {
  return { date:'', initial:'', final:'', event:'', comment:'' };
}

function buildTimeLog(d, ctx) {
  // Migrate legacy events (datetime/type/desc/rate) to new format on first render
  const rawEvents = d.events || [];
  const events = rawEvents.map(e => {
    if (e.initial !== undefined) return e; // already new format
    // legacy: {datetime, type, desc, rate}
    const dt = e.datetime ? new Date(e.datetime) : null;
    const dateStr = dt ? dt.toISOString().slice(0,10) : '';
    const hhmm = dt ? String(dt.getHours()).padStart(2,'0') + String(dt.getMinutes()).padStart(2,'0') : '';
    const typeMap = { start:'Inicio Bombeo', stop:'Parada de bombeo', resume:'Reanuda bombeo', complete:'Completado', note:'Nota' };
    return { date: dateStr, initial: hhmm, final: '', event: typeMap[e.type] || e.desc || '', comment: e.rate ? `Caudal: ${e.rate} m³/h` : '' };
  });

  const rowHTML = events.map((e, i) => `
    <tr>
      <td style="width:110px">
        <input class="tl-cell" type="date" value="${e.date||''}"
          data-action="tl-save-row" data-ctx="${ctx}" data-idx="${i}" data-field="date">
      </td>
      <td style="width:80px">
        <input class="tl-cell tl-time" type="text" maxlength="4" value="${e.initial||''}" placeholder="HHMM"
          data-action="tl-save-row" data-ctx="${ctx}" data-idx="${i}" data-field="initial">
      </td>
      <td style="width:80px">
        <input class="tl-cell tl-time" type="text" maxlength="4" value="${e.final||''}" placeholder="HHMM"
          data-action="tl-save-row" data-ctx="${ctx}" data-idx="${i}" data-field="final">
      </td>
      <td>
        <input class="tl-cell" type="text" value="${(e.event||'').replace(/"/g,'&quot;')}" placeholder="Descripción del evento..."
          data-action="tl-save-row" data-ctx="${ctx}" data-idx="${i}" data-field="event">
      </td>
      <td style="background:rgba(46,90,130,0.08)">
        <input class="tl-cell tl-comment" type="text" value="${(e.comment||'').replace(/"/g,'&quot;')}" placeholder="Comentario Loss Control..."
          data-action="tl-save-row" data-ctx="${ctx}" data-idx="${i}" data-field="comment">
      </td>
      <td style="width:32px;text-align:center">
        <button class="btn-icon-sm" data-action="tl-del-row" data-ctx="${ctx}" data-idx="${i}" title="Eliminar fila">✕</button>
      </td>
    </tr>`).join('');

  // Cálculo de tiempos desde los eventos
  const toDate = (ds, hhmm) => { if (!ds || !hhmm || String(hhmm).replace(/\D/g,'').length < 3) return null; const h = String(hhmm).replace(/\D/g,'').padStart(4,'0'); const dt = new Date(ds + 'T' + h.slice(0,2) + ':' + h.slice(2,4) + ':00'); return isNaN(dt) ? null : dt; };
  let first = null, last = null;
  events.forEach(e => { const a = toDate(e.date, e.initial); const b = toDate(e.date, e.final) || a; if (a && (!first || a < first)) first = a; if (b && (!last || b > last)) last = b; });
  const totalH = (first && last && last > first) ? (last - first) / 3600000 : null;
  const lt = d.laytime || {};
  const allowedH = parseFloat(lt.allowedH), rate = parseFloat(lt.rateDay);
  const excessH = (totalH != null && !isNaN(allowedH)) ? totalH - allowedH : null;
  const demurrage = (excessH != null && !isNaN(rate) && excessH > 0) ? excessH / 24 * rate : 0;
  const despatch  = (excessH != null && !isNaN(rate) && excessH < 0) ? (-excessH) / 24 * (rate / 2) : 0;
  const fmtH = h => h == null ? '—' : `${Math.floor(Math.abs(h))}h ${Math.round((Math.abs(h) % 1) * 60)}m`;
  const fmtUsd = v => v ? '$' + Math.round(v).toLocaleString('en-US') : '$0';

  return `
    <div class="module-title">⏱️ Time Log / Statement of Facts</div>
    <div class="module-subtitle">Cronograma de eventos — SOF con comentarios ACI Loss Control</div>
    <div class="card" style="padding:0;overflow:hidden">
      <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px">
        <div class="card-title" style="margin:0">Registro de Eventos</div>
        <button class="btn btn-primary btn-sm" data-action="tl-add-row" data-ctx="${ctx}">＋ Agregar Fila</button>
      </div>
      <div style="overflow-x:auto">
        <table class="tl-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Hora Ini</th>
              <th>Hora Fin</th>
              <th>Evento</th>
              <th style="background:rgba(46,90,130,0.15)">Comentarios ACI Loss Control</th>
              <th></th>
            </tr>
          </thead>
          <tbody id="tl-body-${ctx}">
            ${rowHTML || `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px;font-size:13px">
              Sin eventos. Haga clic en "＋ Agregar Fila" para comenzar.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title">Cálculo de Tiempos · Laytime / Demurrage</div>
      <div class="form-row form-row-3">
        <div class="field"><label class="field-label">Laytime permitido (horas)</label>
          <input class="field-input" type="number" step="0.1" value="${lt.allowedH||''}" placeholder="Ej: 36"
            data-action="tl-laytime" data-ctx="${ctx}" data-field="allowedH"></div>
        <div class="field"><label class="field-label">Tasa demurrage (USD/día)</label>
          <input class="field-input" type="number" step="1" value="${lt.rateDay||''}" placeholder="Ej: 25000"
            data-action="tl-laytime" data-ctx="${ctx}" data-field="rateDay"></div>
        <div class="field"><label class="field-label">Despatch = ½ demurrage</label>
          <input class="field-input" value="por saved time" disabled style="opacity:.6"></div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:14px">
        <div class="discharge-kpi"><div class="discharge-kpi-val">${fmtH(totalH)}</div><div class="discharge-kpi-lbl">Tiempo total (eventos)</div></div>
        <div class="discharge-kpi"><div class="discharge-kpi-val" style="color:${excessH!=null&&excessH>0?'var(--red)':'var(--sea)'}">${excessH==null?'—':(excessH>0?'+':'−')+fmtH(excessH)}</div><div class="discharge-kpi-lbl">${excessH!=null&&excessH>0?'Exceso (demurrage)':'Ahorro (despatch)'}</div></div>
        <div class="discharge-kpi"><div class="discharge-kpi-val" style="color:var(--red)">${fmtUsd(demurrage)}</div><div class="discharge-kpi-lbl">Demurrage estimado</div></div>
        <div class="discharge-kpi"><div class="discharge-kpi-val" style="color:var(--green)">${fmtUsd(despatch)}</div><div class="discharge-kpi-lbl">Despatch estimado</div></div>
      </div>
      <div style="font-size:11px;color:var(--muted);margin-top:8px">Tiempo total = desde el primer evento hasta el último. Estimación referencial; el laytime contractual puede excluir interrupciones.</div>
    </div>

    <div class="card" style="margin-top:16px">
      <div class="card-title">Observaciones Generales</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px" placeholder="Notas adicionales del inspector ACI Loss Control..."
        data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: DISCHARGE RECORD =====
function buildDischargeRecord(d, ctx) {
  const log = d.pumpLog || [];
  const totalQty = log.reduce((s,r) => s + (parseFloat(r.qty)||0), 0);
  return `
    <div class="module-title">📋 Vessel Discharge Record</div>
    <div class="module-subtitle">Registro de descarga — cantidades y flujo de bombeo</div>
    <div class="card">
      <div class="card-title">Datos B/L (Bill of Lading)</div>
      <div class="form-row form-row-3">
        <div class="field">
          <label class="field-label">Cantidad B/L (m³)</label>
          <input class="field-input" type="number" step="0.001" value="${d.bl?.qty||''}" placeholder="0.000" data-action="save-nested" data-ctx="${ctx}" data-obj="bl" data-field="qty">
        </div>
        <div class="field">
          <label class="field-label">API @60°F</label>
          <input class="field-input" type="number" step="0.1" value="${d.bl?.api||''}" data-action="save-nested" data-ctx="${ctx}" data-obj="bl" data-field="api">
        </div>
        <div class="field">
          <label class="field-label">BS&W (%)</label>
          <input class="field-input" type="number" step="0.01" value="${d.bl?.bsw||''}" placeholder="0.00" data-action="save-nested" data-ctx="${ctx}" data-obj="bl" data-field="bsw">
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Registro de Bombeo</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr auto;gap:8px;align-items:end;margin-bottom:12px">
        <div class="field"><label class="field-label">Hora</label><input class="field-input" type="time" id="dr-time"></div>
        <div class="field"><label class="field-label">Caudal (m³/h)</label><input class="field-input" type="number" id="dr-rate" step="0.1" placeholder="0.0"></div>
        <div class="field"><label class="field-label">Presión (bar)</label><input class="field-input" type="number" id="dr-pressure" step="0.1" placeholder="0.0"></div>
        <div class="field"><label class="field-label">Cantidad acum. (m³)</label><input class="field-input" type="number" id="dr-qty" step="0.001" placeholder="0.000"></div>
        <button class="btn btn-secondary" data-action="dr-add-row" data-ctx="${ctx}">+</button>
      </div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>Hora</th><th>Caudal (m³/h)</th><th>Presión (bar)</th><th>Cant. Acum. (m³)</th><th></th></tr></thead>
          <tbody>
            ${log.length === 0 ? '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:16px">Sin registros</td></tr>' : ''}
            ${log.map((r,i) => `<tr>
              <td>${r.time}</td>
              <td class="calc-cell">${r.rate}</td>
              <td class="calc-cell">${r.pressure}</td>
              <td class="calc-cell">${r.qty}</td>
              <td><button class="btn btn-ghost btn-icon" data-action="dr-rm-row" data-ctx="${ctx}" data-idx="${i}">✕</button></td>
            </tr>`).join('')}
            ${log.length > 0 ? `<tr class="total-row"><td>TOTAL ACUMULADO</td><td></td><td></td><td>${totalQty.toFixed(3)}</td><td></td></tr>` : ''}
          </tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Notas</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px" placeholder="Observaciones de descarga..." data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: SLOPS =====
function buildSlops(d, ctx) {
  return `
    <div class="module-title">🪣 Slops</div>
    <div class="module-subtitle">Medición de residuos / slops antes y después de la operación</div>
    <div class="slops-grid">
      ${['before','after'].map(phase => {
        const tanks = (d[phase]?.tanks || [{ name:'Slop P', ullage:'', temp:'', api:'', tov:'' },{ name:'Slop S', ullage:'', temp:'', api:'', tov:'' }]);
        return `
          <div class="card">
            <div class="card-title">${phase === 'before' ? '📥 Antes (Before)' : '📤 Después (After)'}</div>
            <div class="tbl-wrap">
              <table>
                <thead><tr><th>Tanque</th><th>Ullage (m)</th><th>Temp (°C)</th><th>API</th><th>TOV (m³)</th></tr></thead>
                <tbody>
                  ${tanks.map((t,i) => `<tr>
                    <td>${t.name}</td>
                    <td><input class="tbl-input" type="number" step="0.001" value="${t.ullage||''}" data-action="save-slop" data-ctx="${ctx}" data-phase="${phase}" data-idx="${i}" data-field="ullage"></td>
                    <td><input class="tbl-input" type="number" step="0.1" value="${t.temp||''}" data-action="save-slop" data-ctx="${ctx}" data-phase="${phase}" data-idx="${i}" data-field="temp"></td>
                    <td><input class="tbl-input" type="number" step="0.1" value="${t.api||''}" data-action="save-slop" data-ctx="${ctx}" data-phase="${phase}" data-idx="${i}" data-field="api"></td>
                    <td><input class="tbl-input" type="number" step="0.001" value="${t.tov||''}" data-action="save-slop" data-ctx="${ctx}" data-phase="${phase}" data-idx="${i}" data-field="tov"></td>
                  </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>`;
      }).join('')}
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title">Notas</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px" data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== MODULE: CHECKLIST =====
function buildChecklist(d, mod, ctx) {
  const template = mod.includes('terminal') ? CHECKLIST_TERMINAL
                 : mod.includes('alijador') ? CHECKLIST_LIGHTER
                 : CHECKLIST_VESSEL;
  // Migrate old format (plain text items, 5 sections) to new rich format (13 sections with pq)
  const isOldFormat = d.items && d.items.length && (!d.items[0].norm && !d.items[0].intro);
  const sections = (d.items && d.items.length && !isOldFormat) ? d.items : makeChecklistData(template);

  // Scoring: C=2, P=1, N=0, na=excluded
  let totPts = 0, totMax = 0, cCount = 0, pCount = 0, nCount = 0, naCount = 0;
  sections.forEach(sec => sec.items.forEach(item => {
    if (item.val === 'c')  { totPts += 2; totMax += 2; cCount++; }
    else if (item.val === 'p') { totPts += 1; totMax += 2; pCount++; }
    else if (item.val === 'n') { totMax += 2; nCount++; }
    else if (item.val === 'na') { naCount++; }
  }));
  const pct = totMax > 0 ? Math.round(totPts / totMax * 100) : null;
  const verdict = pct === null ? 'Sin evaluar' : pct >= 80 ? 'SATISFACTORIO' : pct >= 60 ? 'REGULAR' : 'DEFICIENTE';
  const verdictColor = pct === null ? 'var(--muted)' : pct >= 80 ? 'var(--green)' : pct >= 60 ? 'var(--amber)' : 'var(--red)';
  const luzR = pct !== null && pct < 60  ? '#ef4444' : '#333';
  const luzA = pct !== null && pct >= 60 && pct < 80 ? '#fbbf24' : '#333';
  const luzV = pct !== null && pct >= 80 ? '#4ade80' : '#333';

  return `
    <div class="module-title">✅ ${MODULE_META[mod]?.label || 'Checklist'} — Auditoría Inspector</div>

    <!-- CABECERA CON SEMÁFORO -->
    <div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:24px;padding:16px 20px">
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:12px;flex:1">
        <div class="field">
          <label class="field-label">Inspector auditado</label>
          <input class="field-input" value="${d.inspector||''}" placeholder="Nombre del inspector" data-action="save-field" data-ctx="${ctx}" data-field="inspector">
        </div>
        <div class="field">
          <label class="field-label">Auditor Loss Control</label>
          <input class="field-input" value="${d.auditor||''}" placeholder="Nombre del auditor" data-action="save-field" data-ctx="${ctx}" data-field="auditor">
        </div>
        <div class="field">
          <label class="field-label">Fecha de auditoría</label>
          <input class="field-input" type="date" value="${d.date||''}" data-action="save-field" data-ctx="${ctx}" data-field="date">
        </div>
        <div class="field">
          <label class="field-label">Producto</label>
          <input class="field-input" value="${d.producto||''}" placeholder="Crudo / producto refinado" data-action="save-field" data-ctx="${ctx}" data-field="producto">
        </div>
      </div>
      <!-- Semáforo de calificación -->
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex-shrink:0;min-width:110px">
        <div style="display:flex;gap:8px;margin-bottom:4px">
          <div style="width:18px;height:18px;border-radius:50%;background:${luzR};box-shadow:${luzR!=='#333'?'0 0 8px '+luzR:'none'}"></div>
          <div style="width:18px;height:18px;border-radius:50%;background:${luzA};box-shadow:${luzA!=='#333'?'0 0 8px '+luzA:'none'}"></div>
          <div style="width:18px;height:18px;border-radius:50%;background:${luzV};box-shadow:${luzV!=='#333'?'0 0 8px '+luzV:'none'}"></div>
        </div>
        <div style="font-size:26px;font-weight:700;color:${verdictColor};font-family:monospace">${pct !== null ? pct+'%' : '—'}</div>
        <div style="font-size:11px;font-weight:700;color:${verdictColor};letter-spacing:.05em">${verdict}</div>
        <div style="font-size:10px;color:var(--muted)">${totPts}/${totMax} pts</div>
      </div>
    </div>

    <!-- LEYENDA -->
    <div style="display:flex;gap:16px;align-items:center;padding:8px 4px;margin-bottom:8px;font-size:12px;flex-wrap:wrap">
      <span style="display:flex;align-items:center;gap:6px"><span style="width:22px;height:22px;border-radius:50%;background:var(--green);display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:10px">C</span> <b>Cumple</b> (2 pts)</span>
      <span style="display:flex;align-items:center;gap:6px"><span style="width:22px;height:22px;border-radius:50%;background:var(--amber);display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:10px">P</span> <b>Parcial</b> (1 pt)</span>
      <span style="display:flex;align-items:center;gap:6px"><span style="width:22px;height:22px;border-radius:50%;background:var(--red);display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:10px">N</span> <b>No cumple</b> (0 pts)</span>
      <span style="display:flex;align-items:center;gap:6px"><span style="width:22px;height:22px;border-radius:50%;background:#ccc;border:2px solid #aaa;display:inline-flex;align-items:center;justify-content:center;color:var(--muted);font-weight:700;font-size:9px">N/A</span> No aplica</span>
      <span style="color:var(--muted);font-size:11px">| ${cCount} C · ${pCount} P · ${nCount} N · ${naCount} N/A | ▶ Clic en la pregunta para ver explicación</span>
    </div>

    <!-- SECCIONES -->
    ${sections.map((sec, si) => {
      let sPts = 0, sMax = 0;
      sec.items.forEach(it => {
        if (it.val === 'c')  { sPts += 2; sMax += 2; }
        else if (it.val === 'p') { sPts += 1; sMax += 2; }
        else if (it.val === 'n') { sMax += 2; }
      });
      const sPct = sMax > 0 ? Math.round(sPts / sMax * 100) : null;
      const sBg = sPct === null ? 'var(--steel)' : sPct >= 80 ? 'var(--green)' : sPct >= 60 ? 'var(--amber)' : 'var(--red)';
      return `
      <div class="card" style="padding:0;overflow:hidden;margin-bottom:16px">
        <div style="background:var(--panel2);padding:12px 16px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
          <div>
            <div style="font-size:13px;font-weight:700;color:var(--white);margin-bottom:4px">${sec.section}</div>
            ${sec.intro ? `<div style="font-size:11px;color:rgba(255,255,255,.55);line-height:1.5;max-width:700px">${sec.intro}</div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex-shrink:0">
            <span style="background:${sBg};color:#fff;font-size:10px;font-weight:700;padding:2px 10px;border-radius:20px;white-space:nowrap">${sec.norm || ''}</span>
            ${sPct !== null ? `<span style="color:rgba(255,255,255,.6);font-size:10px">${sPts}/${sMax} pts (${sPct}%)</span>` : ''}
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px">
          <thead><tr style="background:var(--panel2)">
            <th style="width:32px;text-align:center;padding:7px 8px;color:var(--muted);font-size:10px">#</th>
            <th style="text-align:left;padding:7px 8px;color:var(--muted);font-size:10px">Pregunta de Auditoría — clic para ver explicación ▼</th>
            <th style="width:40px;text-align:center;padding:7px 4px;color:var(--green);font-size:10px">C</th>
            <th style="width:40px;text-align:center;padding:7px 4px;color:var(--amber);font-size:10px">P</th>
            <th style="width:40px;text-align:center;padding:7px 4px;color:var(--red);font-size:10px">N</th>
            <th style="width:40px;text-align:center;padding:7px 4px;color:var(--muted);font-size:10px">—</th>
            <th style="text-align:left;padding:7px 8px;color:var(--muted);font-size:10px;min-width:160px">Hallazgo / evidencia</th>
          </tr></thead>
          <tbody>
            ${sec.items.map((item, ii) => {
              const rowBg = item.val === 'c' ? 'rgba(79,191,122,.1)' : item.val === 'n' ? 'rgba(228,106,99,.12)' : item.val === 'p' ? 'rgba(212,165,74,.1)' : '';
              const circleBtn = (val, color, label) => {
                const sel = item.val === val;
                return `<td style="text-align:center;padding:8px 4px;background:${rowBg}">
                  <button style="width:28px;height:28px;border-radius:50%;border:2px solid ${sel?color:'#ddd'};background:${sel?color:'transparent'};color:${sel?'#fff':color};font-weight:700;font-size:10px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;transition:all .13s"
                    data-action="chk-set" data-ctx="${ctx}" data-si="${si}" data-ii="${ii}" data-val="${val}">${label}</button>
                </td>`;
              };
              return `<tr style="border-bottom:1px solid var(--line2)">
                <td style="text-align:center;color:var(--muted);font-size:11px;padding:10px 8px;background:${rowBg};vertical-align:top">${ii+1}</td>
                <td style="padding:10px 8px;background:${rowBg};vertical-align:top">
                  <div style="color:var(--ink);cursor:pointer;line-height:1.5" data-action="chk-toggle-pq" data-si="${si}" data-ii="${ii}">»&nbsp;${item.text}</div>
                  ${item.pq ? `<div id="pq-${si}-${ii}" style="display:none;margin-top:8px;padding:10px 12px;background:rgba(212,165,74,.1);border-left:3px solid var(--amber);border-radius:0 var(--r) var(--r) 0;font-size:11px;color:var(--ink);line-height:1.65">${item.pq}</div>` : ''}
                </td>
                ${circleBtn('c', 'var(--green)', 'C')}
                ${circleBtn('p', 'var(--amber)', 'P')}
                ${circleBtn('n', 'var(--red)',   'N')}
                ${circleBtn('na','#9ca3af',      '—')}
                <td style="padding:8px;background:${rowBg};vertical-align:top">
                  <input style="width:100%;border:1px solid var(--line);border-radius:4px;padding:4px 6px;font-size:11px;background:var(--white)" placeholder="…" value="${escHtml(item.comment||'')}" data-action="chk-comment" data-ctx="${ctx}" data-si="${si}" data-ii="${ii}">
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
    }).join('')}

    <!-- RESUMEN POR SECCIÓN -->
    <div class="card" style="padding:0;overflow:hidden">
      <div style="background:var(--panel);color:var(--amber);font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:12px 16px">Resumen por Categoría</div>
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr style="background:var(--panel2)">
          <th style="text-align:left;padding:8px 12px;color:var(--muted);font-size:10px;text-transform:uppercase">Categoría</th>
          <th style="padding:8px 12px;color:var(--muted);font-size:10px;text-transform:uppercase">Evaluados</th>
          <th style="padding:8px 12px;color:var(--muted);font-size:10px;text-transform:uppercase">Puntos</th>
          <th style="padding:8px 12px;color:var(--muted);font-size:10px;text-transform:uppercase">%</th>
          <th style="padding:8px 12px;color:var(--muted);font-size:10px;text-transform:uppercase">Estado</th>
        </tr></thead>
        <tbody>
          ${sections.map(sec => {
            let sp = 0, sm = 0, se = 0;
            sec.items.forEach(it => {
              if (it.val === 'c')  { sp += 2; sm += 2; se++; }
              else if (it.val === 'p') { sp += 1; sm += 2; se++; }
              else if (it.val === 'n') { sm += 2; se++; }
            });
            const rp = sm > 0 ? Math.round(sp / sm * 100) : null;
            const est = rp === null ? '—' : rp >= 80 ? '🟢 OK' : rp >= 60 ? '🟡 Regular' : '🔴 Deficiente';
            return `<tr style="border-bottom:1px solid var(--line2)">
              <td style="padding:9px 12px;font-size:12px">${sec.section.replace(/^\d+ — /,'')}</td>
              <td style="padding:9px 12px;text-align:center;color:var(--muted)">${se}</td>
              <td style="padding:9px 12px;text-align:center;font-family:monospace">${sp}/${sm}</td>
              <td style="padding:9px 12px;text-align:center;font-weight:700;color:${rp===null?'var(--muted)':rp>=80?'var(--green)':rp>=60?'var(--amber)':'var(--red)'}">${rp !== null ? rp+'%' : '—'}</td>
              <td style="padding:9px 12px">${est}</td>
            </tr>`;
          }).join('')}
          <tr style="background:var(--panel);font-weight:700">
            <td style="padding:10px 12px;color:var(--amber)">TOTAL</td>
            <td style="padding:10px 12px;text-align:center;color:var(--amber)">—</td>
            <td style="padding:10px 12px;text-align:center;color:var(--amber);font-family:monospace">${totPts}/${totMax}</td>
            <td style="padding:10px 12px;text-align:center;color:${verdictColor};font-size:15px">${pct !== null ? pct+'%' : '—'}</td>
            <td style="padding:10px 12px;color:${verdictColor}">${verdict}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <div class="card-title">Observaciones Generales</div>
      <textarea class="field-textarea" style="width:100%;min-height:80px" placeholder="Hallazgos, incumplimientos relevantes, acciones correctivas recomendadas…" data-action="save-field" data-ctx="${ctx}" data-field="notes">${d.notes||''}</textarea>
    </div>`;
}

// ===== DATA SAVE HELPERS =====
function getModuleRef(ctx) {
  const op = getOp(ctx.opId);
  if (!op) return null;
  if (ctx.alijoIdx !== undefined) {
    const alijo = op.alijos[ctx.alijoIdx];
    return { op, data: alijo.modules[ctx.mod], save: () => saveOp(op) };
  }
  return { op, data: op.modules[ctx.mod], save: () => saveOp(op) };
}

function saveField(ctxStr, field, value) {
  const ctx = decodeCtx(ctxStr);
  const ref = getModuleRef(ctx);
  if (!ref) return;
  ref.data[field] = value;
  ref.save();
  // VEF legacy: re-render so calculated VEF result updates immediately
  if (field === 'shoreGSV' || field === 'vesselGSV') render();
}

function saveTank(ctxStr, tankIdx, field, value) {
  const ctx = decodeCtx(ctxStr);
  const ref = getModuleRef(ctx);
  if (!ref) return;
  if (!ref.data.tanks) ref.data.tanks = TANK_NAMES.map(n => ({ name: n }));
  ref.data.tanks[tankIdx][field] = value;

  // Auto-calculate derived per-tank values
  const t = ref.data.tanks[tankIdx];
  const tov = parseFloat(t.tov) || 0;
  const fw  = parseFloat(t.fw)  || 0;
  const gov = tov > 0 ? Math.max(0, tov - fw) : 0;
  const govBbl = gov * 6.289812;
  const vcf = (t.api && t.temp) ? vcfCalc(parseFloat(t.api), parseFloat(t.temp), ref.data.vcfTabla || '6A') : null;
  const gsv = (vcf && gov > 0) ? gov * vcf : 0;
  const gsvBbl = gsv * 6.289812;
  t.gov = gov > 0 ? gov.toFixed(6) : '';
  t.gsv = gsv > 0 ? gsv.toFixed(6) : '';

  // Update DOM cells for this tank
  const setTxt = (id, val, dec) => { const el = document.getElementById(id); if (el) el.textContent = val > 0 ? val.toFixed(dec) : '—'; };
  setTxt(`gov-${tankIdx}`, gov, 3);
  setTxt(`govbbl-${tankIdx}`, govBbl, 2);
  if (vcf) setTxt(`vcf-${tankIdx}`, vcf, 6); else { const el = document.getElementById(`vcf-${tankIdx}`); if(el) el.textContent = '—'; }
  setTxt(`gsv-${tankIdx}`, gsv, 3);
  setTxt(`gsvbbl-${tankIdx}`, gsvBbl, 2);

  // Recalculate all-tank totals
  const tanks = ref.data.tanks;
  const totalTOV = ullageTotal(tanks, 'tov');
  const totalFW  = ullageTotal(tanks, 'fw');
  const totalGOV = tanks.reduce((s, t) => { const g = parseFloat(t.gov)||0; return s+g; }, 0);
  const totalGSV = tanks.reduce((s, t) => { const g = parseFloat(t.gsv)||0; return s+g; }, 0);
  const setTotal = (id, val, dec=3) => { const el = document.getElementById(id); if(el) el.textContent = val > 0 ? val.toFixed(dec) : ''; };
  setTotal('total-tov', totalTOV);
  setTotal('total-fw', totalFW);
  setTotal('total-gov', totalGOV);
  setTotal('total-govbbl', totalGOV * 6.289812, 2);
  setTotal('total-gsv', totalGSV);
  setTotal('total-gsvbbl', totalGSV * 6.289812, 2);

  ref.save();
}

function saveSlop(ctxStr, phase, idx, field, value) {
  const ctx = decodeCtx(ctxStr);
  const ref = getModuleRef(ctx);
  if (!ref) return;
  if (!ref.data[phase]) ref.data[phase] = { tanks: [] };
  if (!ref.data[phase].tanks[idx]) ref.data[phase].tanks[idx] = {};
  ref.data[phase].tanks[idx][field] = value;
  ref.save();
}

function saveNested(ctxStr, obj, field, value) {
  const ctx = decodeCtx(ctxStr);
  const ref = getModuleRef(ctx);
  if (!ref) return;
  if (!ref.data[obj]) ref.data[obj] = {};
  ref.data[obj][field] = value;
  // TCV/NSV: auto por defecto, pero si el usuario los edita a mano (para que
  // coincidan con el B/L) se marca override y no se sobrescriben.
  if (field === 'tcv') ref.data[obj]._tcvManual = (value !== '' && value != null);
  if (field === 'nsv') ref.data[obj]._nsvManual = (value !== '' && value != null);
  if (obj === 'totals' || obj.indexOf('bl') === 0) {
    const gsv = parseFloat(ref.data[obj].gsv) || 0;
    const fw  = parseFloat(ref.data[obj].fw)  || 0;
    const bsw = parseFloat(ref.data[obj].bsw) || 0;
    if (gsv > 0) {
      let newTcv = null, newNsv = null;
      if ((field === 'gsv' || field === 'fw')  && obj === 'totals' && !ref.data[obj]._tcvManual) { newTcv = (gsv + fw).toFixed(2); ref.data[obj].tcv = newTcv; }
      if ((field === 'gsv' || field === 'bsw') && !ref.data[obj]._nsvManual) { newNsv = (gsv * (1 - bsw / 100)).toFixed(2); ref.data[obj].nsv = newNsv; }
      // Refrescar en vivo inputs (nuevos) y spans (legacy) sin re-render completo
      if (newTcv !== null) document.querySelectorAll(`[data-obj="${obj}"][data-field="tcv"], [data-auto="tcv"][data-obj="${obj}"]`).forEach(el => { if (el.tagName === 'INPUT') el.value = newTcv; else el.textContent = newTcv; });
      if (newNsv !== null) document.querySelectorAll(`[data-obj="${obj}"][data-field="nsv"], [data-auto="nsv"][data-obj="${obj}"]`).forEach(el => { if (el.tagName === 'INPUT') el.value = newNsv; else el.textContent = newNsv; });
    }
  }
  ref.save();
}

// ── VAR (17.5): guardar cantidad manual y estado de bloque ──
// Guarda además un snapshot del cálculo para que el portal del cliente
// pueda mostrar el VAR sin duplicar el motor de cálculo.
function _varSnapshot(ref) {
  try { ref.data._snapshot = computeVAR(ref.op, ref.data); } catch (_) {}
}
function varSet(ctxStr, block, field, value) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data[block]) ref.data[block] = {};
  ref.data[block][field] = value;
  _varSnapshot(ref);
  ref.save();
}
function varState(ctxStr, block, value) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.states) ref.data.states = {};
  ref.data.states[block] = value;
  _varSnapshot(ref);
  ref.save();
  renderKeepScroll();
}
// Incertidumbre: guardar componente/campo + snapshot para el portal. reRender refresca resultados.
function uncSet(ctxStr, obj, field, value, reRender) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (obj) { if (!ref.data[obj]) ref.data[obj] = {}; ref.data[obj][field] = value; }
  else ref.data[field] = value;
  try { ref.data._snapshot = computeUncertainty(ref.op, ref.data); } catch (_) {}
  ref.save();
  if (reRender) renderKeepScroll();
}
// Draft Survey: setear un valor por ruta profunda (ej "initial.deduct.ballast").
function dsSet(ctxStr, path, value, reRender) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  const parts = path.split('.');
  let o = ref.data;
  for (let i = 0; i < parts.length - 1; i++) { if (!o[parts[i]]) o[parts[i]] = {}; o = o[parts[i]]; }
  o[parts[parts.length - 1]] = value;
  ref.save();
  if (reRender) renderKeepScroll();
}
// Time Log: laytime/demurrage (nested), re-render para actualizar KPIs.
function tlLaytime(ctxStr, field, value, reRender) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.laytime) ref.data.laytime = {};
  ref.data.laytime[field] = value;
  ref.save();
  if (reRender) renderKeepScroll();
}
// LOP/NOAD: cartas de protesta.
function lopSet(ctxStr, idx, field, value) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.letters) ref.data.letters = [];
  if (!ref.data.letters[idx]) ref.data.letters[idx] = {};
  ref.data.letters[idx][field] = value;
  ref.save();
}
function lopAdd(ctxStr) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.letters) ref.data.letters = [];
  ref.data.letters.push({ type:'LOP', date:new Date().toISOString().slice(0,10), by:'ACI Loss Control', to:'', subject:'', body:'', status:'emitida' });
  ref.save(); renderKeepScroll();
}
function lopRm(ctxStr, idx) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref || !Array.isArray(ref.data.letters)) return;
  ref.data.letters.splice(idx, 1);
  ref.save(); renderKeepScroll();
}
function lopAI(ctxStr, idx, btn) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  const op = ref.op, l = (ref.data.letters && ref.data.letters[idx]) || {};
  const kind = l.type === 'NOAD' ? 'Notice of Apparent Discrepancy (NOAD)' : 'Letter of Protest (LOP)';
  const prompt = `Redacta una ${kind} formal y profesional para una operación de inspección de custody transfer marítimo.\n`
    + `Operación: ${op.code||'—'} · Buque: ${op.vessel?.name||'—'} (IMO ${op.vessel?.imo||'—'}) · Producto: ${op.product?.crudeName||op.product?.type||'—'} · Cliente: ${op.client||'—'}.\n`
    + `Motivo / discrepancia: ${l.subject||'(especificar la discrepancia observada)'}.\n`
    + `Dirigida a: ${l.to||'—'} · Emitida por: ${l.by||'ACI Loss Control'} · Fecha: ${l.date||new Date().toISOString().slice(0,10)}.\n\n`
    + `Estructura: encabezado con fecha, partes y referencia de la operación; cuerpo formal describiendo objetivamente la discrepancia; reserva expresa de derechos de todas las partes; cierre con firma del inspector. En español, tono profesional marítimo, conciso. No inventes cifras ni hechos que no te di.`;
  btn.disabled = true; btn.textContent = '⏳ Redactando…';
  aciFetch('/api/consultar', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()}, body: JSON.stringify({ messages:[{role:'user',content:prompt}] }) })
    .then(r => r.json()).then(res => {
      if (res.reply) { ref.data.letters[idx].body = res.reply; ref.save(); render(); }
      else { btn.disabled = false; btn.textContent = '✍️ Redactar con IA'; alert(res.error || 'Error del servidor.'); }
    }).catch(() => { btn.disabled = false; btn.textContent = '✍️ Redactar con IA'; alert('Sin conexión al servidor.'); });
}
// Muestreo (Cap. 8): sets de muestra + flags.
function msSet(ctxStr, idx, field, value) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.samples) ref.data.samples = [];
  if (!ref.data.samples[idx]) ref.data.samples[idx] = {};
  ref.data.samples[idx][field] = value;
  ref.save();
}
function msFlag(ctxStr, field, value) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  ref.data[field] = value;
  ref.save();
}
function msAdd(ctxStr) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.samples) ref.data.samples = [];
  ref.data.samples.push({ type:'', taken:true, seal:'', custodian:'', obs:'' });
  ref.save(); renderKeepScroll();
}
function msRm(ctxStr, idx) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref || !Array.isArray(ref.data.samples)) return;
  ref.data.samples.splice(idx, 1);
  ref.save(); renderKeepScroll();
}
// Hechos de Campo: guardar celda (checkbox o texto). Sin re-render.
function hcSet(ctxStr, id, col, value) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (!ref.data.items) ref.data.items = {};
  if (!ref.data.items[id]) ref.data.items[id] = {};
  ref.data.items[id][col] = value;
  ref.save();
}
// VSRR: guardar causa/campo + snapshot para el portal cliente. reRender: refresca reconciliación.
function vsrrSet(ctxStr, obj, field, value, reRender) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  if (obj) { if (!ref.data[obj]) ref.data[obj] = {}; ref.data[obj][field] = value; }
  else ref.data[field] = value;
  try { ref.data._snapshot = computeVSRR(ref.op, ref.data); } catch (_) {}
  ref.save();
  if (reRender) renderKeepScroll();
}

// Save a tank field inside a module (used by ullage-arribo and ullage-origen)
// subObj: 'ullageOrigen' for datos-origen tanks, null for direct module.tanks
function saveUllTank(ctxStr, subObj, idx, field, value) {
  const ctx = decodeCtx(ctxStr);
  const ref = getModuleRef(ctx);
  if (!ref) return;
  const target = subObj ? (ref.data[subObj] || (ref.data[subObj] = {})) : ref.data;
  if (!target.tanks) target.tanks = TANK_NAMES.map(n => ({ name: n }));
  if (!target.tanks[idx]) target.tanks[idx] = {};
  const tk = target.tanks[idx];
  tk[field] = value;
  // TCV por tanque = GSV + FW (auto), salvo que el usuario lo edite a mano.
  if (field === 'tcv') tk._tcvManual = (value !== '' && value != null);
  if ((field === 'gsv' || field === 'fw') && !tk._tcvManual) {
    const g = parseFloat(tk.gsv) || 0, f = parseFloat(tk.fw) || 0;
    if (g || f) {
      tk.tcv = (g + f).toFixed(3);
      const elT = document.querySelector('.tbl-tcv-' + idx);
      if (elT) elT.value = tk.tcv;
    }
  }
  ref.save();
}
// Agregar/quitar tanque en tablas de ullage (sub: '' = módulo directo, o 'ullageOrigen')
function ullAddTank(ctxStr, sub) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  const target = sub ? (ref.data[sub] || (ref.data[sub] = {})) : ref.data;
  if (!target.tanks) target.tanks = [];
  target.tanks.push({ name: '', refHeight: '', measured: '', api: '', temp: '', vcf: '', gsv: '', fw: '', tcv: '' });
  ref.save();
  renderKeepScroll();
}
function ullRmTank(ctxStr, sub, idx) {
  const ref = getModuleRef(decodeCtx(ctxStr));
  if (!ref) return;
  const target = sub ? ref.data[sub] : ref.data;
  if (target && Array.isArray(target.tanks)) { target.tanks.splice(idx, 1); ref.save(); renderKeepScroll(); }
}

// ===== EVENT HANDLERS =====
function initEvents() {
  document.addEventListener('click', handleClick);
  document.addEventListener('change', handleChange);
  document.addEventListener('input', handleInput);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && document.activeElement?.id === 'chat-input') {
      e.preventDefault();
      chatSend();
    }
  });
}

function handleClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action;
  // Only close modal when clicking the overlay itself, not elements inside the modal panel
  if (a === 'close-modal-bg' && e.target.closest('[data-stop-propagation]')) return;

  if (ACI_NOM_PILOT && ['toggle-alerts','open-clientes','open-consultor','open-alertas','open-fleet','open-kb','open-module-picker'].includes(a)) return;
  if (a === 'aci-nom-sample' && ACI_NOM_PILOT) {const t=document.getElementById('aci-nom-paste');if(t)t.value=ACI_PILOT_SAMPLE;}
  else if (a === 'aci-nom-parse' && ACI_NOM_PILOT) aciPilotApplyNomination();
  else if (a === 'go-home') { state.view='home'; state.currentOpId=null; render(); }
  else if (a === 'open-consultor') { state.view='consultor'; state.currentOpId=null; render(); }
  else if (a === 'open-clientes') { state.view='clientes'; state.currentOpId=null; render(); setTimeout(loadEmpresasList, 50); }
  else if (a === 'empresa-lookup') {
    const box = document.getElementById('empresa-onboard');
    const rut = _empVal('emp-rut');
    if (!box) return;
    if (!rutValid(rut)) { box.innerHTML = '<div style="color:#e57373;font-size:12px;margin-top:8px">RUT inválido. Revisá el dígito verificador.</div>'; return; }
    box.innerHTML = '<div style="color:var(--muted);font-size:12px;margin-top:8px">Buscando…</div>';
    const tok = _aciSessionToken();
    aciFetch('/api/empresas', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':tok}, body: JSON.stringify({ action:'lookup', rut }) })
      .then(r => r.json()).then(d => {
        if (!d.valid) { box.innerHTML = '<div style="color:#e57373;font-size:12px;margin-top:8px">RUT inválido.</div>'; return; }
        box.innerHTML = d.exists ? renderExistingEmpresa(d.empresa) : renderNewEmpresa(d.rut);
      }).catch(() => { box.innerHTML = '<div style="color:#e57373;font-size:12px;margin-top:8px">Error de conexión.</div>'; });
  }
  else if (a === 'empresa-create') {
    _empPost({ action:'create', razon_social:_empVal('emp-razon'), rut:_empVal('emp-new-rut'),
      contact:{ name:_empVal('emp-c-name'), email:_empVal('emp-c-email'), password:_empVal('emp-c-pass') } }, 'emp-onboard-result');
  }
  else if (a === 'empresa-add-contact') {
    _empPost({ action:'add_contact', empresa_id:_empVal('emp-existing-id'),
      contact:{ name:_empVal('emp-c-name'), email:_empVal('emp-c-email'), password:_empVal('emp-c-pass') } }, 'emp-onboard-result');
  }
  else if (a === 'open-kb') { state.view='kb'; state.currentOpId=null; render(); }
  else if (a === 'open-alertas') { state.view='alertas'; state.currentOpId=null; render(); }
  else if (a === 'slot-toggle') {
    const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId);
    if (!op) return;
    const idx = parseInt(el.dataset.idx);
    const s = _slot(op, idx);
    if (!s.event) return;
    const nowDone = !s.done;
    s.done = nowDone;
    if (nowDone) { if (!s.ts) s.ts = _nowLocalDT(); s.markedAt = Date.now(); }
    saveOp(op); renderKeepScroll();
    // Notificar al teléfono del cliente (solo al marcar y si las alertas están activas)
    if (nowDone && op.tracking.alertsActive) {
      const label = HITO_LABEL[s.event] || 'Actualización';
      const when = _fmtDT(s.ts);
      const isFinal = s.event === 'lc_finalizado';
      const body = `✓ ${label}` + (when ? `\n🕓 ${when}` : '') +
        (isFinal ? '\n✅ Operación finalizada · informe disponible' : '');
      aciFetch('/api/push', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
        body: JSON.stringify({ action:'send', opId: op.id, title: op.vessel?.name || op.code || 'Operación',
          body, url:'/cliente', tag: 'aci-op-' + op.id }) }).catch(() => {});
    }
  }
  else if (a === 'toggle-alerts') {
    const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId);
    if (!op) return;
    op.tracking = op.tracking || { hitos:{}, tolerance:0.5 };
    op.tracking.alertsActive = !op.tracking.alertsActive;
    saveOp(op); renderKeepScroll();
  }
  else if (a === 'publish-vols') {
    const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId);
    if (!op) return;
    op.tracking = op.tracking || { hitos:{}, tolerance:0.5 };
    const perProd = _opVolMetricsPerProduct(op);
    op.tracking.volsSnapshot = { products: perProd, publishedAt: new Date().toISOString() };
    saveOp(op); renderKeepScroll();
    // Notificar al cliente que hay volúmenes publicados (por producto)
    if (op.tracking.alertsActive) {
      const n = v => (v == null || isNaN(v)) ? '—' : Math.round(v).toLocaleString('en-US');
      const pct = (bl, ch) => (bl && ch) ? ((ch - bl) / bl * 100).toFixed(3) + '%' : '—';
      const body = '📊 Volúmenes publicados\n' + perProd.map(p =>
        `${perProd.length > 1 ? p.label + ' — ' : ''}GSV BL ${n(p.blGsv)} · CL ${n(p.chGsv)} (${pct(p.blGsv, p.chGsv)})`).join('\n');
      aciFetch('/api/push', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
        body: JSON.stringify({ action:'send', opId: op.id, title: op.vessel?.name || op.code || 'Operación',
          body, url:'/cliente', tag: 'aci-vol-' + op.id }) }).catch(() => {});
    }
  }
  else if (a === 'unpublish-vols') {
    const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId);
    if (!op || !op.tracking) return;
    delete op.tracking.volsSnapshot;
    saveOp(op); renderKeepScroll();
  }
  else if (a === 'open-fleet') { state.view='fleet'; state.currentOpId=null; render(); }
  else if (a === 'fleet-filter-clear') { state.fleetClient=''; render(); }
  else if (a === 'fleet-pdf') printFleetIntel();
  else if (a === 'client-create') {
    const org      = (document.getElementById('new-client-org')?.value  || '').trim();
    const name     = (document.getElementById('new-client-name')?.value || '').trim();
    const email    = (document.getElementById('new-client-email')?.value || '').trim();
    const password = (document.getElementById('new-client-pass')?.value || '').trim();
    const res_el   = document.getElementById('client-create-result');
    if (!org || !name || !email || !password) { if (res_el) res_el.innerHTML = '<span style="color:var(--danger)">Completa empresa, nombre, email y contraseña.</span>'; return; }
    aciFetch('/api/clients', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
      body: JSON.stringify({action:'create', org, name, email, password}) })
      .then(r => r.json()).then(data => {
        if (data.ok) {
          if (res_el) res_el.innerHTML = `<div style="background:var(--line2);border-radius:8px;padding:10px 12px">
            <div style="color:var(--accent2);font-weight:600;margin-bottom:4px">✓ Acceso creado para ${org}</div>
            <div style="font-size:12px;color:var(--ink)">${name} puede ingresar en <strong>acilatam.cl/cliente</strong> con su email y contraseña.</div>
          </div>`;
          document.getElementById('new-client-org').value  = '';
          document.getElementById('new-client-name').value = '';
          document.getElementById('new-client-email').value = '';
          document.getElementById('new-client-pass').value = '';
          loadClientsList();
        } else {
          if (res_el) res_el.innerHTML = `<span style="color:var(--danger)">${data.error || 'Error al crear'}</span>`;
        }
      }).catch(() => { if (res_el) res_el.innerHTML = '<span style="color:var(--danger)">Error de conexión</span>'; });
  }
  else if (a === 'client-reset-pass') {
    const email = el.dataset.email;
    const password = prompt(`Nueva contraseña para ${email}:`);
    if (!password) return;
    aciFetch('/api/clients', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
      body: JSON.stringify({action:'reset_password', email, password}) })
      .then(r => r.json()).then(data => {
        if (data.ok) { alert('Contraseña actualizada.'); }
        else alert(data.error || 'Error');
      });
  }
  else if (a === 'client-toggle') {
    const email = el.dataset.email;
    aciFetch('/api/clients', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
      body: JSON.stringify({action:'toggle', email}) })
      .then(r => r.json()).then(data => { if (data.ok) loadClientsList(); });
  }
  else if (a === 'client-delete') {
    const email = el.dataset.email;
    if (!confirm(`¿Eliminar acceso de ${email}? Esta acción no se puede deshacer.`)) return;
    aciFetch('/api/clients', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
      body: JSON.stringify({action:'delete', email}) })
      .then(r => r.json()).then(data => { if (data.ok) loadClientsList(); });
  }
  else if (a === 'chat-send') { chatSend(); }
  else if (a === 'chat-clear') { state.chatHistory=[]; state.chatLoading=false; render(); }
  else if (a === 'chat-suggest') { const q=el.dataset.q; if(q){ if(!state.chatHistory)state.chatHistory=[]; const inp=document.getElementById('chat-input'); if(inp){inp.value=q;} else {state.chatHistory.push({role:'user',content:q});state.chatLoading=true;render();scrollChatToBottom();chatSend.call({_preset:q});} } }
  else if (a === 'open-new-op') {
    state.modal='new-op-1'; state.modalData={}; render();
    loadModalEmpresas();
  }
  else if (a === 'open-op') { state.view='op'; state.currentOpId=el.dataset.id; state.currentModule=null; state.currentAlijoIdx=0; render(); }
  else if (a === 'close-modal') { state.modal=null; render(); }
  else if (a === 'close-modal-bg') { state.modal=null; render(); }
  else if (a === 'modal-next') handleModalNext();
  else if (a === 'modal-back') { state.modal='new-op-1'; render(); }
  else if (a === 'modal-create') handleModalCreate();
  else if (a === 'select-type') { state.modalData.opType=el.dataset.type; render(); }
  else if (a === 'add-client') addClient();
  else if (a === 'remove-client') removeClient(parseInt(el.dataset.idx));
  else if (a === 'add-product') {
    const c = document.getElementById('products-container'); if (!c) return;
    const cur = Array.from(document.querySelectorAll('.product-type')).map(sel => ({ type: sel.value, crudeName: (document.querySelector(`.product-crude[data-idx="${sel.dataset.idx}"]`)?.value || '') }));
    cur.push({ type: '', crudeName: '' });
    c.innerHTML = cur.map((p, i) => buildProductBlock(p, i)).join('');
  }
  else if (a === 'remove-product') {
    const idx = parseInt(el.dataset.idx);
    const c = document.getElementById('products-container'); if (!c) return;
    const cur = Array.from(document.querySelectorAll('.product-type')).map(sel => ({ type: sel.value, crudeName: (document.querySelector(`.product-crude[data-idx="${sel.dataset.idx}"]`)?.value || '') })).filter((_, i) => i !== idx);
    c.innerHTML = cur.map((p, i) => buildProductBlock(p, i)).join('');
  }
  else if (a === 'switch-module') { state.currentModule=el.dataset.module; render(); }
  else if (a === 'switch-alijo') { state.currentAlijoIdx=parseInt(el.dataset.idx); render(); }
  else if (a === 'add-alijo') addAlijo();
  else if (a === 'open-module-picker') {
    state.modal = 'module-picker';
    state.modalData = { pickerOpId: el.dataset.opid };
    render();
  }
  else if (a === 'add-module-type') {
    e.stopPropagation();
    const op = getOp(el.dataset.opid);
    if (op) {
      const updated = addModuleToOp(op, el.dataset.type);
      saveOp(updated);
      state.modal = null;
      state.currentModule = updated.moduleOrder[updated.moduleOrder.length - 2] || updated.moduleOrder[0];
      render();
    }
  }
  else if (a === 'remove-module') {
    e.stopPropagation();
    const op = getOp(el.dataset.opid);
    const modKey = el.dataset.mod;
    if (op && modKey) {
      const updated = removeModuleFromOp(op, modKey);
      saveOp(updated);
      if (state.currentModule === modKey) state.currentModule = null;
      render();
    }
  }
  else if (a === 'km-add-att') kmAddAtt(el.dataset.ctx);
  else if (a === 'km-rm-att') kmRmAtt(el.dataset.ctx, parseInt(el.dataset.idx));
  else if (a === 'km-add-topic') kmAddTopic(el.dataset.ctx);
  else if (a === 'km-rm-topic') kmRmTopic(el.dataset.ctx, parseInt(el.dataset.idx));
  else if (a === 'km-toggle-na') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    if (!ref.data.kmDisabled) ref.data.kmDisabled = {};
    const qid = el.dataset.qid;
    ref.data.kmDisabled[qid] = !ref.data.kmDisabled[qid];
    if (!ref.data.kmDisabled[qid]) delete ref.data.kmDisabled[qid];
    ref.save(); renderKeepScroll();
  }
  else if (a === 'tl-add-event' || a === 'tl-add-row') tlAddRow(el.dataset.ctx);
  else if (a === 'tl-rm-event' || a === 'tl-del-row') tlDelRow(el.dataset.ctx, parseInt(el.dataset.idx));
  else if (a === 'doc-remove') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    const slot = el.dataset.slot; const idx = parseInt(el.dataset.idx);
    if (ref.data.docs?.[slot]) { ref.data.docs[slot].splice(idx, 1); ref.save(); render(); }
  }
  else if (a === 'vef-add-voyage') {
    const _c = decodeCtx(el.dataset.ctx); const _ref = getModuleRef(_c);
    if (!_ref) return;
    const _sub = el.dataset.sub;
    const _tgt = _sub ? (_ref.data[_sub] || (_ref.data[_sub] = {voyages:[],notes:''})) : _ref.data;
    if (!_tgt.voyages) _tgt.voyages = [];
    _tgt.voyages.push(emptyVEFVoyage());
    _ref.save(); renderKeepScroll();
  }
  else if (a === 'vef-paste') {
    const _c = decodeCtx(el.dataset.ctx); const _ref = getModuleRef(_c);
    if (!_ref) return;
    const _sub = el.dataset.sub;
    const ta = document.getElementById(el.dataset.target);
    const msgEl = document.getElementById(el.dataset.target.replace('vef-paste-', 'vef-paste-msg-'));
    if (!ta) return;
    const text = (ta.value || '').trim();
    if (!text) { if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'Pegá al menos una fila.'; } return; }
    const num = s => (s == null ? '' : String(s)).replace(/[,\s]/g, '').replace(/[^0-9.\-]/g, '');
    const parsed = text.split(/\r?\n/).filter(l => l.trim()).map(line => {
      const c = line.indexOf('\t') >= 0 ? line.split('\t') : line.split(/\s{2,}|;/);
      const rawCat = (c[7] || '').trim().toUpperCase();
      const category = (typeof VEF_CATS !== 'undefined' && VEF_CATS[rawCat]) ? rawCat : 'TERMINAL';
      return { date: (c[0] || '').trim(), voyageNum: (c[1] || '').trim(), terminal: (c[2] || '').trim(),
        product: (c[3] || '').trim(), vesselTCV: num(c[4]), obq: num(c[5]) || '0', shoreTCV: num(c[6]),
        category, comment: '', manualReject: false };
    }).filter(v => v.vesselTCV || v.shoreTCV || v.voyageNum || v.date);
    if (!parsed.length) { if (msgEl) { msgEl.style.color = '#e57373'; msgEl.textContent = 'No pude interpretar filas. Revisá que estén separadas por TAB.'; } return; }
    const _tgt = _sub ? (_ref.data[_sub] || (_ref.data[_sub] = { voyages: [], notes: '' })) : _ref.data;
    if (!Array.isArray(_tgt.voyages)) _tgt.voyages = [];
    // Descartar filas vacías precargadas antes de insertar las importadas
    _tgt.voyages = _tgt.voyages.filter(v => v && (v.vesselTCV || v.shoreTCV || v.voyageNum || v.date));
    parsed.forEach(v => _tgt.voyages.push(v));
    _ref.save();
    if (msgEl) { msgEl.style.color = '#66bb6a'; msgEl.textContent = '✓ ' + parsed.length + ' viaje(s) cargados.'; }
    renderKeepScroll();
  }
  else if (a === 'vef-del-voyage') {
    const _c = decodeCtx(el.dataset.ctx); const _ref = getModuleRef(_c);
    if (!_ref) return;
    const _sub = el.dataset.sub;
    const _tgt = _sub ? _ref.data[_sub] : _ref.data;
    if (!_tgt?.voyages) return;
    _tgt.voyages.splice(parseInt(el.dataset.idx), 1);
    _ref.save(); renderKeepScroll();
  }
  else if (a === 'vef-rm-voyage') {
    const _c = decodeCtx(el.dataset.ctx); const _ref = getModuleRef(_c);
    if (!_ref) return;
    const _sub = el.dataset.sub;
    const _tgt = _sub ? _ref.data[_sub] : _ref.data;
    if (!_tgt?.voyages) return;
    _tgt.voyages.splice(parseInt(el.dataset.idx), 1);
    _ref.save(); render();
  }
  else if (a === 'dr-add-row') drAddRow(el.dataset.ctx);
  else if (a === 'ull-add-tank') ullAddTank(el.dataset.ctx, el.dataset.sub);
  else if (a === 'ull-recalc') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ const _s=el.dataset.sub; computeUllageDerived(_s?(_r.data[_s]||{}):_r.data); _r.save(); renderKeepScroll(); } }
  else if (a === 'origen-set-product') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ _r.data._activeProdIdx = parseInt(el.dataset.idx); _r.save(); renderKeepScroll(); } }
  else if (a === 'ullarribo-set-product') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ _ullSwitchProduct(_r.data, parseInt(el.dataset.idx)); _r.save(); renderKeepScroll(); } }
  else if (a === 'ull-rm-tank') ullRmTank(el.dataset.ctx, el.dataset.sub, parseInt(el.dataset.idx));
  else if (a === 'dr-rm-row') drRmRow(el.dataset.ctx, parseInt(el.dataset.idx));
  else if (a === 'chk-set') chkSet(el.dataset.ctx, parseInt(el.dataset.si), parseInt(el.dataset.ii), el.dataset.val);
  else if (a === 'chk-toggle-pq') {
    const pqEl = document.getElementById(`pq-${el.dataset.si}-${el.dataset.ii}`);
    if (pqEl) pqEl.style.display = pqEl.style.display === 'none' ? 'block' : 'none';
  }
  else if (a === 'delete-op') deleteOp(el.dataset.id);
  else if (a === 'edit-op') editOp(el.dataset.id);
  else if (a === 'export-ops') {
    const ops = loadOps();
    const blob = new Blob([JSON.stringify(ops, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a2 = document.createElement('a');
    a2.href = url; a2.download = `aci-ops-${new Date().toISOString().slice(0,10)}.json`;
    a2.click(); URL.revokeObjectURL(url);
  }
  else if (a === 'save-alijo-vessel-name' || a === 'save-alijo-vessel-imo') {/* handled by input */}
  else if (a === 'set-temp-unit') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (op) {
      if (!op.modules[c.mod]) op.modules[c.mod] = {};
      op.modules[c.mod].tempUnit = el.dataset.unit;
      saveOp(op);
      render();
    }
  }
  else if (a === 'set-vcf-tabla') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (op) {
      if (!op.modules[c.mod]) op.modules[c.mod] = {};
      op.modules[c.mod].vcfTabla = el.dataset.tabla;
      saveOp(op);
      render();
    }
  }
  else if (a === 'set-temp-unit') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (op) {
      if (!op.modules[c.mod]) op.modules[c.mod] = {};
      op.modules[c.mod].tempUnit = el.dataset.unit;
      saveOp(op);
      render();
    }
  }
  else if (a === 'km-print-acta') {
    const c = decodeCtx(el.dataset.ctx);
    printKMActa(c.opId, c.mod);
  }
  else if (a === 'km-gen-acta') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (!op) return;
    const d = op.modules[c.mod] || {};
    const ans = d.answers || {};
    const dis = d.kmDisabled || {};
    // Build filled questionnaire text — skip disabled (N/A) questions
    let filled = `Actúa como inspector independiente de cargo (QPIC) certificado con dominio completo de API MPMS Capítulo 17.1 (7ª Edición 2022) y Capítulo 17.11 / EI HM 52.\n\nA continuación las respuestas al cuestionario de Key Meeting / Pre-Transfer Conference:\n\nOperación: ${op.code} — ${op.vessel?.name||''}\nFecha: ${d.date||'—'} Hora: ${d.time||'—'} Lugar: ${d.location||'—'}\n\n`;
    KM_BLOCKS.forEach(block => {
      const activeQs = block.questions.filter(q => !dis[q.id]);
      if (!activeQs.length) return;
      filled += `BLOQUE ${block.id} — ${block.title}\n`;
      activeQs.forEach(q => {
        const v = ans[q.id] || '(Sin respuesta)';
        filled += `${q.id.replace('q','')}. ${q.text}: ${v}\n`;
      });
      filled += '\n';
    });
    filled += `El acta formal se genera aparte como documento. Redacta SOLO las OBSERVACIONES DE CONFORMIDAD que se anexarán al acta, en prosa breve:\n1. Señala cualquier punto donde detectes incumplimiento de API MPMS Cap. 17.1 o 17.11, condición que requiera Letter of Protest (LOP), o riesgo de error de medición.\n2. Coherencia de los rates (nave vs terminal) y del equipo de medición elegido.\n3. Documentos que deben estar disponibles antes de iniciar la operación.\nSé conciso y profesional; no repitas la tabla de acuerdos.`;
    el.disabled = true; el.textContent = '⏳ Generando observaciones…';
    aciFetch('/api/consultar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ACI-Session': _aciSessionToken() },
      body: JSON.stringify({ messages: [{ role: 'user', content: filled }] }),
    }).then(r => r.json()).then(res => {
      if (res.reply) {
        op.modules[c.mod].acta = res.reply;
        saveOp(op); render();
      } else { el.disabled=false; el.textContent='✍️ Redactar observaciones con IA'; alert(res.error||'Error al generar observaciones.'); }
    }).catch(() => { el.disabled=false; el.textContent='✍️ Redactar observaciones con IA'; alert('No se pudo conectar con el servidor.'); });
  }
  else if (a === 'ia-analizar-arribo') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (!op) return;
    const origen = op.modules?.['datos-origen'] || {};
    const bl = origen.bl || {};
    const arribo = op.modules?.[c.mod] || {};
    const tot = arribo.totals || {};
    const _ovStats = origen.vefOrigen?.voyages?.length ? computeVEFStats(origen.vefOrigen.voyages) : null;
    const vefO = _ovStats ? _ovStats.vef.toFixed(4) : '—';
    const vefA = (op.modules?.['vef-comparativo']||{}).vefArribo || '—';
    const fmt = (v,u) => v ? `${parseFloat(v).toLocaleString('en-US',{minimumFractionDigits:3})} ${u}` : '—';
    const dGSV = (bl.gsv && tot.gsv) ? ((parseFloat(tot.gsv)-parseFloat(bl.gsv)).toFixed(3)) : null;
    const pGSV = (bl.gsv && tot.gsv && parseFloat(bl.gsv)) ? (((parseFloat(tot.gsv)-parseFloat(bl.gsv))/parseFloat(bl.gsv))*100).toFixed(4) : null;
    // Temperaturas — origen (B/L, shore, ship) y arribo (por tanque + promedio).
    const shore = origen.shore || {}, shipO = origen.shipFigureOrigin || {};
    const arrTanks = arribo.tanks || [];
    const arrTempNums = arrTanks.map(t => parseFloat(t.temp)).filter(v => !isNaN(v));
    const arrAvgTemp = arrTempNums.length ? (arrTempNums.reduce((a,b)=>a+b,0)/arrTempNums.length).toFixed(2) : null;
    const arrTankTemps = arrTanks.map((t,i)=>`${t.name||('TK '+(i+1))}: ${(t.temp!==''&&t.temp!=null)?t.temp+'°F':'s/d'}`).join(' · ') || 's/d';
    // Condiciones ambientales del Key Meeting (respuestas de texto libre, si existen).
    const km = op.modules?.['key-meeting'] || {};
    const kmAns = km.answers || {};
    const ambKeys = Object.keys(kmAns).filter(k => /amb|mar|sea|clim|viento|wind|oleaje|weather|temp/i.test(k + ' ' + (kmAns[k]||'')));
    const kmAmb = ambKeys.length ? ambKeys.map(k => kmAns[k]).filter(Boolean).join(' | ') : '';
    const tempBlock = `\n\nTEMPERATURAS — TODAS EN GRADOS FAHRENHEIT (°F), NO Celsius:\n- Origen — B/L: ${origen.bl?.temp||'s/d'} · Tierra/Shore: ${shore.temp||'s/d'} · Figura buque: ${shipO.temp||'s/d'}\n- Arribo — promedio de tanques: ${arrAvgTemp!==null?arrAvgTemp+'°F':'s/d'}\n- Arribo por tanque: ${arrTankTemps}${kmAmb?`\n- Condiciones ambientales (Key Meeting): ${kmAmb}`:''}\nIMPORTANTE: interpretá estos valores como °F (ej. 74 °F ≈ 23 °C). Usalas para el análisis de contracción/expansión térmica (Cap. 7 / 11.1). Si alguna figura como "s/d" es porque no fue ingresada; señalalo pero NO afirmes que faltan todas.`;
    const hasPhotos = (arribo.media || []).length > 0;
    const photoNote = hasPhotos ? `\n\nEVIDENCIA FOTOGRÁFICA: Se adjuntan ${arribo.media.length} imagen(es) de la operación de medición. Analiza cada imagen: verifica que la cinta esté correctamente posicionada, que la lectura sea legible y consistente con los valores numéricos declarados, que las condiciones del tanque sean apropiadas, y que el procedimiento sea conforme a API MPMS Cap. 17.` : '';
    const prompt = `Actúa como QPIC certificado con dominio de API MPMS Cap. 17 y 11.1.\n\nRealiza un análisis comparativo exhaustivo de las cantidades de origen (BL) versus arribo para la operación ${op.code} — ${op.vessel?.name||''}, producto: ${op.product?.crudeName||op.product?.type||'—'}.${photoNote}\n\nDATOS DE ORIGEN (Bill of Lading):\n- GSV @60°F: ${fmt(bl.gsv,'BBL')}\n- TCV: ${fmt(bl.tcv,'BBL')}\n- Free Water: ${fmt(bl.fw,'BBL')}\n- API @60°F: ${bl.api||'—'} °API\n- BS&W: ${bl.bsw||'—'} %\n- Densidad @15°C: ${bl.densityAt15||'—'} kg/m³\n- VEF de origen: ${vefO}\n- Puerto de carga: ${bl.loadPort||origen.loadPort||'—'}\n- B/L N°: ${bl.blNumber||origen.blNumber||'—'}\n\nDATOS DE ARRIBO (Ullage Medición):\n- GSV @60°F: ${fmt(tot.gsv,'BBL')}\n- TCV: ${fmt(tot.tcv,'BBL')}\n- Free Water: ${fmt(tot.fw,'BBL')}\n- API @60°F: ${tot.api||'—'} °API\n- BS&W: ${tot.bsw||'—'} %\n- Densidad @15°C: ${tot.densityAt15||'—'} kg/m³\n- VEF de arribo: ${vefA}\n- Trim: ${arribo.trim||'—'} m  |  Lista: ${arribo.list||'—'}°${tempBlock}\n\nDIFERENCIA:\n- ΔGSV: ${dGSV !== null ? dGSV+' BBL ('+pGSV+'%)' : '—'}\n\nNotas ullage arribo: ${arribo.notes||'—'}\n\nPor favor, estructura tu respuesta así:\n\n1. VALIDACIÓN FOTOGRÁFICA (solo si hay imágenes): Describe lo que observas en cada foto — posición de la cinta, lectura, condición del tanque, conformidad con API MPMS.\n2. ANÁLISIS DEL DESVÍO VOLUMÉTRICO: Evalúa si la diferencia está dentro de los rangos normales (±0.5% según API MPMS 17.11). Desglosa posibles causas.\n3. ANÁLISIS DEL VEF: Compara VEF origen vs arribo y su impacto en el volumen.\n4. CALIDAD DEL CARGO: Variaciones de API, BS&W, temperatura entre origen y arribo.\n5. ACCIONES RECOMENDADAS: Letter of Protest, OBQ/ROB, nota al cliente, observaciones para el reporte final.\n6. CONCLUSIÓN TÉCNICA: Dictamen final sobre la operación.`;
    // Build multimodal content: images first, then the text prompt
    const media = arribo.media || [];
    const btnLabel = media.length ? `🔍 Analizar con IA (${media.length} foto${media.length>1?'s':''})` : '🔍 Analizar con Consultor IA';
    el.disabled = true; el.textContent = `⏳ Analizando${media.length ? ' imágenes y datos' : ''}…`;
    (async () => {
      let msgContent = prompt;
      if (media.length) {
        const imgBlocks = [];
        for (const m of media) {
          const b64 = await photoBase64(m);
          if (b64) imgBlocks.push({ type:'image', source:{ type:'base64', media_type: m.mediaType||'image/jpeg', data: b64 } });
        }
        msgContent = [...imgBlocks, { type: 'text', text: prompt }];
      }
      try {
        const res = await aciFetch('/api/consultar', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()}, body: JSON.stringify({ messages:[{role:'user',content:msgContent}] }) });
        const data = await res.json();
        if (data.reply) { op.modules[c.mod].iaAnalysis = data.reply; op.modules[c.mod].iaDate = new Date().toISOString(); saveOp(op); render(); }
        else { el.disabled=false; el.textContent=btnLabel; alert(data.error||'Error.'); }
      } catch { el.disabled=false; el.textContent=btnLabel; alert('Sin conexión al servidor.'); }
    })();
  }
  else if (a === 'mod-ia-analyze') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (!op) return;
    const modKey = el.dataset.mod || c.mod;
    const modData = op.modules[modKey] || {};
    const meta = MODULE_META[modKey] || {};
    const btnLabel = el.textContent.trim();
    el.disabled = true; el.textContent = '⏳ Analizando…';

    // Build context-aware prompt for this module
    const opCtx = `Operación: ${op.code||'—'} | Buque: ${op.vessel?.name||'—'} (IMO ${op.vessel?.imo||'—'}) | Producto: ${op.product?.crudeName||op.product?.type||'—'} | Puerto: ${op.port||'—'} | Cliente: ${op.client||'—'}`;
    let prompt;
    if (modKey === 'var-175') {
      const r = computeVAR(op, modData);
      const n = v => v==null ? 'N/D' : Math.round(v).toLocaleString('en-US');
      const p = v => v==null ? 'N/D' : (v>=0?'+':'')+v.toFixed(3)+'%';
      const varData = `RESULTADO DEL ANÁLISIS DE VIAJE (VAR) — API MPMS 17.5\nCompletitud: ${r.completeness}%\n
BASE (auto): B/L GSV=${n(r.bl.gsv)} ${r.unit} · NSV=${n(r.bl.nsv)} · VEF carga=${r.vefLoad!=null?r.vefLoad.toFixed(5):'N/D'} · VEF descarga=${r.vefDisch!=null?r.vefDisch.toFixed(5):'N/D'}
I. Tierra-tierra: ${r.secI.available?`Δ GSV=${n(r.secI.difGsv)} (${p(r.secI.difPct)}), Δ NSV=${n(r.secI.difNsv)}`:`NO DISPONIBLE — ${r.secI.reason}`}
II. Buque/tierra carga: ${r.secII.available?`Buque cargado C=${n(r.secII.loaded)}, Dif vs B/L=${n(r.secII.dif)} (${p(r.secII.difPct)}), Tierra teórica H=${n(r.secII.theo)} (${p(r.secII.theoPct)})`:`NO DISPONIBLE — ${r.secII.reason}`}
III. Buque/tierra descarga: ${r.secIII.available?`Buque descargado M=${n(r.secIII.discharged)}, Dif vs Outturn=${n(r.secIII.dif)} (${p(r.secIII.difPct)}), Tierra teórica R=${n(r.secIII.theo)} (${p(r.secIII.theoPct)})`:`NO DISPONIBLE — ${r.secIII.reason}`}
IV. Buque en tránsito: ${r.secIV.available?`Dif tránsito U=${n(r.secIV.transit)} (${p(r.secIV.transitPct)}), Dif OBQ/ROB W=${n(r.secIV.obqRob)}`:`NO DISPONIBLE — ${r.secIV.reason}`}
Indicadores: Pérdida/Ganancia neta NSV=${n(r.ind.netNsv)} (${p(r.ind.netNsvPct)})`;
      prompt = `Eres un QPIC certificado experto en API MPMS Cap. 17.5 (Voyage Analysis). Analiza el siguiente cierre de viaje.\n\n${opCtx}\n\n${varData}\n\nEstructura tu respuesta:\n1. DICTAMEN DE CONCILIACIÓN: ¿la pérdida/ganancia está dentro de tolerancia (±0.5% típico)? ¿es significativa o ruido de medición?\n2. ANÁLISIS POR SECCIÓN: interpreta las razones buque/tierra y la tierra teórica por VEF; qué explica cada diferencia.\n3. DATOS FALTANTES: si alguna sección está NO DISPONIBLE, indica exactamente qué falta para cerrar el análisis y NO concluyas sobre lo que no hay.\n4. CAUSAS PROBABLES de la diferencia (contracción térmica, evaporación, ROB no detectado, error de línea/medición).\n5. ACCIONES: ¿se requiere Letter of Protest, VSRR (reconciliación), o nota al cliente?\nSé técnico y conciso. No inventes cifras que no estén en los datos.`;
    } else if (modKey === 'vsrr-175') {
      const s = computeVSRR(op, modData);
      const n = x => x==null ? 'N/D' : Math.round(x).toLocaleString('en-US');
      const c = s.causes || {};
      const vsrrData = `RECONCILIACIÓN DE VIAJE (VSRR) — API MPMS 17.5\n
Total a explicar (NSV neto Outturn − B/L): ${n(s.netNsv)} ${s.unit}
Componentes del VAR: tránsito=${n(s.comp.transit)}, OBQ/ROB=${n(s.comp.obqRob)}, teórica carga=${n(s.comp.theoLoad)}, teórica descarga=${n(s.comp.theoDisch)}
Asignación por causa: evaporación=${n(parseFloat(c.evaporation)||0)}, a bordo=${n(parseFloat(c.onboard)||0)}, contracción=${n(parseFloat(c.contraction)||0)}, ROB no detectado=${n(parseFloat(c.robUndetected)||0)}, error línea=${n(parseFloat(c.lineFill)||0)}, error medición=${n(parseFloat(c.measurement)||0)}, otras=${n(s.other)}
Total explicado: ${n(s.explained)} · Residual sin explicar: ${n(s.residual)} · Estado: ${s.reconciled?'RECONCILIADO':'SIN RECONCILIAR'}`;
      prompt = `Eres un QPIC certificado experto en API MPMS Cap. 17.5 (VSRR). Evalúa la reconciliación de pérdida por causa.\n\n${opCtx}\n\n${vsrrData}\n\nEstructura tu respuesta:\n1. VALIDEZ DE LA ASIGNACIÓN: ¿las causas asignadas son físicamente razonables para este crudo/operación y su magnitud?\n2. RESIDUAL: si hay residual sin explicar, qué causa adicional podría explicarlo; si está reconciliado, confírmalo.\n3. COHERENCIA con los componentes del VAR (tránsito, OBQ/ROB, teóricas por VEF).\n4. DICTAMEN: ¿la pérdida queda satisfactoriamente explicada o se requiere investigación / Letter of Protest?\nSé técnico y conciso. No inventes cifras.`;
    } else if (modKey === 'datos-origen') {
      const bl = modData.bl || {};
      const vo = modData.vefOrigen || { voyages: [] };
      const voyages = (vo.voyages || []).filter(v => v && (v.vesselTCV || v.shoreTCV || v.voyageNum || v.date));
      const vs = voyages.length ? computeVEFStats(voyages) : null;
      const ull = modData.ullageOrigen || { tanks: [] };
      const tanks = (ull.tanks || []).filter(t => t && (t.gsv || t.temp || t.api || t.tcv));
      const nn = v => (v == null || v === '') ? 'N/D' : v;
      const tabla = ull.vcfTabla || '6A';
      // VEF viaje por viaje con ratio, calificación y rechazo (ya calculado por el motor)
      const voyLines = voyages.map((v, i) => {
        const r = vs && vs.rows ? vs.rows[i] : null;
        const ratio = r && r.ratio != null ? r.ratio.toFixed(5) : '—';
        const estado = r ? (r.isRejected ? 'RECHAZADO' : (r.qualifying ? 'califica' : 'no califica')) : '—';
        const gerr = r && r.grossErr ? ' · GROSS ERROR >2%' : '';
        return `  ${i + 1}. ${nn(v.date)} | Viaje ${nn(v.voyageNum)} | ${nn(v.terminal)} | ${nn(v.product)} | TCV nave ${nn(v.vesselTCV)} | OBQ/ROB ${nn(v.obq)} | TCV shore ${nn(v.shoreTCV)} | ratio V/S ${ratio} | ${estado}${gerr} | cat ${nn(v.category)}`;
      }).join('\n');
      // Ullage por tanque con VCF recalculado (11.1) vs reportado → Δ para verificación
      const tankLines = tanks.map(t => {
        const api = parseFloat(t.api), temp = parseFloat(t.temp);
        let exp = null; if (!isNaN(api) && !isNaN(temp)) { try { exp = vcfCalc(api, temp, tabla); } catch (e) {} }
        const rep = parseFloat(t.vcf);
        const dv = (exp != null && !isNaN(rep)) ? (rep - exp).toFixed(5) : 'N/D';
        return `  ${nn(t.name)}: API ${nn(t.api)} | Temp ${nn(t.temp)}°F | VCF reportado ${nn(t.vcf)} vs VCF esperado 11.1 (Tabla ${tabla}) ${exp != null ? exp.toFixed(5) : 'N/D'} (Δ ${dv}) | GSV ${nn(t.gsv)} BBL | FW ${nn(t.fw)} BBL`;
      }).join('\n');
      const originData = `DATOS DE ORIGEN
Buque: ${op.vessel?.name || '—'} | Producto: ${op.product?.crudeName || op.product?.type || '—'}
B/L N° ${nn(bl.blNumber||modData.blNumber)} | Fecha de carga: ${nn(bl.blDate||modData.blDate)} | Puerto/Zona de carga: ${nn(bl.loadPort||modData.loadPort)} | Terminal: ${nn(bl.loadTerminal||modData.loadTerminal)}
Cantidades B/L: GSV(gross)=${nn(bl.gsv)} BBL | NSV(net)=${nn(bl.nsv)} BBL | API@60=${nn(bl.api)} | BS&W=${nn(bl.bsw)}%
VEF de origen calculado por el motor: ${vs ? vs.vef.toFixed(5) : 'N/D'} · viajes calificantes: ${vs ? vs.qualCount : 0} de ${voyages.length}${vs && vs.qualCount < 5 ? ' (¡< 5 → VEF forzado a 1.0!)' : ''}
Historial de viajes del VEF (ratio esperado ≈ TCV descargado / TCV shore, banda ±0.3%):
${voyLines || '  (sin viajes cargados)'}
Ullage de origen por tanque — volúmenes en BBL, temperaturas en °F. Se incluye el VCF esperado por API MPMS 11.1 para que verifiques cada uno:
${tankLines || '  (sin tanques cargados)'}
Observaciones generales del operador: ${nn(modData.notes || ull.notes)}`;
      prompt = `Eres un QPIC / Inspector Senior de Loss Control con 25+ años en custody transfer de crudo (API MPMS Cap. 7, 9.1, 10, 11.1, 12, 17.9). NO des una respuesta genérica ni de plantilla: analiza EXCLUSIVAMENTE los números de ESTOS datos, citándolos. Si un dato falta, dilo; no inventes.\n\n${opCtx}\n\n${originData}\n\nEjecutá OBLIGATORIAMENTE estos chequeos, cada uno con las cifras concretas:\n\n1. VEF — no lo omitas. Comenta el valor (${vs ? vs.vef.toFixed(5) : 'N/D'}) y viaje por viaje: nombrá los que están RECHAZADOS o con GROSS ERROR y por qué; señalá ratios fuera de banda ±0.3%; detectá viajes que parezcan ALIJE/STS (por el terminal, cargo o comentario) que no deberían calificar; si hay <5 calificantes, advertí que el VEF=1 no corrige nada. ¿El VEF es confiable?\n2. VCF POR TANQUE — para cada tanque compará el VCF reportado con el VCF esperado 11.1 que te di (columna Δ). Si algún Δ es ≠ 0 significativo, marcá ese tanque como VCF INCORRECTO (posible error de digitación de API/Temp o de tabla). Listá los tanques con problema.\n3. COHERENCIA TEMPERATURA vs ZONA DE CARGA — dado el PUERTO y la FECHA de carga, ¿la temperatura de carga (en °F) es coherente con la temperatura ambiente/agua típica de esa zona y época? Si el crudo se cargó mucho más caliente que el ambiente (calentado) o incoherente, decilo y explicá el impacto.\n4. SESGOS SISTEMÁTICOS — nombralos y dá su DIRECCIÓN (sobre/subestimación de la figura de origen): estratificación térmica en crudo recién cargado, medición superficial, API/densidad, etc.\n5. DESVÍOS ESPERADOS AL ARRIBO A CHILE — estimá el sentido y magnitud de la diferencia esperada al arribo al próximo puerto: contracción por enfriamiento (agua fría del Pacífico sur) usando la ΔT esperada, más el efecto de los errores sistemáticos detectados. Distinguí qué parte sería física (no pérdida) de una posible pérdida real. Dá un rango orientativo.\n6. DICTAMEN Y ACCIONES concretas (re-medir tanques X, exigir medición por zonas, LOP, nota al cliente).\n\nSé específico y numérico. Prohibido responder en genérico.`;
    } else {
      const modSummary = JSON.stringify(modData, null, 2).slice(0, 45000);
      prompt = `Eres un Inspector Senior de Loss Control de hidrocarburos con expertise en API MPMS, ASTM y normativas MARPOL. Analiza los datos del módulo "${meta.label||modKey}" de la siguiente operación de control de pérdidas y proporciona comentarios técnicos detallados.\n\n${opCtx}\n\nDatos del módulo:\n${modSummary}\n\nProporciona:\n1. Evaluación técnica de los datos ingresados\n2. Puntos de atención o alertas según normas API/ASTM\n3. Observaciones sobre completitud de la información\n4. Recomendaciones específicas para el Loss Control\n\nSé conciso pero técnico. Usa terminología de la industria petrolera.`;
    }

    aciFetch('/api/consultar', { method:'POST', headers:{'Content-Type':'application/json','X-ACI-Session':_aciSessionToken()},
      body: JSON.stringify({ messages: [{ role:'user', content: prompt }] }) })
      .then(r=>r.json()).then(res=>{
        if (res.reply) {
          if (!op.modules[modKey]) op.modules[modKey] = {};
          op.modules[modKey].iaAnalysis = res.reply;
          op.modules[modKey].iaDate = new Date().toISOString();
          saveOp(op); render();
        } else { el.disabled=false; el.textContent=btnLabel; alert(res.error||'Error del servidor.'); }
      }).catch(()=>{ el.disabled=false; el.textContent=btnLabel; alert('Sin conexión al servidor.'); });
  }
  else if (a === 're-integral-ia') {
    const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId);
    if (!op) return;
    const mods = op.modules || {};
    const origen = mods['datos-origen'] || {};
    const bl = origen.bl || {};
    const ullO = (origen.ullageOrigen && origen.ullageOrigen.summary) || {};
    const arrKeys = (op.moduleOrder || []).filter(k => k === 'ullage-arribo' || k.startsWith('ullage-ini') || k.startsWith('ullage-fin'));
    const arrMod = arrKeys.map(k => mods[k]).find(m => m && m.summary && m.summary.gsv60) || {};
    const arrS = arrMod.summary || {};
    const vefO = origen.vefOrigen?.voyages?.length ? computeVEFStats(origen.vefOrigen.voyages).vef : null;
    const vefOStats = origen.vefOrigen?.voyages?.length ? computeVEFStats(origen.vefOrigen.voyages) : null;
    const vefA = mods['vef-comparativo']?.voyages?.length ? computeVEFStats(mods['vef-comparativo'].voyages).vef : null;
    const re = mods['reporte-evolutivo'] || {};
    const nn = v => (v == null || v === '') ? 'N/D' : v;
    const div = (v, vef) => (v != null && v !== '' && vef) ? (parseFloat(v) / vef).toFixed(2) : nn(v);
    const oTanks = (origen.ullageOrigen?.tanks || []).filter(t => t && (t.gsv || t.temp || t.api));
    const aTanks = (arrMod.tanks || []).filter(t => t && (t.gsv || t.temp || t.api));
    const term = mods['termometros'] || {};
    const heightLines = (() => {
      const byName = {}; oTanks.forEach(t => { if (t.name) byName[String(t.name).trim().toUpperCase()] = t; });
      return aTanks.map(t => { const o = byName[String(t.name).trim().toUpperCase()] || {}; return `  ${nn(t.name)}: alt origen ${nn(o.measured)} → arribo ${nn(t.measured)} m | temp origen ${nn(o.temp)}°F → arribo ${nn(t.temp)}°F | VCF ${nn(o.vcf)}→${nn(t.vcf)}`; }).join('\n');
    })();
    const data = `OPERACIÓN ${op.code||''} — ${op.vessel?.name||''} (IMO ${op.vessel?.imo||''}) · Producto ${op.product?.crudeName||op.product?.type||''}
Puerto de carga: ${nn(bl.loadPort||origen.loadPort)} → Puerto de descarga: ${nn(op.port)}

CANTIDADES (BBL salvo indicado) — B/L Origen | Buque Origen | Buque Origen÷VEF | Buque Arribo | Buque Arribo÷VEF:
GSV: ${nn(bl.gsv)} | ${nn(ullO.gsv60)} | ${div(ullO.gsv60,vefO)} | ${nn(arrS.gsv60)} | ${div(arrS.gsv60,vefA)}
NSV: ${nn(bl.nsv)} | (calc) | — | (calc) | —
Free Water: ${nn(bl.fw)} | ${nn(ullO.lessFW)} | (VEF n/a) | ${nn(arrS.lessFW)} | (VEF n/a)
API@60: ${nn(bl.api)} | ${nn(ullO.api)} | — | ${nn(arrS.api)} | —
BS&W%: ${nn(bl.bsw)}
Metric Tons(Air): ${nn(bl.metricTons)} | ${nn(ullO.mt)} | ${div(ullO.mt,vefO)} | ${nn(arrS.mt)} | ${div(arrS.mt,vefA)}
US Gallons@60: ${nn(bl.usGal_g)} | ${nn(ullO.usGal60)} | ${div(ullO.usGal60,vefO)} | ${nn(arrS.usGal60)} | ${div(arrS.usGal60,vefA)}

VEF Origen: ${vefO?vefO.toFixed(5):'N/D'} (viajes calificantes ${vefOStats?vefOStats.qualCount:0}) · VEF Arribo: ${vefA?vefA.toFixed(5):'N/D'}

TEMPERATURAS (°C):
Puerto de carga → Mar ${nn(re.loadSeaTemp)} · Ambiente ${nn(re.loadAmbTemp)}
Arribo a Chile → Mar ${nn(re.seaTemp)} · Ambiente ${nn(re.ambTemp)}
Al momento de la medición → Mar ${nn(re.measSeaTemp)} · Ambiente ${nn(re.measAmbTemp)}
(Las temperaturas por tanque del ullage están en °F.)

ALTURAS Y TEMPERATURAS POR TANQUE (origen → arribo):
${heightLines || '  (sin datos de tanques)'}

TERMÓMETROS (verificación de equipos): ${JSON.stringify(term).slice(0, 1500)}`;
    const prompt = `Eres un QPIC / Inspector Senior de Loss Control con 25+ años y dominio total de API MPMS (Cap. 7, 9.1, 10, 11.1, 12, 17.1/17.6/17.9). Realizá un ANÁLISIS INTEGRAL de esta operación completa usando SOLO estos datos (citá cifras; si falta algo, decilo; no inventes).\n\n${data}\n\nEntregá, en secciones numeradas:\n1. CONCILIACIÓN DE CANTIDADES: compará B/L origen vs buque origen vs buque arribo, CON VEF y SIN VEF, en cantidad y %. ¿La pérdida/ganancia neta está dentro de tolerancia (±0.5% referencia)? Distinguí la parte física (contracción térmica) de una posible pérdida real.\n2. CUMPLIMIENTO DEL VEF (API 17.9): ¿el VEF es válido (≥5 viajes calificantes, banda ±0.3%, sin gross error, sin alijes)? ¿El buque cumple 17.9? Efecto del VEF en el cierre.\n3. TEMPERATURAS: coherencia entre temp de carga, temp al arribo y temp de medición, y con el agua/ambiente de cada puerto. Estimá la contracción esperada por el ΔT del viaje y su magnitud en volumen.\n4. ALTURAS Y MEDICIÓN: compará alturas y temperaturas por tanque origen→arribo; señalá anomalías.\n5. TERMÓMETROS: analizá la comparativa/verificación de termómetros (tolerancia ≤0.5°F entre equipos, Cap. 7). ¿Un sesgo de temperatura podría explicar parte del diferencial? Cuantificá aprox.\n6. ERRORES SISTEMÁTICOS según norma y su dirección.\n7. VERIFICACIÓN DEL B/L: ¿está correctamente ejecutado y consistente?\n8. DICTAMEN Y ACCIONES: LOP, VSRR, notas al cliente. Sé específico y numérico. Prohibido responder en genérico.`;
    el.disabled = true; el.textContent = '⏳ Generando análisis integral…';
    aciFetch('/api/consultar', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ACI-Session': _aciSessionToken() }, body: JSON.stringify({ messages: [{ role: 'user', content: prompt }] }) })
      .then(async r => {
        const txt = await r.text();
        let res; try { res = JSON.parse(txt); } catch {
          // Respuesta no-JSON: casi siempre timeout de la función (504) o error del gateway.
          throw new Error(r.status === 504 || r.status === 502 ? 'El análisis tardó demasiado y el servidor lo cortó. Reintentá: suele completarse al segundo intento.' : ('Respuesta inesperada del servidor (' + r.status + ').'));
        }
        return res;
      }).then(res => {
        if (res.reply) { if (!op.modules['reporte-evolutivo']) op.modules['reporte-evolutivo'] = {}; op.modules['reporte-evolutivo'].integralIA = res.reply; op.modules['reporte-evolutivo'].integralIADate = new Date().toISOString(); saveOp(op); render(); }
        else { el.disabled = false; el.textContent = '🔍 Generar análisis integral'; alert(res.error || 'Error del servidor.'); }
      }).catch(err => { el.disabled = false; el.textContent = '🔍 Generar análisis integral'; alert(err && err.message ? err.message : 'Sin conexión al servidor.'); });
  }
  else if (a === 'print-full-report') {
    showPDFSelector(el.dataset.opid);
  }
  else if (a === 'pdf-confirm-modules') {
    const opId3 = el.dataset.opid;
    const overlay = document.getElementById('pdf-selector-overlay');
    let checked = overlay ? [...overlay.querySelectorAll('input[type=checkbox]:checked')].map(cb=>cb.value) : null;
    if (overlay) overlay.remove();
    // reporte-evolutivo always last, always included
    if (checked && !checked.includes('reporte-evolutivo')) checked.push('reporte-evolutivo');
    printFullReport(opId3, checked);
  }
  else if (a === 'pdf-cancel') {
    const overlay = document.getElementById('pdf-selector-overlay');
    if (overlay) overlay.remove();
  }
  else if (a === 're-send-email') {
    const opId2 = el.dataset.opid;
    const op2 = getOp(opId2);
    if (!op2) return;
    const mods2 = op2.modules || {};
    const re2 = mods2['reporte-evolutivo'] || {};
    const origen2 = mods2['datos-origen'] || {};
    const bl2 = origen2.bl || {};
    const arriboKeys2 = (op2.moduleOrder||[]).filter(k => k==='ullage-arribo'||k.startsWith('ullage-ini')||k.startsWith('ullage-fin'));
    const firstA2 = arriboKeys2.map(k=>mods2[k]).find(m=>m?.totals?.gsv);
    const tot2 = firstA2?.totals || {};
    const fmtN2 = v => v ? parseFloat(v).toLocaleString('en-US',{minimumFractionDigits:3,maximumFractionDigits:3}) : '—';
    const _ov2Stats = origen2.vefOrigen?.voyages?.length ? computeVEFStats(origen2.vefOrigen.voyages) : null;
    const vefO2 = _ov2Stats?.vef || null;
    const _av2Stats = mods2['vef-comparativo']?.voyages?.length ? computeVEFStats(mods2['vef-comparativo'].voyages) : null;
    const vefA2 = _av2Stats?.vef || null;
    const analyses2 = (op2.moduleOrder||[]).map(k=>{
      const m=mods2[k]; if(!m) return null;
      const mm2 = MODULE_META[k]||{};
      if(k==='key-meeting'&&m.acta) return {label:'KEY MEETING — Acta Formal',content:m.acta};
      if(m.iaAnalysis && m.iaIncludeInReport !== false) return {label:(mm2.label||k)+' — Análisis IA',content:m.iaAnalysis};
      return null;
    }).filter(Boolean);
    const ln = s => `${s}\n`;
    let body = ln(`REPORTE EVOLUTIVO — ${op2.code||''}`);
    body += ln(`${op2.vessel?.name||''} | ${op2.product?.crudeName||op2.product?.type||''}`);
    body += ln(new Date().toLocaleDateString('es-CL')) + '\n';
    body += ln('BALANCE DE CANTIDADES');
    body += ln('─'.repeat(55));
    [['GSV @60°F',bl2.gsv,tot2.gsv,'BBL'],['TCV',bl2.tcv,tot2.tcv,'BBL'],
     ['Free Water',bl2.fw,tot2.fw,'BBL'],['API @60°F',bl2.api,tot2.api,'°API'],['BS&W',bl2.bsw,tot2.bsw,'%'],
     ['GSV m³ @15°C',bl2.m3At15,tot2.m3At15,'m³'],['Ton. Métricas',bl2.metricTons,tot2.metricTons,'MT']
    ].forEach(([l,b,a,u])=>{
      const bv=parseFloat(b)||null, av=parseFloat(a)||null;
      const dv=(bv&&av)?av-bv:null;
      body += ln(`${l.padEnd(16)} ${fmtN2(b).padEnd(14)} ${fmtN2(a).padEnd(14)} ${dv!==null?(dv>0?'+':'')+fmtN2(dv)+' '+u:'—'}`);
    });
    if (vefO2||vefA2) { body += ln(''); body += ln(`VEF Origen: ${vefO2?.toFixed(4)||'—'}  |  VEF Arribo: ${vefA2?.toFixed(4)||'—'}${(vefO2&&vefA2)?' | Δ VEF: '+(vefA2-vefO2>0?'+':'')+(vefA2-vefO2).toFixed(5):''}`);}
    analyses2.forEach(a2=>{ body += '\n' + ln('═'.repeat(55)) + ln(a2.label) + ln('─'.repeat(55)) + ln(a2.content); });
    if (re2.notes) { body += '\n' + ln('═'.repeat(55)) + ln('CONCLUSIÓN FINAL') + ln('─'.repeat(55)) + ln(re2.notes); }
    const subject = encodeURIComponent(`${op2.code||''} — Reporte Evolutivo — ${op2.vessel?.name||''}`);
    const bodyEnc = encodeURIComponent(body);
    window.location.href = `mailto:?subject=${subject}&body=${bodyEnc}`;
  }
  else if (a === 'ia-clear-arribo') {
    const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId);
    if (op) { delete op.modules[c.mod].iaAnalysis; delete op.modules[c.mod].iaDate; saveOp(op); render(); }
  }
  else if (a === 'media-remove') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    const idx = parseInt(el.dataset.idx);
    if (ref.data.media && ref.data.media[idx] !== undefined) {
      ref.data.media.splice(idx, 1); ref.save(); renderKeepScroll();
    }
  }
  else if (a === 'tank-media-remove') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    const tankIdx = parseInt(el.dataset.tankIdx);
    const slot = el.dataset.slot;
    const idx = parseInt(el.dataset.idx);
    if (ref.data.tankMedia?.[tankIdx]?.[slot]) {
      ref.data.tankMedia[tankIdx][slot].splice(idx, 1); ref.save(); renderKeepScroll();
    }
  }
  else if (a === 'add-vef-voyage') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    const inp = document.getElementById('vef-voyage-input');
    const val = inp?.value.trim();
    if (op && val) {
      if (!op.modules[c.mod]) op.modules[c.mod] = {};
      if (!op.modules[c.mod].govVoyages) op.modules[c.mod].govVoyages = [];
      op.modules[c.mod].govVoyages.push(val);
      saveOp(op); render();
    }
  }
  else if (a === 'rm-vef-voyage') {
    const c = decodeCtx(el.dataset.ctx);
    const op = getOp(c.opId);
    if (op) {
      op.modules[c.mod].govVoyages.splice(parseInt(el.dataset.idx), 1);
      saveOp(op); render();
    }
  }
}

function handleChange(e) {
  const el = e.target;
  const a = el.dataset.action;
  if (!a) return;
  if (ACI_NOM_PILOT && a === 'aci-pilot-module') {
    state.modalData.pilotModules=Object.fromEntries([...document.querySelectorAll('[data-action="aci-pilot-module"]')].map(x=>[x.dataset.key,x.checked]));
  }
  else if (ACI_NOM_PILOT && a === 'aci-pilot-audit') {
    const ctx=decodeCtx(el.dataset.ctx), ref=getModuleRef(ctx);
    if(!ref||ctx.mod!=='auditoria-piloto'||!ACI_PILOT_AUDIT.some(([k])=>k===el.dataset.id)||!['result','evidence','action'].includes(el.dataset.field))return;
    ref.data.answers??={}; const row=ref.data.answers[el.dataset.id]??={};
    row[el.dataset.field]=el.value.slice(0,500);ref.save();
  }
  else if (ACI_NOM_PILOT && a === 'aci-origin-register') {
    const ctx=decodeCtx(el.dataset.ctx),ref=getModuleRef(ctx);if(!ref||ctx.mod!=='datos-origen')return;
    ref.data.pilotDocs??=[];
    const kind=document.getElementById('aci-origin-type')?.value||'Otro';
    for(const f of el.files||[]) if(/\.(pdf|xlsx?|csv)$/i.test(f.name)&&ref.data.pilotDocs.length<25&&!ref.data.pilotDocs.some(x=>x.name===f.name&&x.kind===kind))ref.data.pilotDocs.push({kind,name:f.name.slice(0,180)});
    ref.save();renderKeepScroll();
  }
  else if (a === 'save-field') saveField(el.dataset.ctx, el.dataset.field, el.value);
  else if (a === 'alertas-select-op') { state.alertasOpId = el.value; render(); }
  else if (a === 'alertas-tolerance') { const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId); if (op) { op.tracking = op.tracking || { hitos:{} }; op.tracking.tolerance = el.value; saveOp(op); renderKeepScroll(); } }
  else if (a === 'slot-time') { const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId); if (op) { const s = _slot(op, parseInt(el.dataset.idx)); s.ts = el.value; saveOp(op); /* sin re-render: no interrumpe la escritura */ } }
  else if (a === 'slot-note') { const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId); if (op) { const s = _slot(op, parseInt(el.dataset.idx)); s.note = el.value; saveOp(op); } }
  else if (a === 'slot-event') { const c = decodeCtx(el.dataset.ctx); const op = getOp(c.opId); if (op) { const s = _slot(op, parseInt(el.dataset.idx)); s.event = el.value; if (!s.event) s.done = false; saveOp(op); renderKeepScroll(); } }
  else if (a === 'save-tank') saveTank(el.dataset.ctx, parseInt(el.dataset.tank), el.dataset.field, el.value);
  else if (a === 'save-slop') saveSlop(el.dataset.ctx, el.dataset.phase, parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'save-nested') saveNested(el.dataset.ctx, el.dataset.obj, el.dataset.field, el.value);
  else if (a === 'save-ull-origen') { const _s=el.dataset.sub || 'ullageOrigen'; saveUllTank(el.dataset.ctx, _s, parseInt(el.dataset.idx), el.dataset.field, el.value); const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ computeUllageDerived(_r.data[_s]||{}); _r.save(); renderKeepScroll(); } }
  else if (a === 'save-ull-arribo') { saveUllTank(el.dataset.ctx, null, parseInt(el.dataset.idx), el.dataset.field, el.value); const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ computeUllageDerived(_r.data); _r.save(); renderKeepScroll(); } }
  else if (a === 'save-ull-header') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ if(!_r.data.header)_r.data.header={}; _r.data.header[el.dataset.field]=el.value; _r.save(); } }
  else if (a === 'save-ull-summary') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ const _s=el.dataset.sub; const _t=_s?(_r.data[_s]||(_r.data[_s]={})):_r.data; if(!_t.summary)_t.summary={}; _t.summary[el.dataset.field]=el.value; if(el.dataset.field==='vef'){ computeUllageDerived(_t); renderKeepScroll(); } else { _syncUllageTotals(_t); } _r.save(); } }
  else if (a === 'ull-set-tabla') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ const _s=el.dataset.sub; const _t=_s?(_r.data[_s]||(_r.data[_s]={})):_r.data; _t.vcfTabla=el.value; computeUllageDerived(_t); _r.save(); renderKeepScroll(); } }
  else if (a === 'var-state') varState(el.dataset.ctx, el.dataset.block, el.value);
  else if (a === 'var-set') { varSet(el.dataset.ctx, el.dataset.block, el.dataset.field, el.value); renderKeepScroll(); }
  else if (a === 'vsrr-set') vsrrSet(el.dataset.ctx, el.dataset.obj, el.dataset.field, el.value, true);
  else if (a === 'hc-set') hcSet(el.dataset.ctx, el.dataset.id, el.dataset.col, el.type==='checkbox' ? el.checked : el.value);
  else if (a === 'unc-set') uncSet(el.dataset.ctx, el.dataset.obj, el.dataset.field, el.value, true);
  else if (a === 'ds-set') dsSet(el.dataset.ctx, el.dataset.path, el.value, true);
  else if (a === 'ms-set') msSet(el.dataset.ctx, parseInt(el.dataset.idx), el.dataset.field, el.type==='checkbox' ? el.checked : el.value);
  else if (a === 'lop-set') lopSet(el.dataset.ctx, parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'ms-flag') msFlag(el.dataset.ctx, el.dataset.field, el.checked);
  else if (a === 'ms-add') msAdd(el.dataset.ctx);
  else if (a === 'ms-rm') msRm(el.dataset.ctx, parseInt(el.dataset.idx));
  else if (a === 'lop-add') lopAdd(el.dataset.ctx);
  else if (a === 'lop-rm') lopRm(el.dataset.ctx, parseInt(el.dataset.idx));
  else if (a === 'lop-ai') lopAI(el.dataset.ctx, parseInt(el.dataset.idx), el);
  else if (a === 'tl-laytime') tlLaytime(el.dataset.ctx, el.dataset.field, el.value, true);
  else if (a === 'fleet-filter') { state.fleetClient = el.value; render(); }
  else if (a === 'fleet-price') { state.fleetPrice = el.value; render(); }
  else if (a === 'save-km-answer') {
    const ctx2 = decodeCtx(el.dataset.ctx); const ref = getModuleRef(ctx2);
    if (ref) { if (!ref.data.answers) ref.data.answers = {}; ref.data.answers[el.dataset.qid] = el.value; ref.save(); }
  }
  else if (a === 'save-km-check') {
    const ctx2 = decodeCtx(el.dataset.ctx); const ref = getModuleRef(ctx2);
    if (ref) {
      if (!ref.data.answers) ref.data.answers = {};
      const qid = el.dataset.qid;
      const cur = ref.data.answers[qid] ? ref.data.answers[qid].split('||') : [];
      if (el.checked) { if (!cur.includes(el.value)) cur.push(el.value); }
      else { const i = cur.indexOf(el.value); if (i >= 0) cur.splice(i,1); }
      ref.data.answers[qid] = cur.join('||');
      ref.save();
    }
  }
  else if (a === 'doc-upload') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    const slot = el.dataset.slot;
    if (!ref.data.docs) ref.data.docs = {};
    if (!ref.data.docs[slot]) ref.data.docs[slot] = [];
    const files = Array.from(el.files);
    let pending = files.length;
    if (!pending) return;
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = ev => {
        ref.data.docs[slot].push({ name: file.name, data: ev.target.result, size: file.size, date: new Date().toISOString() });
        pending--;
        if (pending === 0) { ref.save(); render(); }
      };
      reader.readAsDataURL(file);
    });
  }
  else if (a === 'vef-save-voyage') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    const sub = el.dataset.sub;
    const target = sub ? (ref.data[sub] || (ref.data[sub] = {voyages:[],notes:''})) : ref.data;
    if (!target.voyages) target.voyages = [];
    const idx = parseInt(el.dataset.idx);
    if (!target.voyages[idx]) target.voyages[idx] = emptyVEFVoyage();
    target.voyages[idx][el.dataset.field] = el.type === 'checkbox' ? el.checked : el.value;
    ref.save();
    renderKeepScroll();
  }
  else if (a === 'vef-save-notes') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    const sub = el.dataset.sub;
    const target = sub ? (ref.data[sub] || (ref.data[sub] = {voyages:[],notes:''})) : ref.data;
    target.notes = el.value;
    ref.save();
  }
  else if (a === 'mod-ia-toggle-report') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    ref.data.iaIncludeInReport = el.checked;
    ref.save(); render();
  }
  else if (a === 'tl-save-row') {
    const c = decodeCtx(el.dataset.ctx); const ref = getModuleRef(c);
    if (!ref) return;
    if (!ref.data.events) ref.data.events = [];
    const idx = parseInt(el.dataset.idx);
    if (!ref.data.events[idx]) ref.data.events[idx] = emptyTLEvent();
    ref.data.events[idx][el.dataset.field] = el.value;
    ref.save();
  }
  else if (a === 'chk-comment') chkComment(el.dataset.ctx, parseInt(el.dataset.si), parseInt(el.dataset.ii), el.value);
  else if (a === 'import-ops') {
    const file = el.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (!Array.isArray(imported)) { alert('Archivo inválido — debe ser un array de operaciones.'); return; }
        const existing = loadOps();
        const existingIds = new Set(existing.map(o => o.id));
        let added = 0;
        imported.forEach(op => { if (!existingIds.has(op.id)) { existing.push(op); added++; } });
        saveOps(existing);
        render();
        if (added > 0) alert(`✅ ${added} operación(es) importada(s) correctamente.`);
        else alert('ℹ️ Todas las operaciones ya existían (IDs duplicados).');
      } catch { alert('Error al leer el archivo JSON.'); }
    };
    reader.readAsText(file);
  }
  else if (a === 'media-upload') {
    const files = Array.from(el.files);
    if (!files.length) return;
    const ctx2 = decodeCtx(el.dataset.ctx);
    const ref = getModuleRef(ctx2);
    if (!ref) return;
    if (!ref.data.media) ref.data.media = [];
    const MAX = 20 * 1024 * 1024;
    let loaded = 0;
    const total = files.filter(f => f.size <= MAX).length;
    if (!total) { alert('Las imágenes seleccionadas superan 20 MB cada una.'); el.value=''; return; }
    files.forEach(file => {
      if (file.size > MAX) { alert(`"${file.name}" supera 20 MB, se omite.`); return; }
      const reader2 = new FileReader();
      reader2.onload = (ev2) => {
        const img = new Image();
        img.onload = async () => {
          const MAX_DIM = 1600;
          let w = img.width, h = img.height;
          if (w > MAX_DIM || h > MAX_DIM) {
            const ratio = Math.min(MAX_DIM/w, MAX_DIM/h);
            w = Math.round(w*ratio); h = Math.round(h*ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', 0.75);
          const b64 = compressed.split(',')[1];
          const url = await uploadPhoto(b64, file.name, 'image/jpeg');
          if (url) ref.data.media.push({ name: file.name, url, mediaType: 'image/jpeg', ts: Date.now() });
          else     ref.data.media.push({ name: file.name, data: compressed, base64: b64, mediaType: 'image/jpeg', ts: Date.now() });
          loaded++;
          if (loaded === total) { ref.save(); renderKeepScroll(); }
        };
        img.src = ev2.target.result;
      };
      reader2.readAsDataURL(file);
    });
    el.value = '';
  }
  else if (a === 'tank-media-upload') {
    const file = el.files[0];
    if (!file) return;
    const ctx2 = decodeCtx(el.dataset.ctx);
    const ref = getModuleRef(ctx2);
    if (!ref) return;
    const tankIdx = parseInt(el.dataset.tankIdx);
    const slot = el.dataset.slot;
    if (!ref.data.tankMedia) ref.data.tankMedia = {};
    if (!ref.data.tankMedia[tankIdx]) ref.data.tankMedia[tankIdx] = { producto:[], agua:[] };
    const MAX = 20 * 1024 * 1024;
    if (file.size > MAX) { alert(`"${file.name}" supera 20 MB.`); el.value=''; return; }
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = async () => {
        const MAX_DIM = 1600;
        let w = img.width, h = img.height;
        if (w > MAX_DIM || h > MAX_DIM) { const r = Math.min(MAX_DIM/w, MAX_DIM/h); w = Math.round(w*r); h = Math.round(h*r); }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.75);
        const b64 = compressed.split(',')[1];
        const url = await uploadPhoto(b64, file.name, 'image/jpeg');
        if (url) ref.data.tankMedia[tankIdx][slot].push({ name: file.name, url, mediaType:'image/jpeg', ts: Date.now() });
        else     ref.data.tankMedia[tankIdx][slot].push({ name: file.name, data: compressed, base64: b64, mediaType:'image/jpeg', ts: Date.now() });
        ref.save(); renderKeepScroll();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    el.value = '';
  }
}

function handleInput(e) {
  const el = e.target;
  const a = el.dataset.action;
  if (a === 'save-field') saveField(el.dataset.ctx, el.dataset.field, el.value);
  else if (a === 'save-tank') saveTank(el.dataset.ctx, parseInt(el.dataset.tank), el.dataset.field, el.value);
  else if (a === 'save-ull-origen') saveUllTank(el.dataset.ctx, el.dataset.sub || 'ullageOrigen', parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'save-ull-arribo') saveUllTank(el.dataset.ctx, null, parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'save-ull-header') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ if(!_r.data.header)_r.data.header={}; _r.data.header[el.dataset.field]=el.value; _r.save(); } }
  else if (a === 'save-ull-summary') { const _c=decodeCtx(el.dataset.ctx); const _r=getModuleRef(_c); if(_r){ const _s=el.dataset.sub; const _t=_s?(_r.data[_s]||(_r.data[_s]={})):_r.data; if(!_t.summary)_t.summary={}; _t.summary[el.dataset.field]=el.value; _syncUllageTotals(_t); _r.save(); } }
  else if (a === 'save-slop') saveSlop(el.dataset.ctx, el.dataset.phase, parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'save-nested') saveNested(el.dataset.ctx, el.dataset.obj, el.dataset.field, el.value);
  else if (a === 'var-set') varSet(el.dataset.ctx, el.dataset.block, el.dataset.field, el.value);
  else if (a === 'vsrr-set') vsrrSet(el.dataset.ctx, el.dataset.obj, el.dataset.field, el.value, false);
  else if (a === 'hc-set' && el.type !== 'checkbox') hcSet(el.dataset.ctx, el.dataset.id, el.dataset.col, el.value);
  else if (a === 'unc-set') uncSet(el.dataset.ctx, el.dataset.obj, el.dataset.field, el.value, false);
  else if (a === 'ds-set' && el.tagName !== 'SELECT') dsSet(el.dataset.ctx, el.dataset.path, el.value, false);
  else if (a === 'ms-set' && el.type !== 'checkbox') msSet(el.dataset.ctx, parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'lop-set' && el.tagName !== 'SELECT') lopSet(el.dataset.ctx, parseInt(el.dataset.idx), el.dataset.field, el.value);
  else if (a === 'fleet-price') { state.fleetPrice = el.value; }
  else if (a === 'tl-laytime') tlLaytime(el.dataset.ctx, el.dataset.field, el.value, false);

  // Live VEF calculation
  if (el.id === 'vef-shore' || el.id === 'vef-vessel') {
    const shore = parseFloat(document.getElementById('vef-shore')?.value || 0);
    const vessel = parseFloat(document.getElementById('vef-vessel')?.value || 0);
    const result = document.getElementById('vef-result');
    if (result) result.textContent = calcVEF(shore, vessel) || '—';
  }

  // Alijo vessel fields
  if (a === 'save-alijo-vessel-name' || a === 'save-alijo-vessel-imo') {
    const idx = parseInt(el.dataset.idx);
    const op = getOp(state.currentOpId);
    if (op && op.alijos[idx]) {
      op.alijos[idx].vessel[a === 'save-alijo-vessel-name' ? 'name' : 'imo'] = el.value;
      saveOp(op);
    }
  }
}

// Country change → auto code preview
document.addEventListener('change', function(e) {
  if (e.target.id === 'f-country') {
    const country = e.target.value;
    const counters = loadCounters();
    const prefix = country ? COUNTRY_PREFIXES[country].code : '';
    const next = country ? (counters[country] || 0) + 1 : '';
    const codeEl = document.getElementById('f-opcode');
    if (codeEl && prefix) codeEl.value = `${prefix}-${String(next).padStart(3,'0')} (preview)`;
  }
});

function onProductChange() {
  const val = document.getElementById('f-product')?.value;
  const field = document.getElementById('crude-name-field');
  if (field) field.style.display = val === 'crude' ? '' : 'none';
}

// ── Productos (multi) en el wizard ──
function buildProductBlock(p, i) {
  const isCrude = (p.type || '') === 'crude';
  return `<div class="product-block" id="product-block-${i}" style="border:1px solid var(--line2);border-radius:8px;padding:12px;margin-bottom:8px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <span style="font-size:12px;font-weight:700;color:var(--muted)">Producto ${i + 1}</span>
      ${i > 0 ? `<button class="btn btn-ghost btn-sm" data-action="remove-product" data-idx="${i}">✕ Quitar</button>` : ''}
    </div>
    <div class="form-row">
      <div class="field">
        <label class="field-label">Tipo de producto <span class="req">*</span></label>
        <select class="field-select product-type" data-idx="${i}" onchange="onProductTypeChange(this,${i})">
          <option value="">— Seleccionar —</option>
          ${PRODUCTS.map(pp => `<option value="${pp.id}" ${p.type === pp.id ? 'selected' : ''}>${pp.label}</option>`).join('')}
        </select>
      </div>
      <div class="field product-crude-field" data-idx="${i}" style="${isCrude ? '' : 'display:none'}">
        <label class="field-label">Nombre del crudo / grado</label>
        <input class="field-input product-crude" data-idx="${i}" placeholder="Ej: Vasconia, Napo, Sururu..." value="${(p.crudeName || '').replace(/"/g, '&quot;')}">
      </div>
    </div>
  </div>`;
}
function onProductTypeChange(sel, idx) {
  const f = document.querySelector(`.product-crude-field[data-idx="${idx}"]`);
  if (f) f.style.display = sel.value === 'crude' ? '' : 'none';
}
function collectProducts() {
  return Array.from(document.querySelectorAll('.product-type')).map((sel, i) => ({
    type: sel.value,
    crudeName: (document.querySelector(`.product-crude[data-idx="${sel.dataset.idx}"]`)?.value || '').trim(),
  })).filter(p => p.type);
}

// ===== MODAL ACTIONS =====
function handleModalNext() {
  const d = state.modalData;
  d.country = document.getElementById('f-country')?.value;
  d.vesselName = document.getElementById('f-vessel')?.value;
  d.voyage = document.getElementById('f-voyage')?.value;
  d.imo = document.getElementById('f-imo')?.value;
  d.products = collectProducts();
  d.product = d.products[0]?.type || '';
  d.crudeName = d.products[0]?.crudeName || '';
  d.port = document.getElementById('f-port')?.value;
  d.terminal = document.getElementById('f-terminal')?.value;
  d.inspectionCompany = document.getElementById('f-inscomp')?.value;

  // Collect clients — cada uno referencia una empresa por empresa_id + RUT
  const names = document.querySelectorAll('.client-name');
  const refs = document.querySelectorAll('.client-ref');
  d.clients = Array.from(names).map((n, i) => {
    const opt = n.selectedOptions ? n.selectedOptions[0] : null;
    const empresa_id = n.value;
    const razon = (opt && opt.dataset.razon) || '';
    const rut = (opt && opt.dataset.rut) || '';
    return { empresa_id, name: razon, rut, ref: refs[i]?.value || '' };
  }).filter(c => c.empresa_id && c.empresa_id !== '__new__');

  if (!d.country || !d.vesselName || !d.product || !d.port) {
    alert('Por favor complete los campos obligatorios: País, Buque, Producto y Puerto.');
    return;
  }
  if (!d.clients || d.clients.length === 0) {
    alert('Agregue al menos un cliente.');
    return;
  }

  if (ACI_NOM_PILOT) {
    try {
      for(const field of ['vesselName','voyage','imo','port','terminal','inspectionCompany'])aciPilotPlain(d[field]);
      for(const c of d.clients)aciPilotPlain(c.ref,60);
      for(const p of d.products)aciPilotPlain(p.crudeName,65);
    } catch(e) {alert(e.message);return}
    d.opType='vef-arribo';
    const duplicate = aciPilotMatchOp(loadOps(),d.clients);
    if(duplicate){alert('Ya existe una operación para esa referencia de este cliente: '+duplicate.code+'.');return}
    d.code = 'Se asigna al guardar';
  } else {
    // Generate code (existing manual flow)
    d.code = nextCode(d.country);
  }
  state.modal = 'new-op-2';
  render();
}

function buildPresetModules(opType) {
  const mk = (type, extra={}) => ({ ...initModuleInstance(type), ...extra });

  if (opType === 'vef-arribo') {
    return {
      moduleOrder: ['datos-origen','key-meeting','ullage-arribo','vef-comparativo','discharge-record','termometros','checklist-inspeccion','reporte-evolutivo'],
      modules: {
        'datos-origen':        mk('datos-origen'),
        'key-meeting':         mk('key-meeting'),
        'ullage-arribo':       mk('ullage-arribo', { _label: 'Ullage Arribo' }),
        'vef-comparativo':     mk('vef-comparativo'),
        'discharge-record':    mk('discharge-record'),
        'termometros':         mk('termometros'),
        'checklist-inspeccion':mk('checklist'),
        'reporte-evolutivo':   mk('reporte-evolutivo'),
      },
      alijos: [],
    };
  }

  if (opType === 'completa') {
    return {
      moduleOrder: ['datos-origen','key-meeting','ullage-ini-madre','ullage-fin-madre','ullage-ini-alijador','ullage-fin-alijador','vef-comparativo','discharge-record','termometros','checklist-inspeccion','reporte-evolutivo'],
      modules: {
        'datos-origen':          mk('datos-origen'),
        'key-meeting':           mk('key-meeting'),
        'ullage-ini-madre':      mk('ullage-arribo', { _label: 'Ullage Ini Madre',    _vesselName:'' }),
        'ullage-fin-madre':      mk('ullage-arribo', { _label: 'Ullage Fin Madre',    _vesselName:'', _direction:'delivery',  pairedWith:'ullage-ini-madre' }),
        'ullage-ini-alijador':   mk('ullage-arribo', { _label: 'Ullage Ini Alijador', _vesselName:'' }),
        'ullage-fin-alijador':   mk('ullage-arribo', { _label: 'Ullage Fin Alijador', _vesselName:'', _direction:'reception', pairedWith:'ullage-ini-alijador' }),
        'vef-comparativo':       mk('vef-comparativo'),
        'discharge-record':      mk('discharge-record'),
        'termometros':           mk('termometros'),
        'checklist-inspeccion':  mk('checklist'),
        'reporte-evolutivo':     mk('reporte-evolutivo'),
      },
      alijos: [],
    };
  }

  if (opType === 'alije') {
    return {
      moduleOrder: ['origen', 'key-meeting', 'ullage-inicial-0', 'ullage-final-0', 'ullage-inicial-1', 'ullage-final-1', 'vef', 'time-log', 'discharge-record', 'slops', 'checklist-madre', 'checklist-alijador', 'summary'],
      modules: {
        'origen':            mk('origen'),
        'key-meeting':       mk('key-meeting'),
        'ullage-inicial-0':  mk('ullage-inicial', { _label: 'Ullage Ini Madre',    _vesselName: '' }),
        'ullage-final-0':    mk('ullage-final',   { _label: 'Ullage Fin Madre',    _direction: 'delivery',  pairedWith: 'ullage-inicial-0', _vesselName: '' }),
        'ullage-inicial-1':  mk('ullage-inicial', { _label: 'Ullage Ini Receptor', _vesselName: '' }),
        'ullage-final-1':    mk('ullage-final',   { _label: 'Ullage Fin Receptor', _direction: 'reception', pairedWith: 'ullage-inicial-1', _vesselName: '' }),
        'vef':               mk('vef'),
        'time-log':          mk('time-log'),
        'discharge-record':  mk('discharge-record'),
        'slops':             mk('slops'),
        'checklist-madre':   mk('checklist'),
        'checklist-alijador':mk('checklist'),
        'summary':           { notes: '' },
      },
      alijos: [],
    };
  }
  if (opType === 'vef') {
    return {
      moduleOrder: ['origen', 'key-meeting', 'ullage-inicial-0', 'vef', 'time-log', 'checklist-inspeccion', 'summary'],
      modules: {
        'origen':               mk('origen'),
        'key-meeting':          mk('key-meeting'),
        'ullage-inicial-0':     mk('ullage-inicial', { _label: 'Ullage Inicial' }),
        'vef':                  mk('vef'),
        'time-log':             mk('time-log'),
        'checklist-inspeccion': mk('checklist'),
        'summary':              { notes: '' },
      },
      alijos: [],
    };
  }
  if (opType === 'terminal') {
    return {
      moduleOrder: ['origen', 'key-meeting', 'ullage-inicial-0', 'ullage-final-0', 'vef', 'time-log', 'discharge-record', 'slops', 'checklist-buque', 'checklist-terminal', 'summary'],
      modules: {
        'origen':              mk('origen'),
        'key-meeting':         mk('key-meeting'),
        'ullage-inicial-0':    mk('ullage-inicial', { _label: 'Ullage Ini Buque' }),
        'ullage-final-0':      mk('ullage-final',   { _label: 'Ullage Fin Buque', _direction: 'delivery', pairedWith: 'ullage-inicial-0' }),
        'vef':                 mk('vef'),
        'time-log':            mk('time-log'),
        'discharge-record':    mk('discharge-record'),
        'slops':               mk('slops'),
        'checklist-buque':     mk('checklist'),
        'checklist-terminal':  mk('checklist'),
        'summary':             { notes: '' },
      },
      alijos: [],
    };
  }
  // Fallback for unknown types
  return { modules: initModuleData(opType), alijos: [] };
}

function handleModalCreate() {
  const d = state.modalData;
  if (!d.opType) { alert('Seleccione el tipo de operación o "Armar desde cero".'); return; }

  let op;
  let pilotPreset;
  if(ACI_NOM_PILOT) {
    try {
      const duplicate=aciPilotMatchOp(loadOps(),d.clients||[]);
      if(duplicate)throw new Error('La referencia externa ya existe: '+duplicate.code+'.');
      pilotPreset=aciPilotPreset();
      d.code='DEMO-'+nextCode(d.country);
      if(pilotPreset.modules['ullage-arribo'])Object.assign(pilotPreset.modules['ullage-arribo'].header,{
        vessel:d.vesselName,voyage:d.voyage||'',terminal:d.terminal||'',port:d.port,ourRef:d.code,yourRef:d.clients[0]?.ref||'',product:d.crudeName||''
      });
    } catch(e) {alert(e.message);return}
  }
  if (d.opType === 'custom') {
    // Operación modular personalizada: empieza con Origen + Summary
    op = {
      id: newOpId(),
      code: d.code,
      country: d.country,
      vessel: { name: d.vesselName, voyage: d.voyage, imo: d.imo },
      product: { type: d.product, crudeName: d.crudeName || '' },
      products: (d.products && d.products.length) ? d.products : [{ type: d.product, crudeName: d.crudeName || '' }],
      clients: d.clients,
      client: (d.clients[0]?.name || ''),
      port: d.port,
      terminal: d.terminal || '',
      inspectionCompany: d.inspectionCompany || '',
      createdAt: Date.now(),
      moduleOrder: ['origen', 'summary'],
      modules: {
        'origen': initModuleInstance('origen') || initModuleData('vef')['origen'],
        'summary': { notes: '' },
      },
      alijos: [],
    };
  } else {
    const presetModules = pilotPreset || buildPresetModules(d.opType);
    // Remove optional modules if unchecked
    const optionals = ['discharge-record', 'termometros'];
    optionals.forEach(k => {
      if (d['opt_' + k] === false) {
        presetModules.moduleOrder = presetModules.moduleOrder.filter(m => m !== k);
        delete presetModules.modules[k];
      }
    });
    op = {
      id: newOpId(),
      code: d.code,
      country: d.country,
      vessel: { name: d.vesselName, voyage: d.voyage, imo: d.imo },
      product: { type: d.product, crudeName: d.crudeName || '' },
      products: (d.products && d.products.length) ? d.products : [{ type: d.product, crudeName: d.crudeName || '' }],
      clients: d.clients,
      client: (d.clients[0]?.name || ''),
      port: d.port,
      terminal: d.terminal || '',
      inspectionCompany: d.inspectionCompany || '',
      type: d.opType,
      createdAt: Date.now(),
      ...presetModules,
    };
  }

  if(ACI_NOM_PILOT && d.nomPilot)op.pilotNomination={scope:d.nomPilot.scope,status:'received_draft',externalRef:d.clients[0]?.ref||''};
  saveOp(op);
  state.modal = null;
  state.view = 'op';
  state.currentOpId = op.id;
  state.currentModule = null;
  state.currentAlijoIdx = 0;
  render();
}

function addClient() {
  const container = document.getElementById('clients-container');
  if (!container) return;
  const idx = container.querySelectorAll('.client-block').length;
  const div = document.createElement('div');
  div.innerHTML = buildClientBlock({ name: '', ref: '' }, idx);
  container.appendChild(div.firstElementChild);
}

function removeClient(idx) {
  const blocks = document.querySelectorAll('.client-block');
  if (blocks[idx]) blocks[idx].remove();
  // Re-index
  document.querySelectorAll('.client-block').forEach((b, i) => {
    b.dataset.clientIdx = i;
    b.querySelector('.client-block-title').textContent = `Cliente ${i + 1}`;
    const rmBtn = b.querySelector('[data-action="remove-client"]');
    if (i === 0) { if (rmBtn) rmBtn.remove(); }
    else if (!rmBtn) {
      const hdr = b.querySelector('.client-block-header');
      const btn = document.createElement('button');
      btn.className = 'btn btn-ghost btn-sm';
      btn.dataset.action = 'remove-client';
      btn.dataset.idx = i;
      btn.textContent = '✕ Eliminar';
      hdr.appendChild(btn);
    }
    if (rmBtn) rmBtn.dataset.idx = i;
    b.querySelectorAll('.client-name, .client-ref').forEach(inp => inp.dataset.idx = i);
  });
}

// ===== KM HELPERS =====
function kmAddAtt(ctx) {
  const name = document.getElementById('km-att-name')?.value.trim();
  const company = document.getElementById('km-att-company')?.value.trim();
  const role = document.getElementById('km-att-role')?.value.trim();
  if (!name) return;
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  if (!ref.data.attendees) ref.data.attendees = [];
  ref.data.attendees.push({ name, company, role });
  ref.save();
  render();
}
function kmRmAtt(ctx, idx) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  ref.data.attendees.splice(idx, 1);
  ref.save(); render();
}
function kmAddTopic(ctx) {
  const val = document.getElementById('km-topic-input')?.value.trim();
  if (!val) return;
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  if (!ref.data.topics) ref.data.topics = [];
  ref.data.topics.push(val);
  ref.save(); render();
}
function kmRmTopic(ctx, idx) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  ref.data.topics.splice(idx, 1);
  ref.save(); render();
}

// ===== TIME LOG =====
function tlAddRow(ctx) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  if (!ref.data.events) ref.data.events = [];
  ref.data.events.push(emptyTLEvent());
  ref.save(); render();
}
function tlDelRow(ctx, idx) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  ref.data.events.splice(idx, 1);
  ref.save(); render();
}
function tlAddEvent(ctx) { tlAddRow(ctx); } // legacy alias
function tlRmEvent(ctx, idx) { tlDelRow(ctx, idx); } // legacy alias

// ===== VEF =====
function vefAddVoyage(ctx) {
  const voyage = document.getElementById('vef-h-voyage')?.value.trim();
  const shore  = document.getElementById('vef-h-shore')?.value;
  const vessel = document.getElementById('vef-h-vessel')?.value;
  if (!voyage || !shore || !vessel) return;
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  if (!ref.data.voyages) ref.data.voyages = [];
  ref.data.voyages.push({ voyage, shore, vessel });
  ref.save(); render();
}
function vefRmVoyage(ctx, idx) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  ref.data.voyages.splice(idx, 1);
  ref.save(); render();
}

// ===== DISCHARGE RECORD =====
function drAddRow(ctx) {
  const time = document.getElementById('dr-time')?.value;
  const rate = document.getElementById('dr-rate')?.value;
  const pressure = document.getElementById('dr-pressure')?.value;
  const qty = document.getElementById('dr-qty')?.value;
  if (!time) return;
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  if (!ref.data.pumpLog) ref.data.pumpLog = [];
  ref.data.pumpLog.push({ time, rate, pressure, qty });
  ref.data.pumpLog.sort((a,b) => a.time < b.time ? -1 : 1);
  ref.save(); render();
}
function drRmRow(ctx, idx) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  ref.data.pumpLog.splice(idx, 1);
  ref.save(); render();
}

// ===== CHECKLIST =====
function chkTemplate(mod) {
  return mod?.includes('terminal') ? CHECKLIST_TERMINAL
       : mod?.includes('alijador') ? CHECKLIST_LIGHTER
       : CHECKLIST_VESSEL;
}
function chkMigrateIfNeeded(ref, mod) {
  // Migrate old 5-section format to new rich 13-section format
  const isOld = ref.data.items && ref.data.items.length &&
                !ref.data.items[0].norm && !ref.data.items[0].intro;
  if (isOld || !ref.data.items || !ref.data.items.length) {
    ref.data.items = makeChecklistData(chkTemplate(mod));
  }
}
function chkSet(ctx, si, ii, val) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  chkMigrateIfNeeded(ref, c.mod);
  if (!ref.data.items?.[si]?.items?.[ii]) return;
  const current = ref.data.items[si].items[ii].val;
  ref.data.items[si].items[ii].val = current === val ? '' : val;
  ref.save();
  // Re-render only the module-content in place to avoid scroll reset
  const mc = document.getElementById('module-content');
  if (mc) {
    const scrollY = mc.scrollTop;
    const op = getOp(c.opId);
    if (op) {
      const modData = c.alijoIdx !== undefined
        ? op.alijos[c.alijoIdx].modules[c.mod]
        : op.modules[c.mod];
      mc.innerHTML = buildModuleContentInner(modData, c.mod, c);
    }
    mc.scrollTop = scrollY;
  } else {
    render();
  }
}
function chkComment(ctx, si, ii, val) {
  const c = decodeCtx(ctx);
  const ref = getModuleRef(c);
  if (!ref) return;
  chkMigrateIfNeeded(ref, c.mod);
  if (ref.data.items?.[si]?.items?.[ii]) ref.data.items[si].items[ii].comment = val;
  ref.save();
}

// ===== ALIJO =====
function addAlijo() {
  const op = getOp(state.currentOpId);
  if (!op) return;
  if (!op.alijos) op.alijos = [];
  op.alijos.push(initAlijo());
  saveOp(op);
  state.currentAlijoIdx = op.alijos.length - 1;
  render();
}

// ===== OP MANAGEMENT =====
function deleteOp(id) {
  if (!confirm('¿Eliminar esta operación? Esta acción no se puede deshacer.')) return;
  // local
  const ops = loadOps().filter(o => o.id !== id);
  try { localStorage.setItem(ACI_OPS_KEY, JSON.stringify(ops)); } catch(_){}
  // servidor: borrado por operación
  aciFetch('/api/ops?id=' + encodeURIComponent(id), {
    method: 'DELETE', headers: { 'X-ACI-Session': _aciSessionToken() }
  }).catch(() => {});
  state.view = 'home';
  state.currentOpId = null;
  render();
}

function editOp(id) {
  const op = getOp(id);
  if (!op) return;
  state.modal = 'new-op-1';
  state.modalData = {
    editId: id,
    country: op.country,
    code: op.code,
    vesselName: op.vessel.name,
    voyage: op.vessel.voyage,
    imo: op.vessel.imo,
    product: op.product.type,
    crudeName: op.product.crudeName,
    products: (op.products && op.products.length) ? op.products : [{ type: op.product.type, crudeName: op.product.crudeName || '' }],
    port: op.port,
    terminal: op.terminal,
    inspectionCompany: op.inspectionCompany,
    clients: op.clients || [],
    opType: op.type,
  };
  render();
  loadModalEmpresas();
}

// Carga las empresas (por RUT) para el selector de clientes del wizard y
// re-renderiza los bloques de cliente. Usado por "Nueva operación" y "Editar".
function loadModalEmpresas() {
  if(ACI_NOM_PILOT) {
    state.modalData.empresas=[{id:'aci-pilot-client',razon_social:'Cliente de prueba',rut:'DEMO'}];
    render();
    return;
  }
  const tok = _aciSessionToken();
  aciFetch('/api/empresas' + (tok ? '?_t='+encodeURIComponent(tok) : ''), { headers: tok ? {'X-ACI-Session': tok} : {} })
    .then(r => r.ok ? r.json() : {}).then(data => {
      if (!state.modalData) return;
      state.modalData.empresas = Object.values(data.empresas || {})
        .map(e => ({ id: e.id, razon_social: e.razon_social || '', rut: e.rut || '' }))
        .sort((a,b) => a.razon_social.localeCompare(b.razon_social));
      if (state.modal === 'new-op-1') {
        const container = document.getElementById('clients-container');
        if (container) {
          const d = state.modalData;
          const clients = (d.clients && d.clients.length) ? d.clients : [{ name:'', ref:'', empresa_id:'' }];
          container.innerHTML = clients.map((c, i) => buildClientBlock(c, i)).join('');
        }
      }
    }).catch(() => {});
}

// ===== CIERRE DE SESIÓN POR INACTIVIDAD =====
const IDLE_LIMIT_MS = 15 * 60 * 1000; // 15 minutos sin actividad
let _idleTimer = null;

function aciLogout(reason) {
  if (_idleTimer) clearTimeout(_idleTimer);
  document.cookie = 'aci_session=; path=/; max-age=0';
  if (reason === 'idle') { try { sessionStorage.setItem('aci_logout_reason', 'idle'); } catch(e) {} }
  window.location.href = '/operaciones/login';
}

function resetIdleTimer() {
  if (_idleTimer) clearTimeout(_idleTimer);
  _idleTimer = setTimeout(() => aciLogout('idle'), IDLE_LIMIT_MS);
}

function startIdleTimer() {
  ['mousemove','mousedown','keydown','touchstart','scroll','click'].forEach(evt =>
    window.addEventListener(evt, resetIdleTimer, { passive: true }));
  resetIdleTimer();
}

// ===== PILOTO NOMINACIÓN (aislado, sin correo ni servidor) =====
const ACI_PILOT_FIELDS = Object.freeze([
  ['ullage-arribo','Ullage al arribo'], ['vef-comparativo','VEF comparativo'],
  ['time-log','Time Log'], ['certificado-piloto','Certificado ligado al ullage'],
  ['auditoria-piloto','Auditoría ACI'], ['var-175','VAR'],
  ['discharge-record','Rate de descarga / Pumping Log']
]);
const ACI_PILOT_AUDIT = [
  ['preparacion','¿Confirmó alcance, instrucciones y documentación antes de medir?'],
  ['metodo','¿Dejó trazables el equipo, método y punto de referencia?'],
  ['repetibilidad','¿Contrastó lecturas discordantes antes de cerrar?'],
  ['temperatura','¿Registró temperatura y agua con evidencia por tanque?'],
  ['calculo','¿Se reconstruyen base, factores y cantidades desde los datos de campo?'],
  ['reaccion','¿Investigó y comunicó las diferencias antes de cerrar?'],
  ['custodia','¿Conservó registros originales y dejó trazabilidad de las correcciones?'],
];
const ACI_PILOT_SAMPLE = 'Buque: Buque Prueba ACI\nPaís: Chile\nPuerto: San Vicente\nCliente: Cliente de prueba\nReferencia: DEMO-001\nProductos: Crudo Prueba A; Crudo Prueba B\nAlcance: Arribo con VEF';
function aciPilotPlain(input, limit=100) {
  const s=String(input??'').trim();
  if (s.length>limit || /[<>&"'\\\x00-\x1f]/.test(s)) throw new Error('Revisa los caracteres y la longitud de los campos importados.');
  return s;
}
function aciPilotEsc(input) {
  return String(input??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function aciPilotParse(text) {
  if (typeof text!=='string' || text.length>12000) throw new Error('Pega sólo el texto de una nominación (máx. 12.000 caracteres).');
  const key=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const fields=Object.create(null);
  for (const line of text.split(/\r?\n/)) {
    const m=line.match(/^\s*([^:]{1,45}):(.+)$/u); if(!m)continue;
    const k=key(m[1]);
    if(!['buque','vessel','viaje','voyage','imo','omi','puerto','port','terminal','cliente','client','referencia','ref','pais','country','productos','producto','alcance','scope'].includes(k))continue;
    const value=aciPilotPlain(m[2],200);
    if(fields[k] && fields[k]!==value)throw new Error('Hay dos valores distintos para '+k+'. Confírmalo antes de importar.');
    fields[k]=value;
  }
  const get=(...keys)=>{
    const arr=[...new Set(keys.map(k=>fields[k]).filter(Boolean))];
    if(arr.length>1)throw new Error('Dos campos equivalentes tienen valores distintos. Revisa '+keys[0]+'.');
    return arr[0]||'';
  };
  const country=get('pais','country'),imo=get('imo','omi');
  if(imo && !/^\d{7}$/.test(imo))throw new Error('El OMI debe tener siete dígitos o quedar sin informar.');
  const products=get('productos','producto').split(';').map(x=>aciPilotPlain(x,65)).filter(Boolean);
  if(products.length>8)throw new Error('Importa un máximo de ocho productos por expediente.');
  const vesselName=aciPilotPlain(get('buque','vessel'));
  if(!vesselName)throw new Error('No encontré el nombre del buque. Usa una línea «Buque: …» o continúa manualmente.');
  return {
    vesselName, voyage:aciPilotPlain(get('viaje','voyage'),35), imo,
    country:Object.keys(COUNTRY_PREFIXES).find(k=>key(k)===key(country)||key(COUNTRY_PREFIXES[k].label)===key(country))||'',
    port:aciPilotPlain(get('puerto','port')),terminal:aciPilotPlain(get('terminal')),
    clientHint:aciPilotPlain(get('cliente','client')),ref:aciPilotPlain(get('referencia','ref'),60),
    scope:aciPilotPlain(get('alcance','scope'),140),products
  };
}
function aciPilotMatchOp(ops, clients) {
  const norm=x=>String(x??'').trim().toLowerCase();
  return (ops||[]).find(o=>(o.clients||[]).some(c=>clients.some(n=>n.empresa_id&&n.empresa_id===c.empresa_id&&norm(n.ref)&&norm(n.ref)===norm(c.ref))));
}
function aciPilotIntakePanel(d) {
  const esc=aciPilotEsc;
  return '<details class="card" '+(d.nomPilot?'open':'')+'><summary class="card-title">Precargar desde nominación · piloto</summary>'+
    '<p>Prueba aislada. Usa sólo un ejemplo ficticio o anonimizado. Pega líneas como Buque, Puerto, Cliente, Referencia, Productos y Alcance. No se consulta ni se envía correo.</p>'+
    '<textarea class="field-input" id="aci-nom-paste" rows="5" aria-label="Texto de la nominación" placeholder="Buque: …">'+esc(d.nomText)+'</textarea>'+
    '<button class="btn btn-secondary btn-sm" data-action="aci-nom-sample">Cargar ejemplo ficticio</button> '+
    '<button class="btn btn-primary btn-sm" data-action="aci-nom-parse">Precargar datos</button>'+
    '<p id="aci-nom-status" role="status">'+(d.nomPilot?'Confirma empresa, tipo de producto y datos faltantes. Alcance indicado: '+esc(d.nomPilot.scope||'pendiente'):'La referencia se asigna al crear la operación de prueba.')+'</p></details>';
}
function aciPilotApplyNomination() {
  const el=document.getElementById('aci-nom-paste'), status=document.getElementById('aci-nom-status');
  if(!el||!status||!ACI_NOM_PILOT)return;
  try {
    const n=aciPilotParse(el.value),d=state.modalData;
    const candidate=(d.empresas||[]).filter(c=>String(c.razon_social||'').toLowerCase()===n.clientHint.toLowerCase());
    const prior=d.clients||[];
    d.nomText=el.value;
    d.nomPilot=n;
    d.country=n.country; d.vesselName=n.vesselName;d.voyage=n.voyage;d.imo=n.imo;d.port=n.port;d.terminal=n.terminal;
    d.products=n.products.map(crudeName=>({type:'',crudeName}));
    d.clients=[{name:'',empresa_id:candidate.length===1?candidate[0].id:'',ref:n.ref},...prior.slice(1)];
    render();
  } catch(err) {status.textContent=err.message;}
}
function aciPilotModuleSelection(d) {
  const selected=d.pilotModules??Object.fromEntries(ACI_PILOT_FIELDS.map(([k])=>[k,k!=='discharge-record']));
  return '<div class="card"><div class="card-title">Elegí los módulos según lo nominado</div>'+
    '<p>Origen y Preinforme se incluyen. El certificado requiere Ullage al arribo.</p>'+
    (d.nomPilot ? '<p>Acuse sin enviar: se confirma recepción, con alcance «'+aciPilotEsc(d.nomPilot.scope||'por aclarar')+'». El piloto no acepta el servicio ni contacta al cliente.</p>' : '')+
    ACI_PILOT_FIELDS.map(([k,label])=>'<label style="display:block;margin:8px 0"><input type="checkbox" data-action="aci-pilot-module" data-key="'+k+'" '+(selected[k]?'checked':'')+'> '+label+'</label>').join('')+'</div>';
}
function aciPilotPreset() {
  const moduleOrder=['datos-origen',...ACI_PILOT_FIELDS.filter(([k])=>document.querySelector('[data-key="'+k+'"]')?.checked).map(([k])=>k),'preinforme-piloto'];
  if(moduleOrder.includes('certificado-piloto')&&!moduleOrder.includes('ullage-arribo'))throw new Error('Selecciona Ullage al arribo para generar un certificado.');
  return {moduleOrder,modules:Object.fromEntries(moduleOrder.map(k=>[k,initModuleInstance(k)])),alijos:[]};
}
function aciPilotCertificateRows(op) {
  const d=op.modules?.['ullage-arribo'];
  const products=op.products?.length?op.products:[op.product||{}];
  if(!d)return [];
  const number=x=>/^\d+(?:\.\d+)?$/.test(String(x??'').trim())&&Number.isFinite(Number(x))?Number(x):null;
  return products.map((p,i)=>{
    const item=i===(d._activeProdIdx||0)?d:d._prodStore?.[i]||{};
    const gsv=number(item.summary?.gsv60),nsv=number(item.totals?.nsv);
    return {product:p.crudeName||p.type||'Producto '+(i+1),gsv:gsv>0?gsv:null,nsv:gsv>0&&nsv!==null&&nsv<=gsv?nsv:null};
  });
}
function aciPilotCertPanel(op) {
  const rows=aciPilotCertificateRows(op);
  return '<div class="card"><div class="card-title">Certificado de cantidad · borrador</div>'+
    '<p>Toma las cifras guardadas del Ullage al Arribo. No vuelve a aplicar el VEF, no calcula NSV faltante y no emite un certificado oficial. Verifica el reporte de medición antes de usar los valores.</p>'+
    (rows.length?'<table class="data-table"><thead><tr><th>Producto</th><th>GSV bbl 60 °F</th><th>NSV bbl 60 °F</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+aciPilotEsc(r.product)+'</td><td>'+(r.gsv===null?'Pendiente':fmt(r.gsv))+'</td><td>'+(r.nsv===null?'Pendiente':fmt(r.nsv))+'</td></tr>').join('')+'</tbody></table>':'<p>Falta el módulo de Ullage al Arribo.</p>')+'</div>';
}
function aciPilotAuditPanel(d,ctx) {
  return '<div class="card"><div class="card-title">Auditoría del inspector · ACI LATAM</div><p>Audita el proceso observado. Falta de acceso no es incumplimiento. Un hallazgo exige evidencia y acción.</p>'+
  ACI_PILOT_AUDIT.map(([k,q])=>{const a=d.answers?.[k]||{}; const opts=[['','Pendiente'],['ok','Conforme observado'],['finding','Hallazgo por sustentar'],['limited','No observado / acceso limitado'],['na','No aplica']];
    const attrs=(f)=>' data-action="aci-pilot-audit" data-ctx="'+ctx+'" data-id="'+k+'" data-field="'+f+'"';
    return '<fieldset class="card"><legend>'+q+'</legend><div class="form-row form-row-3"><label>Resultado<select class="field-select"'+attrs('result')+'>'+opts.map(([v,l])=>'<option value="'+v+'" '+(a.result===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label>Evidencia o limitación<input class="field-input" maxlength="500"'+attrs('evidence')+' value="'+aciPilotEsc(a.evidence)+'"></label><label>Acción / responsable<input class="field-input" maxlength="500"'+attrs('action')+' value="'+aciPilotEsc(a.action)+'"></label></div></fieldset>';}).join('')+'</div>';
}
function aciPilotOriginPanel(d,ctx) {
  return '<div class="card"><div class="card-title">Registro de documentos de origen · piloto</div><p>Registra el tipo y nombre de la fuente. Sólo se guarda el registro, no el archivo. OCR de documentos nuevos pendiente de conexión; no se rellenan valores sin revisión.</p>'+
    '<select id="aci-origin-type" class="field-select" aria-label="Tipo de evidencia"><option>B/L</option><option>Ullage de origen</option><option>VEF</option><option>Tierra</option><option>Otro</option></select> '+
    '<input type="file" accept=".pdf,.xlsx,.xls,.csv" multiple data-action="aci-origin-register" data-ctx="'+ctx+'" aria-label="Registrar archivos de origen">'+
    '<ul>'+(d.pilotDocs||[]).map(f=>'<li>'+aciPilotEsc(f.kind)+' · '+aciPilotEsc(f.name)+' · pendiente de extracción / cotejo</li>').join('')+'</ul></div>';
}
function aciPilotPreReport(op) {
  const audit=op.modules?.['auditoria-piloto']?.answers||{};
  const checklist=ACI_PILOT_AUDIT.map(([k,q])=>{
    const a=audit[k]||{},e=a.evidence?.trim(),action=a.action?.trim();
    const state=a.result==='finding'?(e&&action?'Hallazgo documentado':'Hallazgo por sustentar'):a.result==='limited'?'No observado / acceso limitado':a.result==='ok'?(e?'Conforme observado':'Pendiente de evidencia'):a.result==='na'?(e?'No aplica':'Pendiente de justificación'):'Pendiente';
    return '<li>'+q+' <strong>'+state+'</strong>'+(e?' · '+aciPilotEsc(e):'')+(action?' · '+aciPilotEsc(action):'')+'</li>';
  }).join('');
  const d=op.modules?.['datos-origen']||{};
  const quantities=(op.products||[op.product]).map((p,i)=>{
    const bl=d[i===0?'bl':'bl'+i]||{}; const num=String(bl.gsv??'');
    return '<li>'+aciPilotEsc(p?.crudeName||p?.type||'Producto')+': B/L GSV bbl a 60 °F '+(/^\d+(?:\.\d+)?$/.test(num)?aciPilotEsc(num):'pendiente')+'</li>';}).join('');
  return '<div class="card"><div class="card-title">Preinforme interno · '+aciPilotEsc(op.code)+'</div><p>Origen: confirmar si la cifra del B/L procede de tierra, buque o STS antes de interpretar diferencias. Arribo: revisar mediciones, temperaturas y agua por tanque antes de concluir pérdida.</p><ul>'+quantities+'</ul><p>VAR '+(op.modules?.['var-175']?'habilitado en su módulo.':'no seleccionado.')+'</p>'+
  (op.modules?.['auditoria-piloto']?'<h3>Auditoría</h3><ol>'+checklist+'</ol>':'<p>Auditoría no seleccionada.</p>')+'</div>'+
  (op.modules?.['certificado-piloto']?aciPilotCertPanel(op):'');
}

// ===== INIT =====
syncFromServer().then(() => { render(); initEvents(); if (!ACI_NOM_PILOT) startIdleTimer(); });

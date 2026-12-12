// ══════════════════════════════════════════════════════════════════════════
// 11FUT MANAGER - DOSSIER ACADEMIA CRACS (DAVID ARROYO) + PORTEROS
// Ejercicios estructurados del dossier oficial + batería específica de porteros
// ══════════════════════════════════════════════════════════════════════════

export const DOSSIER_DRILLS = [
  // ── ⚡ CALENTAMIENTO (Dossier pp. 5–14) ──
  {
    id: 'dos_cal_1',
    title: 'Calentamiento: Pase de Manos y Apoyos',
    level: 'formativo',
    cat: 'pre_entreno',
    dur: '10 min',
    source: 'Dossier Academia Cracs',
    desc: 'Dos equipos en espacio delimitado (25x20m) juegan a mantener la posesión pasándose el balón con las manos. Para sumar punto deben conectar 10 pases seguidos o entregar el balón dentro de la zona de marca rival.',
    rules: '1. Prohibido correr con el balón en las manos (máximo 2 pasos). 2. Obligatorio ofrecer líneas de apoyo constantes y comunicarse.',
    materials: '🎒 8 Conos de perímetro, 2 Petos de colores distintos, 2 Balones'
  },
  {
    id: 'dos_cal_2',
    title: 'Calentamiento: Las Cuatro y Seis Porterías',
    level: 'formativo',
    cat: 'pre_entreno',
    dur: '12 min',
    source: 'Dossier Academia Cracs',
    desc: 'En rectángulo de 30x25m se colocan 4 o 6 mini-porterías en las bandas y fondos. Dos equipos compiten por anotar conduciendo o pasando a través de cualquiera de las porterías libres tras al menos 4 pases previos.',
    rules: '1. Máximo 3 toques por jugador. 2. No se puede anotar dos veces seguidas en la misma mini-portería; obliga a bascular y cambiar de orientación.',
    materials: '🎒 12 Conos para 6 mini-porterías, 12 Petos, 4 Balones'
  },
  {
    id: 'dos_cal_3',
    title: 'Calentamiento Técnico Dinámico (1–4) y Malabarismos',
    level: 'competitivo',
    cat: 'pre_entreno',
    dur: '12 min',
    source: 'Dossier Academia Cracs',
    desc: 'Parejas y tríos en desplazamiento libre realizando secuencias técnicas progresivas: controles orientados de empeine/interior, pases cortos-medios con perfilado previo, paredes al primer toque y toques aéreos (malabarismos) sin caída.',
    rules: '1. Alternar pierna hábil y no hábil en cada serie. 2. Mantener la cabeza levantada entre cada contacto.',
    materials: '🎒 1 Balón por pareja, 8 Conos de referencia'
  },

  // ── ⚽ TÉCNICA INDIVIDUAL (Dossier pp. 15–58) ──
  {
    id: 'dos_tind_1',
    title: 'Conducción Progresiva y Cambios de Ritmo (1–4)',
    level: 'formativo',
    cat: 'tecnica',
    dur: '15 min',
    source: 'Dossier Academia Cracs',
    desc: 'Circuito en pasillos con conos y estacas: conducción veloz con empeine exterior, slalom corto con interior/exterior de ambos pies, pisada/recorte en giro de 180° y aceleración final de 8 metros.',
    rules: '1. Toques cortos en zona de obstáculos y zancada larga en recta. 2. Ejecutar salida explosiva tras cada giro.',
    materials: '🎒 16 Conos bajos, 8 Estacas, 6 Balones'
  },
  {
    id: 'dos_tind_2',
    title: 'Regate 1v1, Fintas y Tiro Frontal (1–4)',
    level: 'formativo',
    cat: 'tecnica',
    dur: '15 min',
    source: 'Dossier Academia Cracs',
    desc: 'Duelo frontal en pasillo de 15x10m. El atacante recibe pase del compañero, supera al defensor mediante finta corporal o bicicleta hacia una de las dos puertas laterales y finaliza con tiro frontal raso o colocado.',
    rules: '1. El defensor sale al primer control del atacante. 2. Máximo 5 segundos para resolver el 1v1 y rematar.',
    materials: '🎒 1 Portería, 8 Conos, 8 Balones, 4 Petos'
  },
  {
    id: 'dos_tind_3',
    title: 'Juego Aéreo y Remate de Cabeza (1–4)',
    level: 'competitivo',
    cat: 'tecnica',
    dur: '12 min',
    source: 'Dossier Academia Cracs',
    desc: 'Trabajo progresivo de golpeo de cabeza defensivo y ofensivo: despeje en salto a dos piernas tras centro lateral, peinada al segundo palo y remate picado frontal con oposición semi-activa.',
    rules: '1. Impactar con el hueso frontal y ojos abiertos. 2. Armar el tronco atrás antes del contacto y atacar el balón en su punto más alto.',
    materials: '🎒 1 Portería, 8 Balones, 6 Conos de referencia'
  },
  {
    id: 'dos_tind_4',
    title: 'Rueda Técnica: Alineados, Triángulos (I–V) y Cuadrados (I–X)',
    level: 'competitivo',
    cat: 'tecnica',
    dur: '16 min',
    source: 'Dossier Academia Cracs',
    desc: 'Estructuras geométricas en triángulo y cuadrado con postas en los vértices: pase firme, control orientado alejando el balón del cono rival, pared de cara, tercer hombre y rotación de posición tras cada acción.',
    rules: '1. Perfilarse antes de recibir (cuerpo abierto). 2. Calidad y tensión de pase al pie alejado; máximo 2 toques.',
    materials: '🎒 12 Conos o Picas por figura, 4 Balones por estación'
  },

  // ── ⚽ TÉCNICA COLECTIVA (Dossier pp. 59–85) ──
  {
    id: 'dos_tcol_1',
    title: 'Ruedas de Pases, Soporte y Simetría (1–6)',
    level: 'competitivo',
    cat: 'tecnica',
    dur: '15 min',
    source: 'Dossier Academia Cracs',
    desc: 'Circulación en espejo (dos grupos paralelos en simetría) combinando pases diagonales, apoyo de descarga de cara al tercer compañero y ruptura al espacio para recibir en ventaja.',
    rules: '1. Sincronizar el momento del desmarque con el control del poseedor. 2. Comunicación verbal antes de descargar.',
    materials: '🎒 12 Conos, 6 Estacas, 6 Balones'
  },
  {
    id: 'dos_tcol_2',
    title: 'Triangulación, Rombo y Rotación Posicional (1–2)',
    level: 'competitivo',
    cat: 'tecnica',
    dur: '16 min',
    source: 'Dossier Academia Cracs',
    desc: 'Secuencias colectivas en rombo y cuadrado: pase interior al pivote, dejada de primera a banda, juego corto-largo al extremo y rotación posicional automática para ocupar el espacio liberado.',
    rules: '1. Jugar a 1 o 2 toques en zona interior. 2. Nunca quedarse estático tras soltar el balón.',
    materials: '🎒 10 Conos chinos, 4 Balones, 4 Picas'
  },

  // ── 🎯 APLICACIONES Y FINALIZACIÓN (Dossier pp. 86–114) ──
  {
    id: 'dos_apl_1',
    title: 'Llegadas Laterales, Apoyos Frontales y Laterales',
    level: 'competitivo',
    cat: 'tactica',
    dur: '18 min',
    source: 'Dossier Academia Cracs',
    desc: 'Oleadas ofensivas en medio campo: el mediocentro filtra a banda o apoya de frente con el delantero, el lateral/extremo gana línea de fondo y ejecuta centro atrás o al primer/segundo palo para remate de 3 atacantes.',
    rules: '1. Ocupar siempre tres zonas de remate (primer palo, punto penal, segundo palo/frontal). 2. Máximo 3 pases desde mitad de campo.',
    materials: '🎒 1 Portería reglamentaria, 10 Balones, 8 Conos'
  },
  {
    id: 'dos_apl_2',
    title: '½ Campo con Apoyos, Comodines y Acciones Combinadas (1–9)',
    level: 'competitivo',
    cat: 'tactica',
    dur: '20 min',
    source: 'Dossier Academia Cracs',
    desc: 'Situación real de ataque posicional 6v5 en medio campo con apoyos exteriores y comodines por dentro. Tras superar la primera línea defensiva mediante acción combinada, se habilita la finalización con portero.',
    rules: '1. Obligatorio conectar con un comodín o apoyo lateral antes de rematar. 2. Si defiende recupera, tiene 6 segundos para contraatacar a 2 mini-porterías.',
    materials: '🎒 1 Portería grande, 2 Mini-porterías, 12 Petos (2 colores + 2 comodines), 8 Balones'
  },

  // ── ⚙️ TRANSICIONES Y AUTOMATISMOS (Dossier pp. 115–139) ──
  {
    id: 'dos_trans_1',
    title: 'Transiciones: Creación de Líneas y Defensa Organizada',
    level: 'competitivo',
    cat: 'automatismos',
    dur: '18 min',
    source: 'Dossier Academia Cracs',
    desc: 'Oleadas continuas 4v3 / 5v4 en campo de 45x35m. El equipo que finaliza debe replegar inmediatamente para formar dos líneas compactas y frenar la transición rápida del equipo que inicia desde portería.',
    rules: '1. Máximo 8 segundos en transición ofensiva para finalizar. 2. El equipo que pierde balón activa presión tras pérdida o repliegue intensivo inmediato.',
    materials: '🎒 2 Porterías con porteros, 12 Petos, 10 Balones, 8 Conos'
  },
  {
    id: 'dos_auto_1',
    title: 'Automatismos de Salida y Ataque Combinativo (1–6)',
    level: 'competitivo',
    cat: 'automatismos',
    dur: '20 min',
    source: 'Dossier Academia Cracs',
    desc: 'Patrones tácticos desde saque de puerta: salida corta a centrales, atracción de presión y pase a medios o tercer hombre por el centro; variante de ataque por banda con doblaje del lateral y variante de juego directo sobre caída.',
    rules: '1. Sincronizar altura de laterales y descenso del pivote. 2. Repetir cada patrón por ambos perfiles (derecho e izquierdo).',
    materials: '🎒 1 Campo completo o ¾, 10 Maniquíes/Estacas o defensores pasivos, 10 Balones'
  },

  // ── 🎯 POSESIONES Y MANTENIMIENTOS (Dossier pp. 120–173) ──
  {
    id: 'dos_pos_1',
    title: 'Posesión 3 Colores y Línea Imaginaria',
    level: 'competitivo',
    cat: 'tactica',
    dur: '18 min',
    source: 'Dossier Academia Cracs',
    desc: 'Tres equipos de 4 o 5 jugadores en espacio de 30x25m dividido por una línea imaginaria central. Dos equipos mantienen la posesión mientras el tercero presiona; el equipo que pierde pasa a defender de inmediato.',
    rules: '1. Cada cambio de lado cruzando la línea imaginaria suma 1 punto extra. 2. Máximo 2 toques para fomentar la fluidez.',
    materials: '🎒 15 Petos (3 colores), 10 Conos, 6 Balones'
  },
  {
    id: 'dos_pos_2',
    title: 'Mantenimiento en Igualdad (8x8 / 9x9 / 4x4+4)',
    level: 'competitivo',
    cat: 'tactica',
    dur: '20 min',
    source: 'Dossier Academia Cracs',
    desc: 'Posesión en igualdad numérica con duelos marcados (1x1 por zonas) o apoyos exteriores fijos. El equipo poseedor debe encontrar al hombre libre generando superioridad mediante desmarques de ruptura y apoyo.',
    rules: '1. 8 pases consecutivos equivalen a 1 gol. 2. Si el pase es filtrado entre dos defensores vale doble.',
    materials: '🎒 16 Petos, 12 Conos de subzonas, 8 Balones'
  },
  {
    id: 'dos_pos_3',
    title: 'Mantenimiento con Pivotes (+1, +2, +3) y por Zonas (2–4 Zonas)',
    level: 'competitivo',
    cat: 'tactica',
    dur: '18 min',
    source: 'Dossier Academia Cracs',
    desc: 'Juego de posición en 2, 3 o 4 zonas con 1, 2 o 3 pivotes/comodines interiores y en extremos. Objetivo: progresar de zona a zona sin saltar líneas salvo pase vertical limpio al pivote alejado.',
    rules: '1. Los comodines juegan a 1–2 toques máximo. 2. Obligatorio cruzar todas las zonas para validar la secuencia.',
    materials: '🎒 14 Petos (3 colores), 16 Conos de división zonal, 6 Balones'
  },

  // ── 🎯 FÚTBOL REDUCIDO Y TÁCTICO DEFENSIVO (Dossier pp. 177–187) ──
  {
    id: 'dos_red_1',
    title: 'Fútbol Reducido de Competición (4x4+4 / 5x5x5)',
    level: 'competitivo',
    cat: 'tactica',
    dur: '20 min',
    source: 'Dossier Academia Cracs',
    desc: 'Torneo relámpago de alta intensidad en espacio reducido (32x24m) con porterías reglamentarias y porteros. Partidos cortos de 3 minutos a máxima exigencia física y toma de decisiones rápida.',
    rules: '1. Goles tras recuperación en campo rival valen doble. 2. Balón que sale se repone en menos de 2 segundos desde banda/portería.',
    materials: '🎒 2 Porterías, 15 Petos (3 equipos), 8 Conos, 8 Balones'
  },
  {
    id: 'dos_def_1',
    title: 'Entrenamiento Táctico Defensivo (7x5 / 5x3 en 5 Puertas)',
    level: 'competitivo',
    cat: 'tactica',
    dur: '18 min',
    source: 'Dossier Academia Cracs',
    desc: 'Inferioridad defensiva organizada: 5 defensores protegen la portería principal y cierran líneas de pase interiores ante 7 atacantes que buscan filtrar o entrar por 5 puertas delimitadas en la frontal.',
    rules: '1. Basculación conjunta del bloque; distancia entre central y lateral menor a 8m. 2. Si el bloque defensivo roba, suma punto pasando por cualquiera de las puertas de salida.',
    materials: '🎒 1 Portería grande, 10 Conos para 5 puertas, 12 Petos, 6 Balones'
  },

  // ── 🔄 RONDOS & LÍNEAS DE PASE (Dossier pp. 188–241) ──
  {
    id: 'dos_ron_1',
    title: 'Rondos Estructurales (8x4+2 / 6+6+6x6 PV)',
    level: 'competitivo',
    cat: 'rondos',
    dur: '15 min',
    source: 'Dossier Academia Cracs',
    desc: 'Rondo de alta densidad posicional con 2 comodines centrales (8x4+2) o tres colores rotatorios (6+6+6). Enfatiza perfil corporal abierto, pase tenso al pie lejano y presión coordinada en bloque de los recuperadores.',
    rules: '1. Máximo 2 toques (1 toque obligatorio tras pase atrás). 2. Cambio de equipo completo al perder la posesión.',
    materials: '🎒 18 Petos (3 colores), 8 Conos, 6 Balones'
  },
  {
    id: 'dos_ron_2',
    title: 'Rondos Combinados (3x1>3 / 6x3>6 / 4+4x4)',
    level: 'formativo',
    cat: 'rondos',
    dur: '16 min',
    source: 'Dossier Academia Cracs',
    desc: 'Dos cuadros contiguos conectados. Tras completar 5 pases en el primer rondo (3x1 o 6x3), se cambia la orientación al segundo cuadro donde el equipo que recupera activa la presión inmediata.',
    rules: '1. Prohibido devolver al compañero que entregó el pase en el cambio de cuadro. 2. Velocidad de desplazamiento tras pérdida.',
    materials: '🎒 12 Conos para doble celda, 12 Petos, 6 Balones'
  },
  {
    id: 'dos_lin_1',
    title: 'Líneas de Pase: Pentágono, 3 Colores 3 Zonas y Progresión',
    level: 'competitivo',
    cat: 'rondos',
    dur: '18 min',
    source: 'Dossier Academia Cracs',
    desc: 'Tareas orientadas a detectar y atacar líneas de pase interiores (7x7+3, Pentágono, 9x9+8 puertas). Se premia el pase que supera al menos a dos rivales en verticalidad antes de abrir a banda.',
    rules: '1. Cada pase que rompe línea defensiva suma 1 punto. 2. Los receptores deben ofrecerse entre intervalos defensivos.',
    materials: '🎒 16 Petos, 16 Conos de zona/puertas, 6 Balones'
  },

  // ── 🧤 PORTEROS / GUARDAMETAS (Específico para Preparador de Porteros) ──
  {
    id: 'por_f1',
    title: 'Posición Base, Desplazamientos y Blocaje Frontal/Lateral',
    level: 'formativo',
    cat: 'porteros',
    dur: '15 min',
    source: 'Plan Específico Porteros',
    desc: 'Trabajo analítico en portería: desplazamientos laterales con paso cruzado y paso añadido entre conos, detención equilibrada en posición base antes del golpeo del preparador y blocaje seguro con manos en W.',
    rules: '1. Llegar siempre quieto y equilibrado al momento del impacto del balón. 2. Manos adelantadas frente al cuerpo; amortiguar hacia el pecho.',
    materials: '🎒 1 Portería, 4 Conos, 8 Balones, Guantes'
  },
  {
    id: 'por_f2',
    title: 'Caída Lateral Técnica y Seguridad en Balones Rasos',
    level: 'formativo',
    cat: 'porteros',
    dur: '15 min',
    source: 'Plan Específico Porteros',
    desc: 'Secuencia por ambos perfiles desde rodillas, cuclillas y de pie: ataque diagonal hacia adelante para cortar ángulo, caída lateral sobre muslo-cadera-costado (nunca codo) y blocaje limpio sin rebote al centro.',
    rules: '1. Atacar el balón hacia adelante en diagonal, nunca hacia atrás. 2. Proteger el balón contra el suelo inmediatamente tras caer.',
    materials: '🎒 1 Portería, 2 Colchonetas finas (opcional iniciación), 8 Balones'
  },
  {
    id: 'por_c1',
    title: 'Duelo 1v1, Achique de Espacios y Bloqueo en Cruz',
    level: 'competitivo',
    cat: 'porteros',
    dur: '18 min',
    source: 'Plan Específico Porteros',
    desc: 'El delantero inicia conducción desde la frontal del área; el portero ajusta velocidad de aproximación, frena justo antes de la zona de definición, mantiene postura baja y ejecuta achique en cruz o ataque directo al balón.',
    rules: '1. No vencer el cuerpo antes del último toque del delantero. 2. Mantener manos firmes y vista fija en el balón.',
    materials: '🎒 1 Portería reglamentaria, 6 Conos, 10 Balones'
  },
  {
    id: 'por_c2',
    title: 'Juego Aéreo, Centros Laterales y Voz de Mando',
    level: 'competitivo',
    cat: 'porteros',
    dur: '18 min',
    source: 'Plan Específico Porteros',
    desc: 'Centros alternos desde ambos costados (abiertos y cerrados) con 2 maniquíes/defensores y 2 rematadores. El portero decide entre salir a blocar en el punto más alto, despejar de puños hacia banda o sostener línea de gol.',
    rules: '1. Grito claro y anticipado ("¡MÍA!" o "¡VOY!") antes de iniciar la batida. 2. Elevar rodilla de protección al saltar.',
    materials: '🎒 1 Portería, 2 Estacas/Maniquíes, 10 Balones, 4 Petos'
  },
  {
    id: 'por_c3',
    title: 'Reacción en Corto, Desvíos y Segunda Jugada',
    level: 'competitivo',
    cat: 'porteros',
    dur: '15 min',
    source: 'Plan Específico Porteros',
    desc: 'Batería de 3 remates consecutivos: desvío en valla baja a quemarropa, incorporación rápida por el mismo perfil y segunda parada a media altura hacia el palo contrario, exigiendo lectura de trayectoria y velocidad gestual.',
    rules: '1. Desviar siempre hacia zonas laterales seguras fuera del área chica. 2. Incorporarse apoyando la pierna más cercana al balón.',
    materials: '🎒 1 Portería, 2 Mini-vallas deflectoras, 8 Balones'
  },
  {
    id: 'por_c4',
    title: 'Juego con los Pies, Perfilado y Primer Pase Bajo Presión',
    level: 'competitivo',
    cat: 'porteros',
    dur: '15 min',
    source: 'Plan Específico Porteros',
    desc: 'El portero recibe cesión de un central mientras un atacante presiona en diagonal; realiza control orientado con pie alejado y ejecuta pase tenso raso a lateral/pivote o envío largo preciso a zona de extremo.',
    rules: '1. Control orientado que abra línea de pase con un solo toque. 2. Escaneo previo antes de recibir la cesión.',
    materials: '🎒 1 Portería, 2 Mini-porterías en banda, 6 Conos, 8 Balones'
  }
];

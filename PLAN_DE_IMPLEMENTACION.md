# Plan de implementación — Gestor de Links

**Actualizado:** 2026-11-30  
**Estado:** propuesto, pendiente de implementación.  
**Línea base auditada:** [88487c3](https://github.com/ERCamilo/Gestor-de-Links/commit/88487c3e1a1da1139bdd4baf1eddc1cf5230b1d4).

## Objetivo

Evolucionar el gestor de marcadores hacia una biblioteca personal de recursos digitales, instalable, fiable y fácil de usar en móvil y escritorio. Mantener el enfoque local-first, la compatibilidad con respaldos existentes y el despliegue estático. No introducir un framework pesado sin justificación.

## Estado de partida

- HTML, CSS y JavaScript nativo en un único `index.html` (1,468 líneas).
- Categorías, favoritos, búsqueda, nombres personalizados, descripciones, favicons, fecha de creación y último acceso.
- Persistencia en localStorage y exportación/importación JSON.
- No se identificaron README, pruebas automatizadas, PWA, papelera ni sincronización.
- Dos despliegues de GitHub Pages exitosos en la línea base; no equivalen a pruebas funcionales.
- Hallazgos obtenidos por inspección estática; falta reproducirlos en navegador. Las prioridades y esfuerzos son estimaciones.

## Fase 0 — Seguridad e integridad (prioridad P0)

| ID | Estado | Tarea | Prioridad | Esfuerzo |
|---|---|---|---|---|
| GL-01 | Pendiente | Eliminar interpolaciones inseguras de datos en innerHTML y manejadores inline; usar DOM seguro y textContent | Alta | Medio |
| GL-02 | Pendiente | Validar esquema, tipos, IDs, fechas, relaciones y protocolos de URL al guardar e importar | Alta | Bajo–medio |
| GL-03 | Pendiente | Importación transaccional con vista previa, reemplazar, combinar y cancelar independientes; resolver IDs y duplicados sin perder relaciones | Alta | Medio |
| GL-04 | Pendiente | Gestionar JSON corrupto, cuota y errores de almacenamiento; preservar estado anterior y ofrecer recuperación/exportación | Alta | Medio |
| GL-05 | Pendiente | Restringir enlaces a HTTP/HTTPS, abrir con noopener/noreferrer y controlar URLs inválidas | Alta | Bajo |
| GL-06 | Pendiente | Reparar restablecimiento de búsqueda, reaplicar filtros y conservar expansión/colapso al actualizar | Media | Bajo |
| GL-07 | Pendiente | Corregir detección de título: distinguir nombre inferido del dominio de título real y conservar edición manual | Media | Bajo–medio |

Referencias del código auditado: [renderizado](https://github.com/ERCamilo/Gestor-de-Links/blob/88487c3e1a1da1139bdd4baf1eddc1cf5230b1d4/index.html#L1071-L1195), [persistencia](https://github.com/ERCamilo/Gestor-de-Links/blob/88487c3e1a1da1139bdd4baf1eddc1cf5230b1d4/index.html#L975-L979), [importación](https://github.com/ERCamilo/Gestor-de-Links/blob/88487c3e1a1da1139bdd4baf1eddc1cf5230b1d4/index.html#L1423-L1447).

**Criterios de cierre:** texto malicioso se muestra como texto, esquemas inválidos no modifican datos, cancelar no altera datos, combinar repetidamente no crea duplicados indebidos, no quedan enlaces huérfanos, fallos de escritura son visibles y recuperables; limpiar búsqueda restaura todos los enlaces. Verificar con fixtures sintéticos y pruebas de regresión, nunca con datos personales en Git.

## Fase 1 — Arquitectura y pruebas (P0–P1)

- [ ] GL-08: Crear README con instalación, uso, arquitectura, persistencia, privacidad y respaldo.
- [ ] GL-09: Establecer pruebas de caracterización y regresión desde Fase 0; separar HTML, estilos, lógica de datos y componentes sin romper GitHub Pages.
- [ ] GL-10: Versionar esquema de datos y respaldos; migración compatible con las claves bookmarkCategories y bookmarkLinks. No borrar datos antiguos antes de verificar la migración.
- [ ] GL-11: Configurar pruebas unitarias, E2E y CI para flujos críticos; documentar resultados y comandos.

**Criterios de cierre:** crear, editar, mover, buscar, marcar favorito, exportar/importar y recargar conserva los datos; CI ejecuta pruebas; no se pierden datos de versiones previas; despliegue estático funcional.

## Fase 2 — Modernización UX/UI (P1)

- [ ] GL-12: Diseñar navegación y tarjetas compactas, búsqueda persistente, acciones rápidas y filtros por favoritos.
- [ ] GL-13: Sustituir confirmaciones ambiguas por modales explícitos; feedback de éxito/error, estados vacíos, deshacer donde sea seguro.
- [ ] GL-14: Mejorar accesibilidad: teclado, foco visible, etiquetas, diálogos accesibles, objetivos táctiles de 44 px y contraste. Probar móvil a 320/390 px y escritorio.
- [ ] GL-15: Añadir ordenación, etiquetas y filtros inteligentes; mover enlaces entre categorías y detectar duplicados.

**Criterios de cierre:** flujos completos con teclado y táctil, sin desbordamiento, búsqueda consistente, mensajes claros, acciones destructivas confirmadas.

## Fase 3 — PWA y captura de enlaces (P1)

- [ ] GL-16: Manifest, iconos, service worker, actualización segura, instalación y modo sin conexión para la biblioteca local.
- [ ] GL-17: Recepción de enlaces mediante compartir del sistema donde Web Share Target sea compatible; alternativa manual.
- [ ] GL-18: Importación de marcadores HTML de navegadores (Chrome, Edge, Firefox), con previsualización, categorías y resolución de duplicados.

**Criterios de cierre:** instalación en plataformas compatibles; crear/editar/consultar offline y recargar sin pérdida; actualizar service worker sin romper datos; importación con archivos de ejemplo. Los sitios externos y sus favicons pueden requerir conexión.

## Fase 4 — Protección de datos (P1)

- [ ] GL-19: Papelera, restauración de enlaces y categorías, eliminación definitiva explícita y política de retención por definir.
- [ ] GL-20: Respaldos locales versionados, recordatorio de exportación, verificación de integridad y recuperación. Evaluar IndexedDB si aporta durabilidad/capacidad.
- [ ] GL-21: Simular datos corruptos, fallos de cuota, cierre inesperado, importaciones repetidas y restauración en instalación limpia.

**Criterios de cierre:** respaldo restaurable y fiel, restauración de categorías con sus enlaces, fallos sin falso éxito. Advertir que el almacenamiento local no protege de borrado de datos del navegador ni pérdida del dispositivo; exportación externa sigue siendo necesaria.

## Fase 5 — Sincronización opcional (P2)

- [ ] GL-22: Evaluar backend y autenticación; definir modelo de propiedad, privacidad y reglas de acceso antes de implementar.
- [ ] GL-23: Sincronización offline-first, conflictos explícitos, IDs estables y eliminaciones propagadas sin resurrecciones.
- [ ] GL-24: Probar dos dispositivos, cuentas aisladas, desconexiones y reintentos; permitir uso local sin cuenta.

**Criterios de cierre:** no se mezclan cuentas; no se pierden cambios ni se duplican datos; sincronización y errores visibles. Backend y costos sujetos a evaluación.

## Fase 6 — Funciones avanzadas (P2–P3)

- [ ] GL-25: Colecciones inteligentes, filtros avanzados y vistas por actividad.
- [ ] GL-26: Comprobación de enlaces rotos respetando privacidad, CORS, límites y estados desconocidos; no confundir bloqueo temporal con enlace roto.
- [ ] GL-27: Evaluar obtención real de metadatos de páginas con consentimiento y protección de URLs privadas; revisar uso de servicios externos de favicons.
- [ ] GL-28: Evaluar búsqueda semántica/IA, indexación, privacidad y costos; conservar búsqueda local.

## Matriz costo-beneficio preliminar

Escala 1–5: 5 indica mayor beneficio o esfuerzo. No representa horas ni compromisos de calendario.

| Mejora | Beneficio | Esfuerzo | Fase |
|---|---:|---:|---|
| Seguridad e importación fiable | 5 | 3 | 0 |
| Arquitectura y pruebas | 5 | 3 | 1 |
| Detección de duplicados | 4 | 1 | 0/2 |
| Etiquetas y filtros | 4 | 2 | 2 |
| Rediseño UX/UI | 4 | 3 | 2 |
| Instalación PWA | 5 | 2 | 3 |
| Compartir hacia la aplicación | 5 | 3 | 3 |
| Importar marcadores del navegador | 5 | 3 | 3 |
| Papelera y recuperación | 5 | 2 | 4 |
| Sincronización | 5 | 4 | 5 |
| Enlaces rotos | 4 | 3 | 6 |
| Búsqueda semántica con IA | 3 | 4 | 6 |

## Método de ejecución y seguimiento

1. Trabajar por bloques relacionados y commits acotados, preferiblemente en ramas y PR independientes.
2. Antes de cada bloque, indicar objetivo, problemas pendientes y motivos, dependencias, pruebas y criterio de cierre.
3. Reproducir fallos con pruebas rojas; corregir; repetir pruebas hasta verde y ejecutar regresiones. Documentar pruebas no ejecutadas, resultados y limitaciones.
4. Revisar costo-beneficio, compatibilidad de respaldos y riesgo de pérdida de datos antes de fusionar a main.
5. No marcar tareas completadas solo por inspección ni por un despliegue correcto; adjuntar evidencia.
6. Registrar issues/PR vinculados a los identificadores GL cuando se inicie su ejecución; estos identificadores son referencias internas del plan, no números de issues de GitHub.

**Siguiente bloque:** Fase 0, comenzando por pruebas de caracterización y GL-01–GL-05. Ninguna mejora está implementada por la publicación de este documento.

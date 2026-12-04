# Conciliador de extracto

Página web que compara el extracto bancario (Excel) con tu lista de movimientos (Excel)
y te dice cuáles movimientos del banco todavía no están registrados.

Todo corre en el navegador: los archivos no se envían a ningún servidor.

## Cómo usarla

1. Abre `index.html` con doble clic (necesita internet para cargar el lector de Excel y las fuentes).
2. Sube el extracto y tu lista de movimientos (.xlsx, .xls o .csv).
3. Revisa que las columnas de fecha, descripción y valor estén bien asignadas.
4. Ajusta la tolerancia de fecha y el ajuste de valor si hace falta.
5. Mira el resultado: **Sin registrar**, **Conciliados** y **Inexistentes** (movimientos de tu Excel que no aparecen en el extracto).
   Puedes copiar la tabla o descargar un Excel con las tres listas.

## Ajustes del cruce

| Ajuste | Qué hace | Valor inicial |
|---|---|---|
| Tolerancia de fecha | Días de diferencia permitidos entre el banco y tu registro | ± 2 días |
| Ajuste de valor | Pesos de diferencia permitidos para dar dos valores por iguales | ± $ 1 |
| Ignorar el signo | Compara valores absolutos (si un archivo guarda egresos en positivo) | apagado |

Con ajuste de valor en `$ 1`, un movimiento de 129.900 en el banco cruza con uno de 129.899 en tu
registro. En la pestaña **Conciliados** la columna **Ajuste** muestra la diferencia de cada par.

## Cómo decide el cruce

Está en `js/matcher.js`.

1. Dos movimientos pueden emparejarse si su valor difiere en menos del ajuste de valor y su fecha en
   menos de la tolerancia de fecha.
2. Cada movimiento se usa una sola vez.
3. Se hacen pasadas por diferencia de fecha (0 días, luego 1, luego 2...). Un movimiento del mismo día
   siempre gana sobre uno de otro día.
4. Entre varios candidatos gana el de menor diferencia de valor; si empatan, el de descripción más parecida.

## Estructura

```
conciliador/
├── index.html            Estructura de la página y orden de carga de los archivos
├── css/
│   ├── tokens.css        Colores, radios, sombras y fuentes (temas claro y oscuro)
│   ├── base.css          Reinicio, tipografía, barra superior, banda de título, pasos
│   └── components.css    Botones, paneles, ajustes, resumen, pestañas, tabla
└── js/
    ├── config.js         Espacio de nombres `Conciliador` y valores por defecto
    ├── utils.js          Formato de dinero y fechas, comparación de textos, DOM
    ├── parsers.js        Lee fechas y valores de las celdas de Excel
    ├── workbook.js       Lee el archivo, detecta encabezado y columnas, arma las filas
    ├── matcher.js        El cruce (lógica pura) y los totales
    ├── sample.js         Datos de ejemplo
    ├── state.js          Estado único y eventos entre módulos
    ├── tables.js         Columnas y filas de cada pestaña de resultados
    ├── app.js            Arranque y conexión de los módulos
    └── ui/
        ├── icons.js      Íconos SVG
        ├── toast.js      Mensajes breves
        ├── theme.js      Selector de tema claro/oscuro/sistema
        ├── upload.js     Paneles de carga y asignación de columnas
        ├── settings.js   Ajustes del cruce
        ├── results.js    Resumen, pestañas y tabla
        └── export.js     Copiar tabla y descargar Excel
```

### Reglas de la arquitectura

- Los módulos cuelgan de un solo objeto global, `window.Conciliador`, y se cargan con `<script>` en
  orden de dependencia. No se usan módulos ES para que la página funcione con doble clic (los módulos
  no cargan desde `file://`).
- Los módulos de interfaz no se llaman entre sí. Leen y escriben `Conciliador.store.data` y avisan con
  `store.emit("tema")`. Los temas son `sides`, `settings` y `result`.
- `parsers.js`, `matcher.js` y `tables.js` no tocan el DOM, así que se pueden probar con Node.
- Ningún CSS escribe colores a mano: todo sale de `css/tokens.css`.

## Cómo cambiar cosas

- **Valores iniciales** (tolerancias, botones rápidos): `js/config.js`.
- **Otro país o moneda**: `locale` y `currency` en `js/config.js`.
- **Otros nombres de columna que se detecten solos**: expresiones regulares en `detectColumns`, `js/workbook.js`.
- **Colores**: `css/tokens.css`.
- **Una columna nueva en las tablas**: `js/tables.js`.
- **Una regla nueva de cruce** (por ejemplo, un número de referencia): `js/matcher.js`.

## Límites conocidos

- Las fechas con texto se leen como día/mes/año.
- Si el archivo solo tiene una columna de débito/retiro/cargo, sus valores se interpretan como egresos (negativos).
- El cruce es voraz (toma el mejor par disponible en cada pasada); no busca la asignación óptima global.
- El ajuste de valor tiene un tope de $ 10.000 y la tolerancia de fecha de 15 días (ver `config.limits`).


### Columnas adicionales en resultados

La pestaña **Inexistentes** también muestra el número de comprobante y el NIT/documento del tercero cuando esas columnas existen en el archivo de movimientos registrados. El sistema intenta detectarlas por el encabezado, pero se pueden asignar manualmente en los selectores de columnas de cada archivo.


### Lectura de columnas más allá de la D

Los selectores de columnas leen el rango completo de la hoja de Excel y ya no se limitan a las columnas que tienen contenido en las primeras 50 filas. Se incluyen columnas E, F, G y las siguientes, aunque el encabezado esté vacío.

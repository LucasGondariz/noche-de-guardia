# Una noche de guardia

Experimento de portfolio: una noche en un NOC contada con una ciudad en 3D. Se cae un enlace a las 03:12 y, al bajar por la página, el incidente se resuelve hasta que amanece.

Es una prueba de diseño. Mi portfolio está en [gondariz.com](https://gondariz.com).

## Verlo en tu computadora

```bash
python -m http.server
```

Después abrí `http://localhost:8000`. No tiene build ni dependencias que instalar.

## Archivos

| Archivo | Qué tiene |
| --- | --- |
| `index.html` | Página, estilos, historia e interacciones |
| `city.js` | La ciudad: edificios, calles, enlaces, cielo y cámara |
| `festejo.js` | Escena final de la terraza (temporal). Para sacarla: borrar este archivo y los dos bloques `FESTEJO` de `index.html` |
| `data/*.json` | Proyectos, experiencia y skills |
| `lib/` | Three.js r128 (MIT) y tipografía Archivo (OFL) |

Si el equipo no soporta WebGL, se muestra un fondo fijo y el contenido funciona igual. Respeta la opción de reducir movimiento.

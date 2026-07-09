# Bylgja — landing / demo

Landing de Bylgja que reemplaza al demo anterior. Toda la animación de la
página (reveals por scroll, hero, springs, presence, modal, pressable,
highlight) está producida por Bylgja consumiendo su API pública real,
instalada como dependencia git y resuelta desde `node_modules`.

## Ejecutar

```bash
npm install   # solo la primera vez, en la raíz del proyecto
npm run dev   # levanta la landing en http://localhost:5173
```

`npm run demo:build` genera el build de producción en `demo/dist/`.

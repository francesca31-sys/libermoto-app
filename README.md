# Libermoto • App prezzi & margini (React + Vite + Tailwind)

### Requisiti
- Node.js LTS

### Avvio in locale
```bash
npm install
npm run dev
```
Apri il link mostrato in console (tipicamente http://localhost:5173).

### Build produzione
```bash
npm run build
npm run preview
```

### Cosa fa
- Inserisci destinazione, date, # moto, costi e margine target.
- Calcola prezzo base/pp, prezzo consigliato/pp, ricavi totali, margine assoluto e %.
- Tabella scenari: tutti i margini per # moto 6..12 in bassa/alta stagione.

### Personalizzazione
Modifica i fattori in `src/App.tsx`: `seasonFactor`, `leadTimeRules`, `groupRules`, `marginTarget`.

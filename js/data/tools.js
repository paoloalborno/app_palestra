// Cosa serve per allenarsi in casa (e cosa si può comprare). È un dato: si cambia qui, non nel codice.

export const REQUIRED = [
  { id: 'tappetini', name: '2 tappetini', qty: 2, detail: 'Affiancati, con circa 60 cm tra uno e l\'altro.' },
  { id: 'sedie', name: '2 sedie robuste', qty: 2, detail: 'Per dip, piegamenti inclinati e affondi. Sempre ferme, contro il muro.' },
  { id: 'manubri', name: 'Una coppia di manubri regolabili', pairs: 1, kgMin: 2, kgMax: 8,
    detail: 'Pesi a vite, da 2 a 8 kg per mano. Sono condivisi: si passano a metà sessione (schermata «Cambio manubri»).' },
  { id: 'asciugamano', name: 'Un asciugamano', detail: 'Per il sudore e per fare da cuscino sotto le ginocchia.' },
  { id: 'acqua', name: 'Acqua', detail: 'Una bottiglia a portata di mano.' },
];

export const OPTIONAL = [
  { id: 'manubri-2', name: 'Seconda coppia di manubri',
    unlocks: 'Niente più cambio a metà sessione: in due si allenano con i manubri nello stesso momento.',
    without: 'Si continua con una coppia sola: ci si passa i manubri a metà sessione, con la schermata «Cambio manubri» (circa 2 minuti).' },
  { id: 'elastici', name: 'Elastici (bande di resistenza)',
    unlocks: 'Rematori e alzate laterali più sicuri per il collo di TOPINO, e face pull per la postura.',
    without: 'Rematore con un manubrio e alzate con i manubri leggeri; per la postura restano gli esercizi a corpo libero (angeli sul pavimento, chin tuck).' },
  { id: 'panca', name: 'Panca',
    unlocks: 'Floor press più ampio (le spalle scendono sotto il livello del petto), rematori appoggiati e step-up.',
    without: 'Floor press sdraiati sul tappetino e rematori con una mano appoggiata alla sedia.' },
];

export const SAFETY = [
  'Metti la sedia contro il muro quando ci carichi il peso (dip, affondo bulgaro).',
  'Stringi bene i pesi a vite prima di ogni serie.',
  'Spazio per persona: affianca i tappetini lasciando circa 60 cm di distanza.',
  'Se senti dolore, fermati. Questa app non è consulenza medica.',
];

export const CYCLE1_NOTE = 'Il ciclo 1 non richiede nulla di facoltativo: puoi iniziare subito con quello che hai.';

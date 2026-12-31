export const languages=[['en','English'],['da','Danish'],['de','German'],['fr','French'],['es','Spanish']];
const words={
  en:['Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec','Source','No data','Find a row','Show all','Previous','Next','of','sorted by','ascending','descending','Point to a country or use the arrow keys.'],
  da:['jan feb mar apr maj jun jul aug sep okt nov dec','Kilde','Ingen data','Find en række','Vis alle','Forrige','Næste','af','sorteret efter','stigende','faldende','Peg på et land eller brug piletasterne.'],
  de:['Jan Feb Mär Apr Mai Jun Jul Aug Sep Okt Nov Dez','Quelle','Keine Daten','Zeile suchen','Alle anzeigen','Zurück','Weiter','von','sortiert nach','aufsteigend','absteigend','Ein Land zeigen oder die Pfeiltasten verwenden.'],
  fr:['janv févr mars avr mai juin juil août sept oct nov déc','Source','Aucune donnée','Rechercher une ligne','Tout afficher','Précédent','Suivant','sur','tri par','croissant','décroissant','Survolez un pays ou utilisez les flèches.'],
  es:['ene feb mar abr may jun jul ago sept oct nov dic','Fuente','Sin datos','Buscar una fila','Mostrar todo','Anterior','Siguiente','de','orden por','ascendente','descendente','Señale un país o use las flechas.']
};

export function labels(code){
  const [months,source,missing,search,all,prev,next,of,sort,asc,desc,point]=words[code]||words.en;
  return {months:months.split(' '),source,missing,search,all,prev,next,of,sort,asc,desc,point};
}

export function guessLanguage(rows,numbers){
  const terms=rows.map(r=>r[0].toLowerCase().split(/[. ]/)[0]);
  if(terms.some(s=>/^(marts|maj)$/.test(s))) return 'da';
  if(terms.some(s=>/^(märz?|mrz|dez(ember)?)$/.test(s))) return 'de';
  if(terms.some(s=>/^(janv.*|févr.*|avril|juin|juil.*|août|octobre|déc.*)$/.test(s))) return 'fr';
  if(terms.some(s=>/^(ene.*|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|dic.*)$/.test(s))) return 'es';
  if(terms.some(s=>/^(january|february|march|may|june|july|october|december)$/.test(s))) return 'en';
  if(numbers==='space') return 'fr';
  if(terms.includes('mai')) return 'de';
  return numbers==='da'||terms.includes('okt')?'da':'en';
}
export const language=({table,options})=>options.language||table.language||'en';
export const notation=code=>code==='fr'?'space':code==='en'?'en':'da';

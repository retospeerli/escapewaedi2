export const TITLE='Durchgang';
export const INSTRUCTIONS='Dieser Raum ist noch leer. Gehe durch die Tür zum nächsten Level.';
export const PLACEHOLDER=true;
export function buildLevel(e){
 e.setMainTableVisible(false);
 e.setUpdate(()=>{if(e.state==='playing')e.completeLevel()});
}

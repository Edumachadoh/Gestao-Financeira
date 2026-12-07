/** Saudação pela hora do dia (0–23): "Bom dia" até 11h, "Boa tarde" até 17h, depois "Boa noite". */
export function saudacao(hora: number): string {
  if (hora >= 5 && hora < 12) return 'Bom dia'
  if (hora >= 12 && hora < 18) return 'Boa tarde'
  return 'Boa noite'
}

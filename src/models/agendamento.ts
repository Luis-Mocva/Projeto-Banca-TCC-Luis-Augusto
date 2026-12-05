import type { Banca, ModalidadeBanca, StatusBanca } from './Banca'

export type HorarioBanca = Pick<Banca, 'dataHoraInicio' | 'duracaoMinutos' | 'modalidade' | 'salaId' | 'linkRemoto'>

export const modalidades: Record<ModalidadeBanca, string> = {
  PRESENCIAL: 'Presencial', REMOTA: 'Remota', HIBRIDA: 'Híbrida',
}

export const statusBanca: Record<StatusBanca, string> = {
  SOLICITADA: 'Solicitada', CONFIRMADA: 'Confirmada', REAGENDADA: 'Reagendada',
  CANCELADA: 'Cancelada', REALIZADA: 'Realizada',
}

export function inicioEmMs(inicio: string) {
  // As bancas usam a hora local do campus. UTC aqui serve apenas para a aritmética do calendário.
  const iso = inicio.length === 16 ? `${inicio}:00` : inicio
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(iso)) return NaN
  const valor = Date.parse(`${iso}Z`)
  return Number.isFinite(valor) && new Date(valor).toISOString().slice(0, 19) === iso ? valor : NaN
}

export function sobrepoeHorario(a: HorarioBanca, b: HorarioBanca) {
  const inicioA = inicioEmMs(a.dataHoraInicio)
  const inicioB = inicioEmMs(b.dataHoraInicio)
  return inicioA < inicioB + b.duracaoMinutos * 60_000 && inicioB < inicioA + a.duracaoMinutos * 60_000
}

export function exigeSala(modalidade: ModalidadeBanca) { return modalidade !== 'REMOTA' }
export function exigeLink(modalidade: ModalidadeBanca) { return modalidade !== 'PRESENCIAL' }

export function linkRemotoValido(link: string) {
  if (!URL.canParse(link)) return false
  const { protocol } = new URL(link)
  return protocol === 'https:' || protocol === 'http:'
}

export function bancaAtiva(banca: Banca) {
  return banca.status === 'SOLICITADA' || banca.status === 'CONFIRMADA' || banca.status === 'REAGENDADA'
}

const formatador = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' })

export function formatarHorario(inicio: string) {
  return formatador.format(inicioEmMs(inicio))
}

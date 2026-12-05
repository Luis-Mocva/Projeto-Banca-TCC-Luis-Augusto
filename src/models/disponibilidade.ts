import { bancaAtiva, inicioEmMs } from './agendamento'
import type { Banca } from './Banca'
import type { DisponibilidadeProfessor } from './DisponibilidadeProfessor'
import type { MembroBanca } from './MembroBanca'

interface Intervalo { inicio: number; fim: number }

function unir(intervalos: Intervalo[]) {
  const unidos: Intervalo[] = []
  for (const intervalo of intervalos.filter(({ inicio, fim }) => inicio < fim).sort((a, b) => a.inicio - b.inicio)) {
    const ultimo = unidos.at(-1)
    if (ultimo && intervalo.inicio <= ultimo.fim) ultimo.fim = Math.max(ultimo.fim, intervalo.fim)
    else unidos.push({ ...intervalo })
  }
  return unidos
}

export function intervalosLivres(
  professores: readonly number[],
  disponibilidades: readonly DisponibilidadeProfessor[],
  bancas: readonly Banca[],
  membros: readonly MembroBanca[],
  salaId?: number,
) {
  if (!professores.length) return []
  const individuais = professores.map((id) => unir(disponibilidades
    .filter(({ professorId }) => professorId === id)
    .map(({ inicio, fim }) => ({ inicio: inicioEmMs(inicio), fim: inicioEmMs(fim) }))))
  let comuns = individuais.reduce((anteriores, proximos) => unir(anteriores.flatMap((a) => proximos.map((b) => ({
    inicio: Math.max(a.inicio, b.inicio), fim: Math.min(a.fim, b.fim),
  })))))
  const compromissos = new Set(membros.filter(({ professorId }) => professores.includes(professorId)).map(({ bancaId }) => bancaId))
  for (const banca of bancas) {
    if (!bancaAtiva(banca) || !(compromissos.has(banca.id) || (salaId && banca.salaId === salaId))) continue
    const inicio = inicioEmMs(banca.dataHoraInicio)
    const fim = inicio + banca.duracaoMinutos * 60_000
    comuns = comuns.flatMap((intervalo) => intervalo.inicio < fim && inicio < intervalo.fim
      ? [{ inicio: intervalo.inicio, fim: inicio }, { inicio: fim, fim: intervalo.fim }].filter((parte) => parte.inicio < parte.fim)
      : [intervalo])
  }
  return comuns
}

export function horariosDoDia(intervalos: readonly Intervalo[], dia: string, duracao: number) {
  const inicioDia = inicioEmMs(`${dia}T00:00`)
  if (!Number.isFinite(inicioDia) || !Number.isSafeInteger(duracao) || duracao < 1) return []

  const minuto = 60_000
  const fimDia = inicioDia + 24 * 60 * minuto
  const horarios: string[] = []
  for (const intervalo of intervalos) {
    const primeiro = Math.ceil(Math.max(intervalo.inicio, inicioDia) / minuto) * minuto
    for (let inicio = primeiro; inicio < fimDia && inicio + duracao * minuto <= intervalo.fim; inicio += 30 * minuto) {
      horarios.push(new Date(inicio).toISOString().slice(0, 16))
    }
  }
  return horarios
}

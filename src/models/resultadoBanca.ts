import type { Avaliacao } from './Avaliacao'
import type { ResultadoBanca } from './Banca'
import type { MembroBanca } from './MembroBanca'

export const rotulosResultado: Record<ResultadoBanca, string> = {
  APROVADO: 'Aprovado',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
  REPROVADO: 'Reprovado',
}

export const rotulosPapel = {
  PRESIDENTE: 'Presidente', AVALIADOR: 'Avaliador', SUPLENTE: 'Suplente',
} satisfies Record<MembroBanca['papel'], string>

export function notaValida(nota: number) {
  return Number.isFinite(nota) && nota >= 0 && nota <= 10 && Number(nota.toFixed(2)) === nota
}

export function ehTitular({ papel }: Pick<MembroBanca, 'papel'>) {
  return papel === 'PRESIDENTE' || papel === 'AVALIADOR'
}

export function calcularResultadoBanca(
  membros: readonly MembroBanca[],
  avaliacoes: readonly Avaliacao[],
): { notaFinal: number; resultado: ResultadoBanca } | undefined {
  const titulares = membros.filter(ehTitular)
  if (titulares.filter(({ papel }) => papel === 'PRESIDENTE').length !== 1 ||
      titulares.filter(({ papel }) => papel === 'AVALIADOR').length !== 2) return

  const porMembro = new Map(avaliacoes.map((avaliacao) => [avaliacao.membroBancaId, avaliacao]))
  let somaCentesimos = 0
  let exigeCorrecoes = false

  for (const titular of titulares) {
    const avaliacao = porMembro.get(titular.id)
    if (!avaliacao || !notaValida(avaliacao.nota)) return
    somaCentesimos += Math.round(avaliacao.nota * 100)
    exigeCorrecoes ||= avaliacao.exigeCorrecoes
  }

  const notaFinal = somaCentesimos / (titulares.length * 100)
  const resultado = somaCentesimos < 600 * titulares.length
    ? 'REPROVADO'
    : exigeCorrecoes ? 'APROVADO_COM_RESSALVAS' : 'APROVADO'

  return { notaFinal, resultado }
}

export const formatarNota = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 })

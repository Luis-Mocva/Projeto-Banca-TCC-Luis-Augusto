import type { Avaliacao } from '../models/Avaliacao'
import type { Banca } from '../models/Banca'
import type { MembroBanca } from '../models/MembroBanca'
import { calcularResultadoBanca, ehTitular, notaValida } from '../models/resultadoBanca'
import type { Tcc } from '../models/Tcc'
import { arquivoService } from './arquivoService'
import { avaliacaoService } from './avaliacaoService'
import { bancaService } from './bancaService'
import { avisarBanca } from './fluxoNotificacao'
import { listarTccsDoAluno } from './fluxoTcc'
import { membroBancaService } from './membroBancaService'
import { professorService } from './professorService'
import { tccService } from './tccService'
import { usuarioService } from './usuarioService'

type DadosAvaliacao = Pick<Avaliacao, 'nota' | 'parecer' | 'exigeCorrecoes'>

async function buscarProfessor(usuarioId: number) {
  const [usuario, [professor]] = await Promise.all([
    usuarioService.buscarPorId(usuarioId), professorService.listar({ usuarioId }),
  ])
  if (!usuario.ativo || usuario.perfil !== 'PROFESSOR' || !professor) {
    throw new Error('Sua conta precisa estar vinculada a um professor ativo.')
  }
  return professor
}

function avaliavel(banca: Banca) {
  return banca.status === 'CONFIRMADA' || banca.status === 'REALIZADA'
}

async function consultarComposicao(bancaId: number) {
  const membros = await membroBancaService.listar({ bancaId })
  const avaliacoes = (await Promise.all(membros.map(({ id }) => avaliacaoService.listar({ membroBancaId: id })))).flat()
  return { membros, avaliacoes }
}

function resultadoPendente(banca: Banca, tcc: Tcc, membros: MembroBanca[], avaliacoes: Avaliacao[]) {
  return avaliavel(banca) && (
    (banca.status === 'CONFIRMADA' && Boolean(calcularResultadoBanca(membros, avaliacoes))) ||
    (banca.status === 'REALIZADA' && Boolean(banca.resultado) && (tcc.status === 'AGENDADO' || tcc.status === 'APTO_BANCA'))
  )
}

export async function carregarAvaliacoes(usuarioId: number) {
  const professor = await buscarProfessor(usuarioId)
  const participacoes = await membroBancaService.listar({ professorId: professor.id })
  const bancas = await Promise.all(participacoes.map(async (membro) => {
    const banca = await bancaService.buscarPorId(membro.bancaId)
    const [tcc, arquivo, { membros, avaliacoes }] = await Promise.all([
      tccService.buscarPorId(banca.tccId), arquivoService.buscarPorId(banca.arquivoAvaliadoId), consultarComposicao(banca.id),
    ])
    const titulares = membros.filter(ehTitular)
    return {
      banca, tcc, arquivo, membro,
      avaliacao: avaliacoes.find(({ membroBancaId }) => membroBancaId === membro.id),
      titulares: titulares.length,
      titularesAvaliados: titulares.filter(({ id }) => avaliacoes.some((avaliacao) => avaliacao.membroBancaId === id)).length,
      podeRegistrar: banca.status === 'CONFIRMADA' || (banca.status === 'REALIZADA' && !ehTitular(membro)),
      podeConcluir: resultadoPendente(banca, tcc, membros, avaliacoes),
    }
  }))
  return bancas
}

async function publicarResultado(banca: Banca) {
  let atualizada = banca
  if (banca.status === 'CONFIRMADA') {
    const { membros, avaliacoes } = await consultarComposicao(banca.id)
    const resultado = calcularResultadoBanca(membros, avaliacoes)
    if (!resultado) return false
    atualizada = await bancaService.atualizar(banca.id, { ...resultado, status: 'REALIZADA' })
    await avisarBanca(atualizada, 'RESULTADO', (titulo) => `O resultado da banca de “${titulo}” foi publicado.`)
  }
  if (!atualizada.resultado) return false
  const tcc = await tccService.buscarPorId(banca.tccId)
  if (tcc.status === 'AGENDADO' || tcc.status === 'APTO_BANCA') {
    await tccService.atualizar(tcc.id, { status: atualizada.resultado })
  }
  return true
}

async function verificarMembro(usuarioId: number, bancaId: number) {
  const [professor, banca] = await Promise.all([
    buscarProfessor(usuarioId), bancaService.buscarPorId(bancaId),
  ])
  const [membro] = await membroBancaService.listar({ bancaId, professorId: professor.id })
  if (!membro) throw new Error('Somente os membros desta banca podem registrar avaliações.')
  if (!avaliavel(banca)) throw new Error('A banca precisa estar confirmada para receber avaliações.')
  return { banca, membro }
}

export async function registrarAvaliacao(usuarioId: number, bancaId: number, dados: DadosAvaliacao) {
  if (!notaValida(dados.nota)) throw new Error('Informe uma nota de 0 a 10 com até duas casas decimais.')
  if (!dados.parecer.trim()) throw new Error('Informe o parecer.')
  return navigator.locks.request('bancatcc-agenda', async () => {
    const { banca, membro } = await verificarMembro(usuarioId, bancaId)
    const [existente] = await avaliacaoService.listar({ membroBancaId: membro.id })
    if (existente) throw new Error('Você já registrou uma avaliação para esta banca.')
    if (banca.status === 'REALIZADA' && ehTitular(membro)) throw new Error('O resultado desta banca já foi publicado.')

    await avaliacaoService.criar({
      ...dados, parecer: dados.parecer.trim(), membroBancaId: membro.id, registradaEm: new Date().toISOString(),
    })
    try {
      const publicado = await publicarResultado(banca)
      return { publicado, pendente: false }
    } catch {
      return { publicado: false, pendente: true }
    }
  })
}

export async function concluirResultado(usuarioId: number, bancaId: number) {
  return navigator.locks.request('bancatcc-agenda', async () => {
    const { banca } = await verificarMembro(usuarioId, bancaId)
    if (!await publicarResultado(banca)) throw new Error('O resultado aguarda a avaliação de todos os titulares.')
  })
}

export async function carregarResultadosAluno(usuarioId: number) {
  const tccs = await listarTccsDoAluno(usuarioId)
  return (await Promise.all(tccs.map(async (tcc) => {
    const bancas = await bancaService.listar({ tccId: tcc.id })
    return bancas.filter(({ status }) => status !== 'CANCELADA').map((banca) => ({ banca, tcc }))
  }))).flat()
}

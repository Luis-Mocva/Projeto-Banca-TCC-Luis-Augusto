import { bancaAtiva, exigeLink, exigeSala, formatarHorario, inicioEmMs, linkRemotoValido, sobrepoeHorario } from '../models/agendamento'
import { intervalosLivres } from '../models/disponibilidade'
import type { HorarioBanca } from '../models/agendamento'
import type { Banca } from '../models/Banca'
import type { MembroBanca } from '../models/MembroBanca'
import { arquivoService } from './arquivoService'
import { bancaService } from './bancaService'
import { disponibilidadeService } from './disponibilidadeService'
import { avisarBanca } from './fluxoNotificacao'
import { listarOpcoesDoTcc, listarTccsDoAluno } from './fluxoTcc'
import { membroBancaService } from './membroBancaService'
import { salaService } from './salaService'
import { tccService } from './tccService'
import { usuarioService } from './usuarioService'

type MembroIndicado = Pick<MembroBanca, 'professorId' | 'papel'>

interface Solicitacao {
  tccId: number
  arquivoAvaliadoId: number
  horario: HorarioBanca
  membros: MembroIndicado[]
}

function alterarAgenda<T>(operacao: () => Promise<T>) {
  return navigator.locks.request('bancatcc-agenda', operacao)
}

async function validarHorario(horario: HorarioBanca, bancaId?: number): Promise<HorarioBanca> {
  if (!Number.isFinite(inicioEmMs(horario.dataHoraInicio))) throw new Error('Informe data e hora válidas.')
  if (!Number.isSafeInteger(horario.duracaoMinutos) || horario.duracaoMinutos < 1) throw new Error('Informe a duração em minutos inteiros.')
  const { salaId, linkRemoto, ...dados } = horario
  if (exigeLink(horario.modalidade) && !linkRemotoValido(linkRemoto ?? '')) throw new Error('Informe um link remoto HTTP ou HTTPS.')
  if (exigeSala(horario.modalidade)) {
    if (!salaId) throw new Error('Selecione a sala da banca.')
    const [, bancas] = await Promise.all([salaService.buscarPorId(salaId), bancaService.listar({ salaId })])
    if (bancas.some((banca) => banca.id !== bancaId && banca.status !== 'CANCELADA' && sobrepoeHorario(horario, banca))) {
      throw new Error('A sala já está ocupada nesse intervalo.')
    }
  }

  return {
    ...dados,
    ...(exigeSala(horario.modalidade) ? { salaId } : {}),
    ...(exigeLink(horario.modalidade) ? { linkRemoto: linkRemoto?.trim() } : {}),
  }
}

export async function carregarSolicitacoes(usuarioId: number) {
  const [tccs, salas, { orientadores }, agenda] = await Promise.all([
    listarTccsDoAluno(usuarioId), salaService.listar(), listarOpcoesDoTcc(), carregarOcupacao(),
  ])
  const trabalhos = await Promise.all(tccs.map(async (tcc) => {
    const [bancas, arquivos] = await Promise.all([
      bancaService.listar({ tccId: tcc.id }),
      arquivoService.listar({ tccId: tcc.id, tipo: 'PRE_BANCA', status: 'APROVADO_ORIENTADOR' }),
    ])
    return { tcc, bancas, arquivos: arquivos.sort((a, b) => b.versao - a.versao) }
  }))
  return { trabalhos, salas, professores: orientadores, agenda }
}

async function carregarOcupacao() {
  const [disponibilidades, bancas, membros] = await Promise.all([
    disponibilidadeService.listar(), bancaService.listar(), membroBancaService.listar(),
  ])
  return { disponibilidades, bancas, membros }
}

export async function solicitarBanca(usuarioId: number, dados: Solicitacao) {
  return alterarAgenda(async () => {
    const [tccs, existentes, arquivo, { orientadores }] = await Promise.all([
      listarTccsDoAluno(usuarioId), bancaService.listar({ tccId: dados.tccId }),
      arquivoService.buscarPorId(dados.arquivoAvaliadoId), listarOpcoesDoTcc(),
    ])
    if (!tccs.some((tcc) => tcc.id === dados.tccId && tcc.status === 'APTO_BANCA')) {
      throw new Error('Somente o aluno responsável pode solicitar banca para um TCC apto.')
    }
    if (existentes.some(bancaAtiva)) throw new Error('Este TCC já tem uma banca ativa.')
    if (arquivo.tccId !== dados.tccId || arquivo.tipo !== 'PRE_BANCA' || arquivo.status !== 'APROVADO_ORIENTADOR') {
      throw new Error('Selecione uma versão pré-banca aprovada para este TCC.')
    }
    const { membros } = dados
    const ids = new Set(membros.map(({ professorId }) => professorId))
    if (ids.size !== membros.length || membros.some(({ professorId }) => !orientadores.some(({ value }) => value === professorId))) {
      throw new Error('Escolha professores disponíveis e diferentes para todos os papéis.')
    }
    if (membros.filter(({ papel }) => papel === 'PRESIDENTE').length !== 1 ||
        membros.filter(({ papel }) => papel === 'AVALIADOR').length !== 2 ||
        membros.filter(({ papel }) => papel === 'SUPLENTE').length !== 1) {
      throw new Error('Indique um presidente, dois avaliadores e um suplente.')
    }
    const horario = await validarHorario(dados.horario)
    const agenda = await carregarOcupacao()
    const inicio = inicioEmMs(horario.dataHoraInicio)
    const fim = inicio + horario.duracaoMinutos * 60_000
    if (!intervalosLivres([...ids], agenda.disponibilidades, agenda.bancas, agenda.membros, horario.salaId)
      .some((intervalo) => intervalo.inicio <= inicio && fim <= intervalo.fim)) {
      throw new Error('Este horário deixou de estar livre para todos os membros. Consulte outro horário.')
    }
    const banca = await bancaService.criar({
      ...horario, tccId: dados.tccId, arquivoAvaliadoId: arquivo.id,
      status: 'SOLICITADA', criadoEm: new Date().toISOString(),
    })
    const resultados = await Promise.allSettled(membros.map((membro) => membroBancaService.criar({
      ...membro, bancaId: banca.id, statusConvite: 'PENDENTE',
    })))
    if (resultados.some((resultado) => resultado.status === 'rejected')) {
      try {
        // O JSON Server também remove os membros vinculados ao excluir a banca.
        await bancaService.excluir(banca.id)
      } catch {
        throw new Error('A composição da banca não foi confirmada. A coordenação deve conferir a agenda antes de uma nova tentativa.')
      }
      throw new Error('Não foi possível registrar todos os membros. Tente novamente.')
    }
    await avisarBanca(banca, 'CONVITE', (titulo) => `Você recebeu um convite para a banca de “${titulo}”.`)
    return banca
  })
}

export async function carregarAgenda() {
  const [bancas, tccs, salas, arquivos, membros, { orientadores }] = await Promise.all([
    bancaService.listar(), tccService.listar(), salaService.listar(),
    arquivoService.listar(), membroBancaService.listar(), listarOpcoesDoTcc(),
  ])
  return { bancas, tccs, salas, arquivos, membros, professores: orientadores }
}

async function verificarCoordenador(usuarioId: number) {
  const conta = await usuarioService.buscarPorId(usuarioId)
  if (!conta.ativo || conta.perfil !== 'COORDENADOR') throw new Error('Somente a coordenação pode alterar a agenda.')
}

async function atualizarTccDaBanca(banca: Banca) {
  const tcc = await tccService.buscarPorId(banca.tccId)
  if (banca.status === 'CONFIRMADA' && tcc.status === 'APTO_BANCA') {
    await tccService.atualizar(tcc.id, { status: 'AGENDADO' })
  }
  if (banca.status === 'CANCELADA' && tcc.status === 'AGENDADO') {
    const bancas = await bancaService.listar({ tccId: tcc.id })
    if (!bancas.some(bancaAtiva)) await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' })
  }
}

export async function mudarStatusBanca(usuarioId: number, bancaId: number, status: 'CONFIRMADA' | 'CANCELADA') {
  return alterarAgenda(async () => {
    await verificarCoordenador(usuarioId)
    const banca = await bancaService.buscarPorId(bancaId)
    if (banca.status === status) {
      await atualizarTccDaBanca(banca)
      return
    }
    if (!bancaAtiva(banca)) throw new Error('Esta banca não pode mais ser alterada.')
    if (status === 'CONFIRMADA') {
      const membros = await membroBancaService.listar({ bancaId })
      if (membros.length !== 4) throw new Error('A banca precisa ter os quatro membros antes da confirmação.')
      await validarHorario(banca, banca.id)
    }
    const atualizada = await bancaService.atualizar(banca.id, { status })
    await avisarBanca(atualizada, 'AGENDAMENTO', (titulo) => status === 'CONFIRMADA'
      ? `A banca de “${titulo}” foi confirmada para ${formatarHorario(banca.dataHoraInicio)}.`
      : `A banca de “${titulo}” foi cancelada.`)
    try {
      await atualizarTccDaBanca(atualizada)
    } catch {
      throw new Error('O status da banca foi salvo. Confirme a ação novamente para atualizar o TCC.')
    }
  })
}

export async function reagendarBanca(usuarioId: number, bancaId: number, horario: HorarioBanca) {
  return alterarAgenda(async () => {
    await verificarCoordenador(usuarioId)
    const { id, ...banca } = await bancaService.buscarPorId(bancaId)
    if (!bancaAtiva({ id, ...banca })) throw new Error('Esta banca não pode mais ser reagendada.')
    const novoHorario = await validarHorario(horario, id)
    // Substitui o registro para remover sala ou link quando a modalidade mudar.
    const atualizada = await bancaService.substituir(id, { ...banca, salaId: undefined, linkRemoto: undefined, ...novoHorario, status: 'REAGENDADA' })
    await avisarBanca(atualizada, 'AGENDAMENTO', (titulo) => `A banca de “${titulo}” foi reagendada para ${formatarHorario(novoHorario.dataHoraInicio)}.`)
  })
}

import { bancaAtiva } from '../models/agendamento'
import type { Banca } from '../models/Banca'
import type { PerfilUsuario } from '../models/Usuario'
import { arquivoService } from './arquivoService'
import { bancaService } from './bancaService'
import { carregarAvaliacoes } from './fluxoAvaliacao'
import { listarTccsDoAluno, listarTccsDoProfessor } from './fluxoTcc'

interface Acao { rotulo: string; destino: string; quantidade?: number }

export async function carregarPainel(usuarioId: number, perfil: PerfilUsuario) {
  let bancas: Banca[]
  let acoes: Acao[]

  if (perfil === 'ALUNO') {
    const tccs = await listarTccsDoAluno(usuarioId)
    bancas = (await Promise.all(tccs.map(({ id }) => bancaService.listar({ tccId: id })))).flat()
    acoes = [
      { rotulo: 'Cadastrar TCC', destino: '/aluno/tcc' },
      { rotulo: 'Enviar ou consultar PDFs', destino: '/aluno/pdfs' },
      { rotulo: 'TCCs disponíveis para solicitar banca', destino: '/aluno/bancas',
        quantidade: tccs.filter(({ status, id }) => status === 'APTO_BANCA' && !bancas.some((banca) => banca.tccId === id && bancaAtiva(banca))).length },
      { rotulo: 'Resultados publicados', destino: '/aluno/resultados', quantidade: bancas.filter(({ resultado }) => Boolean(resultado)).length },
    ]
  } else if (perfil === 'PROFESSOR') {
    const [participacoes, { professorId, tccs }] = await Promise.all([
      carregarAvaliacoes(usuarioId), listarTccsDoProfessor(usuarioId),
    ])
    bancas = participacoes.map(({ banca }) => banca)
    const pendentes = await Promise.all(tccs.filter(({ orientadorId }) => orientadorId === professorId)
      .map(({ id }) => arquivoService.listar({ tccId: id, status: 'PENDENTE' })))
    acoes = [
      { rotulo: 'PDFs aguardando revisão', destino: '/professor/pdfs', quantidade: pendentes.flat().length },
      { rotulo: 'Avaliações a registrar', destino: '/professor/avaliacoes', quantidade: participacoes.filter(({ avaliacao, podeRegistrar }) => podeRegistrar && !avaliacao).length },
      { rotulo: 'Cadastrar disponibilidade', destino: '/professor/disponibilidade' },
    ]
  } else {
    bancas = await bancaService.listar()
    acoes = [
      { rotulo: 'Bancas aguardando confirmação', destino: '/coordenador/bancas',
        quantidade: bancas.filter(({ status }) => status === 'SOLICITADA' || status === 'REAGENDADA').length },
      { rotulo: 'Gerenciar salas', destino: '/coordenador/salas' },
      { rotulo: 'Gerenciar períodos letivos', destino: '/coordenador/periodos' },
      { rotulo: 'Gerenciar professores', destino: '/coordenador/professores' },
    ]
  }

  return {
    acoes,
    indicadores: [
      { rotulo: 'Bancas solicitadas', total: bancas.filter(({ status }) => status === 'SOLICITADA').length },
      { rotulo: 'Bancas confirmadas', total: bancas.filter(({ status }) => status === 'CONFIRMADA').length },
      { rotulo: 'Bancas realizadas', total: bancas.filter(({ status }) => status === 'REALIZADA').length },
    ],
  }
}

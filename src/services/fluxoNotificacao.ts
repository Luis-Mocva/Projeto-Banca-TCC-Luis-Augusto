import type { Banca } from '../models/Banca'
import type { TipoNotificacao } from '../models/Notificacao'
import { alunoService } from './alunoService'
import { cursoService } from './cursoService'
import { membroBancaService } from './membroBancaService'
import { notificacaoService } from './notificacaoService'
import { professorService } from './professorService'
import { tccService } from './tccService'

export async function listarNotificacoes(usuarioId: number) {
  const itens = await notificacaoService.listar({ usuarioId })
  return itens.sort((a, b) => Date.parse(b.enviadaEm) - Date.parse(a.enviadaEm) || b.id - a.id)
}

export async function marcarComoLida(usuarioId: number, id: number) {
  const item = await notificacaoService.buscarPorId(id)
  if (item.usuarioId !== usuarioId) throw new Error('Esta notificação pertence a outra conta.')
  if (!item.lida) await notificacaoService.atualizar(id, { lida: true })
}

export async function emitirNotificacoes(usuarios: number[], tipo: TipoNotificacao, mensagem: string, bancaId?: number) {
  const enviadaEm = new Date().toISOString()
  // Uma falha na caixa de entrada não invalida a operação que gerou o aviso.
  await Promise.allSettled([...new Set(usuarios)].map((usuarioId) => notificacaoService.criar({
    usuarioId, tipo, mensagem, bancaId, lida: false, enviadaEm,
  })))
}

export async function avisarBanca(banca: Banca, tipo: 'CONVITE' | 'AGENDAMENTO' | 'RESULTADO', mensagem: (titulo: string) => string) {
  try {
    const [tcc, membros, professores] = await Promise.all([
      tccService.buscarPorId(banca.tccId), membroBancaService.listar({ bancaId: banca.id }), professorService.listar(),
    ])
    const ids = new Set(membros.map(({ professorId }) => professorId))
    const usuarios = professores.filter(({ id }) => ids.has(id)).map(({ usuarioId }) => usuarioId)
    const aluno = await alunoService.buscarPorId(tcc.alunoId)
    if (tipo === 'CONVITE') {
      const curso = await cursoService.buscarPorId(aluno.cursoId)
      await Promise.all([
        emitirNotificacoes(usuarios, tipo, mensagem(tcc.titulo), banca.id),
        emitirNotificacoes([curso.coordenadorId], 'AGENDAMENTO', `A banca de “${tcc.titulo}” aguarda confirmação.`, banca.id),
      ])
    } else {
      await emitirNotificacoes([...usuarios, aluno.usuarioId], tipo, mensagem(tcc.titulo), banca.id)
    }
  } catch {
    // A operação principal já foi salva. Avisos não são transacionais no JSON Server.
  }
}

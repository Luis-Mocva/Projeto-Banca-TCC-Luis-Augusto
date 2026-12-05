import type { PerfilUsuario } from '../models/Usuario'
import { alunoService } from './alunoService'
import { arquivoService } from './arquivoService'
import { avaliacaoService } from './avaliacaoService'
import { bancaService } from './bancaService'
import { membroBancaService } from './membroBancaService'
import { professorService } from './professorService'
import { salaService } from './salaService'
import { tccService } from './tccService'
import { usuarioService } from './usuarioService'

export async function carregarAta(id: number, sessao: { id: number; perfil: PerfilUsuario }) {
  const banca = await bancaService.buscarPorId(id)
  if (banca.status !== 'REALIZADA' || banca.notaFinal === undefined || !banca.resultado) {
    throw new Error('A ata fica disponível depois da publicação do resultado.')
  }
  const [tcc, membros] = await Promise.all([tccService.buscarPorId(banca.tccId), membroBancaService.listar({ bancaId: id })])
  const aluno = await alunoService.buscarPorId(tcc.alunoId)
  if (sessao.perfil === 'ALUNO' && aluno.usuarioId !== sessao.id) throw new Error('Esta ata pertence a outro TCC.')
  if (sessao.perfil === 'PROFESSOR') {
    const [professor] = await professorService.listar({ usuarioId: sessao.id })
    if (!professor || !membros.some(({ professorId }) => professorId === professor.id)) throw new Error('Esta ata está disponível aos membros da banca.')
  }

  const [estudante, pdf, sala, composicao] = await Promise.all([
    usuarioService.buscarPorId(aluno.usuarioId), arquivoService.buscarPorId(banca.arquivoAvaliadoId),
    banca.salaId ? salaService.buscarPorId(banca.salaId) : undefined,
    Promise.all(membros.map(async (membro) => {
      const [professor, [avaliacao]] = await Promise.all([
        professorService.buscarPorId(membro.professorId), avaliacaoService.listar({ membroBancaId: membro.id }),
      ])
      const { nome } = await usuarioService.buscarPorId(professor.usuarioId)
      return { ...membro, nome, avaliacao }
    })),
  ])
  return { banca, tcc, estudante: estudante.nome, pdf, sala, composicao, notaFinal: banca.notaFinal, resultado: banca.resultado }
}

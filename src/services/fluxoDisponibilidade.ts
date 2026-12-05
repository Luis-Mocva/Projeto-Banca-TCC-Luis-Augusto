import { inicioEmMs } from '../models/agendamento'
import { disponibilidadeService } from './disponibilidadeService'
import { professorService } from './professorService'
import { usuarioService } from './usuarioService'

async function buscarProfessor(usuarioId: number) {
  const [usuario, [professor]] = await Promise.all([
    usuarioService.buscarPorId(usuarioId), professorService.listar({ usuarioId }),
  ])
  if (!usuario.ativo || usuario.perfil !== 'PROFESSOR' || !professor) throw new Error('Sua conta precisa estar vinculada a um professor ativo.')
  return professor
}

export async function listarDisponibilidade(usuarioId: number) {
  const professor = await buscarProfessor(usuarioId)
  const intervalos = await disponibilidadeService.listar({ professorId: professor.id })
  return intervalos.sort((a, b) => inicioEmMs(a.inicio) - inicioEmMs(b.inicio))
}

export async function cadastrarDisponibilidade(usuarioId: number, inicio: string, fim: string) {
  if (!(inicioEmMs(inicio) < inicioEmMs(fim))) throw new Error('O fim precisa ser posterior ao início.')
  return navigator.locks.request('bancatcc-agenda', async () => {
    const professor = await buscarProfessor(usuarioId)
    if ((await disponibilidadeService.listar({ professorId: professor.id, inicio, fim })).length) {
      throw new Error('Este intervalo já foi cadastrado.')
    }
    return disponibilidadeService.criar({ professorId: professor.id, inicio, fim })
  })
}

export async function excluirDisponibilidade(usuarioId: number, id: number) {
  return navigator.locks.request('bancatcc-agenda', async () => {
    const [professor, intervalo] = await Promise.all([buscarProfessor(usuarioId), disponibilidadeService.buscarPorId(id)])
    if (intervalo.professorId !== professor.id) throw new Error('Este intervalo pertence a outro professor.')
    await disponibilidadeService.excluir(id)
  })
}

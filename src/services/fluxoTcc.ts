import type { ArquivoTcc, TipoArquivo } from '../models/ArquivoTcc'
import { validarPdf } from '../models/pdf'
import type { Tcc } from '../models/Tcc'
import { alunoService } from './alunoService'
import { arquivoService } from './arquivoService'
import { periodoService } from './periodoService'
import { professorService } from './professorService'
import { tccService } from './tccService'
import { usuarioService } from './usuarioService'

async function buscarAluno(usuarioId: number) {
  const [aluno] = await alunoService.listar({ usuarioId })
  if (!aluno) throw new Error('Sua conta ainda não está vinculada a um aluno.')
  return aluno
}

export async function listarTccsDoAluno(usuarioId: number) {
  const aluno = await buscarAluno(usuarioId)
  return tccService.listar({ alunoId: aluno.id })
}

export async function listarOpcoesDoTcc() {
  const [professores, usuarios, periodos] = await Promise.all([
    professorService.listar(), usuarioService.listar({ perfil: 'PROFESSOR', ativo: true }), periodoService.listar(),
  ])
  const nomes = new Map(usuarios.map(({ id, nome }) => [id, nome]))
  const orientadores = professores.flatMap(({ id, usuarioId }) => {
    const nome = nomes.get(usuarioId)
    return nome ? [{ value: id, label: nome }] : []
  })
  return { orientadores, periodos: periodos.map(({ id, descricao }) => ({ value: id, label: descricao })) }
}

type DadosTcc = Pick<Tcc, 'titulo' | 'resumo' | 'palavrasChave' | 'orientadorId' | 'coorientadorId' | 'periodoId'>

export async function cadastrarTcc(usuarioId: number, dados: DadosTcc) {
  const [aluno, opcoes] = await Promise.all([buscarAluno(usuarioId), listarOpcoesDoTcc()])
  if (!opcoes.periodos.some(({ value }) => value === dados.periodoId)) throw new Error('Selecione um período disponível.')
  const podeOrientar = (id: number) => opcoes.orientadores.some(({ value }) => value === id)
  if (!podeOrientar(dados.orientadorId) || (dados.coorientadorId && !podeOrientar(dados.coorientadorId))) {
    throw new Error('Selecione professores disponíveis.')
  }
  if (dados.orientadorId === dados.coorientadorId) throw new Error('Escolha professores diferentes para a orientação e a coorientação.')

  return tccService.criar({
    ...dados, alunoId: aluno.id, status: 'EM_ANDAMENTO', criadoEm: new Date().toISOString(),
  })
}

async function buscarTccDoAluno(usuarioId: number, tccId: number) {
  const [aluno, tcc] = await Promise.all([buscarAluno(usuarioId), tccService.buscarPorId(tccId)])
  if (tcc.alunoId !== aluno.id) throw new Error('Este TCC não pertence à sua conta.')
  return tcc
}

export async function listarTccsDoProfessor(usuarioId: number) {
  const [professor] = await professorService.listar({ usuarioId })
  if (!professor) throw new Error('Sua conta ainda não está vinculada a um professor.')
  const [orientados, coorientados] = await Promise.all([
    tccService.listar({ orientadorId: professor.id }), tccService.listar({ coorientadorId: professor.id }),
  ])
  return { professorId: professor.id, tccs: [...orientados, ...coorientados] }
}

export function listarVersoes(tccId: number) {
  return arquivoService.listar({ tccId }).then((versoes) => versoes.sort((a, b) => b.versao - a.versao))
}

export async function registrarPdf(usuarioId: number, tccId: number, tipo: TipoArquivo, arquivo: File) {
  const erro = await validarPdf(arquivo)
  if (erro) throw new Error(erro)
  await buscarTccDoAluno(usuarioId, tccId)
  return navigator.locks.request(`bancatcc-versoes-${tccId}`, async () => {
    const [ultima] = await listarVersoes(tccId)
    return arquivoService.criar({
      tccId, enviadoPorId: usuarioId, tipo, versao: (ultima?.versao ?? 0) + 1,
      nomeOriginal: arquivo.name, mimeType: 'application/pdf', tamanhoBytes: arquivo.size,
      enviadoEm: new Date().toISOString(), status: 'PENDENTE',
    })
  })
}

type Parecer = 'APROVADO_ORIENTADOR' | 'REJEITADO'

export function deveHabilitarBanca(tcc: Tcc, arquivo: ArquivoTcc) {
  return tcc.status === 'EM_ANDAMENTO' && arquivo.tipo === 'PRE_BANCA' && arquivo.status === 'APROVADO_ORIENTADOR'
}

export async function revisarPdf(usuarioId: number, arquivoId: number, status: Parecer, observacao: string) {
  const inicial = await arquivoService.buscarPorId(arquivoId)
  return navigator.locks.request(`bancatcc-revisao-${inicial.tccId}`, async () => {
    const [[professor], arquivo] = await Promise.all([
      professorService.listar({ usuarioId }), arquivoService.buscarPorId(arquivoId),
    ])
    const tcc = await tccService.buscarPorId(arquivo.tccId)
    if (!professor || tcc.orientadorId !== professor.id) throw new Error('Somente o orientador pode avaliar esta versão.')
    if (arquivo.status !== 'PENDENTE' && arquivo.status !== status) throw new Error('Esta versão já recebeu um parecer.')

    const revisado = arquivo.status === 'PENDENTE'
      ? await arquivoService.atualizar(arquivo.id, { status, observacao: observacao.trim() })
      : arquivo

    try {
      const atualizado = deveHabilitarBanca(tcc, revisado)
        ? await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' })
        : tcc
      return { arquivo: revisado, tcc: atualizado, habilitacaoPendente: false }
    } catch {
      // O parecer já foi salvo. A mesma operação pode concluir a atualização do TCC depois.
      return { arquivo: revisado, tcc, habilitacaoPendente: true }
    }
  })
}

import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import type { TableColumn } from '../components/Table'
import type { Professor, Titulacao } from '../models/Professor'
import type { Usuario } from '../models/Usuario'
import { disponibilidadeService } from '../services/disponibilidadeService'
import { membroBancaService } from '../services/membroBancaService'
import { professorService } from '../services/professorService'
import { tccService } from '../services/tccService'
import { usuarioService } from '../services/usuarioService'
import { mensagemErro } from '../services/mensagemErro'
import Cadastro from './Cadastro'
import type { CadastroFormProps } from './Cadastro'

type NovaConta = Pick<Usuario, 'nome' | 'email' | 'senha'>

interface RegistroProfessor extends Professor {
  nomeUsuario?: string
  novaConta?: NovaConta
}

const titulacoes: Record<Titulacao, string> = {
  ESPECIALISTA: 'Especialista',
  MESTRE: 'Mestre',
  DOUTOR: 'Doutor',
}

const colunas: TableColumn<RegistroProfessor>[] = [
  { key: 'nome', header: 'Nome', render: (professor) => professor.nomeUsuario ?? 'Usuário indisponível' },
  { key: 'siape', header: 'SIAPE', render: (professor) => professor.siape },
  { key: 'titulacao', header: 'Titulação', render: (professor) => titulacoes[professor.titulacao] },
  { key: 'area', header: 'Área de atuação', render: (professor) => professor.areaAtuacao },
  { key: 'vinculo', header: 'Vínculo', render: (professor) => <Badge variant={professor.externo ? 'info' : 'secondary'}>{professor.externo ? 'Externo' : 'Interno'}</Badge> },
  { key: 'instituicao', header: 'Instituição de origem', render: (professor) => professor.instituicaoOrigem || '—' },
]

async function listarProfessores(): Promise<RegistroProfessor[]> {
  const [professores, usuarios] = await Promise.all([
    professorService.listar(), usuarioService.listar({ perfil: 'PROFESSOR' }),
  ])
  const nomes = new Map(usuarios.map((usuario) => [usuario.id, usuario.nome]))
  return professores.map((professor) => ({ ...professor, nomeUsuario: nomes.get(professor.usuarioId) }))
}

async function validarVinculos(dados: Omit<Professor, 'id'>, id?: number) {
  const [siape, vinculos] = await Promise.all([
    professorService.listar({ siape: dados.siape }),
    dados.usuarioId ? professorService.listar({ usuarioId: dados.usuarioId }) : [],
  ])
  if (siape.some((professor) => professor.id !== id)) throw new Error('Este SIAPE já está cadastrado.')
  if (vinculos.some((professor) => professor.id !== id)) throw new Error('Esta conta já está vinculada a um professor.')
}

async function buscarContaProfessor(id: number) {
  const usuario = await usuarioService.buscarPorId(id)
  if (usuario.perfil !== 'PROFESSOR') throw new Error('Selecione uma conta com perfil Professor.')
  return usuario
}

async function criarProfessor({ novaConta, ...dados }: Omit<RegistroProfessor, 'id'>) {
  await validarVinculos(dados)
  if (!novaConta) {
    const usuario = await buscarContaProfessor(dados.usuarioId)
    return { ...await professorService.criar(dados), nomeUsuario: usuario.nome }
  }
  if ((await usuarioService.listar({ email: novaConta.email })).length) {
    throw new Error('Este e-mail já está cadastrado. Se for uma conta de professor disponível, selecione-a.')
  }
  const conta = await usuarioService.criar({
    ...novaConta, perfil: 'PROFESSOR', ativo: true, criadoEm: new Date().toISOString(),
  })
  try {
    const professor = await professorService.criar({ ...dados, usuarioId: conta.id })
    return { ...professor, nomeUsuario: conta.nome }
  } catch (erro) {
    // Se a resposta se perdeu após a gravação, recupere o vínculo antes de desfazer a conta.
    let vinculo: Professor | undefined
    try {
      [vinculo] = await professorService.listar({ usuarioId: conta.id })
      if (!vinculo) await usuarioService.excluir(conta.id)
    } catch {
      throw new Error('Não foi possível confirmar o vínculo da nova conta. Feche o formulário e confira a lista antes de tentar novamente.')
    }
    if (vinculo) return { ...vinculo, nomeUsuario: conta.nome }
    throw erro
  }
}

async function atualizarProfessor(id: number, dados: Omit<Professor, 'id'>) {
  await validarVinculos(dados, id)
  const usuario = await buscarContaProfessor(dados.usuarioId)
  return { ...await professorService.atualizar(id, dados), nomeUsuario: usuario.nome }
}

async function excluirProfessor(id: number) {
  const vinculos = await Promise.all([
    tccService.listar({ orientadorId: id }),
    tccService.listar({ coorientadorId: id }),
    membroBancaService.listar({ professorId: id }),
    disponibilidadeService.listar({ professorId: id }),
  ])
  if (vinculos.some((registros) => registros.length)) {
    throw new Error('Este professor tem vínculos com TCCs, bancas ou disponibilidades.')
  }
  await professorService.excluir(id)
}

function ProfessorForm({ registro, ocupado, salvar, cancelar }: CadastroFormProps<RegistroProfessor>) {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroUsuarios, setErroUsuarios] = useState('')
  const [usuarioId, setUsuarioId] = useState(registro?.usuarioId.toString() ?? '')
  const [siape, setSiape] = useState(registro?.siape ?? '')
  const [titulacao, setTitulacao] = useState<Titulacao | ''>(registro?.titulacao ?? '')
  const [areaAtuacao, setArea] = useState(registro?.areaAtuacao ?? '')
  const [externo, setExterno] = useState(registro?.externo ?? false)
  const [instituicao, setInstituicao] = useState(registro?.instituicaoOrigem ?? '')
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [validar, setValidar] = useState(false)
  const criarConta = usuarioId === 'novo' && !registro
  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  const contaValida = criarConta ? Boolean(nome.trim() && emailValido && senha.trim()) : usuarios.some((usuario) => String(usuario.id) === usuarioId)

  useEffect(() => {
    let ativo = true
    Promise.all([usuarioService.listar({ perfil: 'PROFESSOR' }), professorService.listar()]).then(([contas, professores]) => {
      const ocupados = new Set(professores.filter((professor) => professor.id !== registro?.id).map((professor) => professor.usuarioId))
      if (ativo) setUsuarios(contas.filter((usuario) => !ocupados.has(usuario.id)))
    }).catch((erro: unknown) => {
      if (ativo) setErroUsuarios(mensagemErro(erro))
    }).finally(() => {
      if (ativo) setCarregando(false)
    })
    return () => { ativo = false }
  }, [registro?.id])

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    if (!contaValida || !siape.trim() || !titulacao || !areaAtuacao.trim() || (externo && !instituicao.trim())) return
    void salvar({
      usuarioId: criarConta ? 0 : Number(usuarioId),
      siape: siape.trim(),
      titulacao,
      areaAtuacao: areaAtuacao.trim(),
      externo,
      instituicaoOrigem: externo ? instituicao.trim() : '',
      ...(criarConta ? { novaConta: { nome: nome.trim(), email: email.trim().toLowerCase(), senha } } : {}),
    })
  }

  return (
    <form onSubmit={enviar} noValidate>
      {erroUsuarios && <Alert variant="danger">{erroUsuarios}</Alert>}
      {carregando && <p role="status">Carregando contas de professores…</p>}
      <fieldset disabled={ocupado || carregando || Boolean(erroUsuarios)} className="d-grid gap-3">
        <Select
          label="Conta de usuário" name="usuarioId" required value={usuarioId} onChange={setUsuarioId}
          error={validar && !criarConta && !contaValida ? 'Selecione uma conta.' : undefined}
          options={[
            { value: '', label: 'Selecione', disabled: true },
            ...(!registro ? [{ value: 'novo', label: 'Criar conta de professor' }] : []),
            ...usuarios.map((usuario) => ({ value: usuario.id, label: `${usuario.nome} · ${usuario.email}` })),
          ]}
        />
        {criarConta && <>
          <Input label="Nome do usuário" name="nome" required value={nome} onChange={setNome} error={validar && !nome.trim() ? 'Informe o nome.' : undefined} />
          <Input label="E-mail do usuário" name="email" type="email" required value={email} onChange={setEmail} error={validar && !emailValido ? 'Informe um e-mail válido.' : undefined} />
          <Input label="Senha simulada" name="senha" type="password" autoComplete="new-password" required value={senha} onChange={setSenha} error={validar && !senha.trim() ? 'Informe a senha.' : undefined} />
        </>}
        <Input label="SIAPE" name="siape" required value={siape} onChange={setSiape} error={validar && !siape.trim() ? 'Informe o SIAPE.' : undefined} />
        <Select label="Titulação" name="titulacao" required value={titulacao}
          onChange={(valor) => { if (valor === 'ESPECIALISTA' || valor === 'MESTRE' || valor === 'DOUTOR') setTitulacao(valor) }}
          options={[{ value: '', label: 'Selecione', disabled: true }, ...Object.entries(titulacoes).map(([value, label]) => ({ value, label }))]}
          error={validar && !titulacao ? 'Selecione a titulação.' : undefined}
        />
        <Input label="Área de atuação" name="area" required value={areaAtuacao} onChange={setArea} error={validar && !areaAtuacao.trim() ? 'Informe a área de atuação.' : undefined} />
        <Select label="Membro externo?" name="externo" value={externo ? 'sim' : 'nao'} onChange={(valor) => setExterno(valor === 'sim')} options={[{ value: 'nao', label: 'Não' }, { value: 'sim', label: 'Sim' }]} />
        {externo && <Input label="Instituição de origem" name="instituicao" required value={instituicao} onChange={setInstituicao} error={validar && !instituicao.trim() ? 'Informe a instituição de origem.' : undefined} />}
        <div className="d-flex justify-content-end gap-2">
          <Button variant="outline-secondary" onClick={cancelar}>Cancelar</Button>
          <Button type="submit">{ocupado ? 'Salvando…' : 'Salvar'}</Button>
        </div>
      </fieldset>
    </form>
  )
}

export default function Professores() {
  return (
    <Cadastro titulo="Professores" entidade="professor" colunas={colunas} Formulario={ProfessorForm}
      listar={listarProfessores} criar={criarProfessor} atualizar={atualizarProfessor} excluir={excluirProfessor} />
  )
}

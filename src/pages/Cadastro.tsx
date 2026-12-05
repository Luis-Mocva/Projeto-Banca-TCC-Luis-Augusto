import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import Table from '../components/Table'
import type { TableColumn } from '../components/Table'
import { mensagemErro } from '../services/mensagemErro'

export interface CadastroFormProps<T> {
  registro?: T
  ocupado: boolean
  salvar: (dados: Omit<T, 'id'>) => Promise<void>
  cancelar: () => void
}

interface CadastroProps<T extends { id: number }> {
  titulo: string
  entidade: string
  colunas: readonly TableColumn<T>[]
  Formulario: ComponentType<CadastroFormProps<T>>
  listar: () => Promise<T[]>
  criar: (dados: Omit<T, 'id'>) => Promise<T>
  atualizar: (id: number, dados: Omit<T, 'id'>) => Promise<T>
  excluir: (id: number) => Promise<void>
}

export default function Cadastro<T extends { id: number }>({
  titulo, entidade, colunas, Formulario, listar, criar, atualizar, excluir,
}: CadastroProps<T>) {
  const [registros, setRegistros] = useState<T[]>([])
  const [editor, setEditor] = useState<{ registro?: T }>()
  const [remocao, setRemocao] = useState<T>()
  const [carregando, setCarregando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [erroLista, setErroLista] = useState('')
  const [erroAcao, setErroAcao] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    listar().then((dados) => {
      if (ativo) setRegistros(dados)
    }).catch((erro: unknown) => {
      if (ativo) setErroLista(mensagemErro(erro))
    }).finally(() => {
      if (ativo) setCarregando(false)
    })
    return () => { ativo = false }
  }, [listar, tentativa])

  function abrir(acao: () => void) {
    setErroAcao('')
    setSucesso('')
    acao()
  }

  async function salvar(dados: Omit<T, 'id'>) {
    setOcupado(true)
    setErroAcao('')
    try {
      const existente = editor?.registro
      const salvo = existente ? await atualizar(existente.id, dados) : await criar(dados)
      setRegistros((lista) => existente ? lista.map((item) => item.id === salvo.id ? salvo : item) : [...lista, salvo])
      setEditor(undefined)
      setSucesso(existente ? 'Registro atualizado.' : 'Registro cadastrado.')
    } catch (erro) {
      setErroAcao(mensagemErro(erro))
    } finally {
      setOcupado(false)
    }
  }

  async function confirmarExclusao() {
    if (!remocao) return
    setOcupado(true)
    setErroAcao('')
    try {
      await excluir(remocao.id)
      setRegistros((lista) => lista.filter((item) => item.id !== remocao.id))
      setRemocao(undefined)
      setSucesso('Registro excluído.')
    } catch (erro) {
      setErroAcao(mensagemErro(erro))
    } finally {
      setOcupado(false)
    }
  }

  function fecharEditor() { if (!ocupado) setEditor(undefined) }
  function fecharRemocao() { if (!ocupado) setRemocao(undefined) }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h1 className="h3 mb-0">{titulo}</h1>
        <Button disabled={carregando || Boolean(erroLista)} onClick={() => abrir(() => setEditor({}))}>
          Cadastrar {entidade}
        </Button>
      </div>
      {sucesso && <Alert variant="success" onClose={() => setSucesso('')}>{sucesso}</Alert>}
      {carregando && <div className="d-flex gap-2 align-items-center" role="status"><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Carregando registros…</div>}
      {erroLista && (
        <Alert variant="danger">
          <p>{erroLista}</p>
          <Button variant="outline-danger" onClick={() => {
            setCarregando(true)
            setErroLista('')
            setTentativa((valor) => valor + 1)
          }}>Tentar novamente</Button>
        </Alert>
      )}
      {!carregando && !erroLista && (
        <Card>
          <Table
            columns={colunas}
            data={registros}
            caption={titulo}
            renderActions={(registro) => (
              <div className="d-flex gap-2">
                <Button size="sm" variant="outline-primary" onClick={() => abrir(() => setEditor({ registro }))}>Editar</Button>
                <Button size="sm" variant="outline-danger" onClick={() => abrir(() => setRemocao(registro))}>Excluir</Button>
              </div>
            )}
          />
        </Card>
      )}
      <Modal show={Boolean(editor)} title={editor?.registro ? `Editar ${entidade}` : `Cadastrar ${entidade}`} onClose={fecharEditor}>
        {editor && <>
          {erroAcao && <Alert variant="danger">{erroAcao}</Alert>}
          <Formulario registro={editor.registro} ocupado={ocupado} salvar={salvar} cancelar={fecharEditor} />
        </>}
      </Modal>
      <Modal
        show={Boolean(remocao)}
        title={`Excluir ${entidade}`}
        onClose={fecharRemocao}
        footer={(
          <>
            <Button variant="outline-secondary" disabled={ocupado} onClick={fecharRemocao}>Cancelar</Button>
            <Button variant="danger" disabled={ocupado} onClick={confirmarExclusao}>{ocupado ? 'Excluindo…' : 'Confirmar exclusão'}</Button>
          </>
        )}
      >
        <p className="mb-0">Confirma a exclusão deste registro?</p>
        {erroAcao && remocao && <div className="mt-3"><Alert variant="danger">{erroAcao}</Alert></div>}
      </Modal>
    </>
  )
}

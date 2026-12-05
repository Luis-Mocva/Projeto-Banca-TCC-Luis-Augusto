import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Card from '../components/Card'
import Input from '../components/Input'
import Select from '../components/Select'
import TextArea from '../components/TextArea'
import { cadastrarTcc, listarOpcoesDoTcc } from '../services/fluxoTcc'
import { mensagemErro } from '../services/mensagemErro'
import type { Sessao } from './Area'
import { useConsulta } from './useConsulta'

export default function CadastrarTcc() {
  const { id } = useOutletContext<Sessao>()
  const { dados: opcoes, erro, carregando, recarregar } = useConsulta(listarOpcoesDoTcc)
  const [titulo, setTitulo] = useState('')
  const [resumo, setResumo] = useState('')
  const [palavrasChave, setPalavrasChave] = useState('')
  const [orientador, setOrientador] = useState('')
  const [coorientador, setCoorientador] = useState('')
  const [periodo, setPeriodo] = useState('')
  const [validar, setValidar] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [falha, setFalha] = useState('')
  const [salvo, setSalvo] = useState<number>()
  const mesmoProfessor = Boolean(orientador && orientador === coorientador)

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    setValidar(true)
    if (salvando || !titulo.trim() || !resumo.trim() || !palavrasChave.trim() || !orientador || !periodo || mesmoProfessor) return
    setSalvando(true)
    setFalha('')
    try {
      const tcc = await cadastrarTcc(id, {
        titulo: titulo.trim(), resumo: resumo.trim(), palavrasChave: palavrasChave.trim(),
        orientadorId: Number(orientador), periodoId: Number(periodo),
        coorientadorId: coorientador ? Number(coorientador) : undefined,
      })
      setSalvo(tcc.id)
    } catch (falha) {
      setFalha(mensagemErro(falha))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <h1 className="h3 mb-4">Cadastrar TCC</h1>
      {carregando && <p role="status">Carregando professores e períodos…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
      {salvo && (
        <Alert variant="success">
          TCC cadastrado. <Link to={`/aluno/pdfs?tcc=${salvo}`}>Enviar PDF</Link>
        </Alert>
      )}
      {opcoes && !salvo && (
        <Card>
          {falha && <Alert variant="danger">{falha}</Alert>}
          {(!opcoes.orientadores.length || !opcoes.periodos.length) && (
            <Alert variant="warning">A coordenação precisa cadastrar professores e um período letivo para habilitar o cadastro.</Alert>
          )}
          <form onSubmit={enviar} noValidate>
            <fieldset className="d-grid gap-3" disabled={salvando || !opcoes.orientadores.length || !opcoes.periodos.length}>
              <Input name="titulo" label="Título" value={titulo} onChange={setTitulo} required error={validar && !titulo.trim() ? 'Informe o título.' : undefined} />
              <TextArea name="resumo" label="Resumo" value={resumo} onChange={setResumo} required error={validar && !resumo.trim() ? 'Informe o resumo.' : undefined} />
              <Input name="palavrasChave" label="Palavras-chave" value={palavrasChave} onChange={setPalavrasChave} required error={validar && !palavrasChave.trim() ? 'Informe as palavras-chave.' : undefined} />
              <Select name="orientador" label="Orientador" value={orientador} onChange={setOrientador} required
                options={[{ value: '', label: 'Selecione', disabled: true }, ...opcoes.orientadores]} error={validar && !orientador ? 'Selecione o orientador.' : undefined} />
              <Select name="coorientador" label="Coorientador (opcional)" value={coorientador} onChange={setCoorientador}
                options={[{ value: '', label: 'Sem coorientador' }, ...opcoes.orientadores]} error={mesmoProfessor ? 'Selecione um professor diferente do orientador.' : undefined} />
              <Select name="periodo" label="Período letivo" value={periodo} onChange={setPeriodo} required
                options={[{ value: '', label: 'Selecione', disabled: true }, ...opcoes.periodos]} error={validar && !periodo ? 'Selecione o período letivo.' : undefined} />
              <div><Button type="submit">{salvando ? 'Cadastrando…' : 'Cadastrar TCC'}</Button></div>
            </fieldset>
          </form>
        </Card>
      )}
    </>
  )
}

import { useCallback } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Select from '../components/Select'
import { listarTccsDoAluno, listarTccsDoProfessor } from '../services/fluxoTcc'
import type { Sessao } from './Area'
import HistoricoPdf from './HistoricoPdf'
import { useConsulta } from './useConsulta'

export default function VersoesTcc({ perfil }: { perfil: 'ALUNO' | 'PROFESSOR' }) {
  const { id } = useOutletContext<Sessao>()
  const [params, setParams] = useSearchParams()
  const consultar = useCallback(async () => perfil === 'ALUNO'
    ? { tccs: await listarTccsDoAluno(id), professorId: null }
    : listarTccsDoProfessor(id), [id, perfil])
  const { dados, erro, carregando, recarregar } = useConsulta(consultar)
  const aluno = perfil === 'ALUNO'
  const selecionado = dados?.tccs.find((tcc) => String(tcc.id) === params.get('tcc')) ?? dados?.tccs[0]

  return (
    <>
      <h1 className="h3 mb-4">{aluno ? 'Envio de PDF do TCC' : 'Revisão de PDFs'}</h1>
      {carregando && <p role="status">Carregando TCCs…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button variant="outline-danger" onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados && !selecionado && <Alert>
        {aluno ? <>Você ainda não tem um TCC cadastrado. <Link to="/aluno/tcc">Cadastrar TCC</Link></> : 'Você ainda não tem TCCs vinculados à sua orientação ou coorientação.'}
      </Alert>}
      {dados && selecionado && (
        <>
          {dados.tccs.length > 1 && (
            <Select label="TCC" name="tcc" value={selecionado.id}
              options={dados.tccs.map(({ id, titulo }) => ({ value: id, label: titulo }))}
              onChange={(valor) => setParams({ tcc: valor }, { replace: true })} />
          )}
          <HistoricoPdf key={selecionado.id} tcc={selecionado} usuarioId={id}
            modo={aluno ? 'aluno' : selecionado.orientadorId === dados.professorId ? 'orientador' : 'consulta'} />
        </>
      )}
    </>
  )
}

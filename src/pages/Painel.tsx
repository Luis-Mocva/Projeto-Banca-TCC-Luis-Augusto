import { useCallback } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import { carregarPainel } from '../services/painel'
import type { Sessao } from './Area'
import { useConsulta } from './useConsulta'

export default function Painel() {
  const { id, nome, perfil } = useOutletContext<Sessao>()
  const consultar = useCallback(() => carregarPainel(id, perfil), [id, perfil])
  const { dados, carregando, erro, recarregar } = useConsulta(consultar)

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Olá, {nome}</h1>
      {carregando && <p role="status">Carregando painel…</p>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados && <>
        <div className="row g-3">
          {dados.indicadores.map(({ rotulo, total }) => (
            <div className="col-sm-4" key={rotulo}>
              <Card title={rotulo}><p className="display-6 fw-semibold mb-0">{total}</p></Card>
            </div>
          ))}
        </div>
        <Card title="Próximas ações">
          <ul className="list-group list-group-flush">
            {dados.acoes.map(({ rotulo, destino, quantidade }) => (
              <li className="list-group-item px-0 d-flex align-items-center gap-2" key={destino}>
                <Link to={destino}>{rotulo}</Link>
                {quantidade !== undefined && <Badge>{quantidade}</Badge>}
              </li>
            ))}
          </ul>
        </Card>
      </>}
    </div>
  )
}

import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Card from '../components/Card'
import type { Notificacao, TipoNotificacao } from '../models/Notificacao'
import { marcarComoLida } from '../services/fluxoNotificacao'
import { mensagemErro } from '../services/mensagemErro'
import type { ContextoArea } from './Area'

const rotulos: Record<TipoNotificacao, string> = {
  CONVITE: 'Convite', AGENDAMENTO: 'Agendamento', LEMBRETE: 'Lembrete', ENVIO_ARQUIVO: 'Envio de PDF', RESULTADO: 'Resultado',
}
const data = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export default function Notificacoes() {
  const { id, perfil, caixaEntrada } = useOutletContext<ContextoArea>()
  const [ocupado, setOcupado] = useState<number>()
  const [falha, setFalha] = useState('')
  const { dados, erro, carregando, recarregar } = caixaEntrada

  function destino(item: Notificacao) {
    if (!item.bancaId) return undefined
    if (perfil === 'PROFESSOR') return '/professor/avaliacoes'
    if (perfil === 'ALUNO') return item.tipo === 'RESULTADO' ? '/aluno/resultados' : '/aluno/bancas'
    return '/coordenador/bancas'
  }

  async function marcar(item: Notificacao) {
    setOcupado(item.id)
    setFalha('')
    try {
      await marcarComoLida(id, item.id)
      recarregar()
    } catch (erro) {
      setFalha(mensagemErro(erro))
    } finally {
      setOcupado(undefined)
    }
  }

  return (
    <div className="d-grid gap-3">
      <h1 className="h3 mb-0">Notificações</h1>
      {carregando && <p role="status">Carregando notificações…</p>}
      {falha && <Alert variant="danger">{falha}</Alert>}
      {erro && <Alert variant="danger"><p>{erro}</p><Button onClick={recarregar}>Tentar novamente</Button></Alert>}
      {dados?.length === 0 && <Alert>Você ainda não tem notificações.</Alert>}
      {dados?.map((item) => {
        const link = destino(item)
        return (
          <Card key={item.id}>
            <div className="d-flex align-items-center flex-wrap gap-2 mb-2">
              <Badge>{rotulos[item.tipo]}</Badge>
              {!item.lida && <Badge variant="primary">Não lida</Badge>}
              <time className="small text-body-secondary" dateTime={item.enviadaEm}>{data.format(new Date(item.enviadaEm))}</time>
            </div>
            <p>{item.mensagem}</p>
            <div className="d-flex align-items-center flex-wrap gap-3">
              {!item.lida && <Button size="sm" variant="outline-primary" disabled={ocupado !== undefined} onClick={() => marcar(item)}>
                {ocupado === item.id ? 'Marcando…' : 'Marcar como lida'}
              </Button>}
              {link && <Link to={link}>Ver banca</Link>}
            </div>
          </Card>
        )
      })}
    </div>
  )
}

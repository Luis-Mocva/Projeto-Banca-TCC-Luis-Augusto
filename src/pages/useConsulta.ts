import { useEffect, useState } from 'react'
import { mensagemErro } from '../services/mensagemErro'

export function useConsulta<T>(consultar: () => Promise<T>, chave?: string) {
  const [resultado, setResultado] = useState<{ consulta: typeof consultar; chave?: string; dados?: T; erro?: string }>()
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    consultar().then((dados) => {
      if (ativo) setResultado({ consulta: consultar, chave, dados })
    }).catch((erro: unknown) => {
      if (ativo) setResultado({ consulta: consultar, chave, erro: mensagemErro(erro) })
    })
    return () => { ativo = false }
  }, [consultar, chave, tentativa])

  const atual = resultado?.consulta === consultar && resultado.chave === chave ? resultado : undefined
  return {
    dados: atual?.dados,
    erro: atual?.erro,
    carregando: !atual,
    recarregar: () => {
      setResultado(undefined)
      setTentativa((valor) => valor + 1)
    },
  }
}

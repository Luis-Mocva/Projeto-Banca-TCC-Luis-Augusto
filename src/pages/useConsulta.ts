import { useEffect, useState } from 'react'
import { mensagemErro } from '../services/mensagemErro'

export function useConsulta<T>(consultar: () => Promise<T>) {
  const [resultado, setResultado] = useState<{ consulta: typeof consultar; dados?: T; erro?: string }>()
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    let ativo = true
    consultar().then((dados) => {
      if (ativo) setResultado({ consulta: consultar, dados })
    }).catch((erro: unknown) => {
      if (ativo) setResultado({ consulta: consultar, erro: mensagemErro(erro) })
    })
    return () => { ativo = false }
  }, [consultar, tentativa])

  const atual = resultado?.consulta === consultar ? resultado : undefined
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

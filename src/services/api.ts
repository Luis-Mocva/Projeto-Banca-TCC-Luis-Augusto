const API_URL = 'http://localhost:3001'

export class ErroApi extends Error {
  readonly status: number

  constructor(status: number, path: string) {
    super(`Erro ${status} ao acessar ${path}.`)
    this.name = 'ErroApi'
    this.status = status
  }
}

async function request(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers)
  headers.set('Accept', 'application/json')
  if (options.body) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers })
  } catch (error) {
    throw new Error('Não foi possível conectar à API do BancaTCC.', { cause: error })
  }

  if (!response.ok) throw new ErroApi(response.status, path)
  return response
}

async function requestJson<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await request(path, options)
  return response.json() as Promise<T>
}

export function criarServico<T extends { id: number }>(colecao: string) {
  type Dados = Omit<T, 'id'>

  return {
    listar(filtros: Partial<T> = {}) {
      const params = new URLSearchParams()
      for (const [campo, valor] of Object.entries(filtros)) {
        if (valor !== undefined) params.set(campo, String(valor))
      }
      return requestJson<T[]>(params.size ? `${colecao}?${params}` : colecao)
    },
    buscarPorId(id: number) {
      return requestJson<T>(`${colecao}/${id}`)
    },
    criar(dados: Dados) {
      return requestJson<T>(colecao, { method: 'POST', body: JSON.stringify(dados) })
    },
    atualizar(id: number, dados: Partial<Dados>) {
      return requestJson<T>(`${colecao}/${id}`, { method: 'PATCH', body: JSON.stringify(dados) })
    },
    substituir(id: number, dados: Dados) {
      return requestJson<T>(`${colecao}/${id}`, { method: 'PUT', body: JSON.stringify(dados) })
    },
    async excluir(id: number): Promise<void> {
      await request(`${colecao}/${id}`, { method: 'DELETE' })
    },
  }
}

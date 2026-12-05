import type { ArquivoTcc } from '../models/ArquivoTcc'
import { criarServico } from './api'

export const arquivoService = criarServico<ArquivoTcc>('/arquivos')

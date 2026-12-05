import type { Avaliacao } from '../models/Avaliacao'
import { criarServico } from './api'

export const avaliacaoService = criarServico<Avaliacao>('/avaliacoes')

import type { AtaBanca } from '../models/AtaBanca'
import { criarServico } from './api'

export const ataService = criarServico<AtaBanca>('/atas')

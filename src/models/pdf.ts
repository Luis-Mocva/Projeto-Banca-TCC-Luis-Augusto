export const LIMITE_PDF = 20 * 1024 * 1024

export async function validarPdf(arquivo: File | null): Promise<string | undefined> {
  if (!arquivo) return 'Selecione um arquivo PDF.'
  if (arquivo.size > LIMITE_PDF) return 'O PDF deve ter até 20 MB.'
  if (arquivo.type && arquivo.type !== 'application/pdf') return 'Selecione um arquivo PDF válido.'
  const assinatura = await arquivo.slice(0, 5).text()
  if (assinatura !== '%PDF-') return 'Selecione um arquivo PDF válido.'
}

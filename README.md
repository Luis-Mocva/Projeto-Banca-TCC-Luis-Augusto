# BancaTCC

Sistema acadêmico de agendamento de bancas e envio de PDFs de TCC.

Aluno:Luis Augusto Sabino Mocva

## Etapa 1 · Ambiente de desenvolvimento com Docker

1. No Windows, instale e abra o Docker Desktop com o backend WSL 2
2. Abra o PowerShell na pasta que contém `bancatcc` e execute:

   ```powershell
   cd bancatcc
   docker compose version
   docker compose up --build -d
   docker compose ps
   ```

3. Confira se os dois serviços estão em execução. Abra a [interface](http://localhost:5173) e a [coleção de usuários da API](http://localhost:3001/usuarios), que contém as contas de demonstração.
4. Para acompanhar a saída ou encerrar o ambiente, execute o comando correspondente na mesma pasta:

   ```powershell
   docker compose logs -f
   docker compose down
   ```

O Dockerfile fixa a versão do Node.js. O `npm ci` instala as dependências a partir do `package-lock.json`. Alterações em `src/` são lidas pelo Vite durante o desenvolvimento e dados gravados pela API persistem no `db.json` local. Rode `docker compose up --build -d` após mudar as dependências ou a configuração do Vite.

Para validar o build dentro do Docker, rode `docker compose run --rm frontend npm run build`.

### Execução com npm

Na pasta `bancatcc`, com Node.js 22.22.0, rode `npm install`. Inicie `npm run api` em um terminal e `npm run dev` em outro. O build é executado com `npm run build`.

## Contas de demonstração

Use estas contas fictícias na tela de login.

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Aluno | ana@univ.edu.br | 123 |
| Professor | carlos@univ.edu.br | 123 |
| Coordenador | helena@univ.edu.br | 123 |

O coordenador tem acesso aos cadastros de salas, períodos letivos e professores. Ao cadastrar um professor, é possível vincular uma conta disponível ou criar uma conta fictícia com perfil Professor.

## Requisitos implementados

- **RF01** · Login simulado com direcionamento por perfil e bloqueio de contas inativas.
- **RF02** · Cadastro, listagem, edição e exclusão de salas.
- **RF03** · Cadastro, listagem, edição e exclusão de períodos letivos.
- **RF04** · Cadastro, listagem, edição e exclusão de professores.
- **RF05** · Cadastro de TCC pelo aluno com orientador, coorientador opcional e período letivo.
- **RF06–RF08** · Registro de versões, validação de PDF de até 20 MB e histórico de pareceres para aluno, orientador e coorientador. O JSON Server guarda somente os metadados dos arquivos.
- **RF09** · Aprovação ou rejeição pelo orientador. Aprovar uma versão pré-banca de um TCC em andamento o deixa apto para solicitar banca.
- **RF10** · Solicitação de banca para TCC apto, com PDF pré-banca aprovado e indicação de presidente, dois avaliadores e suplente.
- **RF11** · Bloqueio de conflitos de sala na solicitação e no reagendamento. Um horário pode começar no instante em que o anterior termina.
- **RF12** · Agenda da coordenação com filtro por status, confirmação, reagendamento e cancelamento.
- **RF13** · Registro de nota, parecer e exigência de correções pelos membros das bancas confirmadas.
- **RF14** · Publicação da média e do resultado após as avaliações do presidente e dos dois avaliadores titulares. A média e a exigência de correções consideram os titulares. O suplente também pode registrar sua avaliação, inclusive depois da publicação. O aluno consulta o resultado na sua área.
- **RF15** · Cadastro de disponibilidade pelos professores e seleção de horários em comum na solicitação, considerando a duração, as bancas já marcadas e a sala escolhida.
- **RF16** · Ata imprimível com dados da defesa, composição, notas, pareceres e resultado. Use **Imprimir ata** para imprimir ou salvar em PDF pelo navegador.
- **RF17** · Notificações de convites, agendamentos e resultados, com indicador de não lidas e marcação de leitura.
- **RF18** · Painéis com contagens de bancas solicitadas, confirmadas e realizadas, além de próximas ações por perfil.

Para demonstrar os bônus, entre como Ana. Em **Solicitar banca**, selecione o TCC de visualização do consumo de energia, os quatro professores e a data **08/12/2026**. Em **Resultados de banca**, a defesa sobre acessibilidade tem uma ata pronta para impressão. A conta também tem uma notificação de resultado para marcar como lida.

Para consultar bancas com TCC e membros, use `/bancas?_expand=tcc&_embed=membrosBanca`. Consulte salas em `/salas` e associe pelo `salaId` quando ele estiver presente. Bancas remotas omitem `salaId` para evitar erros de exclusão com chaves nulas no JSON Server 0.17.4. Nessa versão, `_expand=sala` exige que todas as bancas consultadas tenham sala.

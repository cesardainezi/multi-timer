# Multi Timer

[English](README.md) · **Português** · [Baixar v1.1.0](https://github.com/cesardainezi/multi-timer/releases/tag/v1.1.0)

Temporizador para organizar uma rotina em etapas que se repetem. Cada alarme tem nome, duração e sinal sonoro próprios. Ao terminar o sinal, o Multi Timer inicia a próxima contagem automaticamente.

## Aplicativo desktop

O Multi Timer usa Tauri 2 e a mesma interface em HTML, CSS e JavaScript da versão web. Consulte [Releases](https://github.com/cesardainezi/multi-timer/releases) para verificar os pacotes publicados. Em **Assets**, escolha o arquivo correspondente ao seu sistema.

| Sistema | Instalação | Uso sem instalador |
| --- | --- | --- |
| Windows x64 | `.exe` ou `.msi` | Extraia todo o ZIP e abra `Multi Timer.exe`. Mantenha as DLLs da pasta junto ao executável. |
| macOS Intel e Apple Silicon | `.dmg` universal | Extraia o ZIP e abra `Multi Timer.app`. |
| Linux x64 | `.deb` | Dê permissão de execução ao `.AppImage` e abra o arquivo. |

O ZIP para Windows requer o [Microsoft WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Os instaladores podem baixá-lo quando necessário. Os arquivos **Source code** contêm o código-fonte.

A automação atual não usa certificados de distribuição nem notarização da Apple. O sistema pode exibir alertas ou bloquear a abertura. A release também inclui `SHA256SUMS.txt` com os hashes dos pacotes.

### Versão web

Abra [index.html](index.html) mantendo as pastas `css` e `js` ao lado do arquivo. Não é necessário instalar dependências nem iniciar um servidor.

## Como usar

1. Clique em **+ Adicionar** ou na engrenagem de um alarme existente.
2. Defina o nome, os minutos, os segundos e a duração do sinal sonoro. Clique em **Salvar**.
3. Marque **Repetir sequência** para voltar ao primeiro alarme depois do último sinal.
4. Use o botão central para iniciar, pausar ou retomar. Os botões laterais permitem reiniciar a sequência ou pular para o próximo alarme.

Para reordenar, arraste a alça de seis pontos, selecione duas alças ou use as setas ↑ e ↓ com a alça em foco. O alarme ativo mantém a contagem. Ao clicar na lixeira, escolha **Cancelar** ou **Confirmar** no painel abaixo do alarme.

O menu de idiomas oferece português e inglês. Na primeira abertura, o app usa português para `pt-BR` e `pt-PT` e inglês para os demais idiomas. A escolha manual fica salva.

Use **Tab** para navegar entre os controles e **Esc** para fechar o formulário ou o painel Sobre quando o foco estiver dentro deles.

### Exemplo de sequência

| Etapa inicial | Contagem | Sinal sonoro |
| --- | ---: | ---: |
| Alarme 1 | 16:00 | 5 s |
| Alarme 2 | 06:00 | 5 s |

O sinal ocupa uma etapa própria. Com os valores iniciais, cada ciclo dura **22 minutos e 10 segundos**.

## Dados e funcionamento em segundo plano

O Multi Timer salva a lista de alarmes e a opção de repetição no `localStorage`. O aplicativo desktop e o navegador têm armazenamentos separados. As configurações feitas no navegador não são importadas automaticamente. Ao recarregar a página, a contagem volta ao início. Se o armazenamento estiver bloqueado, as alterações valem apenas para a sessão atual.

Se o sistema suspender o aplicativo ou o navegador suspender a aba, o som pode não tocar no horário previsto. Ao voltar, o temporizador calcula a etapa correspondente ao tempo decorrido e ignora sinais já encerrados.

## Desenvolvimento

A interface usa HTML, CSS e JavaScript puro. A Web Audio API gera os sinais sonoros.

| Arquivo | Responsabilidade |
| --- | --- |
| [index.html](index.html) | Estrutura da interface e ordem de carregamento dos scripts |
| [css/style.css](css/style.css) | Tema, layout responsivo e transições |
| [js/main.js](js/main.js) | Inicialização e integração dos controles |
| [js/alarms.js](js/alarms.js) | Configurações iniciais, validação e alterações nos alarmes |
| [js/timer.js](js/timer.js) | Contagem, pausas e transições entre etapas |
| [js/audio.js](js/audio.js) | Geração e interrupção dos sinais |
| [js/storage.js](js/storage.js) | Leitura e gravação das preferências |
| [js/ui.js](js/ui.js) | Exibição do tempo, lista e formulários |

### Executar e compilar

Instale Node.js 24, Rust estável e os [pré-requisitos do Tauri para seu sistema](https://v2.tauri.app/start/prerequisites/). No Windows, use o conjunto de ferramentas de C++ do Visual Studio com Windows SDK e WebView2. Execute na raiz do projeto.

```sh
npm ci
npm test
npm run dev
```

Para gerar os pacotes locais, execute `npm run build`. Os resultados ficam em `src-tauri/target/release/bundle/`. Para um DMG universal, instale os dois destinos Rust com `rustup target add aarch64-apple-darwin x86_64-apple-darwin` no macOS e execute `npm run build -- --target universal-apple-darwin --bundles app,dmg`.

O Tauri executa [scripts/frontend.cjs](scripts/frontend.cjs) antes de iniciar ou compilar. Ele copia a página e seus recursos para `dist/`. Edite os arquivos originais e reinicie o modo de desenvolvimento para atualizar a cópia. O [código Rust](src-tauri/src/main.rs) integra o aplicativo ao sistema operacional.

Os testes automatizados cobrem a sequência, a persistência, a interface simulada, os comandos desktop simulados e as regras de publicação. Para um teste manual, crie dois alarmes de poucos segundos, pause durante o sinal, retome e confira a transição. Reabra o aplicativo para conferir a persistência.

### Publicar no GitHub

O [workflow Desktop](.github/workflows/release.yml) precisa estar no repositório com Actions habilitado. Em **Actions → Desktop → Run workflow**, uma execução manual gera os artefatos para inspeção sem criar uma release.

Para publicar, alinhe a versão em `package.json`, `src-tauri/tauri.conf.json` e `src-tauri/Cargo.toml`. Atualize o texto da versão no cabeçalho, regenere os arquivos de lock com npm e Cargo e inclua as alterações no commit. Com esse commit enviado ao remoto, crie e envie a tag correspondente. Exemplo para a versão 1.1.0:

```sh
git tag v1.1.0
git push origin v1.1.0
```

A tag deve ter o formato `vMAJOR.MINOR.PATCH`. Somente a execução disparada pela tag publica uma release. Os testes e os três builds devem passar antes da publicação. O job final usa o token automático do GitHub com permissão de escrita em conteúdo. Não é necessário cadastrar um token pessoal.

## Autor

[César Dainezi](https://github.com/cesardainezi) · Dezembro de 2026

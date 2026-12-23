# NEXUS | Personal Hub (Fases 1 a 3)
Requer Node.js 18 ou superior.

    npm install
    npm run dev                   # inicia o banco SQLite e o app (http://localhost:5173)
    npm run dev -- --host 0.0.0.0 # o mesmo, acessível na rede local
    npm test                      # testa gravação e migração no SQLite
    npm run build && npm start    # versão compilada (porta 4173)

O app não pede chave: quem está na rede local vê e edita os mesmos dados. Para migrar dados antigos do navegador, abra o app uma vez no mesmo navegador e endereço que você usava antes.

## Deixar sempre ligado (Windows)
1. Dê dois cliques em `iniciar.bat` e permita o Node.js apenas em redes privadas.
2. Aperte Win + R, digite `shell:startup` e coloque ali um atalho para o `iniciar.bat`.
3. Acesse pelos outros aparelhos em `http://IP-DO-COMPUTADOR:4173`. Reserve esse IP no roteador para ele não mudar.

Os dados ficam em `data/nexus.sqlite`. Não exponha a porta na internet: não há senha.

## Como testar
1. Salve seu nome em Configurações e recarregue: ele continua no Dashboard.
2. Troque o tema, recolha um grupo do menu e recarregue.
3. Exporte o backup, mude o nome e importe o arquivo.
4. Reduza a janela e use o botão de menu.

5. Cadastre um anime e use +1 episódio até o total: o botão é desativado.
6. Em um mangá, altere volumes e capítulos: os progressos são independentes.

7. Registre dois abastecimentos com tanque cheio e confira o consumo médio.
8. Ligue uma peça a uma manutenção: o gasto não é somado duas vezes.

## Limitações
- Cada coleção é gravada inteira: se dois dispositivos editarem ao mesmo tempo, vale a última gravação.
- A rede local usa HTTP, sem criptografia. Use apenas em rede confiável e não exponha na internet.

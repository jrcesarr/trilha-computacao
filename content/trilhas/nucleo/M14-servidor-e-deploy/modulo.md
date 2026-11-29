---
id: nucleo.M14
titulo: Servidor e deploy
trilha: nucleo
ordem: 14
semana: "2º bim · S2–S3"
duracao_min: 180
termos: [deploy, nuvem, ssh, chave-publica, chave-privada, root, sudo, firewall, lista-de-seguranca, proxy-reverso, nginx, registro-dns, certificado, lets-encrypt, log, systemd, cron]
---

Ao final deste módulo, você vai conseguir:

1. Explicar o que é um servidor na nuvem e o que é uma VM.
2. Entrar na VM por SSH com chave, e não com senha.
3. Abrir só as portas necessárias no firewall.
4. Descrever, passo a passo, como colocar o app no ar com o Docker Compose numa VM.
5. Configurar o nginx como proxy reverso, e o HTTPS com um certificado do Let's Encrypt.
6. Ler os logs e agendar uma rotina com o cron.

Neste módulo, você não cria uma VM: tudo é explicado aqui e treinado nos desafios, com um terminal simulado. Quem quiser pode usar uma VM de verdade no Entregável 2.

## O que é deploy

Até aqui, tudo rodou no seu notebook: o front em `localhost:5173`, a API em `localhost:8000`. Só você acessa, e quando o notebook fecha, o app some.

Fazer o [[deploy]] é tirar o app da sua máquina e colocar num computador que fica ligado o tempo todo e que a internet alcança. Esse computador é um [[servidor]] na [[nuvem]]: uma máquina num datacenter de outra empresa, que você aluga e controla pela internet.

Quase sempre, você não aluga uma máquina física inteira, e sim uma [[maquina-virtual|VM]], a máquina virtual do M13. Um computador grande do datacenter roda várias VMs, e cada uma parece, para quem usa, um computador próprio, com o próprio Linux.

A Oracle tem um plano gratuito para sempre, o Always Free, com VMs pequenas que bastam para os projetos da Comp. É a nossa referência neste módulo, mas o caminho é o mesmo em qualquer nuvem.

## SSH e chaves

A VM não tem tela nem teclado. Você entra nela pelo [[ssh|SSH]], que abre um terminal no servidor pela internet, com tudo criptografado:

```
$ ssh ubuntu@203.0.113.10
```

Antes do `@` vem o usuário da VM (nas imagens Ubuntu da Oracle, `ubuntu`), e depois, o [[ip|IP]] dela. Daí em diante, cada comando que você digita roda no servidor.

### O par de chaves

Para entrar, o SSH usa um par de chaves, e não uma senha:

- A [[chave-privada|chave privada]] fica na sua máquina e nunca sai dela. É ela que prova que você é você.
- A [[chave-publica|chave pública]] vai para o servidor, no arquivo `~/.ssh/authorized_keys`. Ela não abre nada sozinha: só confere quem tem a privada.

Pense num cadeado e na chave dele. A chave pública é o cadeado: você pode dar uma cópia para qualquer servidor, e ninguém entra com ela. A privada é a única chave que abre esses cadeados.

Para criar o par:

```
$ ssh-keygen -t ed25519 -C "ana@notebook"
```

Ficam dois arquivos: `~/.ssh/id_ed25519`, a privada, e `~/.ssh/id_ed25519.pub`, a pública. Na Oracle, você cola o conteúdo do `.pub` na hora de criar a VM. Depois, o `ssh` usa a privada sozinho. Se ela estiver em outro arquivo, diga qual com o `-i`.

Para dar acesso a um colega, ele manda a chave pública dele, e você acrescenta uma linha no `authorized_keys` da VM. Ninguém manda a chave privada para ninguém.

Na primeira vez que você entra, o SSH mostra a impressão digital do servidor e pergunta se você confia nele. Respondendo `yes`, ele guarda essa identidade. Se um dia aparecer um aviso de que a identificação do servidor mudou, pare e pergunte: pode ser alguém no meio do caminho.

### Por que não usar senha

Robôs varrem a internet o dia inteiro tentando entrar por SSH com senhas comuns. Uma chave `ed25519` não tem como ser adivinhada. Por isso, no servidor, o login por senha e o login direto como `root` ficam desligados, no arquivo `/etc/ssh/sshd_config`:

```
PasswordAuthentication no
PermitRootLogin no
```

Nas imagens da Oracle, isso já vem assim, mas confira. Depois de mudar o arquivo, rode `sudo systemctl restart ssh` para valer.

## O Linux do servidor

Os comandos do M1 valem aqui: `pwd`, `ls`, `cd`, `cat`, `mkdir`. A diferença é que o servidor não tem tela, então tudo é pelo terminal.

No Linux, o [[root]] é o administrador, que pode tudo, inclusive apagar o sistema inteiro. Você entra como um usuário comum, o `ubuntu`, e usa o [[sudo]] só no comando que precisa de mais poder:

```
$ sudo apt update
$ sudo apt upgrade
$ sudo apt install nginx
```

O `apt update` atualiza a lista de pacotes disponíveis, o `apt upgrade` instala as atualizações, e o `apt install` instala um programa novo. Os três mexem no sistema, então precisam do `sudo`.

O resto do dia a dia, como clonar o projeto e editar o `.env` na sua pasta, é sem `sudo`. Um erro de digitação como root faz um estrago que o usuário comum não conseguiria fazer.

Neste módulo, o Docker roda com `sudo docker`. Dá para tirar o `sudo` pondo o seu usuário no grupo `docker`, mas esse grupo tem o mesmo poder do root, então não fica mais seguro: só mais curto.

## Firewall e portas

Cada programa que espera conexões escuta uma [[porta]]. O [[firewall]] decide quais portas aceitam conexões de fora. Para um site com HTTPS e acesso por SSH, só três ficam abertas:

| Porta | Para quê |
|---|---|
| 22 | SSH, para você entrar na VM |
| 80 | HTTP: só redireciona para o HTTPS, e é por onde o certbot prova que o domínio é seu |
| 443 | HTTPS, o site de verdade |

A API na 8000, o front na 8080 e o banco na 5432 ficam fechados para a internet. Quem chega neles é o nginx, de dentro da própria VM, como você vai ver na próxima seção. Porta aberta sem necessidade é porta atacada.

### As duas camadas da Oracle

Na Oracle, uma conexão passa por dois firewalls até chegar no programa:

1. A [[lista-de-seguranca|lista de segurança]], no painel da Oracle, que vale para a rede da VM. Ela vem só com a 22 liberada. Você acrescenta uma regra de entrada para a 80 e outra para a 443.
2. O firewall da própria VM. Nas imagens Ubuntu da Oracle, ele vem pronto, também só com a 22. Para liberar a 80 e a 443:

```
$ sudo iptables -I INPUT 6 -m state --state NEW \
    -p tcp --dport 80 -j ACCEPT
$ sudo iptables -I INPUT 6 -m state --state NEW \
    -p tcp --dport 443 -j ACCEPT
$ sudo netfilter-persistent save
```

O último comando guarda as regras, para que continuem valendo depois de reiniciar a VM.

Se o site não abre, confira as duas camadas: liberar a porta só numa delas não basta. Em outras nuvens, é comum o firewall da VM ser o `ufw`, um jeito mais simples de mexer nas mesmas regras, com `sudo ufw allow 443`.

## Subindo o app

Na VM, o app sobe do mesmo jeito que no M13, com o Docker Compose:

```
$ git clone https://github.com/ana/catalogo.git
$ cd catalogo
$ cp .env.example .env
$ nano .env
$ sudo docker compose up -d --build
```

O [[env|`.env`]] é criado direto no servidor, com senhas novas e longas, diferentes das do seu notebook. Ele nunca vai para o Git, para o grupo da Comp ou para uma IA. O `-d` roda tudo em segundo plano: sem ele, o app cai quando você sai do SSH.

O `compose.yaml` do servidor muda em dois pontos:

```yaml
  api:
    build: .
    restart: unless-stopped
    env_file: .env
    ports:
      - "127.0.0.1:8000:8000"
```

- O `restart: unless-stopped` sobe o container de novo se ele cair, ou se a VM reiniciar.
- O `127.0.0.1:` na frente da porta faz ela ser publicada só para a própria VM. Sem ele, o Docker publica para qualquer endereço, e passa por fora do firewall da VM: a porta 8000 fica aberta para a internet sem você ter liberado.

Para conferir, de dentro da VM:

```
$ curl localhost:8000/health
{"status":"ok","banco":"ok"}
```

## Proxy reverso

O visitante não deveria falar direto com a API na 8000 nem com o front na 8080. Na frente deles fica um [[proxy-reverso|proxy reverso]]: um programa que recebe tudo nas portas 80 e 443 e repassa cada pedido para o container certo. O mais usado é o [[nginx]].

Com ele, há uma porta de entrada só. O HTTPS é configurado num lugar, só a 80 e a 443 ficam abertas, e o front e a API ficam no mesmo [[dominio|domínio]]: o front chama `/api/itens`, e não `localhost:8000`, que no navegador do visitante seria o computador dele.

A configuração do site fica em `/etc/nginx/sites-available/catalogo`:

```nginx
server {
    listen 80;
    server_name catalogo.exemplo.com.br;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

| Linha | O que faz |
|---|---|
| `listen 80` | Escuta a porta 80 |
| `server_name` | Este bloco vale para pedidos a este domínio |
| `location /` | O que vale para os caminhos que começam com `/`, ou seja, todos |
| `proxy_pass` | Para onde repassar: o front, na 8080 da própria VM |
| `proxy_set_header` | Conta ao app o domínio pedido e o IP de quem pediu, que senão seria sempre o do nginx |

Cada linha termina com `;`, e cada bloco fica entre `{ }`. Esquecer um `;` é o erro mais comum.

### A barra no fim do proxy_pass

Para a API, o bloco é `location /api/`. E aqui uma barra muda tudo:

- `proxy_pass http://127.0.0.1:8000;`, sem barra no fim, repassa o caminho inteiro: `/api/itens` chega na API como `/api/itens`.
- `proxy_pass http://127.0.0.1:8000/;`, com barra, troca o `/api/` do começo por `/`: `/api/itens` chega como `/itens`.

Como as rotas da API são `/itens` e `/health`, sem o `/api`, a barra no fim é necessária.

### Ativando o site

O nginx só lê o que está em `/etc/nginx/sites-enabled/`. Para ativar, crie um link para o arquivo, teste e recarregue:

```
$ sudo ln -s /etc/nginx/sites-available/catalogo \
    /etc/nginx/sites-enabled/
$ sudo nginx -t
$ sudo systemctl reload nginx
```

O `nginx -t` confere a configuração antes de aplicar. Se tiver um erro, ele mostra a linha, e o site que já está no ar continua funcionando.

## Domínio e HTTPS

Para o domínio levar à VM, crie um [[registro-dns|registro DNS]] do tipo A, no painel de quem gerencia o domínio: `catalogo.exemplo.com.br` aponta para `203.0.113.10`. É o [[dns|DNS]] do M7, agora do outro lado. A mudança pode levar de minutos a algumas horas para chegar em todo lugar. Para conferir:

```
$ dig +short catalogo.exemplo.com.br
203.0.113.10
```

Para o [[https|HTTPS]], o servidor precisa de um [[certificado]], que prova que ele é mesmo o dono do domínio. O [[lets-encrypt|Let's Encrypt]] emite certificados de graça, e o `certbot` pede, instala e renova para você:

```
$ sudo apt install certbot python3-certbot-nginx
$ sudo certbot --nginx -d catalogo.exemplo.com.br
```

O certbot prova que o domínio é seu respondendo a um desafio pela porta 80. Depois, ele edita a configuração do nginx: acrescenta o `listen 443 ssl`, o caminho do certificado, e o redirecionamento da 80 para a 443.

O certificado vale 90 dias, e o pacote do certbot já deixa a renovação agendada. Para testar se ela vai funcionar, rode `sudo certbot renew --dry-run`.

## Logs e rotinas

Quando algo dá errado no servidor, a resposta está nos [[log|logs]], o registro de tudo o que cada programa fez:

```
$ sudo docker compose logs --tail 50 api
$ sudo docker compose logs -f api
$ sudo journalctl -u nginx --since today
$ sudo tail /var/log/nginx/error.log
```

O `--tail 50` mostra as últimas 50 linhas, e o `-f` continua mostrando as novas, até você apertar Ctrl+C.

O nginx, o SSH e o próprio Docker são serviços do [[systemd]], o programa que liga os serviços quando a VM sobe e os mantém rodando. O `systemctl status nginx` diz se ele está rodando, e o `journalctl -u nginx` mostra os logs dele.

### Rotinas agendadas

Algumas tarefas precisam rodar sozinhas, todo dia: uma importação de dados, ou um backup do banco. Para isso existe o [[cron]]. Um script de backup, `backup.sh`:

```sh
#!/bin/sh
set -e
cd /home/ubuntu/catalogo
mkdir -p backups
docker compose exec -T db pg_dump -U postgres \
  postgres > "backups/$(date +%F).sql"
```

Para agendar, abra a tabela do cron do root com `sudo crontab -e`, já que o script usa o Docker, e acrescente uma linha:

```
0 6 * * * sh /home/ubuntu/catalogo/backup.sh
```

Os cinco campos são minuto, hora, dia do mês, mês e dia da semana, e o `*` quer dizer "qualquer um". Esta linha roda às 6h todo dia. Cuidado: a VM costuma usar o horário UTC, então 6h na VM são 3h em Brasília.

Um backup que fica na mesma VM não salva você se a VM sumir. Copie os backups para outro lugar de tempos em tempos.

O systemd também agenda tarefas, com os timers. É assim que o certbot renova o certificado: `systemctl list-timers` mostra os agendados.

## Exemplo comentado

:::exemplo
O catálogo do M13 no ar numa VM de exemplo, do zero. O mesmo caminho vale para o integrador.

**1. A VM.** No painel da Oracle, crie uma VM Ubuntu do plano Always Free e cole a sua chave pública. Na lista de segurança da rede, acrescente as regras de entrada para a 80 e a 443.

**2. Entrar e preparar.** Do seu notebook:

```
$ ssh ubuntu@203.0.113.10
$ sudo apt update && sudo apt upgrade -y
$ sudo apt install -y docker.io docker-compose-v2 \
    nginx certbot python3-certbot-nginx
```

E as regras do firewall da VM, da seção Firewall e portas, para a 80 e a 443.

**3. O app.** Clone, crie o `.env` com senhas novas e suba:

```
$ git clone https://github.com/ana/catalogo.git
$ cd catalogo
$ cp .env.example .env
$ nano .env
$ sudo docker compose up -d --build
$ curl localhost:8000/health
{"status":"ok","banco":"ok"}
```

No `compose.yaml`, todos os serviços têm `restart: unless-stopped`. A API e o front publicam só em `127.0.0.1`, e o banco não publica porta nenhuma:

```yaml
services:
  db:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - dados:/var/lib/postgresql/data
  api:
    build: .
    restart: unless-stopped
    env_file: .env
    ports:
      - "127.0.0.1:8000:8000"
  web:
    build: ./web
    restart: unless-stopped
    ports:
      - "127.0.0.1:8080:80"
volumes:
  dados:
```

**4. O nginx.** Em `/etc/nginx/sites-available/catalogo`, o bloco do front da seção Proxy reverso, mais um `location /api/` que repassa para a 8000, com a barra no fim. Depois:

```
$ sudo ln -s /etc/nginx/sites-available/catalogo \
    /etc/nginx/sites-enabled/
$ sudo nginx -t
$ sudo systemctl reload nginx
```

Neste ponto, `http://203.0.113.10` já abre o catálogo, ainda sem HTTPS.

**5. Domínio e HTTPS.** Crie o registro A do domínio apontando para o IP da VM, espere o `dig` mostrar o IP certo, e:

```
$ sudo certbot --nginx -d catalogo.exemplo.com.br
$ curl -I https://catalogo.exemplo.com.br
HTTP/2 200
server: nginx
```

**6. Para atualizar depois.** Quando o código mudar na `main`, na VM:

```
$ cd ~/catalogo
$ git pull
$ sudo docker compose up -d --build
```

No M15, isso passa a acontecer sozinho, pelo CI.
:::

## Cuidado de segurança

:::seguranca
A chave SSH privada é a senha do servidor inteiro. Ela nunca vai para o Git, para o grupo da Comp ou para uma IA. Se vazar, tire a chave pública correspondente do `authorized_keys` de todos os servidores e crie um par novo.

Deixe desligados o login por senha e o login direto como root. Com chave e um usuário comum, os robôs que tentam senhas o dia inteiro não têm por onde entrar.

Porta aberta sem necessidade é porta atacada. Abra só a 22, a 80 e a 443, nas duas camadas, e publique as portas dos containers só em `127.0.0.1`. O banco nunca fica exposto para a internet.

Mantenha o sistema atualizado com `sudo apt update && sudo apt upgrade`. A maioria das invasões usa falhas que já tinham correção.
:::

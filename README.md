# Minimal SaaS TDD

SaaS simples e funcional com React + Node, contendo login, registro e recuperação de senha visual.

## Rodar

```bash
npm.cmd install
npm.cmd run dev
```

Front-end: `http://localhost:5173`

API: `http://localhost:3001`

Depois do login ou registro, a aplicacao abre o painel Pix para simular transferencias.

Se aparecer `EADDRINUSE: address already in use :::3001`, ja existe um servidor usando a porta `3001`.
No PowerShell, voce pode descobrir e encerrar o processo assim:

```bash
Get-NetTCPConnection -LocalPort 3001 | Select-Object OwningProcess
Stop-Process -Id <PID>
```

## Testes

```bash
npm.cmd test
```

## Estresse

Com o servidor rodando:

```bash
npm.cmd run stress:login
npm.cmd run stress:register
npm.cmd run stress:pix
```

Você pode ajustar:

```bash
$env:TOTAL=1000; $env:CONCURRENCY=50; npm.cmd run stress:login
```

Para simular alto volume de transacoes Pix:

```bash
$env:TOTAL=10000; $env:CONCURRENCY=500; npm.cmd run stress:pix
```

O relatorio mostra total, concorrencia, taxa de erro, transacoes inseridas, possivel perda/duplicidade, tempo medio, p95, p99 e memoria antes/depois.

## Observações

- O banco é em memória para manter o projeto simples e rápido para testes.
- A recuperação de senha é apenas visual, como solicitado.
- A API foi isolada em serviços para facilitar TDD.

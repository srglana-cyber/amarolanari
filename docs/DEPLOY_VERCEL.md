# Publicação e Deploy Contínuo (GitHub + Vercel)

## 1. Repositório GitHub e Conta Vercel

- **Repositório GitHub:** `https://github.com/srglana-cyber/amarolanari`
- **Conta / Equipe Vercel:** `https://vercel.com/ifnmg2`

## 2. Enviar o código para o GitHub

Na pasta do projeto (`D:\SHAPES\VALE_DO_ACO\Coronel Fabriciano\WEBGIS`):

```bash
git add .
git commit -m "feat: Observatorio Comunitario WebGIS Amaro Lanari"
git push -u origin main
```

## 3. Publicar na conta Vercel (`ifnmg2`)

1. Acesse [https://vercel.com/ifnmg2](https://vercel.com/ifnmg2) e clique em **Add New → Project**.
2. Importe o repositório `srglana-cyber/amarolanari`.
3. A Vercel detectará automaticamente o framework **Next.js** e o arquivo `vercel.json` (região `gru1` — São Paulo).
4. Em **Environment Variables**, cadastre:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (URL final do projeto na Vercel ou domínio próprio)
5. Clique em **Deploy**.

### Alternativa via Vercel CLI (escopo `ifnmg2`)

```bash
npx vercel login
npx vercel link --scope ifnmg2
npx vercel --prod --scope ifnmg2
```

## 4. Integração Contínua (CI/CD)

- Cada *push* na branch `main` dispara automaticamente:
  1. Verificação de tipos, lint e build no **GitHub Actions** (`.github/workflows/ci.yml`);
  2. Novo build e publicação automática em produção na Vercel (`https://vercel.com/ifnmg2`).
- Pull Requests recebem automaticamente URLs de *Preview Deployment* na Vercel.
